import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { deleteKey, listKeys, verifyKey } from '@/lib/exchange'
import { getMySubscription } from '@/lib/subscription'

import AddKeyForm from './AddKeyForm'
import PageSpinner from './PageSpinner'

const EXCHANGE_LABELS: Record<string, string> = { upbit: '업비트', bithumb: '빗썸' }

const STATUS_STYLES: Record<string, string> = {
  active: 'text-up',
  error: 'text-down',
  revoked: 'text-ink-faint',
}

function formatDate(iso: string | null): string {
  if (!iso) return '미검증'
  return new Date(iso).toLocaleString('ko-KR')
}

function SubscriptionGate({ message }: { message: string }) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <section className="animate-rise card p-10 text-center">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-surface-2 text-2xl ring-1 ring-line">
          🔒
        </div>
        <h1 className="text-lg font-semibold">구독이 필요합니다</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-ink-muted">{message}</p>
        <Link to="/pricing" className="btn btn-primary mt-6 px-6 py-3">
          요금제 보기
        </Link>
      </section>
    </main>
  )
}

export default function KeysPage() {
  const queryClient = useQueryClient()
  const subQuery = useQuery({ queryKey: ['subscription'], queryFn: getMySubscription })
  const subscription = subQuery.data ?? null

  const keysQuery = useQuery({ queryKey: ['exchange-keys'], queryFn: listKeys, enabled: !!subscription })
  const keys = keysQuery.data ?? []

  const invalidateKeys = () => queryClient.invalidateQueries({ queryKey: ['exchange-keys'] })
  const verifyMutation = useMutation({ mutationFn: (id: string) => verifyKey(id), onSettled: invalidateKeys })
  const deleteMutation = useMutation({ mutationFn: (id: string) => deleteKey(id), onSettled: invalidateKeys })

  if (subQuery.isPending) return <PageSpinner />

  if (!subscription) {
    return <SubscriptionGate message="거래소 API 키 등록은 구독자 전용 기능입니다." />
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="animate-rise mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">거래소 API 키</h1>
        <Link to="/trading" className="link text-sm">
          ← 자동 매매
        </Link>
      </header>

      <div className="animate-rise mb-6 rounded-xl border border-accent/25 bg-accent/5 p-4 text-sm" style={{ animationDelay: '40ms' }}>
        <p className="font-medium text-accent">⚠️ IP 허용 목록 등록 필요</p>
        <p className="mt-1 text-ink-muted">
          업비트·빗썸은 API 키 사용 시 <strong className="text-ink">허용 IP 등록</strong>이 필요합니다. 키 발급 시
          거래소 설정에서 이 서비스의 서버 IP를 허용 목록에 추가하세요. 또한 자동매매에는{' '}
          <strong className="text-ink">출금 권한은 제외</strong>하고 조회·주문 권한만 부여하는 것을 권장합니다.
        </p>
      </div>

      <section className="animate-rise card mb-8 p-5" style={{ animationDelay: '80ms' }}>
        <h2 className="section-title mb-4">새 키 등록</h2>
        <AddKeyForm />
      </section>

      <section>
        <h2 className="section-title mb-3">등록된 키</h2>
        {keys.length === 0 ? (
          <p className="text-sm text-ink-faint">등록된 키가 없습니다.</p>
        ) : (
          <ul className="space-y-3">
            {keys.map((key) => (
              <li
                key={key.id}
                className="card card-hover flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="font-medium">
                    {EXCHANGE_LABELS[key.exchange] ?? key.exchange}
                    <span className="ml-2 text-sm text-ink-muted">{key.label}</span>
                  </p>
                  <p className="mt-1 font-mono text-xs text-ink-faint">
                    {key.api_key_preview} ·{' '}
                    <span className={STATUS_STYLES[key.status] ?? ''}>{key.status}</span> · 검증:{' '}
                    {formatDate(key.last_checked_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => verifyMutation.mutate(key.id)}
                    className="btn btn-ghost px-3 py-1.5 text-xs"
                  >
                    검증
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(key.id)}
                    className="btn btn-danger px-3 py-1.5 text-xs"
                  >
                    삭제
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
