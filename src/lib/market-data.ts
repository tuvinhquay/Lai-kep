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

const CACHE_KEY = "q89-market-snapshot-v1";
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

function saveMarketCache(snapshot: MarketSnapshot) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot)); } catch { /* Storage may be full or disabled. */ }
}

type OkxTickerResponse = { code?: string; data?: Array<{ last?: string; open24h?: string }> };
type GoldPriceResponse = { price?: number | string; ch?: number | string };
type ExchangeRateResponse = { rates?: { VND?: number } };

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(9000) });
  if (!response.ok) throw new Error("Market source unavailable");
  return response.json() as Promise<T>;
}

export async function fetchMarketSnapshot(): Promise<MarketSnapshot> {
  const updatedAt = Date.now();
  const results = await Promise.allSettled([
    getJson<OkxTickerResponse>("https://www.okx.com/api/v5/market/ticker?instId=USDT-USDC"),
    getJson<OkxTickerResponse>("https://www.okx.com/api/v5/market/ticker?instId=USDG-USDT"),
    getJson<GoldPriceResponse>("https://api.gold-api.com/price/XAU"),
    getJson<ExchangeRateResponse>("https://open.er-api.com/v6/latest/USD"),
  ]);

  const quotes: MarketQuote[] = [];
  const okxUsdtUsdc = results[0];
  if (okxUsdtUsdc.status === "fulfilled" && okxUsdtUsdc.value?.code === "0" && okxUsdtUsdc.value?.data?.[0]) {
    const item = okxUsdtUsdc.value.data[0];
    quotes.push({ id: "okx-usdt-usdc", label: "OKX USDT/USDC", value: Number(item.last), unit: "USDC", changePercent: item.open24h ? (Number(item.last) / Number(item.open24h) - 1) * 100 : undefined, source: "OKX Spot", updatedAt, kind: "price" });
  }
  const okxUsdg = results[1];
  if (okxUsdg.status === "fulfilled" && okxUsdg.value?.code === "0" && okxUsdg.value?.data?.[0]) {
    const item = okxUsdg.value.data[0];
    quotes.push({ id: "okx-usdg-usdt", label: "OKX USDG/USDT", value: Number(item.last), unit: "USDT", changePercent: item.open24h ? (Number(item.last) / Number(item.open24h) - 1) * 100 : undefined, source: "OKX Spot", updatedAt, kind: "price" });
  }
  const gold = results[2];
  if (gold.status === "fulfilled" && Number.isFinite(Number(gold.value?.price))) {
    quotes.push({ id: "gold-xau", label: "Vàng quốc tế XAU", value: Number(gold.value.price), unit: "USD/oz", source: "Gold API · giá spot", updatedAt, kind: "price" });
  }
  let usdVnd: number | null = null;
  const fx = results[3];
  if (fx.status === "fulfilled") {
    const fxRate = Number(fx.value.rates?.VND);
    if (Number.isFinite(fxRate) && fxRate > 0) {
      usdVnd = fxRate;
      quotes.push({ id: "usd-vnd", label: "USD/VND", value: fxRate, unit: "₫", source: "ExchangeRate API", updatedAt, kind: "fx" });
    }
  }
  const previous = readMarketCache();
  if (previous) {
    for (const oldQuote of previous.quotes) {
      if (!quotes.some((quote) => quote.id === oldQuote.id)) quotes.push({ ...oldQuote, stale: true });
    }
    if (usdVnd === null) usdVnd = previous.usdVnd;
  }
  if (!quotes.length) throw new Error("Không lấy được dữ liệu thị trường.");
  const snapshot = { quotes, usdVnd, updatedAt };
  saveMarketCache(snapshot);
  return snapshot;
}
