import { apiFetch } from '@/lib/api'

export type Ticker = {
  symbol: string
  base: string
  last: number
  change_pct: number | null
  high: number | null
  low: number | null
  quote_volume: number | null
}

export type MarketTickers = {
  ok: boolean
  exchange: string
  tickers: Ticker[]
  detail: string | null
}

// Public market data — no auth token needed.
export async function getTickers(exchange = 'upbit'): Promise<MarketTickers> {
  return apiFetch<MarketTickers>(`/market/tickers?exchange=${exchange}`, { auth: false })
}
