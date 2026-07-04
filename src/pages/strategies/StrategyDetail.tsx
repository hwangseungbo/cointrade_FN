import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { indicatorLabel } from "@/lib/indicators";
import {
  deleteStrategy,
  getBacktests,
  getStrategy,
  getStrategyVersions,
} from "@/lib/strategy";
import { getMySubscription } from "@/lib/subscription";

import AddVersionForm from "./AddVersionForm";
import BacktestPanel, { type PresetConfig } from "./BacktestPanel";
import EditStrategyForm from "./EditStrategyForm";
import QuickStartAuto from "./QuickStartAuto";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("ko-KR");
}

export default function StrategyDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const strategyQuery = useQuery({
    queryKey: ["strategy", id],
    queryFn: () => getStrategy(id),
  });
  const versionsQuery = useQuery({
    queryKey: ["strategy", id, "versions"],
    queryFn: () => getStrategyVersions(id),
  });
  const backtestsQuery = useQuery({
    queryKey: ["strategy", id, "backtests"],
    queryFn: () => getBacktests(id),
  });
  const subscriptionQuery = useQuery({
    queryKey: ["subscription", "me"],
    queryFn: getMySubscription,
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteStrategy(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["strategies"] });
      navigate("/strategies");
    },
  });

  if (strategyQuery.isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="text-sm text-ink-faint">불러오는 중…</p>
      </main>
    );
  }

  const strategy = strategyQuery.data;
  if (strategyQuery.isError || !strategy) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="text-sm text-ink-muted">전략을 찾을 수 없습니다.</p>
        <Link to="/strategies" className="link mt-3 inline-block text-sm">
          ← 목록
        </Link>
      </main>
    );
  }

  const versions = versionsQuery.data ?? [];
  const backtests = backtestsQuery.data ?? [];
  const subscription = subscriptionQuery.data ?? null;

  const current = strategy.current_version;
  const maxCandles = Number(subscription?.plan.features?.backtest_max_candles ?? 200);
  const config = current?.visual_definition as
    | {
        preset?: string;
        indicator?: string;
        params?: Record<string, number>;
        timeframe?: string;
        stop_loss_pct?: number | null;
        take_profit_pct?: number | null;
        max_trades_per_day?: number;
      }
    | null;
  const isPreset = config?.preset;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="animate-rise mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            {strategy.name}
            {isPreset && <span className="badge badge-brand">프리셋</span>}
          </h1>
          <p className="mt-1 text-xs text-ink-faint">
            현재 버전 v{current?.version_number ?? "-"} · {strategy.kind === "visual" ? "비주얼" : "코드"}
          </p>
        </div>
        <Link to="/strategies" className="link text-sm">
          ← 목록
        </Link>
      </header>

      {config?.indicator && (
        <section className="animate-rise card mb-6 border-brand/40 p-5">
          <h2 className="text-base font-semibold">⚡ 자동매매 바로 시작</h2>
          <p className="mb-4 mt-1 text-xs text-ink-faint">
            설정 고민 없이 추천 기본값 그대로 페이퍼(모의)로 즉시 실행하세요.
          </p>
          {subscription ? (
            <QuickStartAuto strategyId={strategy.id} config={config} />
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-ink-muted">자동매매는 구독자 전용입니다.</p>
              <Link to="/pricing" className="btn btn-primary">
                구독하고 시작
              </Link>
            </div>
          )}
        </section>
      )}

      <section className="animate-rise card mb-6 p-5" style={{ animationDelay: "40ms" }}>
        <h2 className="section-title mb-4">전략 정보</h2>
        <EditStrategyForm
          strategyId={strategy.id}
          name={strategy.name}
          description={strategy.description}
          visibility={strategy.visibility}
          status={strategy.status}
        />
      </section>

      {current?.source_code && (
        <section className="animate-rise card mb-6 p-5" style={{ animationDelay: "60ms" }}>
          <h2 className="section-title mb-3">현재 코드 (v{current.version_number})</h2>
          <pre className="max-h-72 overflow-auto rounded-xl border border-line bg-canvas/60 p-4 font-mono text-xs text-ink-muted">
            {current.source_code}
          </pre>
        </section>
      )}

      <section className="animate-rise card mb-6 p-5" style={{ animationDelay: "80ms" }}>
        <h2 className="section-title mb-1">백테스트 (과거 데이터 검증)</h2>
        {isPreset && (
          <p className="mb-4 text-xs text-ink-faint">
            추천 전략 설정이 자동으로 채워졌습니다. 그대로 실행하거나 값을 조정해 보세요.
          </p>
        )}
        <BacktestPanel
          strategyId={strategy.id}
          preset={current?.visual_definition as PresetConfig}
          maxCandles={maxCandles}
        />
      </section>

      {backtests.length > 0 && (
        <section className="mb-6">
          <h2 className="section-title mb-3">백테스트 기록</h2>
          <ul className="space-y-2">
            {backtests.map((b) => {
              const ret = b.total_return;
              const indicator = indicatorLabel((b.params as { indicator?: string }).indicator);
              return (
                <li
                  key={b.id}
                  className="card flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
                >
                  <span className="text-ink-muted">
                    {indicator} · {b.symbol}
                  </span>
                  <span className="flex items-center gap-2 text-xs text-ink-faint">
                    <span className={`font-mono tabular-nums ${(ret ?? 0) >= 0 ? "text-up" : "text-down"}`}>
                      {ret == null ? "-" : `${ret >= 0 ? "+" : ""}${(ret * 100).toFixed(1)}%`}
                    </span>{" "}
                    · 거래 {b.trade_count ?? 0} · {formatDate(b.created_at)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="animate-rise card mb-6 p-5" style={{ animationDelay: "100ms" }}>
        <h2 className="section-title mb-4">새 버전 저장</h2>
        <AddVersionForm strategyId={strategy.id} currentSource={current?.source_code ?? null} />
      </section>

      <section className="mb-8">
        <h2 className="section-title mb-3">버전 기록</h2>
        <ul className="space-y-2">
          {versions.map((v) => (
            <li key={v.id} className="card flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="font-medium">
                v{v.version_number}
                {current?.version_number === v.version_number && (
                  <span className="badge badge-up ml-2">현재</span>
                )}
              </span>
              <span className="text-xs text-ink-faint">
                {v.changelog ?? "-"} · {formatDate(v.created_at)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <button
        type="button"
        onClick={() => deleteMutation.mutate()}
        disabled={deleteMutation.isPending}
        className="btn btn-danger"
      >
        {deleteMutation.isPending ? "삭제 중…" : "전략 삭제"}
      </button>
    </main>
  );
}
