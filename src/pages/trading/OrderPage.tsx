import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { listKeys } from '@/lib/exchange'
import { getOrders } from '@/lib/order'
import { getMySubscription } from '@/lib/subscription'

import CancelOrderButton from './CancelOrderButton'
import OrderForm from './OrderForm'
import PageSpinner from './PageSpinner'

const EXCHANGE_LABELS: Record<string, string> = { upbit: '업비트', bithumb: '빗썸' }
const CANCELABLE = new Set(['pending', 'submitted', 'partially_filled'])
const STATUS_STYLES: Record<string, string> = {
  filled: 'text-up',
  submitted: 'text-ink-muted',
  failed: 'text-down',
  canceled: 'text-ink-faint',
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('ko-KR')
}

export default function OrderPage() {
  const queryClient = useQueryClient()
  const subQuery = useQuery({ queryKey: ['subscription'], queryFn: getMySubscription })
  const subscription = subQuery.data ?? null

  const keysQuery = useQuery({ queryKey: ['exchange-keys'], queryFn: listKeys, enabled: !!subscription })
  const primaryKey = (keysQuery.data ?? [])[0] ?? null

  const ordersQuery = useQuery({ queryKey: ['orders'], queryFn: getOrders, enabled: !!subscription })
  const orders = ordersQuery.data ?? []

  if (subQuery.isPending) return <PageSpinner />

  if (!subscription) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16">
        <section className="animate-rise card p-10 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-surface-2 text-2xl ring-1 ring-line">
            🔒
          </div>
          <h1 className="text-lg font-semibold">구독이 필요합니다</h1>
          <Link to="/pricing" className="btn btn-primary mt-6 px-6 py-3">
            요금제 보기
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <header className="animate-rise mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">주문</h1>
        <Link to="/trading" className="link text-sm">
          ← 자동 매매
        </Link>
      </header>

      <div className="animate-rise mb-6 rounded-xl border border-accent/25 bg-accent/5 p-4 text-sm text-ink-muted" style={{ animationDelay: '40ms' }}>
        ⚠️ 여기서 넣는 주문은 <strong className="text-accent">실제 거래소 주문</strong>입니다. 안전을 위해 1회 주문 금액은
        서버에서 소액으로 제한됩니다. 주문 권한이 있는 키가 필요합니다.
      </div>

      <section className="animate-rise card mb-8 p-5" style={{ animationDelay: '80ms' }}>
        {primaryKey ? (
          <OrderForm
            keyId={primaryKey.id}
            exchange={primaryKey.exchange}
            exchangeLabel={EXCHANGE_LABELS[primaryKey.exchange] ?? primaryKey.exchange}
          />
        ) : (
          <p className="text-sm text-ink-muted">
            먼저 거래소 API 키를 등록하세요.{' '}
            <Link to="/trading/keys" className="link-brand">
              키 등록
            </Link>
          </p>
        )}
      </section>

      <section>
        <h2 className="section-title mb-3">최근 주문</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-ink-faint">주문 내역이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {orders.map((o) => (
              <li
                key={o.id}
                className="card flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
              >
                <span>
                  <span className={o.side === 'buy' ? 'font-medium text-up' : 'font-medium text-down'}>
                    {o.side === 'buy' ? '매수' : '매도'}
                  </span>{' '}
                  {o.symbol} · <span className="font-mono tabular-nums">{o.quantity}</span> @{' '}
                  <span className="font-mono tabular-nums">
                    {o.price != null ? `₩${o.price.toLocaleString('ko-KR')}` : '-'}
                  </span>
                </span>
                <span className="flex items-center gap-2 text-xs text-ink-faint">
                  <span className={STATUS_STYLES[o.status] ?? ''}>{o.status}</span> ·{' '}
                  {formatDate(o.created_at)}
                  {CANCELABLE.has(o.status) && (
                    <CancelOrderButton
                      orderId={o.id}
                      onCancelled={() => queryClient.invalidateQueries({ queryKey: ['orders'] })}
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
