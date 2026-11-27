package news

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/khoalysitinh/market-forge/backend/internal/platform/httpserver"
)

const (
	providerURL = "https://api.marketaux.com/v1/news/all"
	cacheTTL    = 45 * time.Second
	pageLimit   = 20
)

type Handler struct {
	client *http.Client
	apiKey string
	mu     sync.Mutex
	cache  map[string]cacheEntry
}

type cacheEntry struct {
	response NewsResponse
	expires  time.Time
}

type NewsResponse struct {
	Articles  []Article `json:"articles"`
	Page      int       `json:"page"`
	HasMore   bool      `json:"hasMore"`
	UpdatedAt string    `json:"updatedAt"`
}

type Article struct {
	ID          string       `json:"id"`
	Title       string       `json:"title"`
	Summary     string       `json:"summary"`
	Source      string       `json:"source"`
	SourceURL   string       `json:"sourceUrl"`
	ImageURL    string       `json:"imageUrl,omitempty"`
	Language    string       `json:"language,omitempty"`
	PublishedAt string       `json:"publishedAt"`
	Category    string       `json:"category"`
	Entities    []NewsEntity `json:"entities"`
}

type NewsEntity struct {
	Symbol string `json:"symbol"`
	Name   string `json:"name"`
	Type   string `json:"type"`
}

type providerResponse struct {
	Meta providerMeta      `json:"meta"`
	Data []providerArticle `json:"data"`
}

type providerMeta struct {
	Found    int `json:"found"`
	Returned int `json:"returned"`
	Limit    int `json:"limit"`
	Page     int `json:"page"`
}

type providerArticle struct {
	ID          string           `json:"uuid"`
	Title       string           `json:"title"`
	Description string           `json:"description"`
	Snippet     string           `json:"snippet"`
	URL         string           `json:"url"`
	ImageURL    string           `json:"image_url"`
	Language    string           `json:"language"`
	PublishedAt string           `json:"published_at"`
	Source      string           `json:"source"`
	Entities    []providerEntity `json:"entities"`
}

type providerEntity struct {
	Symbol string `json:"symbol"`
	Name   string `json:"name"`
	Type   string `json:"type"`
}

func NewHandler(client *http.Client, apiKey string) *Handler {
	return &Handler{
		client: client,
		apiKey: strings.TrimSpace(apiKey),
		cache:  make(map[string]cacheEntry),
	}
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	if h.apiKey == "" {
		writeError(w, http.StatusServiceUnavailable, "NEWS_PROVIDER_NOT_CONFIGURED", "Tin tức chưa được cấu hình. Thêm MF_MARKETAUX_API_KEY vào .env rồi khởi động lại backend.")
		return
	}

	category := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("category")))
	if category == "" {
		category = "all"
	}
	if !validCategory(category) {
		writeError(w, http.StatusBadRequest, "INVALID_NEWS_CATEGORY", "Danh mục tin không hợp lệ.")
		return
	}

	search := strings.TrimSpace(r.URL.Query().Get("search"))
	if len([]rune(search)) > 100 {
		writeError(w, http.StatusBadRequest, "NEWS_SEARCH_TOO_LONG", "Từ khóa tìm kiếm tối đa 100 ký tự.")
		return
	}

	page := 1
	if rawPage := r.URL.Query().Get("page"); rawPage != "" {
		parsed, err := strconv.Atoi(rawPage)
		if err != nil || parsed < 1 || parsed > 100 {
			writeError(w, http.StatusBadRequest, "INVALID_NEWS_PAGE", "Trang tin phải nằm trong khoảng 1 đến 100.")
			return
		}
		page = parsed
	}

	cacheKey := fmt.Sprintf("%s|%s|%d", category, strings.ToLower(search), page)
	if cached, ok := h.getCached(cacheKey); ok {
		httpserver.WriteJSON(w, http.StatusOK, cached)
		return
	}

	params := url.Values{}
	params.Set("api_token", h.apiKey)
	params.Set("language", "en,vi")
	params.Set("group_similar", "true")
	params.Set("limit", strconv.Itoa(pageLimit))
	params.Set("page", strconv.Itoa(page))
	if category == "stocks" {
		params.Set("entity_types", "equity,index,etf")
	}
	if category == "forex" {
		params.Set("entity_types", "currency")
	}
	if category == "crypto" {
		params.Set("entity_types", "cryptocurrency")
	}

	searchExpression := categorySearch(category)
	if search != "" {
		if searchExpression == "" {
			searchExpression = search
		} else {
			searchExpression = "(" + searchExpression + ") + (" + search + ")"
		}
	}
	if searchExpression != "" {
		params.Set("search", searchExpression)
	}

	ctx, cancel := context.WithTimeout(r.Context(), 8*time.Second)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, providerURL+"?"+params.Encode(), nil)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "NEWS_REQUEST_FAILED", "Không thể tạo yêu cầu tải tin.")
		return
	}

	res, err := h.client.Do(req)
	if err != nil {
		writeError(w, http.StatusBadGateway, "NEWS_PROVIDER_UNAVAILABLE", "Nguồn tin hiện không phản hồi. Hãy thử tải lại sau.")
		return
	}
	defer res.Body.Close()
	if res.StatusCode == http.StatusTooManyRequests {
		writeError(w, http.StatusTooManyRequests, "NEWS_PROVIDER_RATE_LIMITED", "Nguồn tin đã giới hạn yêu cầu. Hãy thử lại sau một lúc.")
		return
	}
	if res.StatusCode == http.StatusUnauthorized || res.StatusCode == http.StatusForbidden {
		writeError(w, http.StatusServiceUnavailable, "NEWS_PROVIDER_AUTH_FAILED", "Khóa Marketaux không hợp lệ hoặc chưa được cấp quyền.")
		return
	}
	if res.StatusCode != http.StatusOK {
		writeError(w, http.StatusBadGateway, "NEWS_PROVIDER_UNAVAILABLE", "Nguồn tin hiện không trả được dữ liệu. Hãy thử tải lại sau.")
		return
	}

	var upstream providerResponse
	if err := json.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(&upstream); err != nil {
		writeError(w, http.StatusBadGateway, "NEWS_PROVIDER_INVALID_RESPONSE", "Nguồn tin trả về dữ liệu không hợp lệ.")
		return
	}

	articles := make([]Article, 0, len(upstream.Data))
	for _, item := range upstream.Data {
		article, ok := normalizeArticle(item, category)
		if ok {
			articles = append(articles, article)
		}
	}

	updatedAt := time.Now().UTC().Format(time.RFC3339)
	limit := upstream.Meta.Limit
	if limit == 0 {
		limit = pageLimit
	}
	response := NewsResponse{
		Articles:  articles,
		Page:      page,
		HasMore:   upstream.Meta.Found > page*limit,
		UpdatedAt: updatedAt,
	}
	h.setCached(cacheKey, response, time.Now())
	httpserver.WriteJSON(w, http.StatusOK, response)
}

func validCategory(category string) bool {
	switch category {
	case "all", "macro", "stocks", "forex", "crypto", "commodities":
		return true
	default:
		return false
	}
}

func categorySearch(category string) string {
	switch category {
	case "macro":
		return `"central bank" | inflation | "interest rates" | GDP`
	case "commodities":
		return `oil | gold | copper | commodities`
	default:
		return ""
	}
}

func normalizeArticle(item providerArticle, category string) (Article, bool) {
	title := strings.TrimSpace(item.Title)
	sourceURL := safeURL(item.URL)
	if item.ID == "" || title == "" || sourceURL == "" {
		return Article{}, false
	}

	summary := strings.TrimSpace(item.Snippet)
	if summary == "" {
		summary = strings.TrimSpace(item.Description)
	}
	entities := make([]NewsEntity, 0, len(item.Entities))
	seenSymbols := make(map[string]struct{}, len(item.Entities))
	for _, entity := range item.Entities {
		symbol := strings.TrimSpace(entity.Symbol)
		if symbol == "" {
			continue
		}
		key := strings.ToUpper(symbol)
		if _, exists := seenSymbols[key]; exists {
			continue
		}
		seenSymbols[key] = struct{}{}
		entities = append(entities, NewsEntity{
			Symbol: key,
			Name:   strings.TrimSpace(entity.Name),
			Type:   strings.ToLower(strings.TrimSpace(entity.Type)),
		})
	}

	return Article{
		ID:          item.ID,
		Title:       title,
		Summary:     summary,
		Source:      strings.TrimSpace(item.Source),
		SourceURL:   sourceURL,
		ImageURL:    safeURL(item.ImageURL),
		Language:    strings.ToLower(strings.TrimSpace(item.Language)),
		PublishedAt: strings.TrimSpace(item.PublishedAt),
		Category:    category,
		Entities:    entities,
	}, true
}

func safeURL(raw string) string {
	parsed, err := url.Parse(strings.TrimSpace(raw))
	if err != nil || parsed.Host == "" || (parsed.Scheme != "https" && parsed.Scheme != "http") {
		return ""
	}
	return parsed.String()
}

func (h *Handler) getCached(key string) (NewsResponse, bool) {
	h.mu.Lock()
	defer h.mu.Unlock()
	entry, ok := h.cache[key]
	if !ok || time.Now().After(entry.expires) {
		delete(h.cache, key)
		return NewsResponse{}, false
	}
	return entry.response, true
}

func (h *Handler) setCached(key string, response NewsResponse, now time.Time) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if len(h.cache) >= 200 {
		h.cache = make(map[string]cacheEntry)
	}
	h.cache[key] = cacheEntry{response: response, expires: now.Add(cacheTTL)}
}

func writeError(w http.ResponseWriter, status int, code, message string) {
	httpserver.WriteJSON(w, status, struct {
		Error struct {
			Code    string `json:"code"`
			Message string `json:"message"`
		} `json:"error"`
	}{Error: struct {
		Code    string `json:"code"`
		Message string `json:"message"`
	}{Code: code, Message: message}})
}
