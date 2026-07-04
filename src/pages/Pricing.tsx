import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import {
  getPlans,
  getMySubscription,
  subscribe,
  cancelSubscription,
  resumeSubscription,
  type Plan,
  type Subscription,
} from '@/lib/subscription'

function formatPrice(amount: string, currency: string): string {
  const value = Number(amount)
  if (currency === 'KRW') return `₩${value.toLocaleString('ko-KR')}`
  return `${value.toLocaleString()} ${currency}`
}

const FEATURE_LABELS: Record<string, (v: unknown) => string> = {
  max_strategies: (v) => `전략 ${v}개`,
  backtests_per_day: (v) => `백테스트 ${v}회/일`,
  backtest_max_candles: (v) => `백테스트 최대 ${Number(v).toLocaleString()}봉`,
  auto_trading: () => '자동매매',
  priority_support: () => '우선 지원',
}

function featureLines(features: Record<string, unknown>): string[] {
  return Object.entries(features)
    .filter(([, v]) => v !== false && v != null)
    .map(([k, v]) => (FEATURE_LABELS[k] ? FEATURE_LABELS[k](v) : `${k}: ${v}`))
}

function formatDate(iso: string | null): string {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('ko-KR')
}

export default function Pricing() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const plansQuery = useQuery({ queryKey: ['plans'], queryFn: getPlans })
  const subscriptionQuery = useQuery({
    queryKey: ['subscription', 'me'],
    queryFn: getMySubscription,
    enabled: !!user,
  })

  const subscribeMutation = useMutation({
    mutationFn: subscribe,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['subscription', 'me'] }),
  })
  const cancelMutation = useMutation({
    mutationFn: cancelSubscription,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['subscription', 'me'] }),
  })
  const resumeMutation = useMutation({
    mutationFn: resumeSubscription,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['subscription', 'me'] }),
  })

  const plans = plansQuery.data ?? []
  const subscription = subscriptionQuery.data ?? null
  const isMutating =
    subscribeMutation.isPending || cancelMutation.isPending || resumeMutation.isPending

  function handleSubscribe(planCode: string) {
    if (!user) {
      navigate('/login?next=' + encodeURIComponent('/pricing'))
      return
    }
    subscribeMutation.mutate(planCode)
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <header className="animate-rise mb-10 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">요금제</h1>
        <p className="mt-3 text-sm text-ink-muted">
          자동매매를 시작할 구독 플랜을 선택하세요. 언제든 해지·재개할 수 있습니다.
        </p>
      </header>

      {plansQuery.isLoading ? (
        <p className="text-center text-sm text-ink-faint">로딩 중…</p>
      ) : plans.length === 0 ? (
        <p className="text-center text-sm text-ink-faint">현재 이용 가능한 플랜이 없습니다.</p>
      ) : (
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {plans.map((plan, i) => (
            <div key={plan.id} className="animate-rise" style={{ animationDelay: `${60 + i * 80}ms` }}>
              <PlanCard
                plan={plan}
                subscription={subscription}
                highlight={i === plans.length - 1}
                onSubscribe={handleSubscribe}
                onCancel={() => cancelMutation.mutate()}
                onResume={() => resumeMutation.mutate()}
                isPending={isMutating}
              />
            </div>
          ))}
        </section>
      )}
    </main>
  )
}

function PlanCard({
  plan,
  subscription,
  highlight,
  onSubscribe,
  onCancel,
  onResume,
  isPending,
}: {
  plan: Plan
  subscription: Subscription | null
  highlight: boolean
  onSubscribe: (planCode: string) => void
  onCancel: () => void
  onResume: () => void
  isPending: boolean
}) {
  const isCurrent = subscription?.plan.code === plan.code
  const hasOtherSub = subscription != null && !isCurrent

  return (
    <div
      className={`relative h-full overflow-hidden rounded-2xl border p-6 backdrop-blur-sm transition duration-200 ${
        isCurrent
          ? 'border-brand bg-surface-2/70'
          : 'border-line bg-surface/70 hover:-translate-y-0.5 hover:border-line-strong'
      }`}
    >
      {highlight && !isCurrent && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-70"
          style={{
            background:
              'radial-gradient(20rem 8rem at 80% 0%, color-mix(in oklab, var(--color-brand) 30%, transparent), transparent 70%)',
          }}
        />
      )}
      <div className="relative flex items-center justify-between">
        <h2 className="text-lg font-semibold">{plan.name}</h2>
        {isCurrent ? (
          <span className="badge badge-brand">현재 이용 중</span>
        ) : highlight ? (
          <span className="badge badge-accent">추천</span>
        ) : null}
      </div>

      <p className="relative mt-3 text-3xl font-bold tracking-tight">
        {formatPrice(plan.price_amount, plan.currency)}
        <span className="ml-1 text-sm font-normal text-ink-muted">
          / {plan.billing_interval === 'yearly' ? '년' : '월'}
        </span>
      </p>

      <ul className="relative mt-5 space-y-2 text-sm text-ink">
        {featureLines(plan.features).map((line) => (
          <li key={line} className="flex items-center gap-2.5">
            <span className="grid h-4 w-4 place-items-center rounded-full bg-up/15 text-[10px] text-up">
              ✓
            </span>
            {line}
          </li>
        ))}
      </ul>

      <div className="relative mt-7">
        {isCurrent && subscription ? (
          <CurrentPlanControls
            subscription={subscription}
            onCancel={onCancel}
            onResume={onResume}
            isPending={isPending}
          />
        ) : hasOtherSub ? (
          <button disabled className="btn btn-ghost w-full">
            다른 플랜 이용 중
          </button>
        ) : (
          <button
            type="button"
            disabled={isPending}
            className="btn btn-primary w-full"
            onClick={() => onSubscribe(plan.code)}
          >
            구독하기
          </button>
        )}
      </div>
    </div>
  )
}

function CurrentPlanControls({
  subscription,
  onCancel,
  onResume,
  isPending,
}: {
  subscription: Subscription
  onCancel: () => void
  onResume: () => void
  isPending: boolean
}) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-ink-muted">다음 결제일: {formatDate(subscription.current_period_end)}</p>
      {subscription.cancel_at_period_end ? (
        <>
          <p className="text-xs text-accent">기간 말 해지 예정</p>
          <button
            type="button"
            disabled={isPending}
            className="btn btn-primary w-full"
            onClick={onResume}
          >
            구독 재개
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={isPending}
          className="btn btn-ghost w-full"
          onClick={onCancel}
        >
          구독 해지
        </button>
      )}
    </div>
  )
}
