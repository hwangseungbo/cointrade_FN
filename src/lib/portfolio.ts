import { apiFetch } from "@/lib/api";

export type MonthlyPnl = {
  month: string; // "YYYY-MM" (KST)
  pnl_krw: number;
  trade_count: number;
};

export type DailyPnl = {
  date: string; // "YYYY-MM-DD" (KST)
  pnl_krw: number;
  cumulative_pnl_krw: number;
};

export type SessionPnl = {
  session_id: string;
  symbol: string;
  mode: string; // "paper" | "live"
  status: string; // "active" | "paused" | "stopped"
  realized_pnl_krw: number;
  trade_count: number;
  in_position: boolean;
  position_qty: number;
  entry_price: number | null;
  current_price: number | null;
  position_value_krw: number | null;
  unrealized_pnl_krw: number | null;
};

export type Portfolio = {
  total_realized_pnl_krw: number;
  total_unrealized_pnl_krw: number;
  total_equity_pnl_krw: number;
  unrealized_available: boolean;
  today_pnl_krw: number;
  this_month_pnl_krw: number;
  this_year_pnl_krw: number;
  closed_trade_count: number;
  win_count: number;
  loss_count: number;
  win_rate: number | null;
  best_trade_krw: number | null;
  worst_trade_krw: number | null;
  open_position_count: number;
  session_count: number;
  active_session_count: number;
  monthly: MonthlyPnl[];
  daily: DailyPnl[];
  by_session: SessionPnl[];
};

export async function getPortfolio(): Promise<Portfolio> {
  return apiFetch<Portfolio>("/portfolio");
}
