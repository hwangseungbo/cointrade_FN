import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

export default function Signup() {
  const { signup } = useAuth()
  const navigate = useNavigate()

  const [displayName, setDisplayName] = useState('')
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
    if (password.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다.')
      return
    }
    setPending(true)
    setError(null)
    try {
      await signup(email, password, displayName || undefined)
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : '회원가입에 실패했습니다.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-md items-center px-6 py-12">
      <div className="animate-rise card w-full p-8">
        <h1 className="text-2xl font-bold tracking-tight">회원가입</h1>
        <p className="mt-1 mb-6 text-sm text-ink-muted">자동매매를 시작할 계정을 만드세요.</p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            className="input"
            type="text"
            placeholder="이름 (선택)"
            autoComplete="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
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
            placeholder="비밀번호 (8자 이상)"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && (
            <p className="rounded-lg border border-down/30 bg-down/10 px-3 py-2 text-sm text-down">
              {error}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn btn-primary w-full py-3">
            {pending ? '가입 중…' : '회원가입'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          이미 계정이 있으신가요?{' '}
          <Link to="/login" className="link-brand font-medium">
            로그인
          </Link>
        </p>
      </div>
    </main>
  )
}
