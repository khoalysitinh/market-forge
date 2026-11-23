import { memo, useEffect, useState } from 'react'
import { ApiError, getOrderBook } from '../api/client'
import type { DepthLevel, OrderBookSnapshot } from '../api/types'

type OrderBookState =
  | { status: 'connecting' }
  | { status: 'error'; code: string }
  | { status: 'snapshot'; book: OrderBookSnapshot }
  | { status: 'live'; book: OrderBookSnapshot }

const visibleLevels = 10
const websocketBase = 'wss://fstream.binance.com/ws'
const depthColumns = 'grid-cols-[minmax(0,1.08fr)_minmax(0,0.78fr)_minmax(0,1.14fr)]'

export function LiveOrderBook({ symbol }: { symbol: string }) {
  const [state, setState] = useState<OrderBookState>({ status: 'connecting' })
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const stream = new WebSocket(
      `${websocketBase}/${symbol.toLowerCase()}@depth20@100ms`,
    )
    let retryTimer: ReturnType<typeof setTimeout> | undefined
    let pollTimer: ReturnType<typeof setInterval> | undefined
    let streamIsLive = false
    let snapshotRequestInFlight = false

    setState({ status: 'connecting' })

    const refreshSnapshot = () => {
      if (snapshotRequestInFlight || streamIsLive || controller.signal.aborted) return
      snapshotRequestInFlight = true

      getOrderBook(symbol, controller.signal)
        .then((book) => {
          if (controller.signal.aborted || streamIsLive) return
          setState({ status: 'snapshot', book })
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted || streamIsLive) return
          const code = error instanceof ApiError ? error.code : 'ORDER_BOOK_LOAD_FAILED'
          setState((current) => current.status === 'snapshot' ? current : { status: 'error', code })
        })
        .finally(() => {
          snapshotRequestInFlight = false
        })
    }

    const startSnapshotPolling = () => {
      if (pollTimer) return
      refreshSnapshot()
      pollTimer = setInterval(refreshSnapshot, 1000)
    }

    startSnapshotPolling()

    stream.onmessage = (event: MessageEvent<string>) => {
      try {
        const update: unknown = JSON.parse(event.data)
        if (!isDepthUpdate(update)) return

        streamIsLive = true
        if (pollTimer) clearInterval(pollTimer)
        pollTimer = undefined
        setState({
          status: 'live',
          book: {
            symbol,
            lastUpdateId: update.lastUpdateId,
            bids: update.bids.flatMap(([price, quantity]) =>
              price && quantity ? [{ price, quantity }] : [],
            ),
            asks: update.asks.flatMap(([price, quantity]) =>
              price && quantity ? [{ price, quantity }] : [],
            ),
          },
        })
      } catch {
        setState({ status: 'error', code: 'INVALID_DEPTH_UPDATE' })
      }
    }

    stream.onerror = () => {
      if (stream.readyState === WebSocket.CLOSED) {
        setState((current) => current.status === 'live' ? { status: 'snapshot', book: current.book } : current)
        startSnapshotPolling()
      }
    }
    stream.onclose = () => {
      streamIsLive = false
      setState((current) => {
        if (current.status === 'live') return { status: 'snapshot', book: current.book }
        if (current.status === 'snapshot' || current.status === 'error') return current
        return { status: 'connecting' }
      })
      startSnapshotPolling()
      retryTimer = setTimeout(() => setRetry((attempt) => attempt + 1), 1500)
    }

    return () => {
      controller.abort()
      if (retryTimer) clearTimeout(retryTimer)
      if (pollTimer) clearInterval(pollTimer)
      stream.onmessage = null
      stream.onerror = null
      stream.onclose = null
      stream.close()
    }
  }, [symbol, retry])

  if (state.status === 'connecting') {
    return <p role='status' className='p-3 text-xs'>Đang kết nối sổ lệnh…</p>
  }

  if (state.status === 'error') {
    return <p role='alert' className='p-3 text-xs'>Không tải được sổ lệnh ({state.code})</p>
  }

  if (state.book.bids.length === 0 || state.book.asks.length === 0) {
    return <p role='status' className='p-3 text-xs'>Sổ lệnh chưa có dữ liệu</p>
  }

  const isLive = state.status === 'live'
  const bids = state.book.bids.slice(0, visibleLevels)
  const bestBid = bids[0]!
  const bestAsk = state.book.asks[0]!
  const spread = Number(bestAsk.price) - Number(bestBid.price)
  const midpoint = (Number(bestAsk.price) + Number(bestBid.price)) / 2
  const spreadPercent = midpoint === 0 ? 0 : (spread / midpoint) * 100
  const askRows = buildDepthRows(state.book.asks.slice(0, visibleLevels)).reverse()
  const bidRows = buildDepthRows(bids)
  const maxAskSize = maximumLevelSize(askRows)
  const maxBidSize = maximumLevelSize(bidRows)
  const visibleAskDepth = askRows[0]?.cumulativeSize ?? 0
  const visibleBidDepth = bidRows.at(-1)?.cumulativeSize ?? 0
  const visibleDepthTotal = visibleAskDepth + visibleBidDepth
  const bidDepthPercent = visibleDepthTotal === 0
    ? 50
    : (visibleBidDepth / visibleDepthTotal) * 100
  const bidDepthBasisPoints = Math.round(bidDepthPercent * 100)
  const bidDepthLabel = (bidDepthBasisPoints / 100).toFixed(2)
  const askDepthLabel = ((10000 - bidDepthBasisPoints) / 100).toFixed(2)
  const baseAsset = state.book.symbol.endsWith('USDT')
    ? state.book.symbol.slice(0, -4)
    : state.book.symbol

  return (
    <div className='flex min-h-0 flex-1 flex-col px-2 pb-2'>
      <div className='flex h-8 shrink-0 items-center justify-between px-1 text-[10px] text-[#DBF2FC]/60'>
        <span>{isLive ? 'Binance Futures · Live' : 'Binance Futures · Snapshot'}</span>
        <span className='font-mono tabular-nums'>{state.book.symbol}</span>
      </div>
      <div className={`grid ${depthColumns} items-center border-b border-white/[0.06] px-1 pb-1.5 text-[10px] font-medium text-[#DBF2FC]/65`}>
        <span className='min-w-0 whitespace-nowrap'>Price (USDT)</span>
        <span className='min-w-0 whitespace-nowrap text-right' title='Độ rộng thanh biểu thị khối lượng tại mức giá này'>Size · bar</span>
        <span className='min-w-0 whitespace-nowrap text-right'>Total ({baseAsset})</span>
      </div>

      <div className='grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto_minmax(0,1fr)]'>
        <div className='flex min-h-0 flex-col justify-end overflow-hidden'>
          {askRows.map((row) => (
            <DepthRow
              key={`ask-${row.level.price}`}
              price={row.level.price}
              size={row.level.quantity}
              total={formatQuantity(row.cumulativeSize)}
              depth={Number(row.level.quantity) / maxAskSize}
              side='ask'
            />
          ))}
        </div>

        <div className='my-1 grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center rounded-md border-y border-white/[0.07] bg-white/[0.025] px-2 py-1'>
          <span className='min-w-0'>
            <span className='block text-[9px] leading-4 text-[#DBF2FC]/55'>Best bid</span>
            <span className='block truncate font-mono text-[14px] font-semibold leading-5 tabular-nums text-[#DBF2FC]'>
              {bestBid.price}
            </span>
          </span>
          <span className='text-right'>
            <span className='block text-[9px] leading-4 text-[#DBF2FC]/55'>Spread</span>
            <span className='font-mono text-[10px] leading-5 tabular-nums text-[#DBF2FC]/85'>
              {spread.toLocaleString('en-US')} ({spreadPercent.toFixed(3)}%)
            </span>
          </span>
          <div className='col-span-2 mt-1'>
            <div className='mb-1 flex items-center justify-between font-mono text-[10px] font-medium tabular-nums'>
              <span className='text-[#22C55E]'>B {bidDepthLabel}%</span>
              <span className='text-[#EF4444]'>{askDepthLabel}% S</span>
            </div>
            <div
              role='img'
              aria-label={`Visible order book depth: bids ${bidDepthLabel} percent, asks ${askDepthLabel} percent`}
              className='flex h-1.5 overflow-hidden rounded-full bg-[#EF4444]'
            >
              <span aria-hidden='true' className='h-full bg-[#22C55E]' style={{ width: `${bidDepthPercent}%` }} />
            </div>
          </div>
        </div>

        <div className='flex min-h-0 flex-col overflow-hidden'>
          {bidRows.map((row) => (
            <DepthRow
              key={`bid-${row.level.price}`}
              price={row.level.price}
              size={row.level.quantity}
              total={formatQuantity(row.cumulativeSize)}
              depth={Number(row.level.quantity) / maxBidSize}
              side='bid'
            />
          ))}
        </div>
      </div>
      <div className='flex shrink-0 items-center justify-between px-1 pt-1 text-[9px] text-[#DBF2FC]/55'>
        <span>{isLive ? '20 mức giá · cập nhật 100 ms' : 'Snapshot · làm mới mỗi giây'}</span>
      </div>
    </div>
  )
}

function isDepthUpdate(
  value: unknown,
): value is { lastUpdateId: number; bids: string[][]; asks: string[][] } {
  if (typeof value !== 'object' || value === null) return false
  if (!('lastUpdateId' in value) || typeof value.lastUpdateId !== 'number') return false
  if (!('bids' in value) || !Array.isArray(value.bids)) return false
  if (!('asks' in value) || !Array.isArray(value.asks)) return false

  return [...value.bids, ...value.asks].every(
    (level) =>
      Array.isArray(level) &&
      typeof level[0] === 'string' &&
      typeof level[1] === 'string',
  )
}

type DepthRowData = {
  level: DepthLevel
  cumulativeSize: number
}

function maximumLevelSize(rows: DepthRowData[]) {
  let maximum = 0

  for (const row of rows) {
    const quantity = Number(row.level.quantity)
    if (Number.isFinite(quantity)) maximum = Math.max(maximum, quantity)
  }

  return maximum || 1
}

function formatQuantity(quantity: number) {
  return quantity.toLocaleString('en-US', { maximumFractionDigits: 5 })
}

function buildDepthRows(levels: DepthLevel[]): DepthRowData[] {
  let cumulativeSize = 0

  return levels.map((level) => {
    cumulativeSize += Number(level.quantity)
    return { level, cumulativeSize }
  })
}

const DepthRow = memo(function DepthRow({
  price,
  size,
  total,
  depth,
  side,
}: {
  price: string
  size: string
  total: string
  depth: number
  side: 'ask' | 'bid'
}) {
  const isBid = side === 'bid'
  const depthPercent = Math.min(1, depth) * 100

  return (
    <div className={`relative grid h-[25px] shrink-0 ${depthColumns} items-center font-mono text-[11px] leading-none tabular-nums`} data-order-book-row='true'>
      <span
        aria-hidden='true'
        className={`pointer-events-none absolute inset-y-0 right-0 ${isBid ? 'bg-[rgba(34,197,94,0.16)]' : 'bg-[rgba(239,68,68,0.16)]'}`}
        style={{ width: `${depthPercent}%` }}
      />
      <span className={`relative z-10 min-w-0 truncate whitespace-nowrap pl-2 ${isBid ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
        {price}
      </span>
      <span className='relative z-10 min-w-0 truncate whitespace-nowrap pr-1 text-right text-[#DBF2FC]'>
        {size}
      </span>
      <span className='relative z-10 min-w-0 truncate whitespace-nowrap pr-2 text-right text-[#DBF2FC]/80'>
        {total}
      </span>
    </div>
  )
})
