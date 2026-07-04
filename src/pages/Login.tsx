import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

/** Only allow internal redirect targets (mirrors the server-side safeNext logic). */
function safeNext(value: string): string {
  if (value.startsWith('/') && !value.startsWith('//')) return value
  return '/dashboard'
}

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = safeNext(searchParams.get('next') ?? '')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!email || !password) {
      setError('이메일과 비밀번호를 입력하세요.')
      return
    }
    setPending(true)
    setError(null)
    try {
      await login(email, password)
      navigate(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-md items-center px-6 py-12">
      <div className="animate-rise card w-full p-8">
        <h1 className="text-2xl font-bold tracking-tight">로그인</h1>
        <p className="mt-1 mb-6 text-sm text-ink-muted">TradeCoin 계정으로 로그인하세요.</p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            className="input"
            type="email"
            placeholder="이메일"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="input"
            type="password"
            placeholder="비밀번호"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && (
            <p className="rounded-lg border border-down/30 bg-down/10 px-3 py-2 text-sm text-down">
              {error}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn btn-primary w-full py-3">
            {pending ? '로그인 중…' : '로그인'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          계정이 없으신가요?{' '}
          <Link to="/signup" className="link-brand font-medium">
            회원가입
          </Link>
        </p>
      </div>
    </main>
  )
}
