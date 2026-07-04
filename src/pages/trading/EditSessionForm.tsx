import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { updateSession, type UpdateAutoInput } from '@/lib/autoTrading'
import { timeframeLabel } from '@/lib/indicators'

const TIMEFRAMES = ['5m', '15m', '1h', '4h', '1d', '1w']

type Params = Record<string, unknown>

/** Current value as a string, falling back to `d` when absent/NaN. */
function s(v: unknown, d: number): string {
  return v == null || Number.isNaN(Number(v)) ? String(d) : String(v)
}

/** Edit a paused session's tunable config. Identity (전략/거래소/종목/모드) is fixed. */
export default function EditSessionForm({
  sessionId,
  params,
  stopLossPct,
}: {
  sessionId: string
  params: Params
  stopLossPct: number | null
}) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const ip = (params.indicator_params ?? {}) as Record<string, number>

  const [indicator, setIndicator] = useState(String(params.indicator ?? 'sma_cross'))
  const [timeframe, setTimeframe] = useState(String(params.timeframe ?? '1h'))
  // RSI
  const [period, setPeriod] = useState(s(ip.period, 14))
  const [buyBelow, setBuyBelow] = useState(s(ip.buy_below, 30))
  const [sellAbove, setSellAbove] = useState(s(ip.sell_above, 70))
  // SMA cross
  const [fast, setFast] = useState(s(ip.fast, 10))
  const [slow, setSlow] = useState(s(ip.slow, 30))
  // EMA cross
  const [emaFast, setEmaFast] = useState(s(ip.fast, 12))
  const [emaSlow, setEmaSlow] = useState(s(ip.slow, 26))
  // Bollinger
  const [bbPeriod, setBbPeriod] = useState(s(ip.period, 20))
  const [bbMult, setBbMult] = useState(s(ip.mult, 2))
  // MACD
  const [macdFast, setMacdFast] = useState(s(ip.fast, 12))
  const [macdSlow, setMacdSlow] = useState(s(ip.slow, 26))
  const [macdSignal, setMacdSignal] = useState(s(ip.signal, 9))
  // Stochastic
  const [stochK, setStochK] = useState(s(ip.k, 14))
  const [stochD, setStochD] = useState(s(ip.d, 3))
  const [stochBuy, setStochBuy] = useState(s(ip.buy_below, 20))
  const [stochSell, setStochSell] = useState(s(ip.sell_above, 80))
  // order / risk
  const [orderValue, setOrderValue] = useState(s(params.order_value_krw, 10000))
  const [maxTrades, setMaxTrades] = useState(s(params.max_trades_per_day, 3))
  const [stopPct, setStopPct] = useState(stopLossPct != null ? String(stopLossPct * 100) : '')
  const [tpPct, setTpPct] = useState(
    params.take_profit_pct != null ? String(Number(params.take_profit_pct) * 100) : '',
  )
  const [feePct, setFeePct] = useState(
    params.fee_rate != null ? String(Number(params.fee_rate) * 100) : '0.05',
  )
  const [slipPct, setSlipPct] = useState(
    params.slippage_rate != null ? String(Number(params.slippage_rate) * 100) : '0.05',
  )
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const mutation = useMutation({
    mutationFn: (input: UpdateAutoInput) => updateSession(sessionId, input),
    onSuccess: () => {
      setSaved(true)
      void queryClient.invalidateQueries({ queryKey: ['auto-session', sessionId] })
      void queryClient.invalidateQueries({ queryKey: ['auto-sessions'] })
    },
    onError: (e) => setError(e.message),
  })
  const pending = mutation.isPending

  function buildParams(): Record<string, number> {
    if (indicator === 'rsi')
      return { period: Number(period), buy_below: Number(buyBelow), sell_above: Number(sellAbove) }
    if (indicator === 'sma_cross') return { fast: Number(fast), slow: Number(slow) }
    if (indicator === 'ema_cross') return { fast: Number(emaFast), slow: Number(emaSlow) }
    if (indicator === 'bollinger') return { period: Number(bbPeriod), mult: Number(bbMult) }
    if (indicator === 'stochastic')
      return { k: Number(stochK), d: Number(stochD), buy_below: Number(stochBuy), sell_above: Number(stochSell) }
    return { fast: Number(macdFast), slow: Number(macdSlow), signal: Number(macdSignal) }
  }

  function onSave() {
    setError(null)
    setSaved(false)
    mutation.mutate({
      timeframe,
      indicator,
      indicator_params: buildParams(),
      order_value_krw: Number(orderValue),
      max_trades_per_day: Number(maxTrades),
      stop_loss_pct: stopPct.trim() === '' ? null : Number(stopPct) / 100,
      take_profit_pct: tpPct.trim() === '' ? null : Number(tpPct) / 100,
      fee_rate: Number(feePct) / 100,
      slippage_rate: Number(slipPct) / 100,
    })
  }

  if (!open) {
    return (
      <button type="button" className="btn btn-ghost px-3.5 py-2 text-sm" onClick={() => setOpen(true)}>
        ⚙ 설정 변경
      </button>
    )
  }

  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface-2/30 p-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="label">
          지표
          <select className="input mt-1" value={indicator} onChange={(e) => setIndicator(e.target.value)}>
            <option value="sma_cross">이동평균 교차</option>
            <option value="ema_cross">EMA 교차</option>
            <option value="rsi">RSI</option>
            <option value="bollinger">볼린저밴드</option>
            <option value="macd">MACD</option>
            <option value="stochastic">스토캐스틱</option>
          </select>
        </label>
        <label className="label">
          봉
          <select className="input mt-1" value={timeframe} onChange={(e) => setTimeframe(e.target.value)}>
            {TIMEFRAMES.map((t) => (
              <option key={t} value={t}>
                {timeframeLabel(t)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {indicator === 'rsi' && (
        <div className="grid grid-cols-3 gap-3">
          <Field label="기간" value={period} onChange={setPeriod} />
          <Field label="매수(이하)" value={buyBelow} onChange={setBuyBelow} />
          <Field label="매도(이상)" value={sellAbove} onChange={setSellAbove} />
        </div>
      )}
      {indicator === 'sma_cross' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="단기 이동평균" value={fast} onChange={setFast} />
          <Field label="장기 이동평균" value={slow} onChange={setSlow} />
        </div>
      )}
      {indicator === 'ema_cross' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="단기 EMA" value={emaFast} onChange={setEmaFast} />
          <Field label="장기 EMA" value={emaSlow} onChange={setEmaSlow} />
        </div>
      )}
      {indicator === 'bollinger' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="기간" value={bbPeriod} onChange={setBbPeriod} />
          <Field label="표준편차 배수" value={bbMult} onChange={setBbMult} step="any" />
        </div>
      )}
      {indicator === 'macd' && (
        <div className="grid grid-cols-3 gap-3">
          <Field label="단기 EMA" value={macdFast} onChange={setMacdFast} />
          <Field label="장기 EMA" value={macdSlow} onChange={setMacdSlow} />
          <Field label="시그널" value={macdSignal} onChange={setMacdSignal} />
        </div>
      )}
      {indicator === 'stochastic' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="%K 기간" value={stochK} onChange={setStochK} />
          <Field label="%D 기간" value={stochD} onChange={setStochD} />
          <Field label="매수(이하)" value={stochBuy} onChange={setStochBuy} />
          <Field label="매도(이상)" value={stochSell} onChange={setStochSell} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="1회 주문금액 (KRW)" value={orderValue} onChange={setOrderValue} />
        <Field label="일일 최대 거래" value={maxTrades} onChange={setMaxTrades} />
        <Field label="손절 % (빈칸=없음)" value={stopPct} onChange={setStopPct} step="any" />
        <Field label="익절 % (빈칸=없음)" value={tpPct} onChange={setTpPct} step="any" />
        <Field label="수수료 %" value={feePct} onChange={setFeePct} step="any" />
        <Field label="슬리피지 %" value={slipPct} onChange={setSlipPct} step="any" />
      </div>

      <p className="text-xs text-ink-faint">
        전략·거래소·종목·모드는 바꿀 수 없습니다. 저장한 설정은 <span className="text-ink-muted">재개 후 다음 평가</span>부터 적용됩니다.
      </p>

      {error && <p className="text-sm text-down">{error}</p>}
      {saved && !error && <p className="text-sm text-up">저장되었습니다. 재개하면 새 설정으로 실행됩니다.</p>}

      <div className="flex gap-2">
        <button type="button" onClick={onSave} disabled={pending} className="btn btn-primary px-4 py-2 text-sm">
          {pending ? '저장 중…' : '저장'}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            setError(null)
            setSaved(false)
          }}
          disabled={pending}
          className="btn btn-ghost px-4 py-2 text-sm"
        >
          닫기
        </button>
      </div>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  step,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  step?: string
}) {
  return (
    <label className="label">
      {label}
      <input
        className="input mt-1"
        type="number"
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
