import { useEffect, useState } from 'react'
import { ApiError, getRecentTrades } from '../api/client'
import type { RecentTrade } from '../api/types'

type RecentTradesState =
  | { status: 'loading' }
  | { status: 'error'; code: string }
  | { status: 'ready'; trades: RecentTrade[] }

export function RecentTrades({ symbol }: { symbol: string }) {
  const [state, setState] = useState<RecentTradesState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()

    getRecentTrades(symbol, controller.signal)
      .then(({ trades }) => {
        if (controller.signal.aborted) return
        setState({ status: 'ready', trades })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const code = error instanceof ApiError ? error.code : 'TRADES_LOAD_FAILED'
        setState({ status: 'error', code })
      })

    return () => controller.abort()
  }, [symbol])

  if (state.status === 'loading') {
    return <p role='status' className='p-3 text-xs'>Đang tải giao dịch…</p>
  }

  if (state.status === 'error') {
    return <p role='alert' className='p-3 text-xs'>Lỗi tải giao dịch ({state.code})</p>
  }

  if (state.trades.length === 0) {
    return <p role='status' className='p-3 text-xs'>Chưa có giao dịch gần đây</p>
  }

  return (
    <div className='min-h-0 flex-1 overflow-auto px-3 pb-2'>
      <table className='w-full text-left text-[10px]'>
        <caption className='py-2 text-left text-xs text-[#DBF2FC]/70'>
          Recent aggregate trades
        </caption>
        <thead className='text-[#DBF2FC]/70'>
          <tr>
            <th scope='col' className='pr-2 font-medium'>Price</th>
            <th scope='col' className='px-2 text-right font-medium'>Size</th>
            <th scope='col' className='pl-2 text-right font-medium'>Side</th>
          </tr>
        </thead>
        <tbody className='whitespace-nowrap font-mono tabular-nums'>
          {state.trades.map((trade) => (
            <tr key={trade.id}>
              <td className='py-1 pr-2'>{trade.price}</td>
              <td className='px-2 text-right'>{trade.quantity}</td>
              <td className={trade.side === 'buy' ? 'pl-2 text-right text-[#22C55E]' : 'pl-2 text-right text-[#EF4444]'}>
                {trade.side === 'buy' ? 'Buy' : 'Sell'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
