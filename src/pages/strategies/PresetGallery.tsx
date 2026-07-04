import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/api";
import { indicatorLabel, timeframeLabel } from "@/lib/indicators";
import { createStrategyFromPreset, type Preset } from "@/lib/strategy";

const RISK_BADGE: Record<string, string> = {
  낮음: "badge-up",
  중간: "badge-accent",
  높음: "badge-down",
};
const CATEGORY_ORDER = ["scalping", "short", "mid", "long"];

export default function PresetGallery({ presets }: { presets: Preset[] }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (key: string) => createStrategyFromPreset(key),
    onMutate: (key) => {
      setError(null);
      setPendingKey(key);
    },
    onSuccess: (created) => {
      setPendingKey(null);
      void queryClient.invalidateQueries({ queryKey: ["strategies"] });
      navigate(`/strategies/${created.id}`);
    },
    onError: (err) => {
      setPendingKey(null);
      setError(err instanceof ApiError ? err.message : "서버에 연결할 수 없습니다.");
    },
  });

  function onApply(key: string) {
    mutation.mutate(key);
  }

  const byCat = new Map<string, Preset[]>();
  for (const p of presets) {
    (byCat.get(p.category) ?? byCat.set(p.category, []).get(p.category)!).push(p);
  }
  const cats = CATEGORY_ORDER.filter((c) => byCat.has(c));

  return (
    <div className="space-y-6">
      {error && <p className="text-sm text-down">{error}</p>}
      {cats.map((c) => {
        const items = byCat.get(c)!;
        return (
          <div key={c}>
            <div className="mb-2.5 flex items-baseline gap-2">
              <h3 className="text-sm font-semibold text-ink">{items[0].horizon_label}</h3>
              <span className="chip">{items[0].frequency}</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {items.map((p) => (
                <div key={p.key} className="card card-hover flex flex-col p-4">
                  <div className="mb-1 flex items-start justify-between gap-2">
                    <h4 className="font-semibold">{p.name}</h4>
                    <span className={`badge ${RISK_BADGE[p.risk] ?? "badge-neutral"}`}>{p.risk}</span>
                  </div>
                  <p className="text-sm text-ink-muted">{p.summary}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {p.tags.map((t) => (
                      <span key={t} className="chip">
                        #{t}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-ink-faint">
                    {indicatorLabel(p.indicator)} · {timeframeLabel(p.timeframe)} · 손절{" "}
                    {(p.stop_loss_pct * 100).toFixed(1)}% / 익절 {(p.take_profit_pct * 100).toFixed(1)}% · 일 최대{" "}
                    {p.max_trades_per_day}회
                  </p>
                  <button
                    type="button"
                    onClick={() => onApply(p.key)}
                    disabled={pendingKey !== null}
                    className="btn btn-primary mt-3 w-full"
                  >
                    {pendingKey === p.key ? "추가 중…" : "내 전략으로 추가"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
