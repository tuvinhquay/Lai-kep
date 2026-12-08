import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, RefreshCw, WifiOff } from "lucide-react";
import { MORE_BANKS, TOP_BANKS } from "@/lib/banks";
import { fetchMarketSnapshot, readMarketCache, type MarketSnapshot } from "@/lib/market-data";

const number = (value: number, digits = 2) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: digits }).format(value);

export function MarketTicker({ onSelectRate, onSnapshot }: { onSelectRate: (rate: number, label: string) => void; onSnapshot?: (snapshot: MarketSnapshot) => void }) {
  const [snapshot, setSnapshot] = useState<MarketSnapshot | null>(() => readMarketCache());
  const [loading, setLoading] = useState(false);
  const [lastError, setLastError] = useState(false);
  const [manualAsset, setManualAsset] = useState("USDT");
  const [manualRate, setManualRate] = useState("");
  const [showManual, setShowManual] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const fresh = await fetchMarketSnapshot();
      setSnapshot(fresh);
      onSnapshot?.(fresh);
      setLastError(false);
    } catch {
      setLastError(true);
      const cached = readMarketCache();
      if (cached) { setSnapshot(cached); onSnapshot?.(cached); }
    } finally { setLoading(false); }
  }, [onSnapshot]);

  useEffect(() => {
    const cached = readMarketCache();
    if (cached) { setSnapshot(cached); onSnapshot?.(cached); }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 60_000);
    return () => window.clearInterval(timer);
  }, [onSnapshot, refresh]);

  const bankItems = useMemo(() => [...TOP_BANKS, ...MORE_BANKS].filter((bank) => bank.rate12 > 0), []);
  const marketItems = snapshot?.quotes ?? [];
  const hasStaleQuotes = marketItems.some((quote) => quote.stale);
  const tickerItems = [
    ...bankItems.map((bank) => ({ id: bank.id, label: bank.name + " · 12T", value: bank.rate12, unit: "%/năm", source: "Bảng online 08/12/2026", rate: bank.rate12 })),
    ...marketItems.map((quote) => ({ id: quote.id, label: quote.label, value: quote.value, unit: quote.unit, source: quote.source, changePercent: quote.changePercent, stale: quote.stale })),
  ];

  return <section className="market-board" aria-label="Bảng lãi suất và thị trường">
    <div className="market-board__heading">
      <div><p className="market-board__eyebrow">MARKET WATCH · Q-89</p><h2>Bảng lãi suất & thị trường</h2><p className="market-board__sub">Chạm vào lãi suất ngân hàng để chuyển nhanh sang máy tính lãi kép</p></div>
      <button type="button" className="market-refresh" onClick={() => void refresh()} disabled={loading} aria-label="Cập nhật dữ liệu"><RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} /></button>
    </div>
    <div className="market-ticker" tabIndex={0} aria-label="Dải dữ liệu chạy ngang; rê chuột hoặc chạm giữ để tạm dừng">
      <div className="market-ticker__track">
        {[0, 1].map((copy) => <div className="market-ticker__group" key={copy}>
          {tickerItems.map((item) => <button type="button" key={copy + "-" + item.id} className="market-ticker__item" onClick={() => "rate" in item && item.rate ? onSelectRate(item.rate, item.label) : undefined} disabled={!("rate" in item)}>
            <span className="market-ticker__name">{item.label}</span><strong>{number(item.value, item.unit === "%/năm" ? 2 : item.unit === "₫" ? 0 : 4)}{item.unit === "%/năm" ? "%" : " " + item.unit}</strong>
            {"changePercent" in item && item.changePercent !== undefined ? <span className={item.changePercent >= 0 ? "market-up" : "market-down"}>{ "stale" in item && item.stale ? "Lưu tạm · " : ""}{item.changePercent >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{number(Math.abs(item.changePercent), 2)}%</span> : <small>{"stale" in item && item.stale ? "Lưu tạm · " : ""}{item.source}</small>}
          </button>)}
        </div>)}
      </div>
    </div>
    <div className="market-board__footer">
      <span>{lastError ? <><WifiOff className="size-3" /> {snapshot ? "Mất kết nối · đang dùng dữ liệu lưu trên máy" : "Không có mạng · chưa có dữ liệu lưu"}</> : <><span className="market-live-dot" /> {hasStaleQuotes ? "Một số nguồn đang dùng dữ liệu lưu tạm" : snapshot ? "Dữ liệu thị trường đã đồng bộ" : "Đang kết nối nguồn dữ liệu"}</>}</span>
      <span>{snapshot ? "Kiểm tra lúc " + new Date(snapshot.updatedAt).toLocaleTimeString("vi-VN") + " · làm mới mỗi 60 giây" : "Ngân hàng: dữ liệu tham khảo 08/12/2026"}</span>
    </div>
    <div className="market-earn-note">
      <div><strong>OKX Earn · USDT / USDC / USDG</strong><p>Giá giao dịch spot được lấy từ OKX khi cặp có thanh khoản. APY Earn phụ thuộc sản phẩm và tài khoản; API công khai hiện không xác nhận được APY chung cho ba tài sản, nên app không hiển thị số giả.</p></div>
      <button type="button" onClick={() => setShowManual((value) => !value)}>{showManual ? "Đóng" : "Nhập APY thủ công"}</button>
    </div>
    {showManual ? <form className="market-manual" onSubmit={(event) => { event.preventDefault(); const value = Number(manualRate.replace(",", ".")); if (Number.isFinite(value) && value >= 0 && value <= 100) onSelectRate(value, "OKX Earn " + manualAsset + " · nhập thủ công"); }}>
      <label>Loại tài sản<select value={manualAsset} onChange={(event) => setManualAsset(event.target.value)}><option>USDT</option><option>USDC</option><option>USDG</option></select></label>
      <label>APY/APR đang thấy trên OKX (%)<input inputMode="decimal" value={manualRate} onChange={(event) => setManualRate(event.target.value)} placeholder="Ví dụ 4,5" /></label>
      <button type="submit">Dùng mức lãi này</button>
    </form> : null}
  </section>;
}
