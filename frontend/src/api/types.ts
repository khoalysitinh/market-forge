export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}

export interface SignupStepResponse { next_step: 'VERIFY_EMAIL' | 'PENDING_PASSWORD' | 'PENDING_PROFILE' }
export interface SignupProfileInput {
  country_code: string; display_name: string; phone: string; birthday: string | null; accept_terms: boolean;
  terms_version: string; privacy_version: string;
}
export interface AuthSessionResponse {
  user: { public_id: string; username: string; display_name: string; created_at: string };
  csrf_token: string; expires_at: string;
}

export interface AccountProfile {
  public_id: string;
  email: string | null;
  email_verified: boolean;
  phone_e164: string | null;
  phone_verified: boolean;
  country_code: string | null;
  birthday: string | null;
  bio: string | null;
}

export interface UpdateAccountBioInput {
  bio: string;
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

export interface LoginInput { identifier: string; password: string; country_code?: string }
export type LoginResponse = AuthSessionResponse | { next_step: 'PENDING_PROFILE' };
export interface SignupStatusResponse extends SignupStepResponse { email: string }
