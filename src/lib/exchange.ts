import { apiFetch, ApiError } from '@/lib/api'

export type ExchangeKey = {
  id: string
  exchange: string
  label: string
  status: string
  api_key_preview: string
  last_checked_at: string | null
  created_at: string
}

export type Balance = { currency: string; free: number; used: number; total: number }
export type BalancesResult = { ok: boolean; balances: Balance[]; detail: string | null }

export type AddKeyInput = {
  exchange: string
  label: string
  api_key: string
  api_secret: string
}

/** All exchange API keys registered by the current user. */
export async function listKeys(): Promise<ExchangeKey[]> {
  return apiFetch<ExchangeKey[]>('/exchange-keys')
}

/** Balances for a given key. Throws on error (e.g. rejected key / IP allowlist). */
export async function getBalances(keyId: string): Promise<BalancesResult> {
  return apiFetch<BalancesResult>(`/exchange-keys/${keyId}/balances`)
}

/** Register a new exchange API key. */
export async function addKey(input: AddKeyInput): Promise<void> {
  const payload = {
    exchange: input.exchange,
    label: input.label.trim() || 'default',
    api_key: input.api_key.trim(),
    api_secret: input.api_secret.trim(),
  }
  if (!payload.api_key || !payload.api_secret) {
    throw new Error('API 키와 시크릿을 입력하세요.')
  }

  try {
    await apiFetch('/exchange-keys', { method: 'POST', json: payload })
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 409) throw new Error('같은 거래소·라벨의 키가 이미 있습니다.')
      if (e.status === 422) throw new Error('입력값을 확인하세요 (키/시크릿 8자 이상).')
      if (e.status === 402) throw new Error('구독이 필요합니다.')
      throw new Error('키 등록에 실패했습니다.')
    }
    throw new Error('서버에 연결할 수 없습니다.')
  }
}

/** Re-verify a key against the exchange (updates its status). */
export async function verifyKey(keyId: string): Promise<void> {
  await apiFetch(`/exchange-keys/${keyId}/verify`, { method: 'POST' })
}

/** Delete a key. */
export async function deleteKey(keyId: string): Promise<void> {
  await apiFetch(`/exchange-keys/${keyId}`, { method: 'DELETE' })
}
