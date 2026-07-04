import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { placeOrder, previewOrder, type Preview } from '@/lib/order'

const SYMBOLS = ['BTC/KRW', 'ETH/KRW', 'XRP/KRW', 'SOL/KRW', 'DOGE/KRW', 'ADA/KRW']

function krw(n: number): string {
  return `₩${Math.round(n).toLocaleString('ko-KR')}`
}

export default function OrderForm({
  keyId,
  exchange,
  exchangeLabel,
}: {
  keyId: string
  exchange: string
  exchangeLabel: string
}) {
  const queryClient = useQueryClient()
  const [symbol, setSymbol] = useState(SYMBOLS[0])
  const [side, setSide] = useState('buy')
  const [quantity, setQuantity] = useState('')
  const [price, setPrice] = useState('')
  const [preview, setPreview] = useState<Preview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ status: string; detail?: string } | null>(null)

  const input = { exchange, keyId, symbol, side, quantity, price }

  const previewMutation = useMutation({
    mutationFn: () => previewOrder(input),
    onSuccess: (p) => setPreview(p),
    onError: (e) => {
      setError(e.message)
      setPreview(null)
    },
  })

  const placeMutation = useMutation({
    mutationFn: () => placeOrder(input),
    onSuccess: (r) => {
      setPreview(null)
      setResult({ status: r.status, detail: r.detail })
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
    onError: (e) => {
      setPreview(null)
      setError(e.message)
    },
  })

  const pending = previewMutation.isPending || placeMutation.isPending

  function onPreview() {
    setError(null)
    setResult(null)
    previewMutation.mutate()
  }

  function onConfirm() {
    setError(null)
    placeMutation.mutate()
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-ink-faint">거래소: {exchangeLabel} · 지정가 주문</p>

      <div className="grid grid-cols-2 gap-3">
        <select
          className="input"
          value={symbol}
          onChange={(e) => {
            setSymbol(e.target.value)
            setPreview(null)
          }}
        >
          {SYMBOLS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setSide('buy')
              setPreview(null)
            }}
            className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
              side === 'buy'
                ? 'border-up bg-up/10 text-up'
                : 'border-line text-ink-muted hover:border-line-strong'
            }`}
          >
            매수
          </button>
          <button
            type="button"
            onClick={() => {
              setSide('sell')
              setPreview(null)
            }}
            className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
              side === 'sell'
                ? 'border-down bg-down/10 text-down'
                : 'border-line text-ink-muted hover:border-line-strong'
            }`}
          >
            매도
          </button>
        </div>
      </div>

      <input
        className="input"
        type="number"
        step="any"
        placeholder="수량 (코인 개수)"
        value={quantity}
        onChange={(e) => {
          setQuantity(e.target.value)
          setPreview(null)
        }}
      />
      <input
        className="input"
        type="number"
        step="any"
        placeholder="지정가 (KRW)"
        value={price}
        onChange={(e) => {
          setPrice(e.target.value)
          setPreview(null)
        }}
      />

      {error && <p className="text-sm text-down">{error}</p>}

      {result && (
        <div
          className={`rounded-xl border p-3 text-sm ${
            result.status === 'failed' ? 'border-down/40 text-down' : 'border-up/40 text-up'
          }`}
        >
          주문 결과: {result.status}
          {result.detail && <span className="text-ink-muted"> · {result.detail}</span>}
        </div>
      )}

      {!preview ? (
        <button type="button" onClick={onPreview} disabled={pending} className="btn btn-ghost">
          {pending ? '확인 중…' : '미리보기'}
        </button>
      ) : (
        <div className="space-y-3 rounded-xl border border-accent/30 bg-accent/5 p-4">
          <div className="text-sm">
            <p className="font-medium text-accent">주문 확인 — 실제 주문입니다</p>
            <ul className="mt-2 space-y-1 text-ink">
              <li>
                <span className={preview.side === 'buy' ? 'text-up' : 'text-down'}>
                  {preview.side === 'buy' ? '매수' : '매도'}
                </span>{' '}
                {preview.symbol} · <span className="font-mono tabular-nums">{preview.quantity}</span>
              </li>
              <li>지정가 {krw(preview.price)}</li>
              <li className="font-medium">예상 금액 {krw(preview.estimated_value)}</li>
              {preview.current_price != null && (
                <li className="text-ink-faint">현재가 {krw(preview.current_price)}</li>
              )}
            </ul>
            {preview.warning && <p className="mt-2 text-down">{preview.warning}</p>}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onConfirm}
              disabled={pending || !preview.within_limits}
              className="btn btn-primary"
            >
              {pending ? '주문 중…' : '확인하고 주문 실행'}
            </button>
            <button type="button" onClick={() => setPreview(null)} className="btn btn-ghost">
              취소
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
