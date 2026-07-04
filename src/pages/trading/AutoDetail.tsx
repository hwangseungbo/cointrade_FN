import { Link, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { getSession } from '@/lib/autoTrading'
import { formatIndicatorParams, indicatorLabel, timeframeLabel } from '@/lib/indicators'

import CancelOrderButton from './CancelOrderButton'
import EditSessionForm from './EditSessionForm'
import PageSpinner from './PageSpinner'
import SessionControls from './SessionControls'

const CANCELABLE = new Set(['pending', 'submitted', 'partially_filled'])
const STATUS_STYLES: Record<string, string> = {
  active: 'text-up',
  paused: 'text-accent',
  stopped: 'text-ink-faint',
}
const ORDER_STATUS_STYLES: Record<string, string> = {
  filled: 'text-up',
  submitted: 'text-ink-muted',
  failed: 'text-down',
  canceled: 'text-ink-faint',
}

function krw(n: number): string {
  return `${n >= 0 ? '+' : ''}₩${Math.round(n).toLocaleString('ko-KR')}`
}
function fmtDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleString('ko-KR') : '-'
}
function num(v: unknown): string {
  return v == null ? '-' : String(v)
}

export default function AutoDetail() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const sessionQuery = useQuery({
    queryKey: ['auto-session', id],
    queryFn: () => getSession(id),
    enabled: !!id,
  })

  if (sessionQuery.isPending) return <PageSpinner />

  const session = sessionQuery.data
  if (!session) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <section className="animate-rise card p-10 text-center">
          <h1 className="text-lg font-semibold">세션을 찾을 수 없습니다.</h1>
          <Link to="/trading/auto" className="btn btn-primary mt-6 px-6 py-3">
            목록으로
          </Link>
        </section>
      </main>
    )
  }

  const p = session.params as Record<string, unknown>
  const stop = (session.stop_loss_config as { stop_loss_pct?: number } | null)?.stop_loss_pct
  const pnl = session.summary?.realized_pnl_krw ?? 0

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="animate-rise mb-6 flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          {session.symbol}
          <span className={`badge ${session.mode === 'live' ? 'badge-down' : 'badge-neutral'}`}>
            {session.mode === 'live' ? '라이브' : '페이퍼'}
          </span>
        </h1>
        <Link to="/trading/auto" className="link text-sm">
          ← 목록
        </Link>
      </header>

      <section className="animate-rise card mb-5 grid grid-cols-2 gap-3 p-5 sm:grid-cols-4" style={{ animationDelay: '40ms' }}>
        <Stat label="상태" value={session.status} className={STATUS_STYLES[session.status]} />
        <Stat label="실현손익" value={session.summary ? krw(pnl) : '-'} className={pnl >= 0 ? 'text-up' : 'text-down'} />
        <Stat label="거래 횟수" value={num(session.summary?.trade_count)} />
        <Stat
          label="포지션"
          value={session.summary?.in_position ? '보유중' : '없음'}
          className={session.summary?.in_position ? 'text-brand' : ''}
        />
      </section>

      <section className="animate-rise card mb-5 p-5" style={{ animationDelay: '80ms' }}>
        <h2 className="section-title mb-3">제어</h2>
        <SessionControls sessionId={session.id} status={session.status} />
        <p className="mt-3 text-xs text-ink-faint">
          마지막 실행: {fmtDate(session.last_ran_at)}
          {session.status === 'active' && ' · 백그라운드 스케줄러가 주기적으로 자동 평가합니다.'}
        </p>
      </section>

      <section className="animate-rise card mb-5 p-5 text-sm" style={{ animationDelay: '120ms' }}>
        <h2 className="section-title mb-3">설정</h2>
        <div className="mb-4">
          <p className="text-xs text-ink-faint">지표</p>
          <p className="mt-0.5">
            <span className="font-semibold text-ink">{indicatorLabel(p.indicator)}</span>
            <span className="ml-2 text-ink-muted">{formatIndicatorParams(p.indicator, p.indicator_params)}</span>
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
          <Row label="봉" value={timeframeLabel(p.timeframe)} />
          <Row label="1회 주문금액" value={`₩${Number(p.order_value_krw ?? 0).toLocaleString('ko-KR')}`} />
          <Row label="일일 최대 거래" value={`${num(p.max_trades_per_day)}회`} />
          <Row label="손절" value={stop != null ? `${(stop * 100).toFixed(2)}%` : '없음'} />
          <Row
            label="익절"
            value={p.take_profit_pct != null ? `${(Number(p.take_profit_pct) * 100).toFixed(2)}%` : '없음'}
          />
        </dl>
        <div className="mt-4 border-t border-line/60 pt-4">
          {session.status === 'paused' ? (
            <EditSessionForm
              sessionId={session.id}
              params={session.params}
              stopLossPct={stop ?? null}
            />
          ) : (
            <p className="text-xs text-ink-faint">
              설정을 변경하려면 먼저 <span className="text-ink-muted">일시정지</span>하세요.
              {session.status === 'stopped' && ' 정지된 세션은 재시작 → 일시정지 후 편집할 수 있어요.'}
            </p>
          )}
        </div>
      </section>

      <section>
        <h2 className="section-title mb-3">주문 내역</h2>
        {!session.orders || session.orders.length === 0 ? (
          <p className="text-sm text-ink-faint">아직 주문이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {session.orders.map((o) => (
              <li
                key={o.id}
                className="card flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
              >
                <span>
                  <span className={o.side === 'buy' ? 'font-medium text-up' : 'font-medium text-down'}>
                    {o.side === 'buy' ? '매수' : '매도'}
                  </span>{' '}
                  <span className="font-mono tabular-nums">{o.quantity}</span> @{' '}
                  <span className="font-mono tabular-nums">
                    {o.price != null ? `₩${Math.round(o.price).toLocaleString('ko-KR')}` : '-'}
                  </span>
                </span>
                <span className="flex items-center gap-2 text-xs text-ink-faint">
                  <span className={ORDER_STATUS_STYLES[o.status] ?? ''}>{o.status}</span> ·{' '}
                  {fmtDate(o.created_at)}
                  {CANCELABLE.has(o.status) && (
                    <CancelOrderButton
                      orderId={o.id}
                      onCancelled={() => queryClient.invalidateQueries({ queryKey: ['auto-session', id] })}
                    />
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div>
      <p className="text-xs text-ink-faint">{label}</p>
      <p className={`stat-value mt-1 ${className ?? ''}`}>{value}</p>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-faint">{label}</dt>
      <dd className="mt-0.5 font-mono text-ink">{value}</dd>
    </div>
  )
}
