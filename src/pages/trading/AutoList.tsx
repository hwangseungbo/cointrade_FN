import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'

import { getAutoSessions } from '@/lib/autoTrading'
import { listKeys } from '@/lib/exchange'
import { indicatorLabel, timeframeLabel } from '@/lib/indicators'
import { getStrategies } from '@/lib/strategy'
import { getMySubscription } from '@/lib/subscription'

import AutoSessionForm from './AutoSessionForm'
import PageSpinner from './PageSpinner'

const STATUS_STYLES: Record<string, string> = {
  active: 'text-up',
  paused: 'text-accent',
  stopped: 'text-ink-faint',
}

function krw(n: number): string {
  return `${n >= 0 ? '+' : ''}₩${Math.round(n).toLocaleString('ko-KR')}`
}

export default function AutoList() {
  const subQuery = useQuery({ queryKey: ['subscription'], queryFn: getMySubscription })
  const subscription = subQuery.data ?? null
  const enabled = !!subscription

  const strategiesQuery = useQuery({ queryKey: ['strategies'], queryFn: getStrategies, enabled })
  const keysQuery = useQuery({ queryKey: ['exchange-keys'], queryFn: listKeys, enabled })
  const sessionsQuery = useQuery({ queryKey: ['auto-sessions'], queryFn: getAutoSessions, enabled })
  const strategies = strategiesQuery.data ?? []
  const keys = keysQuery.data ?? []
  const sessions = sessionsQuery.data ?? []

  if (subQuery.isPending) return <PageSpinner />

  if (!subscription) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <section className="animate-rise card p-10 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-surface-2 text-2xl ring-1 ring-line">
            🔒
          </div>
          <h1 className="text-lg font-semibold">구독이 필요합니다</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">자동매매는 구독자 전용 기능입니다.</p>
          <Link to="/pricing" className="btn btn-primary mt-6 px-6 py-3">
            요금제 보기
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="animate-rise mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">자동매매</h1>
        <Link to="/trading" className="link text-sm">
          ← 자동 매매 홈
        </Link>
      </header>

      <div className="animate-rise mb-6 rounded-xl border border-brand/25 bg-brand/5 p-4 text-sm text-ink-muted" style={{ animationDelay: '40ms' }}>
        새 세션은 기본이 <strong className="text-brand">페이퍼(모의)</strong> 모드입니다. 실제 시세로 신호를 평가하되 주문은
        시뮬레이션되므로 돈이 들지 않습니다. 충분히 검증한 뒤에만 라이브로 전환하세요.
      </div>

      <section className="animate-rise card mb-8 p-5" style={{ animationDelay: '80ms' }}>
        <h2 className="section-title mb-4">새 자동매매 세션</h2>
        {strategies.length === 0 ? (
          <p className="text-sm text-ink-muted">
            먼저 전략을 하나 만들어야 합니다.{' '}
            <Link to="/strategies" className="link-brand">
              전략 만들기
            </Link>
          </p>
        ) : (
          <AutoSessionForm
            strategies={strategies.map((s) => ({ id: s.id, name: s.name, config: s.config }))}
            keys={keys.map((k) => ({ id: k.id, exchange: k.exchange, label: k.label }))}
          />
        )}
      </section>

      <section>
        <h2 className="section-title mb-3">내 세션</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-ink-faint">아직 세션이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {sessions.map((s) => (
              <li key={s.id}>
                <Link
                  to={`/trading/auto/${s.id}`}
                  className="card card-hover flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                >
                  <span className="flex items-center gap-2">
                    <span className={`badge ${s.mode === 'live' ? 'badge-down' : 'badge-neutral'}`}>
                      {s.mode === 'live' ? '라이브' : '페이퍼'}
                    </span>
                    <span className="font-medium">{s.symbol}</span>
                    <span className="text-ink-faint">
                      {indicatorLabel((s.params as { indicator?: string }).indicator)} ·{' '}
                      {timeframeLabel((s.params as { timeframe?: string }).timeframe)}
                    </span>
                  </span>
                  <span className="flex items-center gap-3 text-xs">
                    {s.summary && (
                      <span className={`font-mono tabular-nums ${s.summary.realized_pnl_krw >= 0 ? 'text-up' : 'text-down'}`}>
                        {krw(s.summary.realized_pnl_krw)}
                      </span>
                    )}
                    {s.summary?.in_position && <span className="badge badge-brand">보유중</span>}
                    <span className={STATUS_STYLES[s.status] ?? ''}>{s.status}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
