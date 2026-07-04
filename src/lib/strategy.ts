import { apiFetch } from "@/lib/api";

export type StrategyVersion = {
  id: string;
  version_number: number;
  source_code: string | null;
  visual_definition: Record<string, unknown> | null;
  params_schema: Record<string, unknown>;
  changelog: string | null;
  created_at: string;
};

export type Strategy = {
  id: string;
  name: string;
  description: string | null;
  kind: string;
  visibility: string;
  status: string;
  current_version: StrategyVersion | null;
  created_at: string;
  updated_at: string;
};

export type StrategyListItem = {
  id: string;
  name: string;
  kind: string;
  visibility: string;
  status: string;
  updated_at: string;
  config: Record<string, unknown> | null;
};

export type Preset = {
  key: string;
  name: string;
  summary: string;
  description: string;
  category: string; // scalping | short | mid | long
  horizon_label: string; // 초단기 | 단기 | 중장기 | 장기
  frequency: string;
  indicator: string;
  params: Record<string, unknown>;
  timeframe: string;
  stop_loss_pct: number;
  take_profit_pct: number;
  max_trades_per_day: number;
  risk: string;
  tags: string[];
};

export type Backtest = {
  id: string;
  symbol: string;
  status: string;
  params: Record<string, unknown>;
  total_return: number | null;
  max_drawdown: number | null;
  win_rate: number | null;
  trade_count: number | null;
  metrics: Record<string, unknown>;
  period_start: string | null;
  period_end: string | null;
  created_at: string;
  completed_at: string | null;
};

// ---- Reads (throw on error; consumed via react-query) ----------------------

export async function getPresets(): Promise<Preset[]> {
  return apiFetch<Preset[]>("/strategies/presets");
}

export async function getStrategies(): Promise<StrategyListItem[]> {
  return apiFetch<StrategyListItem[]>("/strategies");
}

export async function getStrategy(id: string): Promise<Strategy> {
  return apiFetch<Strategy>(`/strategies/${id}`);
}

export async function getStrategyVersions(id: string): Promise<StrategyVersion[]> {
  return apiFetch<StrategyVersion[]>(`/strategies/${id}/versions`);
}

export async function getBacktests(id: string): Promise<Backtest[]> {
  return apiFetch<Backtest[]>(`/strategies/${id}/backtests`);
}

// ---- Mutations (perform the write via apiFetch; throw on error) ------------

export type CreateStrategyInput = {
  name: string;
  description: string | null;
  kind: string;
  visibility: string;
  source_code: string | null;
};

export async function createStrategy(input: CreateStrategyInput): Promise<{ id: string }> {
  return apiFetch<{ id: string }>("/strategies", { method: "POST", json: input });
}

export async function createStrategyFromPreset(presetKey: string): Promise<{ id: string }> {
  return apiFetch<{ id: string }>("/strategies/from-preset", {
    method: "POST",
    json: { preset_key: presetKey },
  });
}

export type EditStrategyInput = {
  name: string | null;
  description: string | null;
  visibility: string | null;
  status: string | null;
};

export async function editStrategy(
  strategyId: string,
  input: EditStrategyInput,
): Promise<Strategy> {
  return apiFetch<Strategy>(`/strategies/${strategyId}`, { method: "PATCH", json: input });
}

export type AddVersionInput = {
  source_code: string | null;
  changelog: string | null;
};

export async function addVersion(
  strategyId: string,
  input: AddVersionInput,
): Promise<StrategyVersion> {
  return apiFetch<StrategyVersion>(`/strategies/${strategyId}/versions`, {
    method: "POST",
    json: input,
  });
}

export async function deleteStrategy(strategyId: string): Promise<void> {
  await apiFetch<void>(`/strategies/${strategyId}`, { method: "DELETE" });
}

export type BacktestInput = {
  indicator: string;
  params: Record<string, number>;
  symbol: string;
  timeframe: string;
  limit: number;
  fee_rate: number;
  slippage_rate: number;
  stop_loss_pct: number | null;
  take_profit_pct: number | null;
};

export async function runBacktest(
  strategyId: string,
  input: BacktestInput,
): Promise<Backtest> {
  return apiFetch<Backtest>(`/strategies/${strategyId}/backtest`, {
    method: "POST",
    json: input,
  });
}
