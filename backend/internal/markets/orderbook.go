package markets

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"sort"
	"strings"
	"time"

	"github.com/khoalysitinh/market-forge/backend/internal/platform/apperr"
	"github.com/khoalysitinh/market-forge/backend/internal/platform/httpserver"
)

type depthLevel struct {
	Price    string `json:"price"`
	Quantity string `json:"quantity"`
}

type binanceOrderBook struct {
	LastUpdateID int64      `json:"lastUpdateId"`
	Bids         [][]string `json:"bids"`
	Asks         [][]string `json:"asks"`
}

type orderBookSnapshot struct {
	Symbol       string       `json:"symbol"`
	LastUpdateID int64        `json:"lastUpdateId"`
	Bids         []depthLevel `json:"bids"`
	Asks         []depthLevel `json:"asks"`
}

// GetOrderBook returns a public depth snapshot. It is not a live synchronized book.
func (h *Handler) GetOrderBook(w http.ResponseWriter, r *http.Request) {
	symbol := strings.ToUpper(r.PathValue("symbol"))
	if !validSymbol.MatchString(symbol) {
		httpserver.WriteError(w, r, apperr.New(
			apperr.KindInvalid, "INVALID_MARKET_SYMBOL", "Market symbol is invalid",
		))
		return
	}

	query := url.Values{}
	query.Set("symbol", symbol)
	query.Set("limit", "20")

	ctx, cancel := context.WithTimeout(r.Context(), 4*time.Second)
	defer cancel()

	upstreamURL := h.baseURL + "/fapi/v1/depth?" + query.Encode()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, upstreamURL, nil)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("create order book request: %w", err))
		return
	}

	res, err := h.client.Do(req)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("request order book: %w", err))
		return
	}
	defer res.Body.Close()

	if res.StatusCode != http.StatusOK {
		httpserver.WriteError(w, r, fmt.Errorf("order book returned status %d", res.StatusCode))
		return
	}

	var upstream binanceOrderBook
	if err := json.NewDecoder(io.LimitReader(res.Body, 1<<20)).Decode(&upstream); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("decode order book: %w", err))
		return
	}

	snapshot := orderBookSnapshot{
		Symbol:       symbol,
		LastUpdateID: upstream.LastUpdateID,
		Bids:         make([]depthLevel, 0, len(upstream.Bids)),
		Asks:         make([]depthLevel, 0, len(upstream.Asks)),
	}
	for _, row := range upstream.Bids {
		if len(row) < 2 {
			continue
		}
		snapshot.Bids = append(snapshot.Bids, depthLevel{Price: row[0], Quantity: row[1]})
	}
	for _, row := range upstream.Asks {
		if len(row) < 2 {
			continue
		}
		snapshot.Asks = append(snapshot.Asks, depthLevel{Price: row[0], Quantity: row[1]})
	}

	// Make the API's ordering explicit: nearest ask first and highest bid first.
	sort.Slice(snapshot.Asks, func(i, j int) bool {
		return snapshot.Asks[i].Price < snapshot.Asks[j].Price
	})
	sort.Slice(snapshot.Bids, func(i, j int) bool {
		return snapshot.Bids[i].Price > snapshot.Bids[j].Price
	})

	httpserver.WriteJSON(w, http.StatusOK, snapshot)
}
