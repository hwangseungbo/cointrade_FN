import { Link, useLocation } from 'react-router-dom'

type NavItem = { href: string; label: string }

export default function NavLinks({ items }: { items: NavItem[] }) {
  const { pathname } = useLocation()
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {items.map((it) => {
        const active = pathname === it.href || pathname.startsWith(it.href + '/')
        return (
          <Link
            key={it.href}
            to={it.href}
            className={`relative rounded-lg px-3 py-1.5 text-sm transition-colors ${
              active ? 'text-ink' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {it.label}
            <span
              className={`absolute inset-x-3 -bottom-px h-px origin-left bg-brand transition-transform duration-200 ${
                active ? 'scale-x-100' : 'scale-x-0'
              }`}
            />
          </Link>
        )
      })}
    </nav>
  )
}
