import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  deleteSession,
  pauseSession,
  resumeSession,
  stopSession,
  tickSession,
  type TickInfo,
} from '@/lib/autoTrading'

const ACTION_LABELS: Record<string, string> = {
  buy: '매수',
  sell: '매도',
  hold: '대기',
}
const REASON_LABELS: Record<string, string> = {
  signal: '신호 발생',
  stop: '손절',
  take_profit: '익절',
  no_loss_sell_skip: '패닉셀 방지 — 손실 매도 보류',
  in_position: '이미 보유 중',
  no_buy_signal: '매수 신호 없음',
  daily_trade_limit: '일일 거래 한도 도달',
  order_value_out_of_band: '주문금액이 안전 범위 밖',
  no_market_data: '시세 데이터 없음',
  live_missing_key: '라이브 키 없음',
  live_order_failed: '거래소 주문 실패',
}

export default function SessionControls({
  sessionId,
  status,
}: {
  sessionId: string
  status: string
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [tick, setTick] = useState<TickInfo | null>(null)
  const [error, setError] = useState<string | null>(null)

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['auto-session', sessionId] })
    void queryClient.invalidateQueries({ queryKey: ['auto-sessions'] })
  }

  const controlMutation = useMutation({
    mutationFn: (fn: () => Promise<void>) => fn(),
    onError: (e) => setError(e.message),
    onSettled: () => invalidate(),
  })

  const tickMutation = useMutation({
    mutationFn: () => tickSession(sessionId),
    onSuccess: (t) => setTick(t),
    onError: (e) => setError(e.message),
    onSettled: () => invalidate(),
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteSession(sessionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['auto-sessions'] })
      navigate('/trading/auto')
    },
    onError: (e) => setError(e.message),
  })

  const pending = controlMutation.isPending || tickMutation.isPending || deleteMutation.isPending

  function run(fn: () => Promise<void>) {
    setError(null)
    controlMutation.mutate(fn)
  }

  function onDelete() {
    if (!window.confirm('이 세션과 주문 내역을 삭제할까요? 되돌릴 수 없습니다.')) return
    setError(null)
    deleteMutation.mutate()
  }

  function onTick() {
    setError(null)
    setTick(null)
    tickMutation.mutate()
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status === 'active' && (
          <>
            <button className="btn btn-primary px-3.5 py-2 text-sm" disabled={pending} onClick={onTick}>
              {pending ? '실행 중…' : '지금 실행 (수동 틱)'}
            </button>
            <button className="btn btn-ghost px-3.5 py-2 text-sm" disabled={pending} onClick={() => run(() => pauseSession(sessionId))}>
              일시정지
            </button>
            <button className="btn btn-danger px-3.5 py-2 text-sm" disabled={pending} onClick={() => run(() => stopSession(sessionId))}>
              중지 (긴급 정지)
            </button>
          </>
        )}
        {status === 'paused' && (
          <>
            <button className="btn btn-primary px-3.5 py-2 text-sm" disabled={pending} onClick={() => run(() => resumeSession(sessionId))}>
              재개
            </button>
            <button className="btn btn-danger px-3.5 py-2 text-sm" disabled={pending} onClick={() => run(() => stopSession(sessionId))}>
              중지 (긴급 정지)
            </button>
          </>
        )}
        {status === 'stopped' && (
          <>
            <button className="btn btn-primary px-3.5 py-2 text-sm" disabled={pending} onClick={() => run(() => resumeSession(sessionId))}>
              재시작
            </button>
            <button className="btn btn-danger px-3.5 py-2 text-sm" disabled={pending} onClick={onDelete}>
              삭제
            </button>
          </>
        )}
      </div>

      {error && <p className="text-sm text-down">{error}</p>}

      {tick && (
        <div className="rounded-xl border border-line bg-surface-2/60 p-3 text-sm">
          <span
            className={
              tick.action === 'buy' ? 'text-up' : tick.action === 'sell' ? 'text-down' : 'text-ink-muted'
            }
          >
            {ACTION_LABELS[tick.action] ?? tick.action}
          </span>{' '}
          · {REASON_LABELS[tick.reason] ?? tick.reason}
          {tick.price != null && (
            <span className="text-ink-faint"> · 현재가 ₩{Math.round(tick.price).toLocaleString('ko-KR')}</span>
          )}
        </div>
      )}
    </div>
  )
}
