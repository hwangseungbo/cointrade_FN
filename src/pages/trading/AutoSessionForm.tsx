import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { ApiError } from '@/lib/api'
import { createAutoSession, type CreateAutoInput } from '@/lib/autoTrading'
import { timeframeLabel } from '@/lib/indicators'

type StrategyConfig = {
  indicator?: string
  params?: Record<string, number>
  timeframe?: string
  stop_loss_pct?: number | null
  take_profit_pct?: number | null
  max_trades_per_day?: number
} | null
type StrategyOpt = { id: string; name: string; config: Record<string, unknown> | null }
type KeyOpt = { id: string; exchange: string; label: string }

const SYMBOLS = ['BTC/KRW', 'ETH/KRW', 'XRP/KRW', 'SOL/KRW', 'DOGE/KRW', 'ADA/KRW']
const TIMEFRAMES = ['5m', '15m', '1h', '4h', '1d', '1w']

export default function AutoSessionForm({
  strategies,
  keys,
}: {
  strategies: StrategyOpt[]
  keys: KeyOpt[]
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const c0 = (strategies[0]?.config ?? null) as StrategyConfig
  const p0 = (c0?.params ?? {}) as Record<string, number>

  const [strategyId, setStrategyId] = useState(strategies[0]?.id ?? '')
  const [exchange, setExchange] = useState('upbit')
  const [symbol, setSymbol] = useState('BTC/KRW')
  const [timeframe, setTimeframe] = useState(c0?.timeframe ?? '1h')
  const [mode, setMode] = useState('paper')
  const [indicator, setIndicator] = useState(c0?.indicator ?? 'sma_cross')
  // RSI
  const [period, setPeriod] = useState(String(p0.period ?? 14))
  const [buyBelow, setBuyBelow] = useState(String(p0.buy_below ?? 30))
  const [sellAbove, setSellAbove] = useState(String(p0.sell_above ?? 70))
  // SMA cross
  const [fast, setFast] = useState(String(p0.fast ?? 10))
  const [slow, setSlow] = useState(String(p0.slow ?? 30))
  // EMA cross
  const [emaFast, setEmaFast] = useState(String(p0.fast ?? 12))
  const [emaSlow, setEmaSlow] = useState(String(p0.slow ?? 26))
  // Bollinger
  const [bbPeriod, setBbPeriod] = useState(String(p0.period ?? 20))
  const [bbMult, setBbMult] = useState(String(p0.mult ?? 2))
  // MACD
  const [macdFast, setMacdFast] = useState(String(p0.fast ?? 12))
  const [macdSlow, setMacdSlow] = useState(String(p0.slow ?? 26))
  const [macdSignal, setMacdSignal] = useState(String(p0.signal ?? 9))
  // Stochastic
  const [stochK, setStochK] = useState(String(p0.k ?? 14))
  const [stochD, setStochD] = useState(String(p0.d ?? 3))
  const [stochBuy, setStochBuy] = useState(String(p0.buy_below ?? 20))
  const [stochSell, setStochSell] = useState(String(p0.sell_above ?? 80))
  // order / risk
  const [orderValue, setOrderValue] = useState('100000')
  const [maxTrades, setMaxTrades] = useState(String(c0?.max_trades_per_day ?? 3))
  const [stopPct, setStopPct] = useState(c0?.stop_loss_pct != null ? String(c0.stop_loss_pct * 100) : '2')
  const [tpPct, setTpPct] = useState(c0?.take_profit_pct != null ? String(c0.take_profit_pct * 100) : '2')
  const [feePct, setFeePct] = useState('0.05')
  const [slipPct, setSlipPct] = useState('0.05')
  const [keyId, setKeyId] = useState(keys[0]?.id ?? '')
  const [error, setError] = useState<string | null>(null)

  const matchingKeys = keys.filter((k) => k.exchange === exchange)

  const mutation = useMutation({
    mutationFn: (input: CreateAutoInput) => createAutoSession(input),
    onSuccess: (session) => {
      void queryClient.invalidateQueries({ queryKey: ['auto-sessions'] })
      navigate(`/trading/auto/${session.id}`)
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : '서버에 연결할 수 없습니다.'),
  })
  const pending = mutation.isPending

  function onStrategyChange(id: string) {
    setStrategyId(id)
    const cfg = (strategies.find((s) => s.id === id)?.config ?? null) as StrategyConfig
    if (!cfg) return
    const pr = (cfg.params ?? {}) as Record<string, number>
    if (cfg.indicator) setIndicator(cfg.indicator)
    if (cfg.timeframe) setTimeframe(cfg.timeframe)
    if (pr.period != null) { setPeriod(String(pr.period)); setBbPeriod(String(pr.period)) }
    if (pr.buy_below != null) { setBuyBelow(String(pr.buy_below)); setStochBuy(String(pr.buy_below)) }
    if (pr.sell_above != null) { setSellAbove(String(pr.sell_above)); setStochSell(String(pr.sell_above)) }
    if (pr.fast != null) { setFast(String(pr.fast)); setMacdFast(String(pr.fast)); setEmaFast(String(pr.fast)) }
    if (pr.slow != null) { setSlow(String(pr.slow)); setMacdSlow(String(pr.slow)); setEmaSlow(String(pr.slow)) }
    if (pr.mult != null) setBbMult(String(pr.mult))
    if (pr.signal != null) setMacdSignal(String(pr.signal))
    if (pr.k != null) setStochK(String(pr.k))
    if (pr.d != null) setStochD(String(pr.d))
    if (cfg.max_trades_per_day != null) setMaxTrades(String(cfg.max_trades_per_day))
    setStopPct(cfg.stop_loss_pct != null ? String(cfg.stop_loss_pct * 100) : '')
    setTpPct(cfg.take_profit_pct != null ? String(cfg.take_profit_pct * 100) : '')
  }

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

  function onSubmit() {
    setError(null)
    if (!strategyId) {
      setError('전략을 먼저 선택하세요.')
      return
    }
    mutation.mutate({
      strategy_id: strategyId,
      exchange,
      symbol,
      timeframe,
      mode,
      indicator,
      indicator_params: buildParams(),
      key_id: mode === 'live' ? keyId || null : null,
      order_value_krw: Number(orderValue),
      max_trades_per_day: Number(maxTrades),
      stop_loss_pct: stopPct.trim() === '' ? null : Number(stopPct) / 100,
      take_profit_pct: tpPct.trim() === '' ? null : Number(tpPct) / 100,
      fee_rate: Number(feePct) / 100,
      slippage_rate: Number(slipPct) / 100,
    })
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="label">
          전략
          <select className="input mt-1" value={strategyId} onChange={(e) => onStrategyChange(e.target.value)}>
            {strategies.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <div className="label">
          모드
          <div className="mt-1 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('paper')}
              className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                mode === 'paper' ? 'border-brand bg-brand/10 text-brand' : 'border-line text-ink-muted hover:border-line-strong'
              }`}
            >
              페이퍼 · 모의
            </button>
            <button
              type="button"
              onClick={() => setMode('live')}
              className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                mode === 'live' ? 'border-down bg-down/10 text-down' : 'border-line text-ink-muted hover:border-line-strong'
              }`}
            >
              라이브 · 실전
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="label">
          거래소
          <select className="input mt-1" value={exchange} onChange={(e) => setExchange(e.target.value)}>
            <option value="upbit">업비트</option>
            <option value="bithumb">빗썸</option>
          </select>
        </label>
        <label className="label">
          종목
          <select className="input mt-1" value={symbol} onChange={(e) => setSymbol(e.target.value)}>
            {SYMBOLS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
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

      {mode === 'live' && (
        <div className="space-y-2 rounded-xl border border-down/30 bg-down/10 p-4">
          <p className="text-sm font-medium text-down">
            ⚠️ 라이브 모드는 실제 주문을 넣습니다. 페이퍼로 충분히 검증한 뒤 사용하세요.
          </p>
          {matchingKeys.length === 0 ? (
            <p className="text-sm text-ink-muted">
              선택한 거래소의 API 키가 없습니다. 먼저 키를 등록하세요.
            </p>
          ) : (
            <label className="label">
              사용할 API 키
              <select className="input mt-1" value={keyId} onChange={(e) => setKeyId(e.target.value)}>
                {matchingKeys.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}

      {error && <p className="text-sm text-down">{error}</p>}

      <button
        type="button"
        onClick={onSubmit}
        disabled={pending || (mode === 'live' && matchingKeys.length === 0)}
        className="btn btn-primary"
      >
        {pending ? '생성 중…' : '자동매매 시작'}
      </button>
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
