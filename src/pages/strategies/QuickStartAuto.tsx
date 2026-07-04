import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";

import { ApiError } from "@/lib/api";
import { timeframeLabel } from "@/lib/indicators";
import { createAutoSession } from "@/lib/autoTrading";

type Cfg = {
  indicator?: string;
  params?: Record<string, number>;
  timeframe?: string;
  stop_loss_pct?: number | null;
  take_profit_pct?: number | null;
  max_trades_per_day?: number;
};

const SYMBOLS = ["BTC/KRW", "ETH/KRW", "XRP/KRW", "SOL/KRW", "DOGE/KRW", "ADA/KRW"];

function pctText(v: number | null | undefined, label: string): string {
  return v != null ? `${label} ${(v * 100).toFixed(1)}%` : `${label} 없음`;
}

/** One-click: create a paper auto-trading session using the strategy's preset defaults. */
export default function QuickStartAuto({
  strategyId,
  config,
}: {
  strategyId: string;
  config: Cfg;
}) {
  const navigate = useNavigate();
  const [symbol, setSymbol] = useState("BTC/KRW");
  const [error, setError] = useState<string | null>(null);

  const maxTrades = config.max_trades_per_day ?? 3;

  const mutation = useMutation({
    mutationFn: () =>
      createAutoSession({
        strategy_id: strategyId,
        exchange: "upbit",
        symbol,
        timeframe: config.timeframe ?? "1h",
        mode: "paper",
        indicator: config.indicator ?? "sma_cross",
        indicator_params: (config.params ?? {}) as Record<string, number>,
        key_id: null,
        order_value_krw: 100000,
        max_trades_per_day: maxTrades,
        stop_loss_pct: config.stop_loss_pct ?? null,
        take_profit_pct: config.take_profit_pct ?? null,
        fee_rate: 0.0005,
        slippage_rate: 0.0005,
      }),
    onSuccess: (session) => {
      navigate(`/trading/auto/${session.id}`);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "서버에 연결할 수 없습니다.");
    },
  });

  function onStart() {
    setError(null);
    mutation.mutate();
  }

  const pending = mutation.isPending;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="label">
          종목
          <select
            className="input mt-1 w-36"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
          >
            {SYMBOLS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={onStart} disabled={pending} className="btn btn-primary">
          {pending ? "시작 중…" : "바로 자동매매 시작 (페이퍼)"}
        </button>
      </div>
      <p className="text-xs text-ink-faint">
        추천 기본값 적용: {timeframeLabel(config.timeframe ?? "1h")} · 10만원/회 · 수수료 0.05% ·{" "}
        {pctText(config.stop_loss_pct, "손절")} · {pctText(config.take_profit_pct, "익절")} · 일 최대{" "}
        {maxTrades}회. 페이퍼(모의)라 돈은 들지 않습니다. 세부 설정은 언제든 바꿔 새로 시작할 수 있어요.
      </p>
      {error && <p className="text-sm text-down">{error}</p>}
    </div>
  );
}
