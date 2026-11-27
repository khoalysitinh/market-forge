import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError, getMarkets, getNews } from '../api/client'
import type { MarketSummary, NewsArticle, NewsCategory, NewsResponse } from '../api/types'

const CATEGORIES: { id: NewsCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'macro', label: 'Kinh tế vĩ mô' },
  { id: 'stocks', label: 'Cổ phiếu' },
  { id: 'forex', label: 'Forex' },
  { id: 'crypto', label: 'Crypto' },
  { id: 'commodities', label: 'Hàng hóa' },
]

function formatPublishedAt(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Thời gian không xác định'
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function getTradeSymbol(entitySymbol: string, entityType: string, markets: MarketSummary[]) {
  if (entityType !== 'cryptocurrency') return undefined
  const normalized = entitySymbol.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const candidates = [normalized]
  for (const quote of ['USDT', 'USDC', 'USD']) {
    if (normalized.endsWith(quote) && normalized.length > quote.length) {
      candidates.push(`${normalized.slice(0, -quote.length)}USDT`)
    }
  }
  if (!normalized.endsWith('USDT') && !normalized.endsWith('USDC') && !normalized.endsWith('USD')) {
    candidates.push(`${normalized}USDT`)
  }
  return candidates.find((candidate) => markets.some((market) => market.symbol === candidate))
}

function ArticleCard({ article, markets }: { article: NewsArticle; markets: MarketSummary[] }) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0D11] transition-colors hover:border-[#007BA7]/50 motion-reduce:transition-none">
      {article.imageUrl && (
        <a href={article.sourceUrl} target="_blank" rel="noreferrer" aria-label={`Mở bài viết: ${article.title}`}>
          <img src={article.imageUrl} alt="" loading="lazy" className="h-44 w-full object-cover opacity-85 transition-opacity group-hover:opacity-100 motion-reduce:transition-none sm:h-52" />
        </a>
      )}
      <div className="p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#DBF2FC]/60">
          <span className="font-semibold uppercase tracking-[0.12em] text-[#35B8D8]">{article.source || 'Nguồn tin'}</span>
          <time className="font-mono tabular-nums" dateTime={article.publishedAt}>{formatPublishedAt(article.publishedAt)}</time>
        </div>
        <h2 className="text-lg font-semibold leading-snug text-[#DBF2FC] sm:text-xl">
          <a href={article.sourceUrl} target="_blank" rel="noreferrer" className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#35B8D8]">
            {article.title}
          </a>
        </h2>
        {article.summary && <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#DBF2FC]/70">{article.summary}</p>}
        {article.entities.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2" aria-label="Tài sản được nhắc đến">
            {article.entities.slice(0, 5).map((entity) => {
              const symbol = getTradeSymbol(entity.symbol, entity.type, markets)
              return symbol ? (
                <a key={`${article.id}-${entity.symbol}`} href={`/trade?symbol=${encodeURIComponent(symbol)}`} className="rounded-full border border-[#007BA7]/35 bg-[#007BA7]/10 px-3 py-1.5 font-mono text-xs font-semibold text-[#78D7F0] hover:bg-[#007BA7]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35B8D8]">
                  {entity.symbol} · Trade
                </a>
              ) : (
                <span key={`${article.id}-${entity.symbol}`} className="rounded-full border border-white/[0.08] px-3 py-1.5 font-mono text-xs text-[#DBF2FC]/65">{entity.symbol}</span>
              )
            })}
          </div>
        )}
        <a href={article.sourceUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex rounded-sm text-sm font-semibold text-[#35B8D8] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#35B8D8]">
          Đọc tại nguồn <span className="ml-2" aria-hidden="true">↗</span>
        </a>
      </div>
    </article>
  )
}

export function NewsPage() {
  const [category, setCategory] = useState<NewsCategory>('all')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [updatedAt, setUpdatedAt] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<{ code: string; message: string } | null>(null)
  const [markets, setMarkets] = useState<MarketSummary[]>([])
  const requestController = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getMarkets(controller.signal).then((result) => setMarkets(result.markets)).catch(() => undefined)
    return () => controller.abort()
  }, [])

  const loadNews = useCallback(async (nextPage: number, append: boolean, refresh: boolean) => {
    requestController.current?.abort()
    const controller = new AbortController()
    requestController.current = controller
    if (append) setLoadingMore(true)
    else if (refresh) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const response: NewsResponse = await getNews(category, search, nextPage, controller.signal)
      if (controller.signal.aborted) return
      setArticles((current) => append
        ? [...current, ...response.articles.filter((article) => !current.some((existing) => existing.id === article.id))]
        : response.articles)
      setPage(response.page)
      setHasMore(response.hasMore)
      setUpdatedAt(response.updatedAt)
    } catch (caught: unknown) {
      if (controller.signal.aborted) return
      const apiError = caught instanceof ApiError ? caught : null
      setError({
        code: apiError?.code ?? 'NEWS_LOAD_FAILED',
        message: apiError?.message ?? 'Không thể kết nối tới dịch vụ tin tức. Hãy thử tải lại.',
      })
    } finally {
      if (requestController.current === controller) {
        setLoading(false)
        setLoadingMore(false)
        setRefreshing(false)
      }
    }
  }, [category, search])

  useEffect(() => {
    setArticles([])
    setPage(1)
    void loadNews(1, false, false)
    return () => requestController.current?.abort()
  }, [loadNews])

  useEffect(() => {
    const timer = window.setInterval(() => void loadNews(1, false, true), 90_000)
    return () => window.clearInterval(timer)
  }, [loadNews])

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearch(searchInput.trim())
  }

  const providerNotConfigured = error?.code === 'NEWS_PROVIDER_NOT_CONFIGURED'

  return (
    <div className="min-h-screen bg-[#050507] px-4 pb-16 pt-24 text-[#DBF2FC] sm:px-6 sm:pt-28 lg:px-8">
      <main className="mx-auto max-w-[1440px]">
        <header className="mb-8 border-b border-white/[0.08] pb-7 sm:mb-10 sm:pb-9">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#35B8D8]">Market Forge · Intelligence</p>
          <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Tin tức thị trường</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#DBF2FC]/65 sm:text-base">Theo dõi tin tài chính toàn cầu và mở nhanh hợp đồng liên quan để xem biểu đồ.</p>
            </div>
            <div className="flex items-center gap-3">
              {updatedAt && <span className="text-xs text-[#DBF2FC]/50">Cập nhật {formatPublishedAt(updatedAt)}</span>}
              <button type="button" onClick={() => void loadNews(1, false, true)} disabled={refreshing} className="rounded-lg border border-white/[0.12] px-4 py-2.5 text-sm font-semibold hover:border-[#35B8D8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35B8D8] disabled:opacity-50 motion-reduce:transition-none">
                {refreshing ? 'Đang tải…' : 'Làm mới'}
              </button>
            </div>
          </div>
        </header>

        <form onSubmit={submitSearch} className="mb-5 flex gap-2 sm:mb-6">
          <label className="sr-only" htmlFor="news-search">Tìm tin tức</label>
          <input id="news-search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Tìm công ty, tài sản hoặc chủ đề…" className="min-w-0 flex-1 rounded-xl border border-white/[0.1] bg-[#0B0D11] px-4 py-3 text-sm text-[#DBF2FC] placeholder:text-[#DBF2FC]/35 focus:border-[#007BA7] focus:outline-2 focus:outline-offset-2 focus:outline-[#007BA7]" />
          <button type="submit" className="rounded-xl bg-[#007BA7] px-5 py-3 text-sm font-bold text-white hover:bg-[#0793C2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35B8D8]">Tìm</button>
        </form>

        <div className="mb-7 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Lọc tin theo danh mục">
          {CATEGORIES.map((item) => (
            <button key={item.id} type="button" aria-pressed={category === item.id} onClick={() => setCategory(item.id)} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35B8D8] ${category === item.id ? 'border-[#007BA7] bg-[#007BA7]/20 text-[#8BE1F6]' : 'border-white/[0.1] text-[#DBF2FC]/65 hover:border-white/25 hover:text-[#DBF2FC]'}`}>
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8">
          <section aria-label="Bản tin tài chính" aria-busy={loading || refreshing} className="min-w-0">
            {loading && <div role="status" className="rounded-2xl border border-white/[0.08] bg-[#0B0D11] p-8 text-sm text-[#DBF2FC]/65">Đang tải tin thị trường…</div>}
            {!loading && error && (
              <div role="alert" className="rounded-2xl border border-[#FF2D95]/25 bg-[#0B0D11] p-6 sm:p-8">
                <h2 className="text-lg font-semibold">{providerNotConfigured ? 'Nguồn tin chưa được cấu hình' : 'Không tải được tin tức'}</h2>
                <p className="mt-2 text-sm leading-6 text-[#DBF2FC]/70">{error.message}</p>
                {providerNotConfigured && <p className="mt-3 text-sm leading-6 text-[#DBF2FC]/60">Thêm <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[#8BE1F6]">MF_MARKETAUX_API_KEY</code> vào file <code className="font-mono">.env</code> ở thư mục gốc, sau đó khởi động lại backend.</p>}
                <button type="button" onClick={() => void loadNews(1, false, true)} className="mt-5 rounded-lg border border-white/[0.15] px-4 py-2 text-sm font-semibold hover:border-[#35B8D8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35B8D8]">Thử lại</button>
              </div>
            )}
            {!loading && !error && articles.length === 0 && (
              <div className="rounded-2xl border border-white/[0.08] bg-[#0B0D11] px-6 py-12 text-center">
                <p className="font-semibold">Chưa tìm thấy bài viết phù hợp</p>
                <p className="mt-2 text-sm text-[#DBF2FC]/55">Thử từ khóa khác hoặc chọn danh mục khác.</p>
              </div>
            )}
            {!error && articles.length > 0 && <div className="space-y-4">{articles.map((article) => <ArticleCard key={article.id} article={article} markets={markets} />)}</div>}
            {!error && hasMore && <div className="mt-6 text-center"><button type="button" disabled={loadingMore} onClick={() => void loadNews(page + 1, true, false)} className="rounded-xl border border-white/[0.12] px-5 py-3 text-sm font-semibold hover:border-[#35B8D8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35B8D8] disabled:opacity-50">{loadingMore ? 'Đang tải…' : 'Tải thêm tin'}</button></div>}
          </section>

          <aside className="space-y-4 lg:sticky lg:top-28">
            <section className="rounded-2xl border border-white/[0.08] bg-[#0B0D11] p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#35B8D8]">Market Forge</p>
              <h2 className="mt-3 text-lg font-semibold">Từ tin tức đến biểu đồ</h2>
              <p className="mt-2 text-sm leading-6 text-[#DBF2FC]/65">Mã tài sản được nhận diện trong bài sẽ dẫn đến hợp đồng đang có trên sàn để bạn tự phân tích.</p>
            </section>
            <section className="rounded-2xl border border-white/[0.08] bg-[#0B0D11] p-5">
              <h2 className="text-sm font-semibold">Đang hỗ trợ giao dịch</h2>
              {markets.length > 0 ? (
                <ul className="mt-3 divide-y divide-white/[0.06]">
                  {markets.slice(0, 8).map((market) => <li key={market.symbol}><a href={`/trade?symbol=${encodeURIComponent(market.symbol)}`} className="flex min-h-11 items-center justify-between gap-2 text-sm hover:text-[#8BE1F6] focus-visible:outline-2 focus-visible:outline-[#35B8D8]"><span>{market.baseAsset}/{market.quoteAsset}</span><span className="font-mono text-xs text-[#DBF2FC]/45">{market.symbol} ↗</span></a></li>)}
                </ul>
              ) : <p className="mt-3 text-sm text-[#DBF2FC]/50">Đang tải danh sách hợp đồng…</p>}
            </section>
            <p className="px-1 text-xs leading-5 text-[#DBF2FC]/40">Tin tức do nguồn bên thứ ba cung cấp. Đây là thông tin tham khảo, không phải khuyến nghị đầu tư.</p>
          </aside>
        </div>
      </main>
    </div>
  )
}
