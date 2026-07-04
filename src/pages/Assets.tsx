import { useQuery } from "@tanstack/react-query";
import { Link, Navigate } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { API_BASE, getToken } from "@/lib/api";
import {
  getPortfolio,
  type DailyPnl,
  type MonthlyPnl,
  type Portfolio,
  type SessionPnl,
} from "@/lib/portfolio";

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  active: { label: "실행중", cls: "text-up" },
  paused: { label: "일시정지", cls: "text-accent" },
  stopped: { label: "정지", cls: "text-ink-faint" },
};

function signColor(n: number): string {
  return n > 0 ? "text-up" : n < 0 ? "text-down" : "text-ink";
}

/** Signed KRW, whole won: "+₩1,240" / "-₩30" / "₩0". */
function fmtSignedKRW(n: number): string {
  const r = Math.round(n);
  if (r === 0) return "₩0";
  return `${r > 0 ? "+" : "-"}₩${Math.abs(r).toLocaleString("ko-KR")}`;
}

function monthShort(m: string): string {
  const mm = Number(m.split("-")[1] ?? 0);
  return `${mm}월`;
}

function dayShort(d: string): string {
  const [, m, day] = d.split("-");
  return `${Number(m)}/${Number(day)}`;
}

/** Fetches /portfolio/export from the API with the bearer token and triggers a browser download. */
async function handleExportCSV() {
  const token = getToken();
  const res = await fetch(`${API_BASE}/portfolio/export`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
  });
  if (!res.ok) return;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = res.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] ?? "tradecoin-trades.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function AssetsPage() {
  const { user, loading } = useAuth();

  const { data: portfolio } = useQuery<Portfolio>({
    queryKey: ["portfolio"],
    queryFn: getPortfolio,
    enabled: !loading && !!user,
  });

  if (loading) return null;
  if (!user) return <Navigate to="/login?next=/assets" replace />;

  const hasData = !!portfolio && portfolio.session_count > 0;
  const canExport = !!portfolio && portfolio.closed_trade_count > 0;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="animate-rise mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">자산 관리</h1>
          <p className="mt-1 text-sm text-ink-muted">
            자동매매 <span className="text-ink">실현 + 미실현 손익</span>을 한눈에 · 총액 / 올해 / 이번 달 / 오늘
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canExport && (
            <button onClick={handleExportCSV} className="btn btn-ghost px-4 py-2 text-sm">
              ⬇ CSV 내보내기
            </button>
          )}
          <Link to="/trading/auto" className="btn btn-ghost px-4 py-2 text-sm">
            세션 관리 →
          </Link>
        </div>
      </header>

      {!hasData ? (
        <EmptyState />
      ) : (
        <div className="space-y-4">
          <HeroTotal p={portfolio} />
          <PeriodCards p={portfolio} />
          <EquityChart daily={portfolio.daily} />
          <MonthlyChart monthly={portfolio.monthly} />
          <SessionBreakdown sessions={portfolio.by_session} />
          <p className="pt-1 text-xs text-ink-faint">
            * <span className="text-ink-muted">실현 손익</span>은 청산이 끝난 거래의 합계(수수료 제외),
            <span className="text-ink-muted"> 미실현 손익</span>은 보유 중 포지션을 현재가로 평가한 값입니다.
            추이 차트는 누적 실현 손익 기준이며, 기간은 한국 시간(KST) 기준입니다.
          </p>
        </div>
      )}
    </main>
  );
}

function EmptyState() {
  return (
    <div className="card animate-rise flex flex-col items-center gap-4 p-12 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-surface-2 text-2xl ring-1 ring-line">
        📊
      </div>
      <div>
        <p className="font-semibold">아직 집계할 자산 내역이 없어요</p>
        <p className="mt-1 text-sm text-ink-muted">
          추천 전략으로 페이퍼(모의) 자동매매를 시작하면 여기에 수익이 쌓입니다.
        </p>
      </div>
      <Link to="/strategies" className="btn btn-primary px-5 py-2.5 text-sm">
        전략 골라 시작하기
      </Link>
    </div>
  );
}

function HeroTotal({ p }: { p: Portfolio }) {
  const equity = p.total_equity_pnl_krw;
  return (
    <section className="animate-rise card p-6 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="section-title">
            총 평가손익 <span className="font-normal text-ink-faint">(실현 + 미실현)</span>
          </p>
          <p className={`mt-2 font-mono text-4xl font-bold tabular-nums sm:text-5xl ${signColor(equity)}`}>
            {fmtSignedKRW(equity)}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="text-ink-muted">
              실현{" "}
              <span className={`font-mono font-semibold ${signColor(p.total_realized_pnl_krw)}`}>
                {fmtSignedKRW(p.total_realized_pnl_krw)}
              </span>
            </span>
            <span className="text-ink-faint">·</span>
            <span className="text-ink-muted">
              미실현{" "}
              {p.unrealized_available ? (
                <span className={`font-mono font-semibold ${signColor(p.total_unrealized_pnl_krw)}`}>
                  {fmtSignedKRW(p.total_unrealized_pnl_krw)}
                </span>
              ) : (
                <span className="text-ink-faint">조회 불가</span>
              )}
            </span>
          </div>
          <p className="mt-2 text-xs text-ink-faint">
            누적 거래 {p.closed_trade_count.toLocaleString("ko-KR")}회 · 세션 {p.session_count}개
            {p.open_position_count > 0 && (
              <span className="text-brand"> · 보유중 {p.open_position_count}</span>
            )}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4">
          <MiniStat label="승률" value={p.win_rate == null ? "-" : `${Math.round(p.win_rate * 100)}%`} />
          <MiniStat label="승 / 패" value={`${p.win_count} / ${p.loss_count}`} />
          <MiniStat
            label="최고 거래"
            value={p.best_trade_krw == null ? "-" : fmtSignedKRW(p.best_trade_krw)}
            cls={p.best_trade_krw != null ? signColor(p.best_trade_krw) : ""}
          />
          <MiniStat
            label="최저 거래"
            value={p.worst_trade_krw == null ? "-" : fmtSignedKRW(p.worst_trade_krw)}
            cls={p.worst_trade_krw != null ? signColor(p.worst_trade_krw) : ""}
          />
        </div>
      </div>
    </section>
  );
}

function MiniStat({ label, value, cls = "" }: { label: string; value: string; cls?: string }) {
  return (
    <div>
      <p className="text-xs text-ink-faint">{label}</p>
      <p className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${cls}`}>{value}</p>
    </div>
  );
}

function PeriodCards({ p }: { p: Portfolio }) {
  const items = [
    { label: "올해", sub: "1월 1일부터", value: p.this_year_pnl_krw },
    { label: "이번 달", sub: "이번 달 실현", value: p.this_month_pnl_krw },
    { label: "오늘", sub: "오늘 실현", value: p.today_pnl_krw },
  ];
  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {items.map((it, i) => (
        <div
          key={it.label}
          className="animate-rise card card-hover p-5"
          style={{ animationDelay: `${40 + i * 40}ms` }}
        >
          <div className="flex items-center justify-between">
            <p className="section-title">{it.label}</p>
            <span className="chip">{it.sub}</span>
          </div>
          <p className={`mt-3 font-mono text-2xl font-bold tabular-nums ${signColor(it.value)}`}>
            {fmtSignedKRW(it.value)}
          </p>
        </div>
      ))}
    </section>
  );
}

function EquityChart({ daily }: { daily: DailyPnl[] }) {
  const n = daily.length;
  return (
    <section className="animate-rise card p-5" style={{ animationDelay: "100ms" }}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="section-title">자산 변화 추이 · 누적 실현손익</h2>
        {n >= 2 && (
          <span className={`font-mono text-sm font-semibold tabular-nums ${signColor(daily[n - 1].cumulative_pnl_krw)}`}>
            {fmtSignedKRW(daily[n - 1].cumulative_pnl_krw)}
          </span>
        )}
      </div>
      {n < 2 ? (
        <p className="py-10 text-center text-sm text-ink-faint">
          거래가 이틀 이상 쌓이면 누적 손익 추이가 그려집니다.
        </p>
      ) : (
        <EquitySvg daily={daily} />
      )}
    </section>
  );
}

function EquitySvg({ daily }: { daily: DailyPnl[] }) {
  const W = 640;
  const H = 160;
  const padY = 12;
  const n = daily.length;
  const cums = daily.map((d) => d.cumulative_pnl_krw);
  const minV = Math.min(0, ...cums);
  const maxV = Math.max(0, ...cums);
  const range = maxV - minV || 1;
  const xFor = (i: number) => (n === 1 ? 0 : (i / (n - 1)) * W);
  const yFor = (v: number) => padY + (H - 2 * padY) * (1 - (v - minV) / range);
  const zeroY = yFor(0).toFixed(1);
  const line = daily.map((d, i) => `${xFor(i).toFixed(1)},${yFor(d.cumulative_pnl_krw).toFixed(1)}`).join(" ");
  const area =
    `M ${xFor(0).toFixed(1)},${zeroY} ` +
    daily.map((d, i) => `L ${xFor(i).toFixed(1)},${yFor(d.cumulative_pnl_krw).toFixed(1)}`).join(" ") +
    ` L ${xFor(n - 1).toFixed(1)},${zeroY} Z`;
  const up = cums[n - 1] >= 0;
  return (
    <>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className={`h-40 w-full ${up ? "text-up" : "text-down"}`}
      >
        <line x1="0" y1={zeroY} x2={W} y2={zeroY} stroke="var(--color-line)" strokeWidth="1" />
        <path d={area} fill="currentColor" fillOpacity="0.12" />
        <polyline
          points={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="mt-1.5 flex justify-between text-[10px] text-ink-faint sm:text-xs">
        <span>{dayShort(daily[0].date)}</span>
        <span>{dayShort(daily[n - 1].date)}</span>
      </div>
    </>
  );
}

function MonthlyChart({ monthly }: { monthly: MonthlyPnl[] }) {
  const maxAbs = Math.max(1, ...monthly.map((m) => Math.abs(m.pnl_krw)));
  const hasAny = monthly.some((m) => m.trade_count > 0);
  return (
    <section className="animate-rise card p-5" style={{ animationDelay: "120ms" }}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="section-title">월별 실현손익 · 최근 12개월</h2>
        <span className="text-xs text-ink-faint">
          <span className="mr-2 inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-up" />수익
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-down" />손실
          </span>
        </span>
      </div>
      {!hasAny ? (
        <p className="py-8 text-center text-sm text-ink-faint">
          아직 청산된 거래가 없어 표시할 월별 손익이 없습니다.
        </p>
      ) : (
        <div className="flex items-stretch gap-1.5 sm:gap-2.5">
          {monthly.map((m) => {
            const ratio = Math.abs(m.pnl_krw) / maxAbs;
            const pos = m.pnl_krw > 0;
            const neg = m.pnl_krw < 0;
            const title = `${m.month} · ${fmtSignedKRW(m.pnl_krw)} · ${m.trade_count}회`;
            return (
              <div key={m.month} className="group flex flex-1 flex-col items-center" title={title}>
                <div className="flex h-16 w-full items-end justify-center">
                  {pos && (
                    <div
                      className="w-2.5 rounded-t bg-up transition-all duration-200 group-hover:opacity-80 sm:w-3.5"
                      style={{ height: `${Math.max(ratio * 100, 3)}%` }}
                    />
                  )}
                </div>
                <div className="h-px w-full bg-line" />
                <div className="flex h-16 w-full items-start justify-center">
                  {neg && (
                    <div
                      className="w-2.5 rounded-b bg-down transition-all duration-200 group-hover:opacity-80 sm:w-3.5"
                      style={{ height: `${Math.max(ratio * 100, 3)}%` }}
                    />
                  )}
                </div>
                <span className="mt-1.5 text-[10px] text-ink-faint sm:text-xs">{monthShort(m.month)}</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function SessionBreakdown({ sessions }: { sessions: SessionPnl[] }) {
  return (
    <section className="animate-rise card p-5" style={{ animationDelay: "160ms" }}>
      <h2 className="section-title mb-3">세션별 성과</h2>
      <div className="space-y-2">
        {sessions.map((s) => {
          const st = STATUS_LABEL[s.status] ?? { label: s.status, cls: "" };
          return (
            <Link
              key={s.session_id}
              to={`/trading/auto/${s.session_id}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-line/70 bg-surface-2/30 px-4 py-3 transition-colors hover:border-line hover:bg-surface-2/60"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className={`badge ${s.mode === "live" ? "badge-down" : "badge-neutral"}`}>
                  {s.mode === "live" ? "라이브" : "페이퍼"}
                </span>
                <span className="truncate font-semibold">{s.symbol}</span>
                {s.in_position && <span className="badge badge-brand">보유중</span>}
                <span className={`text-xs ${st.cls}`}>{st.label}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="hidden text-xs text-ink-faint sm:inline">거래 {s.trade_count}회</span>
                <div className="flex flex-col items-end leading-tight">
                  <span className={`font-mono text-sm font-semibold tabular-nums ${signColor(s.realized_pnl_krw)}`}>
                    {fmtSignedKRW(s.realized_pnl_krw)}
                  </span>
                  {s.in_position && (
                    <span className="text-[11px] text-ink-faint">
                      평가{" "}
                      {s.unrealized_pnl_krw != null ? (
                        <span className={signColor(s.unrealized_pnl_krw)}>
                          {fmtSignedKRW(s.unrealized_pnl_krw)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
