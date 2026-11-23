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

type binanceAggTrade struct {
	ID         int64  `json:"a"`
	Price      string `json:"p"`
	Quantity   string `json:"q"`
	Time       int64  `json:"T"`
	BuyerMaker bool   `json:"m"`
}

type recentTrade struct {
	ID       int64  `json:"id,string"`
	Price    string `json:"price"`
	Quantity string `json:"quantity"`
	Time     int64  `json:"time"`
	Side     string `json:"side"`
}

// ListRecentTrades returns the last 20 aggregate trades for a market.
func (h *Handler) ListRecentTrades(w http.ResponseWriter, r *http.Request) {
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

	upstreamURL := h.baseURL + "/fapi/v1/aggTrades?" + query.Encode()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, upstreamURL, nil)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("create aggregate trades request: %w", err))
		return
	}

	res, err := h.client.Do(req)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("request aggregate trades: %w", err))
		return
	}
	defer res.Body.Close()

	if res.StatusCode != http.StatusOK {
		httpserver.WriteError(w, r, fmt.Errorf("aggregate trades returned status %d", res.StatusCode))
		return
	}

	var rows []binanceAggTrade
	if err := json.NewDecoder(io.LimitReader(res.Body, 1<<20)).Decode(&rows); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("decode aggregate trades: %w", err))
		return
	}

	sort.Slice(rows, func(i, j int) bool {
		if rows[i].Time == rows[j].Time {
			return rows[i].ID > rows[j].ID
		}
		return rows[i].Time > rows[j].Time
	})

	trades := make([]recentTrade, 0, len(rows))
	for _, row := range rows {
		side := "buy"
		if row.BuyerMaker {
			// A resting buy was matched by the seller, so the taker side is sell.
			side = "sell"
		}

		trades = append(trades, recentTrade{
			ID:       row.ID,
			Price:    row.Price,
			Quantity: row.Quantity,
			Time:     row.Time,
			Side:     side,
		})
	}

	httpserver.WriteJSON(w, http.StatusOK, map[string][]recentTrade{"trades": trades})
}
