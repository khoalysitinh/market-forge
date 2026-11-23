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
