export type DailyMoneyTransaction = { id: string; date: string; kind: "deposit" | "withdrawal"; amount: number; note: string };
export type DailyInterestSettings = { initialBalance: number; annualRate: number; startDate: string; transactions: DailyMoneyTransaction[]; holidays: string[] };
export type DailyInterestRow = { date: string; openingBalance: number; deposits: number; withdrawals: number; interest: number; closingBalance: number; creditedOn: string };
export type MarketAsset = { id: string; symbol: string; name: string; unit: string; price: number | null; previousPrice: number | null; updatedAt: string | null; source: "manual" | "automatic" | "none"; visible: boolean; custom?: boolean };
export type ZaloPayCheckin = { date: string; coins?: number; note: string };
export const defaultMarketAssets: MarketAsset[] = [
  { id: "usd-vnd", symbol: "USDVND", name: "USD/VND", unit: "VND", price: null, previousPrice: null, updatedAt: null, source: "none", visible: true },
  { id: "gold-sjc", symbol: "SJC", name: "Vàng miếng SJC", unit: "đ/lượng", price: null, previousPrice: null, updatedAt: null, source: "none", visible: true },
  { id: "gold-ring", symbol: "GOLD-RING", name: "Vàng nhẫn", unit: "đ/lượng", price: null, previousPrice: null, updatedAt: null, source: "none", visible: true },
  { id: "silver", symbol: "XAG", name: "Bạc", unit: "USD/oz", price: null, previousPrice: null, updatedAt: null, source: "none", visible: true },
  { id: "gold-xau", symbol: "XAU", name: "Vàng giao ngay", unit: "USD/oz", price: null, previousPrice: null, updatedAt: null, source: "none", visible: true },
  { id: "usdt", symbol: "USDT", name: "Tether", unit: "USD", price: null, previousPrice: null, updatedAt: null, source: "none", visible: false },
  { id: "btc", symbol: "BTC", name: "Bitcoin", unit: "USD", price: null, previousPrice: null, updatedAt: null, source: "none", visible: false },
  // Mã cổ phiếu tham khảo trên thị trường Việt Nam; khả năng giao dịch thực tế phụ thuộc danh mục DNSE/ZaloPay tại thời điểm tra cứu.
  ...["ACB","FPT","GAS","HPG","MBB","MWG","SSI","STB","TCB","VCB","VHM","VIC","VNM","VPB","VRE"].map((symbol) => ({
    id: "stock-" + symbol.toLowerCase(), symbol, name: symbol, unit: "nghìn đồng/cp",
    price: null, previousPrice: null, updatedAt: null, source: "none" as const, visible: true,
  })),
];
const parseLocalDay = (day: string) => { const [y,m,d] = day.split("-").map(Number); return new Date(y, m - 1, d, 12); };
export const formatLocalDay = (date: Date) => [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
export const defaultDailyInterest: DailyInterestSettings = { initialBalance: 0, annualRate: 4, startDate: formatLocalDay(new Date()), transactions: [], holidays: [] };
const plusDay = (date: Date) => { const next = new Date(date); next.setDate(next.getDate()+1); return next; };
export function isBusinessDay(day: string, holidays: string[] = []) { const d=parseLocalDay(day).getDay(); return d!==0 && d!==6 && !holidays.includes(day); }
export function nextBusinessDay(day: string, holidays: string[] = []) { let date=parseLocalDay(day); do { date=plusDay(date); } while (!isBusinessDay(formatLocalDay(date), holidays)); return formatLocalDay(date); }
export function effectiveTransactionDate(transaction: DailyMoneyTransaction, holidays: string[] = []) {
  if (transaction.kind === "deposit") return nextBusinessDay(transaction.date, holidays);
  return isBusinessDay(transaction.date, holidays) ? transaction.date : nextBusinessDay(transaction.date, holidays);
}
export function simulateDailyInterest(settings: DailyInterestSettings, today = formatLocalDay(new Date())): { rows: DailyInterestRow[]; balance: number; totalInterest: number; interestToday: number } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(settings.startDate) || settings.startDate > today) return { rows: [], balance: settings.initialBalance, totalInterest: 0, interestToday: 0 };
  const holidays = settings.holidays ?? [];
  const transactions = (settings.transactions ?? []).map(t => ({ ...t, effective: effectiveTransactionDate(t, holidays) }));
  let balance = Math.max(0, settings.initialBalance || 0), totalInterest = 0;
  const rows: DailyInterestRow[] = [];
  for (let date=parseLocalDay(settings.startDate); formatLocalDay(date)<=today; date=plusDay(date)) {
    const key=formatLocalDay(date);
    const openingBalance=balance;
    const due=transactions.filter(t=>t.effective===key);
    const deposits=due.filter(t=>t.kind==="deposit").reduce((s,t)=>s+t.amount,0);
    const requestedWithdrawals=due.filter(t=>t.kind==="withdrawal").reduce((s,t)=>s+t.amount,0);
    balance+=deposits;
    const withdrawals=Math.min(balance,requestedWithdrawals);
    balance-=withdrawals;
    // Accrue and compound every calendar day; weekends/holidays are only the displayed posting date.
    const interest=balance*(Math.max(0,settings.annualRate||0)/100)/365;
    balance+=interest;
    totalInterest+=interest;
    const creditedOn=isBusinessDay(key,holidays)?key:nextBusinessDay(key,holidays);
    rows.push({date:key,openingBalance,deposits,withdrawals,interest,closingBalance:balance,creditedOn});
  }
  return { rows, balance, totalInterest, interestToday: rows.at(-1)?.interest ?? 0 };
}
export function getCheckinStreak(records: ZaloPayCheckin[], today: string): number {
  const days=new Set(records.map(r=>r.date)); let cursor=days.has(today)?today:(()=>{const d=parseLocalDay(today);d.setDate(d.getDate()-1);return formatLocalDay(d);})();
  let count=0;
  while(days.has(cursor)){ count++; const d=parseLocalDay(cursor); d.setDate(d.getDate()-1); cursor=formatLocalDay(d); }
  return count;
}
