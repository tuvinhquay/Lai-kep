export type MarketQuote = {
  id: string;
  label: string;
  value: number;
  unit: string;
  changePercent?: number;
  source: string;
  updatedAt: number;
  kind: "price" | "fx";
  stale?: boolean;
};

export type MarketSnapshot = {
  quotes: MarketQuote[];
  usdVnd: number | null;
  updatedAt: number;
};

const CACHE_KEY = "q89-market-snapshot-v2";
const CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export function readMarketCache(): MarketSnapshot | null {
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MarketSnapshot;
    if (!parsed || !Array.isArray(parsed.quotes) || !Number.isFinite(parsed.updatedAt)) return null;
    if (Date.now() - parsed.updatedAt > CACHE_MAX_AGE) return null;
    return parsed;
  } catch { return null; }
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(9000) });
  if (!response.ok) throw new Error("Market source unavailable");
  return response.json() as Promise<T>;
}

type ExchangeRateResponse = { rates?: { VND?: number } };

export async function fetchMarketSnapshot(): Promise<MarketSnapshot> {
  const updatedAt = Date.now();
  const response = await getJson<ExchangeRateResponse>("https://open.er-api.com/v6/latest/USD");
  const usdVnd = Number(response.rates?.VND);
  if (!Number.isFinite(usdVnd) || usdVnd <= 0) throw new Error("Không lấy được tỷ giá USD/VND.");
  const snapshot: MarketSnapshot = {
    quotes: [{ id: "usd-vnd", label: "USD/VND", value: usdVnd, unit: "₫", source: "ExchangeRate API", updatedAt, kind: "fx" }],
    usdVnd,
    updatedAt,
  };
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot)); } catch { /* Storage may be full or disabled. */ }
  return snapshot;
}
