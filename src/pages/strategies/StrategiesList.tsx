import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { getPresets, getStrategies } from "@/lib/strategy";

import CreateStrategyForm from "./CreateStrategyForm";
import PresetGallery from "./PresetGallery";

const VISIBILITY_LABELS: Record<string, string> = {
  private: "비공개",
  unlisted: "링크 공유",
  public: "공개",
};
const STATUS_LABELS: Record<string, string> = {
  draft: "초안",
  active: "활성",
  archived: "보관",
};

export default function StrategiesList() {
  const strategiesQuery = useQuery({ queryKey: ["strategies"], queryFn: getStrategies });
  const presetsQuery = useQuery({ queryKey: ["presets"], queryFn: getPresets });

  const strategies = strategiesQuery.data ?? [];
  const presets = presetsQuery.data ?? [];

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="animate-rise mb-8">
        <h1 className="text-2xl font-bold tracking-tight">전략 개발 센터</h1>
        <p className="mt-1 text-sm text-ink-muted">추천 전략으로 바로 시작하거나, 직접 만들어 백테스트하세요.</p>
      </header>

      {presets.length > 0 && (
        <section className="animate-rise mb-10" style={{ animationDelay: "40ms" }}>
          <h2 className="text-base font-semibold">추천 전략 — 바로 시작</h2>
          <p className="mb-4 mt-1 text-xs text-ink-faint">
            직접 만들기 어렵다면, 검증된 매매기법을 한 번에 추가하세요. 추가하면 바로 백테스트하고 자동매매에 쓸 수 있습니다.
          </p>
          <PresetGallery presets={presets} />
        </section>
      )}

      <section className="animate-rise card mb-8 p-5" style={{ animationDelay: "80ms" }}>
        <h2 className="section-title mb-4">직접 만들기</h2>
        <CreateStrategyForm />
      </section>

      <section>
        <h2 className="section-title mb-3">내 전략</h2>
        {strategiesQuery.isLoading ? (
          <p className="text-sm text-ink-faint">불러오는 중…</p>
        ) : strategiesQuery.isError ? (
          <p className="text-sm text-down">전략을 불러오지 못했습니다.</p>
        ) : strategies.length === 0 ? (
          <p className="text-sm text-ink-faint">아직 전략이 없습니다. 위에서 만들어 보세요.</p>
        ) : (
          <ul className="space-y-3">
            {strategies.map((s) => {
              const preset = (s.config as { preset?: string } | null)?.preset;
              return (
                <li key={s.id}>
                  <Link to={`/strategies/${s.id}`} className="card card-hover block p-4">
                    <p className="flex items-center gap-2 font-medium">
                      {s.name}
                      {preset && <span className="badge badge-brand">프리셋</span>}
                    </p>
                    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="chip">{s.kind === "visual" ? "비주얼" : "코드"}</span>
                      <span className="chip">{VISIBILITY_LABELS[s.visibility] ?? s.visibility}</span>
                      <span className="chip">{STATUS_LABELS[s.status] ?? s.status}</span>
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
