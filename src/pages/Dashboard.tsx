import { useQuery } from "@tanstack/react-query";
import { Link, Navigate } from "react-router-dom";

import LiveTickers from "@/components/LiveTickers";
import { useAuth } from "@/context/AuthContext";
import { API_BASE } from "@/lib/api";
import { getAutoSessions, type AutoSession } from "@/lib/autoTrading";
import { indicatorLabel, timeframeLabel } from "@/lib/indicators";
import { getMySubscription } from "@/lib/subscription";

type HealthResult = { status: string; service?: string };

type Subscription = {
  plan: { name: string };
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
};

const DOMAINS: { title: string; desc: string; href?: string; icon: string }[] = [
  { title: "자동 매매", desc: "거래소 API 연동 · 주문 실행", href: "/trading", icon: "🤖" },
  { title: "전략 개발", desc: "코딩 / 시각적 빌더 · 백테스팅", href: "/strategies", icon: "🧩" },
  { title: "마켓플레이스", desc: "전략 랭킹 · 비교 · 즐겨찾기", icon: "🏆" },
  { title: "수익 분배", desc: "개발자 8 : 플랫폼 2", icon: "💸" },
  { title: "구독 / 결제", desc: "월 구독 · 플랜 · 영수증", href: "/pricing", icon: "🧾" },
  { title: "자산 관리", desc: "총·월·연 수익 · 세션별 성과", href: "/assets", icon: "📊" },
];

const SESSION_STATUS: Record<string, { label: string; cls: string }> = {
  active: { label: "실행중", cls: "text-up" },
  paused: { label: "일시정지", cls: "text-accent" },
  stopped: { label: "정지", cls: "text-ink-faint" },
};

function formatDate(iso: string | null): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("ko-KR");
}

export default function Dashboard() {
  const { user, loading } = useAuth();

  const { data: health = { status: "unreachable" } } = useQuery<HealthResult>({
    queryKey: ["health"],
    queryFn: async () => {
      try {
        const res = await fetch(`${API_BASE}/health`);
        if (!res.ok) return { status: "error" };
        return res.json() as Promise<HealthResult>;
      } catch {
        return { status: "unreachable" };
      }
    },
  });

  const { data: subscription = null } = useQuery<Subscription | null>({
    queryKey: ["subscription"],
    queryFn: () => getMySubscription() as Promise<Subscription | null>,
    enabled: !loading && !!user,
  });

  const { data: sessions = [] } = useQuery<AutoSession[]>({
    queryKey: ["autoSessions"],
    queryFn: getAutoSessions,
    enabled: !loading && !!user,
  });

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  const ok = health.status === "ok";

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="animate-rise mb-8">
        <h1 className="text-2xl font-bold tracking-tight">대시보드</h1>
        <p className="mt-1 text-sm text-ink-muted">
          <span className="text-ink">{user.display_name ? `${user.display_name} 님` : user.email}</span> · 환영합니다 👋
        </p>
      </header>

      {/* auto-trading performance cards */}
      <section className="animate-rise mb-8" style={{ animationDelay: "20ms" }}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="section-title">내 자동매매 성과</h2>
          <div className="flex items-center gap-3 text-sm">
            <Link to="/assets" className="link-brand">
              자산 관리 →
            </Link>
            <Link to="/trading/auto" className="link">
              세션 전체
            </Link>
          </div>
        </div>
        {sessions.length === 0 ? (
          <div className="card flex flex-wrap items-center justify-between gap-3 p-6">
            <p className="text-sm text-ink-muted">
              아직 자동매매 세션이 없습니다. 추천 전략으로 30초 만에 시작해보세요.
            </p>
            <Link to="/strategies" className="btn btn-primary px-5 py-2 text-sm">
              전략 골라 시작하기
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sessions.map((s) => {
              const pnl = s.summary?.realized_pnl_krw ?? 0;
              const orderValue = Number((s.params as { order_value_krw?: number }).order_value_krw ?? 0);
              const ret = orderValue > 0 ? pnl / orderValue : null;
              const up = pnl >= 0;
              const st = SESSION_STATUS[s.status] ?? { label: s.status, cls: "" };
              return (
                <Link key={s.id} to={`/trading/auto/${s.id}`} className="card card-hover p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className={`badge ${s.mode === "live" ? "badge-down" : "badge-neutral"}`}>
                        {s.mode === "live" ? "라이브" : "페이퍼"}
                      </span>
                      <span className="font-semibold">{s.symbol}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-xs">
                      {s.summary?.in_position && <span className="badge badge-brand">보유중</span>}
                      <span className={st.cls}>{st.label}</span>
                    </span>
                  </div>
                  <p className={`font-mono text-3xl font-bold tabular-nums ${up ? "text-up" : "text-down"}`}>
                    {ret == null ? "—" : `${up ? "+" : ""}${(ret * 100).toFixed(1)}%`}
                  </p>
                  <p className="mt-1 text-xs text-ink-faint">
                    실현손익{" "}
                    <span className={up ? "text-up" : "text-down"}>
                      {up ? "+" : ""}₩{Math.round(pnl).toLocaleString("ko-KR")}
                    </span>{" "}
                    · 거래 {s.summary?.trade_count ?? 0}회
                  </p>
                  <p className="mt-2 text-xs text-ink-faint">
                    {indicatorLabel((s.params as { indicator?: string }).indicator)} ·{" "}
                    {timeframeLabel((s.params as { timeframe?: string }).timeframe)}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* subscription */}
        <section className="animate-rise card p-5 lg:col-span-2" style={{ animationDelay: "40ms" }}>
          <h2 className="section-title mb-3">구독 상태</h2>
          {subscription ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 font-semibold">
                  {subscription.plan.name}
                  <span className="badge badge-up">{subscription.status}</span>
                </p>
                <p className="mt-1.5 text-xs text-ink-faint">
                  다음 결제일: {formatDate(subscription.current_period_end)}
                  {subscription.cancel_at_period_end && (
                    <span className="ml-2 text-accent">· 기간 말 해지 예정</span>
                  )}
                </p>
              </div>
              <Link to="/pricing" className="btn btn-ghost px-4 py-2 text-xs">
                관리
              </Link>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-muted">구독 중인 플랜이 없습니다.</p>
              <Link to="/pricing" className="btn btn-primary px-4 py-2 text-xs">
                요금제 보기
              </Link>
            </div>
          )}
        </section>

        {/* api health */}
        <section className="animate-rise card p-5" style={{ animationDelay: "80ms" }}>
          <h2 className="section-title mb-3">백엔드 연결</h2>
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              {ok && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-up opacity-60" />
              )}
              <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${ok ? "bg-up" : "bg-down"}`} />
            </span>
            <span className="font-mono text-sm text-ink-muted">
              {ok ? "API 정상 · ok" : `연결 실패 · ${health.status}`}
            </span>
          </div>
        </section>
      </div>

      {/* market — polled client-side every 5s */}
      <LiveTickers exchange="upbit" intervalMs={5000} />

      {/* feature domains */}
      <section className="mt-8">
        <h2 className="section-title mb-3">서비스</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DOMAINS.map((d, i) => {
            const inner = (
              <>
                <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-surface-2 text-lg ring-1 ring-line">
                  {d.icon}
                </div>
                <h3 className="font-semibold">{d.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{d.desc}</p>
                <p className={`mt-4 text-xs ${d.href ? "text-brand" : "text-ink-faint"}`}>
                  {d.href ? "이동 →" : "준비 중"}
                </p>
              </>
            );
            const cls = "animate-rise card p-5";
            const style = { animationDelay: `${160 + i * 50}ms` };
            return d.href ? (
              <Link key={d.title} to={d.href} className={`${cls} card-hover`} style={style}>
                {inner}
              </Link>
            ) : (
              <div key={d.title} className={cls} style={style}>
                {inner}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
