import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/api";
import { timeframeLabel } from "@/lib/indicators";
import { runBacktest, type Backtest, type BacktestInput } from "@/lib/strategy";

const SYMBOLS = ["BTC/KRW", "ETH/KRW", "XRP/KRW", "SOL/KRW"];
const TIMEFRAMES = ["5m", "15m", "1h", "4h", "1d", "1w"];
const TF_MINUTES: Record<string, number> = { "5m": 5, "15m": 15, "1h": 60, "4h": 240, "1d": 1440, "1w": 10080 };

export type PresetConfig = {
  indicator?: string;
  params?: Record<string, number>;
  timeframe?: string;
  stop_loss_pct?: number | null;
  take_profit_pct?: number | null;
} | null;

function pct(v: number | null | undefined): string {
  if (v == null) return "-";
  return `${v >= 0 ? "+" : ""}${(v * 100).toFixed(1)}%`;
}

function metricPct(bt: Backtest, key: string): string {
  const v = bt.metrics?.[key];
  return typeof v === "number" ? `${v >= 0 ? "+" : ""}${(v * 100).toFixed(2)}%` : "-";
}

/** Rough calendar span for `limit` candles of a timeframe (e.g. "약 4.0년"). */
function approxSpan(timeframe: string, limit: number): string {
  const days = (limit * (TF_MINUTES[timeframe] ?? 60)) / 1440;
  if (days >= 365) return `약 ${(days / 365).toFixed(1)}년`;
  if (days >= 1) return `약 ${Math.round(days)}일`;
  return `약 ${Math.round(days * 24)}시간`;
}

export default function BacktestPanel({
  strategyId,
  preset,
  maxCandles = 200,
}: {
  strategyId: string;
  preset?: PresetConfig;
  maxCandles?: number;
}) {
  const queryClient = useQueryClient();
  const cfg = preset ?? {};
  const p = cfg.params ?? {};
  const [indicator, setIndicator] = useState(cfg.indicator ?? "rsi");
  const [symbol, setSymbol] = useState("BTC/KRW");
  const [timeframe, setTimeframe] = useState(cfg.timeframe ?? "1d");
  // RSI
  const [period, setPeriod] = useState(String(p.period ?? 14));
  const [buyBelow, setBuyBelow] = useState(String(p.buy_below ?? 30));
  const [sellAbove, setSellAbove] = useState(String(p.sell_above ?? 70));
  // SMA cross
  const [fast, setFast] = useState(String(p.fast ?? 10));
  const [slow, setSlow] = useState(String(p.slow ?? 30));
  // EMA cross
  const [emaFast, setEmaFast] = useState(String(p.fast ?? 12));
  const [emaSlow, setEmaSlow] = useState(String(p.slow ?? 26));
  // Bollinger
  const [bbPeriod, setBbPeriod] = useState(String(p.period ?? 20));
  const [bbMult, setBbMult] = useState(String(p.mult ?? 2));
  // MACD
  const [macdFast, setMacdFast] = useState(String(p.fast ?? 12));
  const [macdSlow, setMacdSlow] = useState(String(p.slow ?? 26));
  const [macdSignal, setMacdSignal] = useState(String(p.signal ?? 9));
  // Stochastic
  const [stochK, setStochK] = useState(String(p.k ?? 14));
  const [stochD, setStochD] = useState(String(p.d ?? 3));
  const [stochBuy, setStochBuy] = useState(String(p.buy_below ?? 20));
  const [stochSell, setStochSell] = useState(String(p.sell_above ?? 80));
  // period + cost / risk
  const [limit, setLimit] = useState(String(Math.min(500, maxCandles)));
  const [feePct, setFeePct] = useState("0.05");
  const [slipPct, setSlipPct] = useState("0.05");
  const [stopPct, setStopPct] = useState(
    cfg.stop_loss_pct != null ? String(cfg.stop_loss_pct * 100) : "2",
  );
  const [tpPct, setTpPct] = useState(
    cfg.take_profit_pct != null ? String(cfg.take_profit_pct * 100) : "2",
  );
  const [result, setResult] = useState<Backtest | null>(null);
  const [error, setError] = useState<string | null>(null);

  const candleChoices = [200, 500, 1000, 2000, 4000].filter((c) => c <= maxCandles);
  if (!candleChoices.includes(maxCandles)) candleChoices.push(maxCandles);

  function buildParams(): Record<string, number> {
    if (indicator === "rsi")
      return { period: Number(period), buy_below: Number(buyBelow), sell_above: Number(sellAbove) };
    if (indicator === "sma_cross") return { fast: Number(fast), slow: Number(slow) };
    if (indicator === "ema_cross") return { fast: Number(emaFast), slow: Number(emaSlow) };
    if (indicator === "bollinger") return { period: Number(bbPeriod), mult: Number(bbMult) };
    if (indicator === "stochastic")
      return { k: Number(stochK), d: Number(stochD), buy_below: Number(stochBuy), sell_above: Number(stochSell) };
    return { fast: Number(macdFast), slow: Number(macdSlow), signal: Number(macdSignal) };
  }

  const mutation = useMutation({
    mutationFn: (input: BacktestInput) => runBacktest(strategyId, input),
    onSuccess: (bt) => {
      setResult(bt);
      void queryClient.invalidateQueries({ queryKey: ["strategy", strategyId, "backtests"] });
    },
    onError: (err) => {
      setResult(null);
      setError(err instanceof ApiError ? err.message : "서버에 연결할 수 없습니다.");
    },
  });

  function onRun() {
    setError(null);
    const params = buildParams();
    mutation.mutate({
      indicator,
      params,
      symbol,
      timeframe,
      limit: Number(limit),
      fee_rate: Number(feePct) / 100,
      slippage_rate: Number(slipPct) / 100,
      stop_loss_pct: stopPct.trim() === "" ? null : Number(stopPct) / 100,
      take_profit_pct: tpPct.trim() === "" ? null : Number(tpPct) / 100,
    });
  }

  const pending = mutation.isPending;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <select className="input" value={indicator} onChange={(e) => setIndicator(e.target.value)}>
          <option value="rsi">RSI</option>
          <option value="sma_cross">이동평균 교차</option>
          <option value="ema_cross">EMA 교차</option>
          <option value="bollinger">볼린저밴드</option>
          <option value="macd">MACD</option>
          <option value="stochastic">스토캐스틱</option>
        </select>
        <select className="input" value={symbol} onChange={(e) => setSymbol(e.target.value)}>
          {SYMBOLS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select className="input" value={timeframe} onChange={(e) => setTimeframe(e.target.value)}>
          {TIMEFRAMES.map((t) => (
            <option key={t} value={t}>
              {timeframeLabel(t)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-end gap-3">
        <label className="label flex-1">
          기간 (봉 개수)
          <select className="input mt-1" value={limit} onChange={(e) => setLimit(e.target.value)}>
            {candleChoices.map((c) => (
              <option key={c} value={c}>
                {c.toLocaleString()}봉 · {approxSpan(timeframe, c)}
              </option>
            ))}
          </select>
        </label>
        <p className="pb-2.5 text-xs text-ink-faint">
          플랜 한도 <span className="text-ink-muted">{maxCandles.toLocaleString()}봉</span>
        </p>
      </div>

      {indicator === "rsi" && (
        <div className="grid grid-cols-3 gap-3">
          <Field label="기간" value={period} onChange={setPeriod} />
          <Field label="매수 (이하)" value={buyBelow} onChange={setBuyBelow} />
          <Field label="매도 (이상)" value={sellAbove} onChange={setSellAbove} />
        </div>
      )}
      {indicator === "sma_cross" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="단기 이동평균" value={fast} onChange={setFast} />
          <Field label="장기 이동평균" value={slow} onChange={setSlow} />
        </div>
      )}
      {indicator === "ema_cross" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="단기 EMA" value={emaFast} onChange={setEmaFast} />
          <Field label="장기 EMA" value={emaSlow} onChange={setEmaSlow} />
        </div>
      )}
      {indicator === "bollinger" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="기간" value={bbPeriod} onChange={setBbPeriod} />
          <Field label="표준편차 배수" value={bbMult} onChange={setBbMult} step="any" />
        </div>
      )}
      {indicator === "macd" && (
        <div className="grid grid-cols-3 gap-3">
          <Field label="단기 EMA" value={macdFast} onChange={setMacdFast} />
          <Field label="장기 EMA" value={macdSlow} onChange={setMacdSlow} />
          <Field label="시그널" value={macdSignal} onChange={setMacdSignal} />
        </div>
      )}
      {indicator === "stochastic" && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="%K 기간" value={stochK} onChange={setStochK} />
          <Field label="%D 기간" value={stochD} onChange={setStochD} />
          <Field label="매수 (이하)" value={stochBuy} onChange={setStochBuy} />
          <Field label="매도 (이상)" value={stochSell} onChange={setStochSell} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="수수료 %" value={feePct} onChange={setFeePct} step="any" />
        <Field label="슬리피지 %" value={slipPct} onChange={setSlipPct} step="any" />
        <Field label="손절 % (빈칸=없음)" value={stopPct} onChange={setStopPct} step="any" />
        <Field label="익절 % (빈칸=없음)" value={tpPct} onChange={setTpPct} step="any" />
      </div>

      {error && <p className="text-sm text-down">{error}</p>}

      <button type="button" onClick={onRun} disabled={pending} className="btn btn-primary">
        {pending ? "실행 중…" : "백테스트 실행"}
      </button>

      {result && (
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface-2/40 p-4 sm:grid-cols-3">
          <Stat label="수익률" value={pct(result.total_return)} accent={(result.total_return ?? 0) >= 0} />
          <Stat
            label="기대값 / 거래"
            value={metricPct(result, "expectancy")}
            accent={((result.metrics?.expectancy as number) ?? 0) >= 0}
          />
          <Stat
            label="손익비"
            value={
              result.metrics?.payoff_ratio == null
                ? "-"
                : (result.metrics.payoff_ratio as number).toFixed(2)
            }
          />
          <Stat label="승률" value={result.win_rate == null ? "-" : `${(result.win_rate * 100).toFixed(0)}%`} />
          <Stat label="거래 횟수" value={String(result.trade_count ?? 0)} />
          <Stat
            label="최대 낙폭"
            value={result.max_drawdown == null ? "-" : `${(result.max_drawdown * 100).toFixed(1)}%`}
            accent={false}
          />
        </div>
      )}
      {result?.period_start && result?.period_end && (
        <p className="text-xs text-ink-faint">
          검증 구간: {new Date(result.period_start).toLocaleDateString("ko-KR")} ~{" "}
          {new Date(result.period_end).toLocaleDateString("ko-KR")} ·{" "}
          {String((result.metrics?.candle_count as number) ?? "")}봉
        </p>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  step,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  step?: string;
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
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  const color = accent === undefined ? "" : accent ? "text-up" : "text-down";
  return (
    <div>
      <p className="text-xs text-ink-faint">{label}</p>
      <p className={`stat-value mt-1 ${color}`}>{value}</p>
    </div>
  );
}
