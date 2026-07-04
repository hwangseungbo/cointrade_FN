import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-md items-center px-6 py-12">
      <div className="animate-rise card w-full p-10 text-center">
        <p className="text-6xl font-bold text-ink-faint">404</p>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">페이지를 찾을 수 없습니다.</h1>
        <p className="mt-2 text-sm text-ink-muted">
          요청하신 페이지가 존재하지 않거나 이동되었습니다.
        </p>
        <Link to="/" className="btn btn-primary mt-8 inline-block px-6 py-2.5">
          홈으로 돌아가기
        </Link>
      </div>
    </main>
  )
}
