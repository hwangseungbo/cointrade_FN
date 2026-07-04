// Human-friendly indicator names + parameter descriptions (Korean), so the UI never
// shows raw keys / JSON like `bollinger {"mult":2,"period":20}` to end users.

export const INDICATOR_LABELS: Record<string, string> = {
  rsi: "RSI",
  sma_cross: "이동평균 교차",
  ema_cross: "EMA 교차",
  bollinger: "볼린저밴드",
  macd: "MACD",
  stochastic: "스토캐스틱",
};

export function indicatorLabel(key: unknown): string {
  return typeof key === "string" ? (INDICATOR_LABELS[key] ?? key) : "-";
}

export const TIMEFRAME_LABELS: Record<string, string> = {
  "5m": "5분봉",
  "15m": "15분봉",
  "1h": "1시간봉",
  "4h": "4시간봉",
  "1d": "일봉",
  "1w": "주봉",
};

export function timeframeLabel(tf: unknown): string {
  return typeof tf === "string" ? (TIMEFRAME_LABELS[tf] ?? tf) : "-";
}

/** e.g. "기간 20 · 표준편차 2배" for bollinger. Empty string for unknown indicators. */
export function formatIndicatorParams(indicator: unknown, params: unknown): string {
  const p = (params ?? {}) as Record<string, unknown>;
  const s = (v: unknown, d = "") => (v == null ? d : String(v));
  switch (indicator) {
    case "rsi":
      return `기간 ${s(p.period, "14")} · 매수 ${s(p.buy_below, "30")} 이하 · 매도 ${s(p.sell_above, "70")} 이상`;
    case "sma_cross":
    case "ema_cross":
      return `단기 ${s(p.fast)} · 장기 ${s(p.slow)}`;
    case "bollinger":
      return `기간 ${s(p.period, "20")} · 표준편차 ${s(p.mult, "2")}배`;
    case "macd":
      return `단기 ${s(p.fast, "12")} · 장기 ${s(p.slow, "26")} · 시그널 ${s(p.signal, "9")}`;
    case "stochastic":
      return `%K ${s(p.k, "14")} · %D ${s(p.d, "3")} · 매수 ${s(p.buy_below, "20")} 이하 · 매도 ${s(p.sell_above, "80")} 이상`;
    default:
      return "";
  }
}

/** "볼린저밴드 · 기간 20 · 표준편차 2배" */
export function formatIndicator(indicator: unknown, params: unknown): string {
  const detail = formatIndicatorParams(indicator, params);
  const label = indicatorLabel(indicator);
  return detail ? `${label} · ${detail}` : label;
}
