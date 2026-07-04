import { useEffect, useRef, useState } from 'react'
import type { MarketTickers } from '@/lib/market'
import { getTickers } from '@/lib/market'

function fmtKRW(n: number): string {
  return `₩${Math.round(n).toLocaleString('ko-KR')}`
}

/** Real-time ticker board. Polls the API every `intervalMs`, skips polling while
 *  the tab is hidden, and keeps the last good data on a failed fetch (no flicker). */
export default function LiveTickers({
  exchange = 'upbit',
  intervalMs = 5000,
}: {
  exchange?: string
  intervalMs?: number
}) {
  const [data, setData] = useState<MarketTickers | null>(null)
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  const aliveRef = useRef(true)

  useEffect(() => {
    aliveRef.current = true

    async function load() {
      if (typeof document !== 'undefined' && document.hidden) return
      try {
        const json = await getTickers(exchange)
        if (aliveRef.current && json.ok && json.tickers.length > 0) {
          setData(json)
          setUpdatedAt(Date.now())
        }
      } catch {
        /* network hiccup — keep the last good snapshot */
      }
    }

    void load()
    const id = setInterval(load, intervalMs)
    return () => {
      aliveRef.current = false
      clearInterval(id)
    }
  }, [exchange, intervalMs])

  const tickers = data?.tickers ?? []

  return (
    <section className="animate-rise card mt-4 p-5" style={{ animationDelay: '120ms' }}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="section-title flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" />
          실시간 시세 · 업비트
        </h2>
        <span className="flex items-center gap-1.5 text-xs text-ink-faint">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-up opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-up" />
          </span>
          실시간{updatedAt != null && ` · ${new Date(updatedAt).toLocaleTimeString('ko-KR')} 기준`}
        </span>
      </div>
      {tickers.length === 0 ? (
        <p className="text-sm text-ink-faint">시세를 불러오지 못했습니다.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-ink-faint">
              <th className="py-2 font-medium">코인</th>
              <th className="py-2 text-right font-medium">현재가</th>
              <th className="py-2 text-right font-medium">변동률</th>
            </tr>
          </thead>
          <tbody>
            {tickers.map((t) => {
              const up = (t.change_pct ?? 0) >= 0
              return (
                <tr key={t.symbol} className="border-b border-line/50 transition-colors hover:bg-surface-2/50">
                  <td className="py-2.5 font-medium">{t.base}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums">{fmtKRW(t.last)}</td>
                  <td
                    className={`py-2.5 text-right font-mono tabular-nums ${
                      t.change_pct == null ? 'text-ink-faint' : up ? 'text-up' : 'text-down'
                    }`}
                  >
                    {t.change_pct == null ? '-' : `${up ? '▲' : '▼'} ${Math.abs(t.change_pct).toFixed(2)}%`}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </section>
  )
}
