import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import NavLinks from './NavLinks'

const LOGGED_IN_NAV = [
  { href: '/dashboard', label: '대시보드' },
  { href: '/trading', label: '자동매매' },
  { href: '/strategies', label: '전략' },
  { href: '/assets', label: '자산' },
  { href: '/pricing', label: '요금제' },
]
const LOGGED_OUT_NAV = [{ href: '/pricing', label: '요금제' }]

function BrandMark() {
  return (
    <Link to="/" className="group flex items-center gap-2.5">
      <span className="relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand to-brand-2 shadow-[0_6px_18px_-6px_var(--color-brand)] transition-transform duration-200 group-hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 15l4-4 3 3 6-7" />
          <path d="M17 7h3v3" />
        </svg>
      </span>
      <span className="text-[15px] font-bold tracking-tight text-ink">
        Trade<span className="text-brand">Coin</span>
      </span>
    </Link>
  )
}

export default function SiteHeader() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/70 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <BrandMark />
          <NavLinks items={user ? LOGGED_IN_NAV : LOGGED_OUT_NAV} />
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden max-w-[14rem] truncate text-xs text-ink-faint sm:block">
                {user.email}
              </span>
              <button type="button" onClick={handleLogout} className="btn btn-ghost px-3 py-1.5 text-xs">
                로그아웃
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost px-3.5 py-1.5 text-xs">
                로그인
              </Link>
              <Link to="/signup" className="btn btn-primary px-3.5 py-1.5 text-xs">
                회원가입
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
