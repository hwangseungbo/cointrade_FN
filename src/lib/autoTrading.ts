import { apiFetch, ApiError } from '@/lib/api'
import type { Order } from '@/lib/order'

export type AutoSummary = {
  trade_count: number
  realized_pnl_krw: number
  in_position: boolean
  position_qty: number
  entry_price: number | null
}

export type AutoSession = {
  id: string
  strategy_version_id: string
  exchange: string
  symbol: string
  mode: string // "paper" | "live"
  status: string // "active" | "paused" | "stopped"
  params: Record<string, unknown>
  stop_loss_config: Record<string, unknown> | null
  started_at: string | null
  stopped_at: string | null
  last_ran_at: string | null
  created_at: string
  summary: AutoSummary | null
  orders: Order[] | null
}

export type CreateAutoInput = {
  strategy_id: string
  exchange: string
  symbol: string
  timeframe: string
  mode: string
  indicator: string
  indicator_params: Record<string, number>
  key_id: string | null
  order_value_krw: number
  max_trades_per_day: number
  stop_loss_pct: number | null
  take_profit_pct: number | null
  fee_rate: number
  slippage_rate: number
}

export type UpdateAutoInput = {
  timeframe: string
  indicator: string
  indicator_params: Record<string, number>
  order_value_krw: number
  max_trades_per_day: number
  stop_loss_pct: number | null
  take_profit_pct: number | null
  fee_rate: number
  slippage_rate: number
}

export type TickInfo = {
  action: string
  reason: string
  signal: string | null
  price: number | null
  order_status: string | null
}

/** Map a failed control/create request to the same Korean copy the app used. */
function requestError(e: unknown): Error {
  if (e instanceof ApiError) {
    if (e.status === 400 || e.status === 402 || e.status === 404) {
      return new Error(e.message || '요청이 거부되었습니다.')
    }
    return new Error('요청에 실패했습니다.')
  }
  return new Error('서버에 연결할 수 없습니다.')
}

/** All auto-trading sessions for the current user. */
export async function getAutoSessions(): Promise<AutoSession[]> {
  return apiFetch<AutoSession[]>('/auto/sessions')
}

/** A single session, including its summary and orders. */
export async function getSession(id: string): Promise<AutoSession> {
  return apiFetch<AutoSession>(`/auto/sessions/${id}`)
}

/**
 * Create a new auto-trading session and return it.
 * Lets the raw {@link ApiError} propagate so callers can read `.status`/`.message`.
 */
export async function createAutoSession(input: CreateAutoInput): Promise<AutoSession> {
  return apiFetch<AutoSession>('/auto/sessions', { method: 'POST', json: input })
}

/** Update a paused session's tunable config. */
export async function updateSession(id: string, input: UpdateAutoInput): Promise<AutoSession> {
  try {
    return await apiFetch<AutoSession>(`/auto/sessions/${id}`, { method: 'PATCH', json: input })
  } catch (e) {
    if (e instanceof ApiError) throw new Error(e.message || '설정 변경에 실패했습니다.')
    throw new Error('서버에 연결할 수 없습니다.')
  }
}

export async function pauseSession(id: string): Promise<void> {
  try {
    await apiFetch(`/auto/sessions/${id}/pause`, { method: 'POST' })
  } catch (e) {
    throw requestError(e)
  }
}

/** Resume a paused session, or restart a stopped one. */
export async function resumeSession(id: string): Promise<void> {
  try {
    await apiFetch(`/auto/sessions/${id}/resume`, { method: 'POST' })
  } catch (e) {
    throw requestError(e)
  }
}

export async function stopSession(id: string): Promise<void> {
  try {
    await apiFetch(`/auto/sessions/${id}/stop`, { method: 'POST' })
  } catch (e) {
    throw requestError(e)
  }
}

export async function deleteSession(id: string): Promise<void> {
  try {
    await apiFetch(`/auto/sessions/${id}`, { method: 'DELETE' })
  } catch (e) {
    if (e instanceof ApiError) throw new Error(e.message || '삭제에 실패했습니다.')
    throw new Error('서버에 연결할 수 없습니다.')
  }
}

/** Run one manual evaluation ("tick") and return what it decided. */
export async function tickSession(id: string): Promise<TickInfo> {
  try {
    return await apiFetch<TickInfo>(`/auto/sessions/${id}/tick`, { method: 'POST' })
  } catch (e) {
    throw requestError(e)
  }
}
