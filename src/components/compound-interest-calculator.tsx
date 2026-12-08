import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, Calculator } from "lucide-react";
import { calculateCompoundInterest, type CompoundingFrequency } from "@/lib/compound-interest";
import type { MarketSnapshot } from "@/lib/market-data";

const parseAmount = (value: string) => {
  const cleaned = value.trim().replace(/[\s,]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "");
  const number = Number(cleaned);
  return Number.isFinite(number) && number >= 0 ? number : null;
};
const parseRate = (value: string) => {
  const number = Number(value.trim().replace(",", ".").replace("%", ""));
  return Number.isFinite(number) && number >= 0 && number <= 100 ? number : null;
};
const formatMoney = (value: number, currency: "VND" | "USD") => new Intl.NumberFormat(currency === "VND" ? "vi-VN" : "en-US", { style: "currency", currency, maximumFractionDigits: currency === "VND" ? 0 : 2 }).format(value);

export function CompoundInterestCalculator({ market, selectedRate }: { market: MarketSnapshot | null; selectedRate?: { rate: number; label: string } | null }) {
  const [currency, setCurrency] = useState<"VND" | "USD">("VND");
  const [principal, setPrincipal] = useState("10000000");
  const [monthly, setMonthly] = useState("1000000");
  const [rate, setRate] = useState("3,5");
  const [months, setMonths] = useState("12");
  const [frequency, setFrequency] = useState<CompoundingFrequency>("monthly");
  const [note, setNote] = useState("");
  const fx = market?.usdVnd ?? null;

  useEffect(() => { if (selectedRate) { setRate(String(selectedRate.rate).replace(".", ",")); setNote("Đã điền lãi suất từ " + selectedRate.label + "."); } }, [selectedRate]);

  function switchCurrency() {
    if (!fx || fx <= 0) { setNote("Chưa có tỷ giá USD/VND để quy đổi. Kết nối mạng hoặc chờ dữ liệu tỷ giá đã lưu."); return; }
    const targetCurrency = currency === "VND" ? "USD" : "VND";
    const factor = currency === "VND" ? 1 / fx : fx;
    const convert = (value: string) => { const amount = parseAmount(value); return amount === null ? value : String(Number((amount * factor).toFixed(targetCurrency === "USD" ? 2 : 0))); };
    setPrincipal(convert(principal)); setMonthly(convert(monthly)); setCurrency(targetCurrency); setNote("Đã quy đổi theo " + new Intl.NumberFormat("vi-VN").format(fx) + " VND/USD. USDT được xem xấp xỉ 1 USD, không đảm bảo luôn bằng 1.");
  }

  const parsedPrincipal = parseAmount(principal);
  const parsedMonthly = parseAmount(monthly);
  const parsedRate = parseRate(rate);
  const term = Number(months);
  const result = useMemo(() => {
    if (parsedPrincipal === null || parsedMonthly === null || parsedRate === null || !Number.isInteger(term) || term < 1 || term > 1200) return null;
    try { return calculateCompoundInterest({ principal: parsedPrincipal, monthlyContribution: parsedMonthly, annualRatePercent: parsedRate, months: term, frequency }); } catch { return null; }
  }, [parsedPrincipal, parsedMonthly, parsedRate, term, frequency]);

  return <section className="panel compound-panel">
    <div className="compound-heading"><span><Calculator className="size-5" /></span><div><p className="market-board__eyebrow">COMPOUND GROWTH</p><h2>Máy tính lãi kép linh hoạt</h2><p>Góp vốn hằng tháng · ghép lãi theo tháng, ngày hoặc giờ</p></div></div>
    <div className="compound-currency"><span>Đơn vị tính: <strong>{currency === "VND" ? "Việt Nam đồng" : "USD / USDT"}</strong></span><button type="button" onClick={switchCurrency}><ArrowLeftRight className="size-4" /> Đổi VNĐ ↔ USD/USDT</button></div>
    <div className="compound-fields">
      <label>Vốn ban đầu ({currency})<input inputMode="decimal" value={principal} onChange={(event) => setPrincipal(event.target.value)} /></label>
      <label>Gửi thêm mỗi tháng ({currency})<input inputMode="decimal" value={monthly} onChange={(event) => setMonthly(event.target.value)} /></label>
      <label>Lãi suất năm (%)<input inputMode="decimal" value={rate} onChange={(event) => setRate(event.target.value)} /></label>
      <label>Thời gian gửi (tháng)<input inputMode="numeric" value={months} onChange={(event) => setMonths(event.target.value)} /></label>
      <label className="compound-fields__wide">Cách ghép lãi<select value={frequency} onChange={(event) => setFrequency(event.target.value as CompoundingFrequency)}><option value="monthly">Hàng tháng (12 lần/năm)</option><option value="daily">Hàng ngày (365 lần/năm)</option><option value="hourly">Từng giờ (8.760 lần/năm)</option></select></label>
    </div>
    {selectedRate ? <p className="compound-selected">Đã chọn: <strong>{selectedRate.label} · {selectedRate.rate}%/năm</strong></p> : null}
    {result ? <div className="compound-results">
      <div><small>Tổng vốn đã bỏ ra</small><strong>{formatMoney(result.principalPaid, currency)}</strong></div>
      <div><small>Tiền lãi ước tính</small><strong className="compound-interest">{formatMoney(result.interestEarned, currency)}</strong></div>
      <div className="compound-results__total"><small>Tổng gốc + lãi cuối kỳ</small><strong>{formatMoney(result.futureValue, currency)}</strong></div>
    </div> : <p className="compound-error">Vui lòng kiểm tra số tiền, lãi suất và thời hạn (1–1200 tháng).</p>}
    <p className="compound-disclaimer">Mô phỏng theo lãi suất danh nghĩa năm chia theo số kỳ ghép lãi; khoản góp thêm được đưa vào cuối mỗi tháng. Chưa tính thuế, phí, biến động tỷ giá hoặc điều kiện rút trước hạn. Với tiền gửi ngân hàng, số thực nhận có thể khác cách tính mô phỏng của sản phẩm cụ thể.</p>
    {note ? <p className="compound-note">{note}</p> : null}
  </section>;
}
