import { apiFetch, ApiError } from '@/lib/api'

export type Order = {
  id: string
  exchange: string
  symbol: string
  side: string
  order_type: string
  price: number | null
  quantity: number
  status: string
  exchange_order_id: string | null
  error_message: string | null
  created_at: string
}

export type Preview = {
  symbol: string
  side: string
  quantity: number
  price: number
  estimated_value: number
  current_price: number | null
  within_limits: boolean
  warning: string | null
}

export type OrderInput = {
  exchange: string
  keyId?: string
  symbol: string
  side: string
  quantity: string
  price: string
}

export type PlaceResult = { status: string; detail?: string }

/** Recent orders for the current user. */
export async function getOrders(): Promise<Order[]> {
  return apiFetch<Order[]>('/orders')
}

/** Dry-run an order and return the server's cost/limit preview. */
export async function previewOrder(input: OrderInput): Promise<Preview> {
  const quantity = Number(input.quantity)
  const price = Number(input.price)
  if (!(quantity > 0) || !(price > 0)) throw new Error('수량과 가격을 올바르게 입력하세요.')

  try {
    return await apiFetch<Preview>('/orders/preview', {
      method: 'POST',
      json: { exchange: input.exchange, symbol: input.symbol, side: input.side, quantity, price },
    })
  } catch (e) {
    if (e instanceof ApiError) throw new Error('미리보기에 실패했습니다.')
    throw new Error('서버에 연결할 수 없습니다.')
  }
}

/** Place a real order. Requires an exchange key; the user has confirmed. */
export async function placeOrder(input: OrderInput): Promise<PlaceResult> {
  if (!input.keyId) throw new Error('거래소 키가 필요합니다.')

  try {
    const order = await apiFetch<{ status: string; error_message: string | null }>('/orders', {
      method: 'POST',
      json: {
        key_id: input.keyId,
        symbol: input.symbol,
        side: input.side,
        quantity: Number(input.quantity),
        price: Number(input.price),
        confirm: true, // the user clicked the explicit confirm button
      },
    })
    return { status: order.status, detail: order.error_message ?? undefined }
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 400 || e.status === 404) throw new Error(e.message || '주문이 거부되었습니다.')
      throw new Error('주문에 실패했습니다.')
    }
    throw new Error('서버에 연결할 수 없습니다.')
  }
}

/** Cancel an open order. */
export async function cancelOrder(orderId: string): Promise<void> {
  try {
    await apiFetch(`/orders/${orderId}/cancel`, { method: 'POST' })
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 400 || e.status === 404 || e.status === 502) {
        throw new Error(e.message || '취소에 실패했습니다.')
      }
      throw new Error('취소에 실패했습니다.')
    }
    throw new Error('서버에 연결할 수 없습니다.')
  }
}
