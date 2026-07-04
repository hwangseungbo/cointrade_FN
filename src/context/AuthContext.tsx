import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { ReactNode } from 'react'
import { apiFetch, setToken, clearToken, getToken, API_BASE } from '@/lib/api'

export type CurrentUser = {
  id: string
  email: string
  display_name: string | null
  role: string
  is_active: boolean
  created_at: string
}

type AuthContextValue = {
  user: CurrentUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string, displayName?: string) => Promise<void>
  logout: () => void
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

async function fetchToken(email: string, password: string): Promise<string> {
  // The API's OAuth2 form expects `username` (we use the email).
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ username: email, password }),
  })
  if (!res.ok) {
    if (res.status === 400 || res.status === 401) {
      throw new Error('이메일 또는 비밀번호가 올바르지 않습니다.')
    }
    throw new Error('로그인에 실패했습니다.')
  }
  const data = (await res.json()) as { access_token: string }
  return data.access_token
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const me = await apiFetch<CurrentUser>('/auth/me')
      setUser(me)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const login = useCallback(
    async (email: string, password: string) => {
      const token = await fetchToken(email, password)
      setToken(token)
      await refresh()
    },
    [refresh],
  )

  const signup = useCallback(
    async (email: string, password: string, displayName?: string) => {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, display_name: displayName || null }),
      })
      if (res.status === 409) throw new Error('이미 가입된 이메일입니다.')
      if (res.status === 422) throw new Error('입력값을 확인하세요 (비밀번호 8자 이상).')
      if (!res.ok) throw new Error('회원가입에 실패했습니다.')
      // Auto-login after successful registration.
      const token = await fetchToken(email, password)
      setToken(token)
      await refresh()
    },
    [refresh],
  )

  const logout = useCallback(() => {
    clearToken()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
