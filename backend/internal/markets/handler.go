package markets

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"

	"github.com/khoalysitinh/market-forge/backend/internal/platform/apperr"
	"github.com/khoalysitinh/market-forge/backend/internal/platform/httpserver"
)

var validSymbol = regexp.MustCompile(`^[A-Z0-9]{3,20}$`)

type Handler struct {
	client  *http.Client
	baseURL string
}

type binanceTicker struct {
	Symbol             string `json:"symbol"`
	LastPrice          string `json:"lastPrice"`
	PriceChangePercent string `json:"priceChangePercent"`
	Volume             string `json:"volume"`
}

type tickerResponse struct {
	Symbol             string `json:"symbol"`
	LastPrice          string `json:"lastPrice"`
	PriceChangePercent string `json:"priceChangePercent"`
	Volume             string `json:"volume"`
}

func NewHandler(client *http.Client, baseURL string) *Handler {
	return &Handler{
		client:  client,
		baseURL: strings.TrimRight(baseURL, "/"),
	}
}

func (h *Handler) GetTicker(w http.ResponseWriter, r *http.Request) {
	symbol := strings.ToUpper(r.PathValue("symbol"))

	if !validSymbol.MatchString(symbol) {
		err := apperr.New(
			apperr.KindInvalid,
			"INVALID_MARKET_SYMBOL",
			"Market symbol is invalid",
		)
		httpserver.WriteError(w, r, err)
		return
	}

	query := url.Values{}
	query.Set("symbol", symbol)

	upstreamURL := h.baseURL + "/fapi/v1/ticker/24hr?" + query.Encode()

	ctx, cancel := context.WithTimeout(r.Context(), 4*time.Second)
	defer cancel()

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, upstreamURL, nil)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("create Binance request: %w", err))
		return
	}

	response, err := h.client.Do(req)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("request Binance ticker: %w", err))
		return
	}
	defer response.Body.Close()

	if response.StatusCode != http.StatusOK {
		httpserver.WriteError(w, r, fmt.Errorf("Binance returned status %d", response.StatusCode))
		return
	}

	var ticker binanceTicker
	if err := json.NewDecoder(io.LimitReader(response.Body, 1<<20)).Decode(&ticker); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("decode Binance ticker: %w", err))
		return
	}

	httpserver.WriteJSON(w, http.StatusOK, tickerResponse{
		Symbol:             ticker.Symbol,
		LastPrice:          ticker.LastPrice,
		PriceChangePercent: ticker.PriceChangePercent,
		Volume:             ticker.Volume,
	})

}

type exchangeSymbol struct {
	Symbol       string `json:"symbol"`
	BaseAsset    string `json:"baseAsset"`
	QuoteAsset   string `json:"quoteAsset"`
	ContractType string `json:"contractType"`
	Status       string `json:"status"`
}

type marketSummary struct {
	Symbol     string `json:"symbol"`
	BaseAsset  string `json:"baseAsset"`
	QuoteAsset string `json:"quoteAsset"`
}

func (h *Handler) ListMarkets(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 4*time.Second)
	defer cancel()

	req, err := http.NewRequestWithContext(
		ctx, http.MethodGet, h.baseURL+"/fapi/v1/exchangeInfo", nil,
	)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("create exchange info request: %w", err))
		return
	}

	res, err := h.client.Do(req)
	if err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("request exchange info: %w", err))
		return
	}
	defer res.Body.Close()

	if res.StatusCode != http.StatusOK {
		httpserver.WriteError(w, r, fmt.Errorf("exchange info returned status %d", res.StatusCode))
		return
	}

	var exchangeInfo struct {
		Symbols []exchangeSymbol `json:"symbols"`
	}
	if err := json.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(&exchangeInfo); err != nil {
		httpserver.WriteError(w, r, fmt.Errorf("decode exchange info: %w", err))
		return
	}

	list := make([]marketSummary, 0)
	for _, item := range exchangeInfo.Symbols {
		if item.Status != "TRADING" || item.ContractType != "PERPETUAL" || item.QuoteAsset != "USDT" {
			continue
		}

		list = append(list, marketSummary{
			Symbol:     item.Symbol,
			BaseAsset:  item.BaseAsset,
			QuoteAsset: item.QuoteAsset,
		})
	}

	httpserver.WriteJSON(w, http.StatusOK, map[string][]marketSummary{
		"markets": list,
	})
}
