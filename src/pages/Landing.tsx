import { Link } from 'react-router-dom'

const FEATURES = [
  {
    icon: '🤖',
    title: 'API 자동매매',
    desc: '업비트·빗썸 API로 전략을 스케줄에 따라 자동 실행. 페이퍼(모의)로 안전하게 시작하세요.',
  },
  {
    icon: '🧩',
    title: '추천 전략 프리셋',
    desc: 'RSI·볼린저·MACD·이동평균 등 검증된 매매기법을 클릭 한 번으로 내 전략에 추가.',
  },
  {
    icon: '📈',
    title: '백테스팅',
    desc: '과거 시세로 시뮬레이션. 수수료·슬리피지·손절/익절까지 반영해 기대값을 검증합니다.',
  },
  {
    icon: '🛡️',
    title: '리스크 가드레일',
    desc: '패닉셀 금지, 하드 손절, 일일 거래 한도, 주문금액 상한 — 원칙을 코드로 강제합니다.',
  },
  {
    icon: '💹',
    title: '실시간 시세·자산',
    desc: '주요 KRW 코인 현재가와 내 잔고·손익을 한눈에. 다중 거래소를 하나로.',
  },
  {
    icon: '🏆',
    title: '전략 마켓플레이스',
    desc: '전략을 공개해 랭킹에 오르고, 수익을 8:2로 분배받는 생태계 (준비 중).',
  },
]

const STEPS = [
  { n: '01', t: '전략 선택', d: '추천 프리셋을 고르거나 직접 만들기' },
  { n: '02', t: '백테스트', d: '과거 데이터로 수익성·리스크 검증' },
  { n: '03', t: '페이퍼 → 라이브', d: '모의로 확인한 뒤 소액 실전으로' },
]

export default function Landing() {
  return (
    <main className="mx-auto max-w-6xl px-6">
      {/* hero */}
      <section className="relative flex flex-col items-center pb-16 pt-20 text-center sm:pt-28">
        <span className="animate-rise chip mb-6 gap-1.5" style={{ animationDelay: '40ms' }}>
          <span className="h-1.5 w-1.5 rounded-full bg-up" />
          업비트 · 빗썸 연동 지원
        </span>
        <h1
          className="animate-rise max-w-3xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl"
          style={{ animationDelay: '80ms' }}
        >
          코인 자동매매를
          <br />
          <span className="text-gradient">전략으로, 안전하게.</span>
        </h1>
        <p
          className="animate-rise mt-5 max-w-xl text-balance text-base text-ink-muted sm:text-lg"
          style={{ animationDelay: '140ms' }}
        >
          검증된 매매 전략을 골라 백테스트하고, 페이퍼 모드로 확인한 뒤 자동으로 실행하세요.
          트레이딩 원칙을 코드로 지켜주는 현물 자동매매 플랫폼.
        </p>
        <div
          className="animate-rise mt-8 flex flex-wrap items-center justify-center gap-3"
          style={{ animationDelay: '200ms' }}
        >
          <Link to="/signup" className="btn btn-primary px-6 py-3 text-[15px]">
            무료로 시작하기
          </Link>
          <Link to="/pricing" className="btn btn-ghost px-6 py-3 text-[15px]">
            요금제 보기
          </Link>
        </div>
      </section>

      {/* features */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => (
          <div
            key={f.title}
            className="card card-hover animate-rise p-6"
            style={{ animationDelay: `${120 + i * 60}ms` }}
          >
            <div className="mb-3 grid h-11 w-11 place-items-center rounded-xl bg-surface-2 text-xl ring-1 ring-line">
              {f.icon}
            </div>
            <h3 className="text-base font-semibold">{f.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* flow */}
      <section className="mt-16">
        <h2 className="text-center text-lg font-semibold">이렇게 시작합니다</h2>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="card relative overflow-hidden p-6">
              <span className="pointer-events-none absolute -right-2 -top-4 font-mono text-6xl font-bold text-line-strong/40">
                {s.n}
              </span>
              <p className="relative text-base font-semibold text-brand">{s.t}</p>
              <p className="relative mt-1 text-sm text-ink-muted">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* cta */}
      <section className="my-20">
        <div className="card relative overflow-hidden px-8 py-12 text-center">
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              background:
                'radial-gradient(30rem 16rem at 50% 0%, color-mix(in oklab, var(--color-brand) 22%, transparent), transparent 70%)',
            }}
          />
          <h2 className="relative text-2xl font-bold sm:text-3xl">지금, 페이퍼 모드로 안전하게</h2>
          <p className="relative mx-auto mt-3 max-w-md text-sm text-ink-muted">
            돈을 넣지 않고 실제 시세로 전략을 검증할 수 있습니다. 계정을 만들고 첫 전략을 돌려보세요.
          </p>
          <Link to="/signup" className="btn btn-primary relative mt-7 px-6 py-3 text-[15px]">
            무료로 시작하기
          </Link>
        </div>
      </section>
    </main>
  )
}
