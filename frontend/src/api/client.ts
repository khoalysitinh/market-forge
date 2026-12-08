import type { ApiErrorBody, RequestOptions, MarketTicker, MarketsResponse, OrderBookSnapshot, RecentTradesResponse, NewsCategory, NewsResponse } from "./types";

let csrfToken = "";
export function setCSRFToken(value: string) { csrfToken = value; }

const API_BASE = "/api/v1";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Minimal typed fetch wrapper. Add endpoint functions alongside this helper. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...init } = options;
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(csrfToken && init.method && !["GET", "HEAD", "OPTIONS"].includes(init.method.toUpperCase()) ? { "X-CSRF-Token": csrfToken } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 204) return undefined as T;

  const payload: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const error = payload as ApiErrorBody | undefined;
    throw new ApiError(
      response.status,
      error?.error?.code ?? `HTTP_${response.status}`,
      error?.error?.message ?? response.statusText,
    );
  }

  return payload as T;
}

export function getMarketTicker(symbol: string, signal: AbortSignal) {
  return request<MarketTicker>(`/markets/${encodeURIComponent(symbol)}`, {
    signal,
  })
}

export function getMarkets(signal: AbortSignal) {
  return request<MarketsResponse>('/markets', { signal })
}

export function getRecentTrades(symbol: string, signal: AbortSignal) {
  return request<RecentTradesResponse>(
    `/markets/${encodeURIComponent(symbol)}/trades`,
    { signal },
  )
}

export function getOrderBook(symbol: string, signal: AbortSignal) {
  return request<OrderBookSnapshot>(
    `/markets/${encodeURIComponent(symbol)}/orderbook`,
    { signal },
  )
}

export function getNews(category: NewsCategory, search: string, page: number, signal: AbortSignal) {
  const params = new URLSearchParams({ category, page: String(page) })
  if (search.trim()) params.set('search', search.trim())
  return request<NewsResponse>(`/news?${params.toString()}`, { signal })
}
