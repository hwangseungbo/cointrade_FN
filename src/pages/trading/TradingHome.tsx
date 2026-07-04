import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'

import { getBalances, listKeys } from '@/lib/exchange'
import { getMySubscription } from '@/lib/subscription'

import PageSpinner from './PageSpinner'

const EXCHANGE_LABELS: Record<string, string> = { upbit: '업비트', bithumb: '빗썸' }

const FEATURE_LABELS: Record<string, (v: unknown) => string> = {
  max_strategies: (v) => `전략 ${v}개`,
  backtests_per_day: (v) => `백테스트 ${v}회/일`,
  backtest_max_candles: (v) => `백테스트 최대 ${Number(v).toLocaleString()}봉`,
  auto_trading: () => '자동매매 사용 가능',
  priority_support: () => '우선 지원',
}

function fmt(n: number): string {
  return n.toLocaleString(undefined, { maximumFractionDigits: 8 })
}

const NAV = [
  { href: '/trading/auto', title: '자동매매', desc: '전략으로 자동 매매 (페이퍼/라이브)', icon: '🤖' },
  { href: '/trading/keys', title: '거래소 API 키', desc: '업비트·빗썸 키 등록·검증', icon: '🔑' },
  { href: '/trading/order', title: '주문하기', desc: '지정가 매수/매도 (미리보기 후 확인)', icon: '🧾' },
]

export default function TradingHome() {
  const subQuery = useQuery({ queryKey: ['subscription'], queryFn: getMySubscription })
  const subscription = subQuery.data ?? null

  const keysQuery = useQuery({ queryKey: ['exchange-keys'], queryFn: listKeys, enabled: !!subscription })
  const keys = keysQuery.data ?? []
  const primaryKey = keys[0] ?? null

  const balancesQuery = useQuery({
    queryKey: ['balances', primaryKey?.id],
    queryFn: () => getBalances(primaryKey!.id),
    enabled: !!primaryKey,
  })
  const balances = balancesQuery.data ?? null

  if (subQuery.isPending) return <PageSpinner />

  if (!subscription) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <section className="animate-rise card p-10 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-surface-2 text-2xl ring-1 ring-line">
            🔒
          </div>
          <h1 className="text-lg font-semibold">구독이 필요합니다</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
            자동 매매는 구독자 전용 기능입니다. 플랜을 구독하면 바로 이용할 수 있습니다.
          </p>
          <Link to="/pricing" className="btn btn-primary mt-6 px-6 py-3">
            요금제 보기
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="animate-rise mb-8">
        <h1 className="text-2xl font-bold tracking-tight">자동 매매</h1>
        <p className="mt-1 text-sm text-ink-muted">전략을 연결해 자동으로 매매하고, 잔고를 관리하세요.</p>
      </header>

      <section className="animate-rise card mb-5 p-5" style={{ animationDelay: '40ms' }}>
        <p className="section-title">현재 플랜</p>
        <p className="mt-1 text-lg font-semibold">{subscription.plan.name}</p>
        <ul className="mt-3 grid grid-cols-1 gap-1.5 text-sm text-ink sm:grid-cols-2">
          {Object.entries(subscription.plan.features)
            .filter(([, v]) => v !== false && v != null)
            .map(([k, v]) => (
              <li key={k} className="flex items-center gap-2">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-up/15 text-[10px] text-up">✓</span>
                {FEATURE_LABELS[k] ? FEATURE_LABELS[k](v) : `${k}: ${v}`}
              </li>
            ))}
        </ul>
      </section>

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {NAV.map((n, i) => (
          <Link
            key={n.href}
            to={n.href}
            className="animate-rise card card-hover p-5"
            style={{ animationDelay: `${80 + i * 50}ms` }}
          >
            <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-surface-2 text-lg ring-1 ring-line">
              {n.icon}
            </div>
            <p className="font-semibold">{n.title}</p>
            <p className="mt-1 text-sm text-ink-muted">{n.desc}</p>
          </Link>
        ))}
      </div>

      <section className="animate-rise card p-5" style={{ animationDelay: '220ms' }}>
        <h2 className="section-title mb-3">
          잔고
          {primaryKey && (
            <span className="ml-2 text-ink-faint">
              · {EXCHANGE_LABELS[primaryKey.exchange] ?? primaryKey.exchange} ({primaryKey.label})
            </span>
          )}
        </h2>

        {!primaryKey ? (
          <p className="text-sm text-ink-muted">
            거래소 API 키를 등록하면 잔고가 표시됩니다.{' '}
            <Link to="/trading/keys" className="link-brand">
              키 등록하기
            </Link>
          </p>
        ) : !balances || !balances.ok ? (
          <div className="text-sm">
            <p className="text-down">잔고를 불러오지 못했습니다.</p>
            {balances?.detail && (
              <p className="mt-1 break-all font-mono text-xs text-ink-faint">{balances.detail}</p>
            )}
            <p className="mt-2 text-ink-muted">
              키 상태와 거래소의 IP 허용 목록을 확인하세요.{' '}
              <Link to="/trading/keys" className="link-brand">
                키 관리
              </Link>
            </p>
          </div>
        ) : balances.balances.length === 0 ? (
          <p className="text-sm text-ink-muted">보유 중인 자산이 없습니다.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-ink-faint">
                <th className="py-2 font-medium">자산</th>
                <th className="py-2 text-right font-medium">사용 가능</th>
                <th className="py-2 text-right font-medium">총 보유</th>
              </tr>
            </thead>
            <tbody>
              {balances.balances.map((b) => (
                <tr key={b.currency} className="border-b border-line/50 transition-colors hover:bg-surface-2/50">
                  <td className="py-2.5 font-medium">{b.currency}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-ink-muted">{fmt(b.free)}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums">{fmt(b.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  )
}
