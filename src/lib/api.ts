// Central API client for the TradeCoin backend (FastAPI).
// Replaces the Next.js server actions / httpOnly-cookie model with a client-side
// Bearer token kept in localStorage.

// Use a truthy check (not ??): CI passes VITE_API_URL as an empty string when the
// Actions variable is unset, and "" is not nullish — so ?? would keep "" and every
// request would resolve relative to the page origin (GitHub Pages) instead of the API.
const RAW_API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.trim()
export const API_BASE = (
  RAW_API_URL && RAW_API_URL.length > 0 ? RAW_API_URL : 'http://localhost:8000'
).replace(/\/$/, '')

export const TOKEN_KEY = 'access_token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}
export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}
export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type ApiOptions = Omit<RequestInit, 'body'> & {
  /** Attach the Bearer token (default true). Set false for public endpoints. */
  auth?: boolean
  /** JSON body — serialized automatically with the right Content-Type. */
  json?: unknown
  /** Raw body (form-urlencoded, FormData, etc.). Takes precedence over `json`. */
  body?: BodyInit
}

/**
 * Fetch a JSON endpoint. Throws {@link ApiError} on non-2xx.
 * On 401 it clears the token and redirects to the login route.
 */
export async function apiFetch<T = unknown>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { auth = true, json, body, headers, ...rest } = opts
  const h = new Headers(headers)

  let finalBody = body
  if (json !== undefined && finalBody === undefined) {
    h.set('Content-Type', 'application/json')
    finalBody = JSON.stringify(json)
  }

  if (auth) {
    const token = getToken()
    if (token) h.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${API_BASE}${path}`, { ...rest, headers: h, body: finalBody })

  if (res.status === 401) {
    clearToken()
    if (!location.hash.startsWith('#/login')) {
      const next = encodeURIComponent(location.hash.slice(1) || '/')
      location.hash = `#/login?next=${next}`
    }
    throw new ApiError(401, '인증이 만료되었습니다. 다시 로그인하세요.')
  }

  if (!res.ok) {
    let detail: string = res.statusText
    try {
      const data = await res.json()
      if (data && typeof data.detail === 'string') detail = data.detail
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, detail)
  }

  if (res.status === 204) return undefined as T
  const contentType = res.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) return (await res.json()) as T
  return (await res.text()) as unknown as T
}
