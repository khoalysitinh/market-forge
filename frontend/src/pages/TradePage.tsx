// Skills loaded: market-forge-frontend, frontend-design, composition-patterns, react-best-practices, web-design-guidelines
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ApiError, getMarketTicker, getMarkets } from "../api/client";
import type { MarketTicker, MarketSummary } from "../api/types";
import { RecentTrades } from "../components/RecentTrades";
import { LiveOrderBook } from "../components/LiveOrderBook";

type MarketKind = "Crypto" | "Forex" | "Equity";
type Market = {
  symbol: string;
  name: string;
  exchange: string;
  kind: MarketKind;
  category: "Perps" | "Spot" | "Forex";
  tvSymbol: string;
  price: string;
  change: string;
  volume: string;
  tickerSymbol?: string;
};

function toTradeMarket(item: MarketSummary): Market {
  return {
    symbol: `${item.baseAsset}-${item.quoteAsset}`,
    name: `${item.baseAsset} / ${item.quoteAsset}`,
    exchange: "Binance",
    kind: "Crypto",
    category: "Perps",
    tvSymbol: `BINANCE:${item.symbol}.P`,
    tickerSymbol: item.symbol,
    price: "",
    change: "",
    volume: "",
  };
}

const LOGO_BASE = "https://s3-symbol-logo.tradingview.com/";
const LOGOS: Record<string, string> = {
  BTC: "crypto/XTVCBTC.svg",
  ETH: "crypto/XTVCETH.svg",
  SOL: "crypto/XTVCSOL.svg",
  XRP: "crypto/XTVCXRP.svg",
  DOGE: "crypto/XTVCDOGE.svg",
  AVAX: "crypto/XTVCAVAX.svg",
  LINK: "crypto/XTVCLINK.svg",
  HYPE: "crypto/XTVCHYPEH.svg",
  NVDA: "nvidia.svg",
};
const FLAGS: Record<string, string> = {
  EUR: "EU",
  GBP: "GB",
  USD: "US",
  JPY: "JP",
  AUD: "AU",
  CAD: "CA",
  CHF: "CH",
};


type IconName = "settings" | "chevron" | "search" | "candle";

function Icon({
  name,
  className = "size-4",
}: {
  name: IconName;
  className?: string;
}) {
  const paths: Record<IconName, ReactNode> = {
    settings: (
      <>
        <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
        <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.4.8l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6 0l-.4 1.8H8.2l-.3-1.8a8 8 0 0 1-1.4-.8l-1.7.6-1.4-2.4 1.4-1.1a8 8 0 0 1 0-1.7l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.4-.8l.3-1.8H11l.4 1.8a8 8 0 0 1 1.6 0l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.4.8l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 1.7Z" />
      </>
    ),
    chevron: <path d="m7 10 5 5 5-5" />,
    search: (
      <>
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 4 4" />
      </>
    ),
    candle: (
      <>
        <path d="M7 3v18m10-18v18" />
        <rect x="4.5" y="7" width="5" height="7" rx=".6" />
        <rect x="14.5" y="10" width="5" height="6" rx=".6" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

function MarketIcon({
  market,
  className = "size-7",
}: {
  market: Market;
  className?: string;
}) {
  const base = market.symbol.split("-")[0] ?? "BTC";
  const quote = market.symbol.split("-")[1] ?? "USDC";
  const src =
    market.kind === "Forex"
      ? `${LOGO_BASE}country/${FLAGS[base] ?? "US"}.svg`
      : `${LOGO_BASE}${LOGOS[base] ?? `crypto/XTVC${base}.svg`}`;
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [src]);

  return (
    <span
      className={`relative grid shrink-0 place-items-center rounded-full bg-white/[0.08] ${className}`}
      aria-hidden="true"
    >
      {!failed && (
        <img
          src={src}
          alt=""
          className="size-[70%] rounded-full object-contain"
          onError={() => setFailed(true)}
        />
      )}
      {market.kind === "Forex" && (
        <img
          src={`${LOGO_BASE}country/${FLAGS[quote] ?? "US"}.svg`}
          alt=""
          className="absolute -bottom-0.5 -right-1 size-3.5 rounded-full border border-[#0B0D11]"
        />
      )}
    </span>
  );
}

const cardClass =
  "min-w-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0D11]";
const quietButtonClass =
  "inline-flex min-h-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.035] px-3 text-xs font-medium text-[#DBF2FC]/75 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-[#DBF2FC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007BA7] motion-reduce:transition-none";

type MarketSelectionProps = {
  market: Market;
  markets: Market[];
  onSelect: (market: Market) => void;
};

function MarketSelector({ market, markets, onSelect }: MarketSelectionProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return markets.filter((item) => {
      const searchable = `${item.symbol} ${item.name} ${item.tickerSymbol ?? ""}`;
      return searchable.toLowerCase().includes(search);
    });
  }, [markets, query]);

  const selectMarket = (nextMarket: Market) => {
    onSelect(nextMarket);
    setOpen(false);
    setQuery("");
  };

  return (
    <div className="relative z-40 min-w-0">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen((value) => !value);
          requestAnimationFrame(() => input.current?.focus());
        }}
        className="flex min-w-0 items-center gap-2 rounded-lg border border-[#007BA7]/35 bg-[#007BA7]/10 px-2.5 py-1.5 text-left transition-colors hover:bg-[#007BA7]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007BA7] motion-reduce:transition-none"
      >
        <MarketIcon market={market} className="size-6" />
        <span className="truncate text-[15px] font-semibold text-[#DBF2FC]">
          {market.symbol}
        </span>
        <span className="hidden rounded-md border border-white/10 bg-black/20 px-1.5 py-1 font-mono text-[10px] tabular-nums text-[#DBF2FC]/70 sm:inline">
          Perp
        </span>
        <Icon name="chevron" className="size-4 shrink-0 text-[#DBF2FC]/60" />
      </button>

      {open && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-0 cursor-default"
            aria-label="Close market selector"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-label="Choose market"
            className="absolute left-0 top-12 z-10 w-[min(34rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-white/10 bg-[#0B0D11] shadow-2xl shadow-black/60"
          >
            <div className="border-b border-white/10 p-3">
              <label
                htmlFor="trade-market-search"
                className="mb-1.5 block text-[11px] text-[#DBF2FC]/70"
              >
                Search markets
              </label>
              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2.5">
                <Icon name="search" className="size-4 text-[#DBF2FC]/50" />
                <input
                  ref={input}
                  id="trade-market-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setOpen(false);
                    if (event.key === "Enter" && filtered[0])
                      selectMarket(filtered[0]);
                  }}
                  placeholder="Symbol or asset name"
                  className="h-10 min-w-0 flex-1 bg-transparent text-sm text-[#DBF2FC] outline-none placeholder:text-[#DBF2FC]/40"
                  autoFocus
                />
              </div>
            </div>
            <div className="max-h-[55vh] overflow-y-auto">
              {filtered.map((item) => (
                <button
                  key={item.symbol}
                  type="button"
                  onClick={() => selectMarket(item)}
                  className="grid w-full grid-cols-[1fr_auto_auto] items-center gap-3 border-b border-white/[0.06] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#007BA7] motion-reduce:transition-none"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <MarketIcon market={item} className="size-6" />
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-[#DBF2FC]">
                        {item.symbol}
                      </span>
                      <span className="block truncate text-[10px] text-[#DBF2FC]/55">
                        {item.name}
                      </span>
                    </span>
                  </span>
                </button>
              ))}
              {filtered.length === 0 && (
                <p className="px-4 py-8 text-center text-xs text-[#DBF2FC]/60">
                  No matches in this demo list.
                </p>
              )}
            </div>
            <div className="border-t border-white/10 px-3 py-2 text-[10px] text-[#DBF2FC]/55">
              Market rows are illustrative. Full market search is available in
              TradingView’s chart.
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function CommandBar({
  market,
  markets,
  onSelect,
  onNotice,
}: MarketSelectionProps & { onNotice: (message: string) => void }) {
  return (
    <header className="flex min-h-[52px] shrink-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-white/[0.08] bg-[#0B0D11] px-3 py-2 lg:flex-nowrap lg:gap-4 lg:px-4">
      <a
        href="/"
        aria-label="Market Forge home"
        className="flex shrink-0 items-center"
      >
        <img
          src="/images/market-forge-logo-full.png"
          alt="Market Forge"
          className="h-7 w-auto object-contain"
          width="1936"
          height="350"
        />
      </a>
      <MarketSelector market={market} markets={markets} onSelect={onSelect} />

      <div className="flex min-w-0 flex-1 items-center gap-4 overflow-x-auto [scrollbar-width:none] sm:gap-6">
        {market.tickerSymbol ? (
          <TickerStats key={market.tickerSymbol} symbol={market.tickerSymbol} />
        ) : (
          <span role="status">Chưa kết nối nguồn giá cho thị trường này</span>
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <div className="hidden rounded-lg border border-white/10 bg-white/[0.035] px-3 py-1.5 md:block">
          <span className="block text-[9px] text-[#DBF2FC]/55">
            Paper balance
          </span>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#DBF2FC]">
            $10,000.00
          </span>
        </div>
        <button
          type="button"
          aria-label="Trading settings"
          onClick={() => onNotice("Trading settings are not connected yet.")}
          className={`${quietButtonClass} size-9 px-0`}
        >
          <Icon name="settings" />
        </button>
        <button
          type="button"
          onClick={() =>
            onNotice("Practice mode: wallet connection is not enabled.")
          }
          className="min-h-9 rounded-lg bg-[#007BA7] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#078dbb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DBF2FC] motion-reduce:transition-none"
        >
          Connect
        </button>
      </div>
    </header>
  );
}

function QuickStat({
  label,
  value,
  valueClass = "text-[#DBF2FC]",
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="shrink-0">
      <span className="block text-[9px] text-[#DBF2FC]/55">{label}</span>
      <span
        className={`block font-mono text-xs font-semibold tabular-nums ${valueClass}`}
      >
        {value}
      </span>
    </div>
  );
}
type TickerState =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "error"; code: string }
  | { status: "success"; ticker: MarketTicker };

function TickerStats({ symbol }: { symbol: string }) {
  const [state, setState] = useState<TickerState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    getMarketTicker(symbol, controller.signal)
      .then((ticker) => {
        if (controller.signal.aborted) return;

        if (
          !ticker?.lastPrice ||
          !ticker.priceChangePercent ||
          !ticker.volume
        ) {
          setState({ status: "empty" });
          return;
        }

        setState({ status: "success", ticker });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        const code = error instanceof ApiError ? error.code : "NETWORK_ERROR";
        setState({ status: "error", code });
      });

    return () => controller.abort();
  }, [symbol]);

  if (state.status === "loading")
    return <span role="status">Đang tải giá…</span>;
  if (state.status === "empty")
    return <span role="status">Chưa có dữ liệu giá</span>;
  if (state.status === "error")
    return <span role="status">Lỗi tải giá ({state.code})</span>;

  const { lastPrice, priceChangePercent, volume } = state.ticker;

  return (
    <>
      <QuickStat label="Binance Futures price" value={lastPrice} />
      <QuickStat label="24h change" value={`${priceChangePercent}%`} />
      <QuickStat label="24h volume" value={volume} />
    </>
  );
}

function TradingViewChart({ market }: { market: Market }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;

    const darkBg = "#0B0D11";
    const gridColor = "rgba(0, 123, 167, 0.16)";
    const tradeLong = "#22C55E";
    const tradeShort = "#EF4444";
    container.replaceChildren();

    const widget = document.createElement("div");
    widget.className = "tradingview-widget-container__widget h-full w-full";
    const script = document.createElement("script");
    script.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.async = true;
    script.type = "text/javascript";
    script.textContent = JSON.stringify({
      autosize: true,
      symbol: market.tvSymbol,
      interval: "60",
      timezone: "Etc/UTC",
      theme: "dark",
      style: "1",
      locale: "en",
      backgroundColor: darkBg,
      gridColor,
      toolbar_bg: darkBg,
      allow_symbol_change: false,
      disabled_features: ["header_symbol_search"],
      hide_top_toolbar: false,
      hide_side_toolbar: false,
      hide_legend: false,
      hide_volume: false,
      save_image: false,
      calendar: false,
      details: false,
      withdateranges: false,
      studies: ["Volume@tv-basicstudies"],
      overrides: {
        "paneProperties.background": darkBg,
        "paneProperties.vertGridProperties.color": gridColor,
        "paneProperties.horzGridProperties.color": gridColor,
        "mainSeriesProperties.candleStyle.upColor": tradeLong,
        "mainSeriesProperties.candleStyle.borderUpColor": tradeLong,
        "mainSeriesProperties.candleStyle.wickUpColor": tradeLong,
        "mainSeriesProperties.candleStyle.downColor": tradeShort,
        "mainSeriesProperties.candleStyle.borderDownColor": tradeShort,
        "mainSeriesProperties.candleStyle.wickDownColor": tradeShort,
        "mainSeriesProperties.barStyle.upColor": tradeLong,
        "mainSeriesProperties.barStyle.downColor": tradeShort,
      },
    });
    container.append(widget, script);

    return () => container.replaceChildren();
  }, [market.tvSymbol]);

  return (
    <div
      ref={ref}
      className="tradingview-widget-container h-full min-h-0 w-full"
      aria-label={`${market.symbol} TradingView chart`}
    />
  );
}

function ChartPanel({ market }: { market: Market }) {
  const [tab, setTab] = useState<"Chart" | "Funding">("Chart");
  const funding = [
    { label: "Current funding", value: "0.0058%" },
    { label: "Next funding", value: "00:32" },
    { label: "Annualized", value: "6.35%" },
  ];

  return (
    <section
      className={`${cardClass} flex min-h-[360px] min-w-0 flex-col xl:col-start-1 xl:row-start-1`}
      aria-label="Chart workspace"
    >
      <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-3 sm:px-4">
        <div
          role="group"
          aria-label="Chart views"
          className="flex h-12 items-center gap-5"
        >
          {(["Chart", "Funding"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={tab === item}
              onClick={() => setTab(item)}
              className={`relative h-full text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007BA7] motion-reduce:transition-none ${tab === item ? "text-[#DBF2FC]" : "text-[#DBF2FC]/55 hover:text-[#DBF2FC]/80"}`}
            >
              {item}
              {tab === item && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#007BA7]"
                />
              )}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 font-mono text-[9px] text-[#DBF2FC]/55">
            1H
          </span>
          <span className="hidden font-mono text-[9px] text-[#DBF2FC]/45 sm:inline">
            TRADINGVIEW
          </span>
        </div>
      </div>
      {tab === "Chart" ? (
        <div className="relative min-h-[300px] flex-1 bg-[#0B0D11] lg:min-h-0">
          <TradingViewChart key={market.tvSymbol} market={market} />
        </div>
      ) : (
        <div className="grid flex-1 content-start gap-2 p-3 sm:grid-cols-3 lg:grid-cols-1">
          {funding.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-white/[0.07] bg-white/[0.025] p-3"
            >
              <p className="text-[10px] text-[#DBF2FC]/55">{item.label}</p>
              <p className="mt-1 font-mono text-sm tabular-nums text-[#DBF2FC]">
                {item.value}
              </p>
            </div>
          ))}
          <p className="text-[10px] leading-5 text-[#DBF2FC]/50 sm:col-span-3 lg:col-span-1">
            Funding values are illustrative and are not connected to an exchange
            feed.
          </p>
        </div>
      )}
    </section>
  );
}

type BookTab = "Order Book" | "Trades" | "Watchlist";

function OrderBook({ market, markets, onSelect }: MarketSelectionProps) {
  const [tab, setTab] = useState<BookTab>("Order Book");
  const base = Number(market.price.replaceAll(",", ""));
  const decimals = base < 1 ? 5 : base < 100 ? 3 : 2;
  const formatPrice = (value: number) =>
    value.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  const asks = Array.from({ length: 9 }, (_, index) => ({
    price: base * (1 + (9 - index) * 0.00035),
    size: 1.15 + ((index * 7) % 13) * 0.37,
  }));
  const bids = Array.from({ length: 9 }, (_, index) => ({
    price: base * (1 - (index + 1) * 0.00035),
    size: 0.82 + ((index * 5) % 11) * 0.42,
  }));

  return (
    <section
      className={`${cardClass} flex min-h-[360px] min-w-0 flex-col xl:col-start-2 xl:row-start-1`}
      aria-label="Market depth and watchlist"
    >
      <div
        role="group"
        aria-label="Market data views"
        className="grid h-12 shrink-0 grid-cols-3 border-b border-white/[0.07] px-2"
      >
        {(["Order Book", "Trades", "Watchlist"] as const).map((item) => {
          return (
            <button
              key={item}
              type="button"
              aria-pressed={tab === item}
              onClick={() => setTab(item)}
              className={`relative px-1 text-[10px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#007BA7] sm:text-[11px] motion-reduce:transition-none ${tab === item ? "text-[#DBF2FC]" : "text-[#DBF2FC]/50 hover:text-[#DBF2FC]/80"}`}
            >
              {item}
              {tab === item && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#007BA7]"
                />
              )}
            </button>
          );
        })}
      </div>

      {tab === "Watchlist" ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          <p className="px-2 pb-2 pt-1 text-[9px] font-medium text-[#DBF2FC]/50">
            BINANCE FUTURES
          </p>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 px-2 pb-1.5 text-[9px] text-[#DBF2FC]/45">
            <span>Pair</span>
          </div>
          {markets.map((item) => (
            <button
              key={item.symbol}
              type="button"
              aria-current={item.symbol === market.symbol ? "true" : undefined}
              onClick={() => onSelect(item)}
              className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#007BA7] motion-reduce:transition-none ${item.symbol === market.symbol ? "bg-[#007BA7]/10" : ""}`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <MarketIcon market={item} className="size-6" />
                <span className="min-w-0">
                  <span className="block truncate text-[10px] font-semibold text-[#DBF2FC]">
                    {item.symbol}
                  </span>
                  <span className="block truncate text-[9px] text-[#DBF2FC]/45">
                    {item.category}
                  </span>
                </span>
              </span>
              <span className="text-right"></span>
            </button>
          ))}
        </div>
      ) : tab === "Trades" ? (
        market.tickerSymbol ? (
          <RecentTrades key={market.tickerSymbol} symbol={market.tickerSymbol} />
        ) : (
          <p role="status" className="p-3 text-xs">Chưa có nguồn giao dịch</p>
        )
      ) : market.tickerSymbol ? (
        <LiveOrderBook key={market.tickerSymbol} symbol={market.tickerSymbol} />
      ) : !market.price ? (
        <p role="status" className="p-3 text-xs text-[#DBF2FC]/70">
          Chưa kết nối order book
        </p>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex h-10 shrink-0 items-center justify-between px-3">
            <button
              type="button"
              className={`${quietButtonClass} min-h-7 px-2 text-[9px]`}
            >
              0.01 <Icon name="chevron" className="ml-1 size-3" />
            </button>
            <span className="font-mono text-[9px] text-[#DBF2FC]/50">
              {market.symbol.split("-")[1]}
            </span>
          </div>
          <div className="grid h-7 shrink-0 grid-cols-3 items-center px-3 font-mono text-[9px] text-[#DBF2FC]/45">
            <span>Price</span>
            <span className="text-right">Size</span>
            <span className="text-right">Total</span>
          </div>
          <div className="grid min-h-0 flex-1 grid-rows-[1fr_auto_1fr] px-2 pb-2">
            <div className="flex min-h-0 flex-col justify-end overflow-hidden">
              {asks.map((row, index) => (
                <DepthRow
                  key={`ask-${row.price}`}
                  price={formatPrice(row.price)}
                  size={row.size}
                  depth={(row.size / 6) * 100}
                  total={row.size * (index + 1)}
                  side="ask"
                />
              ))}
            </div>
            <div className="flex h-10 shrink-0 items-center justify-between rounded-lg border-y border-white/[0.06] bg-white/[0.025] px-2 font-mono text-[9px] tabular-nums">
              <span className="text-[#DBF2FC]/55">Spread</span>
              <span className="text-[#DBF2FC]">0.01</span>
              <span className="text-[#DBF2FC]/70">0.006%</span>
            </div>
            <div className="flex min-h-0 flex-col overflow-hidden">
              {bids.map((row, index) => (
                <DepthRow
                  key={`bid-${row.price}`}
                  price={formatPrice(row.price)}
                  size={row.size}
                  depth={(row.size / 6) * 100}
                  total={row.size * (index + 1)}
                  side="bid"
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function DepthRow({
  price,
  size,
  depth,
  total,
  side,
}: {
  price: string;
  size: number;
  depth: number;
  total: number;
  side: "ask" | "bid";
}) {
  const isBid = side === "bid";

  return (
    <div className="relative grid min-h-0 flex-1 grid-cols-3 items-center px-1.5 font-mono text-[10px] tabular-nums">
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 right-0 ${isBid ? "bg-[rgba(34,197,94,0.14)]" : "bg-[rgba(239,68,68,0.14)]"}`}
        style={{ width: `${Math.min(100, depth)}%` }}
      />
      <span
        className={`relative z-10 ${isBid ? "text-[#22C55E]" : "text-[#EF4444]"}`}
      >
        {price}
      </span>
      <span className="relative z-10 text-right text-[#DBF2FC]">
        {size.toFixed(3)}
      </span>
      <span className="relative z-10 text-right text-[#DBF2FC]/55">
        {total.toFixed(2)}
      </span>
    </div>
  );
}

function OrderEntry({
  market,
  onConnect,
}: {
  market: Market;
  onConnect: () => void;
}) {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [type, setType] = useState<"Market" | "Limit" | "Pro">("Market");
  const [marginMode, setMarginMode] = useState<"Cross" | "Isolated">("Cross");
  const [leverage, setLeverage] = useState("20x");
  const [accountMode, setAccountMode] = useState<"Unified" | "Standard">(
    "Unified",
  );
  const [percent, setPercent] = useState(0);
  const [reduceOnly, setReduceOnly] = useState(false);
  const [risk, setRisk] = useState(false);
  const isLong = side === "buy";
  const asset = market.symbol.split("-")[0] ?? "BTC";

  return (
    <section
      className={`${cardClass} flex min-h-[390px] min-w-0 flex-col overflow-y-auto p-3 xl:col-start-3 xl:row-start-1`}
      aria-label="Order entry"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold text-[#DBF2FC]">Place order</h2>
        <span className="rounded-md border border-white/[0.08] px-1.5 py-1 font-mono text-[8px] text-[#DBF2FC]/50">
          PAPER
        </span>
      </div>
      <div className="grid shrink-0 grid-cols-3 gap-1.5">
        <button
          type="button"
          aria-label="Toggle margin mode"
          onClick={() =>
            setMarginMode((value) => (value === "Cross" ? "Isolated" : "Cross"))
          }
          className={`${quietButtonClass} min-h-8 px-1.5 text-[10px]`}
        >
          {marginMode}
        </button>
        <button
          type="button"
          aria-label="Toggle leverage"
          onClick={() =>
            setLeverage((value) => (value === "20x" ? "10x" : "20x"))
          }
          className={`${quietButtonClass} min-h-8 px-1.5 font-mono text-[10px] tabular-nums`}
        >
          {leverage}
        </button>
        <button
          type="button"
          aria-label="Toggle account mode"
          onClick={() =>
            setAccountMode((value) =>
              value === "Unified" ? "Standard" : "Unified",
            )
          }
          className={`${quietButtonClass} min-h-8 px-1.5 text-[9px]`}
        >
          {accountMode}
        </button>
      </div>
      <div className="mt-3 grid h-9 shrink-0 grid-cols-3 border-b border-white/[0.08]">
        {(["Market", "Limit", "Pro"] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={type === item}
            onClick={() => setType(item)}
            className={`relative border-b-2 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007BA7] motion-reduce:transition-none ${type === item ? "border-[#007BA7] text-[#DBF2FC]" : "border-transparent text-[#DBF2FC]/50 hover:text-[#DBF2FC]"}`}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="mt-3 grid h-10 shrink-0 grid-cols-2 gap-1 rounded-xl bg-black/25 p-1">
        <button
          type="button"
          aria-pressed={isLong}
          onClick={() => setSide("buy")}
          className={`rounded-lg text-[11px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white motion-reduce:transition-none ${isLong ? "bg-[#22C55E] text-[#06120A]" : "text-[#DBF2FC]/55 hover:text-[#22C55E]"}`}
        >
          Buy / Long
        </button>
        <button
          type="button"
          aria-pressed={!isLong}
          onClick={() => setSide("sell")}
          className={`rounded-lg text-[11px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white motion-reduce:transition-none ${!isLong ? "bg-[#EF4444] text-white" : "text-[#DBF2FC]/55 hover:text-[#EF4444]"}`}
        >
          Sell / Short
        </button>
      </div>

      <div className="mt-4 space-y-3 border-b border-white/[0.07] pb-4 text-[10px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#DBF2FC]/55">Available to trade</span>
          <span className="font-mono tabular-nums text-[#DBF2FC]">
            10,000.00 USDC
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#DBF2FC]/55">Current position</span>
          <span className="font-mono tabular-nums text-[#DBF2FC]">
            0.000 {asset}
          </span>
        </div>
      </div>

      {type === "Limit" && (
        <label className="mt-3 block text-[10px] text-[#DBF2FC]/60">
          Limit price
          <input
            aria-label="Limit price"
            type="number"
            placeholder={market.price}
            className="mt-1 h-9 w-full rounded-lg border border-white/10 bg-white/[0.03] px-2.5 font-mono text-xs tabular-nums text-[#DBF2FC] outline-none placeholder:text-[#DBF2FC]/35 focus:border-[#007BA7] focus-visible:outline-2 focus-visible:outline-[#007BA7]"
          />
        </label>
      )}
      <label className="mt-3 flex h-10 shrink-0 items-center justify-between rounded-lg border border-white/[0.08] bg-white/[0.025] px-2.5 text-[10px] text-[#DBF2FC]/55">
        Size
        <input
          aria-label="Order size percentage"
          type="number"
          min="0"
          max="100"
          value={percent}
          onChange={(event) =>
            setPercent(Math.max(0, Math.min(100, Number(event.target.value))))
          }
          className="w-20 bg-transparent text-right font-mono tabular-nums text-[#DBF2FC] outline-none"
        />
        <span className="text-[#DBF2FC]">%</span>
      </label>
      <div className="mt-2 flex shrink-0 items-center gap-2">
        <input
          aria-label="Adjust order size"
          type="range"
          min="0"
          max="100"
          value={percent}
          onChange={(event) => setPercent(Number(event.target.value))}
          className="h-1 w-full accent-[#007BA7]"
        />
        <span className="w-8 text-right font-mono text-[10px] tabular-nums text-[#DBF2FC]/75">
          {percent}%
        </span>
      </div>
      <div className="mt-3 flex shrink-0 flex-col gap-2 text-[10px] text-[#DBF2FC]/75">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={reduceOnly}
            onChange={(event) => setReduceOnly(event.target.checked)}
            className="size-3.5 accent-[#007BA7]"
          />
          Reduce Only
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={risk}
            onChange={(event) => setRisk(event.target.checked)}
            className="size-3.5 accent-[#007BA7]"
          />
          Take Profit / Stop Loss
        </label>
      </div>
      {risk && (
        <div className="mt-2 grid shrink-0 grid-cols-2 gap-1.5">
          <input
            aria-label="Take profit"
            placeholder="Take profit"
            className="h-9 min-w-0 rounded-lg border border-white/10 bg-white/[0.03] px-2 text-[10px] text-[#DBF2FC] outline-none placeholder:text-[#DBF2FC]/40 focus:border-[#007BA7]"
          />
          <input
            aria-label="Stop loss"
            placeholder="Stop loss"
            className="h-9 min-w-0 rounded-lg border border-white/10 bg-white/[0.03] px-2 text-[10px] text-[#DBF2FC] outline-none placeholder:text-[#DBF2FC]/40 focus:border-[#007BA7]"
          />
        </div>
      )}

      <div className="mt-auto pt-4">
        <button
          type="button"
          onClick={onConnect}
          className={`min-h-11 w-full rounded-lg text-xs font-bold transition-[filter,transform] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DBF2FC] motion-reduce:transition-none ${isLong ? "bg-[#22C55E] text-[#06120A]" : "bg-[#EF4444] text-white"}`}
        >
          {isLong ? `Long ${asset}` : `Short ${asset}`}
        </button>
        <div className="mt-3 space-y-2 border-t border-white/[0.07] pt-3 text-[9px]">
          <MetricLine label="Liquidation price" value="—" />
          <MetricLine label="Order value" value="—" />
          <MetricLine label="Margin required" value="—" />
          <MetricLine
            label="Slippage"
            value="Est: 0% / Max: 8.00%"
            valueClass="text-[#007BA7]"
          />
        </div>
      </div>
    </section>
  );
}

function MetricLine({
  label,
  value,
  valueClass = "text-[#DBF2FC]",
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[#DBF2FC]/50">{label}</span>
      <span className={`font-mono tabular-nums ${valueClass}`}>{value}</span>
    </div>
  );
}

type PortfolioTab = "Positions" | "Open Orders" | "Trade History" | "Balances";

function PortfolioDock() {
  const [tab, setTab] = useState<PortfolioTab>("Positions");
  const tabs: { label: PortfolioTab; count?: string }[] = [
    { label: "Positions", count: "0" },
    { label: "Open Orders", count: "0" },
    { label: "Trade History" },
    { label: "Balances" },
  ];

  return (
    <section
      className={`${cardClass} flex min-h-[190px] min-w-0 shrink-0 flex-col`}
      aria-label="Portfolio"
    >
      <div
        role="group"
        aria-label="Portfolio sections"
        className="flex min-h-11 shrink-0 items-center gap-4 overflow-x-auto border-b border-white/[0.07] px-3 sm:gap-6 sm:px-4"
      >
        {tabs.map((item) => {
          return (
            <button
              key={item.label}
              type="button"
              aria-pressed={tab === item.label}
              onClick={() => setTab(item.label)}
              className={`relative flex h-11 shrink-0 items-center gap-1.5 text-[10px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007BA7] sm:text-[11px] motion-reduce:transition-none ${tab === item.label ? "text-[#DBF2FC]" : "text-[#DBF2FC]/50 hover:text-[#DBF2FC]/80"}`}
            >
              {item.label}
              {item.count !== undefined && (
                <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9px] tabular-nums text-[#DBF2FC]/55">
                  {item.count}
                </span>
              )}
              {tab === item.label && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#007BA7]"
                />
              )}
            </button>
          );
        })}
      </div>
      <div className="grid min-h-[135px] flex-1 place-items-center px-3 py-5 text-center">
        <div>
          <div className="mx-auto mb-2 grid size-8 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.025] text-[#DBF2FC]/40">
            <Icon name="candle" className="size-4" />
          </div>
          <p className="text-[11px] font-medium text-[#DBF2FC]/75">
            {tab === "Positions"
              ? "No open positions"
              : tab === "Open Orders"
                ? "No open orders"
                : tab === "Trade History"
                  ? "No trades yet"
                  : "No balance activity"}
          </p>
          <p className="mt-1 text-[9px] text-[#DBF2FC]/40">
            Your paper trading activity will appear here.
          </p>
        </div>
      </div>
    </section>
  );
}

type CatalogState =
  | { status: "loading" }
  | { status: "error"; code: string }
  | { status: "ready"; markets: Market[] };

export function TradePage() {
  const [selectedSymbol, setSelectSymbol] = useState(() => {
    const symbol = new URLSearchParams(window.location.search).get("symbol");
    return symbol?.trim().toUpperCase() ?? "";
  });
  const [notice, setNotice] = useState("");
  const [catalog, setCatalog] = useState<CatalogState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    getMarkets(controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;

        const markets = response.markets.map(toTradeMarket);
        setCatalog({ status: "ready", markets });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        const code =
          error instanceof ApiError ? error.code : "CATALOG_LOAD_FAILED";
        setCatalog({ status: "error", code });
      });

    return () => controller.abort();
  }, []);

  if (catalog.status === "loading") {
    return (
      <p role="status" className="p-4">
        Đang tải danh sách hợp đồng…
      </p>
    );
  }

  if (catalog.status === "error") {
    return (
      <p role="alert" className="p-4">
        Lỗi tải danh sách ({catalog.code})
      </p>
    );
  }

  const markets = catalog.markets;
  const market =
    markets.find((item) => item.tickerSymbol === selectedSymbol) ??
    markets.find((item) => item.tickerSymbol === "BTCUSDT") ??
    markets[0];

  if (!market) {
    return (
      <p role="status" className="p-4">
        Sàn chưa trả về hợp đồng nào
      </p>
    );
  }

  const selectMarket = (nextMarket: Market) => {
    if (nextMarket.tickerSymbol) {
      setSelectSymbol(nextMarket.tickerSymbol);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden bg-[#050507] p-2 text-[#DBF2FC]">
      <CommandBar
        market={market}
        markets={markets}
        onSelect={selectMarket}
        onNotice={setNotice}
      />
      <main className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-1">
        <div className="grid flex-none grid-cols-1 gap-2 xl:h-[calc(100dvh-5rem)] xl:min-h-[560px] xl:grid-cols-[minmax(0,4fr)_minmax(280px,0.9fr)_minmax(300px,0.95fr)] xl:grid-rows-[minmax(0,1fr)]">
          <ChartPanel market={market} />
          <OrderEntry
            market={market}
            onConnect={() =>
              setNotice("Paper mode: no wallet connected and no order was sent.")
            }
          />
          <OrderBook market={market} markets={markets} onSelect={selectMarket} />
        </div>
        <PortfolioDock />
      </main>
      {notice && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-[80] flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-3 rounded-lg border border-white/10 bg-[#0B0D11] px-3 py-2 text-xs text-[#DBF2FC] shadow-xl"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
            className="text-[#007BA7]"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
