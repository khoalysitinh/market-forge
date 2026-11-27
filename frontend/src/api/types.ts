export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

export interface MarketTicker {
  symbol: string
  lastPrice: string
  priceChangePercent: string
  volume: string
}

export interface MarketSummary {
  symbol: string
  baseAsset: string
  quoteAsset: string
}

export interface MarketsResponse {
  markets: MarketSummary[]
}

export interface RecentTrade {
  id: string
  price: string
  quantity: string
  time: number
  side: 'buy' | 'sell'
}

export interface RecentTradesResponse {
  trades: RecentTrade[]
}

export interface DepthLevel {
  price: string
  quantity: string
}

export interface OrderBookSnapshot {
  symbol: string
  lastUpdateId: number
  bids: DepthLevel[]
  asks: DepthLevel[]
}

export type NewsCategory = 'all' | 'macro' | 'stocks' | 'forex' | 'crypto' | 'commodities'

export interface NewsEntity {
  symbol: string
  name: string
  type: string
}

export interface NewsArticle {
  id: string
  title: string
  summary: string
  source: string
  sourceUrl: string
  imageUrl?: string
  language?: string
  publishedAt: string
  category: string
  entities: NewsEntity[]
}

export interface NewsResponse {
  articles: NewsArticle[]
  page: number
  hasMore: boolean
  updatedAt: string
}
