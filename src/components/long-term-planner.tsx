import { useMemo, useState } from "react";
import { ChartNoAxesCombined, Target } from "lucide-react";
import { simulateDailyPlan } from "@/lib/future-cashflow";
import { formatDay, formatVnd, parsePercent, parseVnd, startOfDay } from "@/lib/money";

export function LongTermPlanner() {
  const [amount, setAmount] = useState("10000");
  const [rate, setRate] = useState("6,5");
  const [term, setTerm] = useState("12");
  const [years, setYears] = useState("20");
  const [target, setTarget] = useState("10000000");
  const [startDate, setStartDate] = useState(formatDay(startOfDay(new Date())));
  const [showAll, setShowAll] = useState(false);
  const result = useMemo(() => {
    const dailyAmount = parseVnd(amount);
    const annualRate = parsePercent(rate);
    if (dailyAmount === null || annualRate === null || !Number.isInteger(Number(term)) || !Number.isInteger(Number(years)) || parseVnd(target) === null) return null;
    try { return simulateDailyPlan({ dailyAmount, annualRate, termMonths: Number(term), startDate, maxYears: Number(years), monthlyTarget: parseVnd(target) ?? 0 }); } catch { return null; }
  }, [amount, rate, term, years, target, startDate]);
  const error = !result ? "Kiểm tra số tiền, lãi suất, kỳ hạn, ngày bắt đầu và thời gian mô phỏng." : "";
  const visible = result ? (showAll ? result.months : result.months.slice(0, 12)) : [];
  const max = Math.max(1, ...visible.map(item=>item.total));
  return <section className="panel p-4" id="long-term-planner">
    <div className="flex items-center gap-2"><ChartNoAxesCombined className="size-5 text-emerald-800"/><div><h2 className="text-base font-semibold">Hoạch định tài chính dài hạn</h2><p className="text-sm text-muted">Giả lập mỗi ngày mở một sổ riêng. Khi đến hạn, nhận cả gốc và lãi bằng tiền mặt, không tái tục.</p></div></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-medium">Tiền gửi mỗi ngày (đồng)<input inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/></label>
      <label className="text-sm font-medium">Lãi suất (%/năm)<input inputMode="decimal" value={rate} onChange={e=>setRate(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/></label>
      <label className="text-sm font-medium">Kỳ hạn mỗi sổ<select value={term} onChange={e=>setTerm(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3">{[1,3,6,9,12,18,24,36].map(v=><option key={v} value={v}>{v} tháng</option>)}</select></label>
      <label className="text-sm font-medium">Ngày bắt đầu<input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/></label>
      <label className="text-sm font-medium">Mô phỏng trong<select value={years} onChange={e=>setYears(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3">{[1,2,3,5,10,15,20,25,30,40,50].map(v=><option key={v} value={v}>{v} năm</option>)}</select></label>
      <label className="text-sm font-medium">Mục tiêu nhận mỗi tháng (đồng)<input inputMode="numeric" value={target} onChange={e=>setTarget(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/></label>
    </div>
    {result ? <>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl bg-white/60 p-3"><p className="text-xs text-muted">Tổng gốc đã gửi</p><p className="text-base font-bold tabular-nums">{formatVnd(result.totalDeposited)}</p></div>
        <div className="rounded-xl bg-white/60 p-3"><p className="text-xs text-muted">Tổng lãi dự kiến</p><p className="text-base font-bold text-emerald-800 tabular-nums">{formatVnd(result.totalInterest)}</p></div>
        <div className="rounded-xl bg-white/60 p-3"><p className="text-xs text-muted">Tổng tiền đáo hạn</p><p className="text-base font-bold tabular-nums">{formatVnd(result.totalPayout)}</p></div>
        <div className="rounded-xl border border-emerald-900/20 bg-emerald-50/70 p-3"><p className="text-xs text-muted">Đạt mục tiêu/tháng</p><p className="text-base font-bold text-emerald-950">{result.targetMonth ?? "Chưa đạt"}</p>{result.targetYears !== null ? <p className="text-xs text-muted">Khoảng {result.targetYears.toFixed(1)} năm</p> : null}</div>
      </div>
      <div className="mt-3 rounded-xl bg-white/60 p-3"><div className="flex items-center gap-2"><Target className="size-4 text-emerald-800"/><p className="text-sm font-semibold">Dòng tiền nhận được theo tháng</p></div><p className="mt-1 text-xs text-muted">Sau khi các sổ đầu tiên đáo hạn, số tiền sẽ xuất hiện theo từng tháng. Mỗi cột là tổng gốc + lãi của các sổ đáo hạn trong tháng đó.</p><div className="mt-3 flex h-36 items-end gap-1 overflow-x-auto">{visible.map(item=><div key={item.key} title={item.key+": "+formatVnd(item.total)} className="flex h-full min-w-4 flex-1 flex-col justify-end"><div className="w-full rounded-t bg-emerald-700" style={{height:(item.total/max*100)+"%"}}/><span className="mt-1 text-[9px] text-muted [writing-mode:vertical-rl]">{item.key.slice(2)}</span></div>)}</div></div>
      <div className="mt-3 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">Chi tiết tháng đáo hạn</h3><button type="button" onClick={()=>setShowAll(v=>!v)} className="text-sm font-semibold text-emerald-800">{showAll?"Thu gọn":"Xem toàn bộ"}</button></div>
      <div className="mt-2 max-h-80 overflow-y-auto rounded-xl border border-border"><table className="w-full text-sm"><thead className="sticky top-0 bg-bg"><tr><th className="p-2 text-left">Tháng</th><th className="p-2 text-right">Sổ</th><th className="p-2 text-right">Gốc</th><th className="p-2 text-right">Lãi</th><th className="p-2 text-right">Nhận</th></tr></thead><tbody>{visible.map(row=><tr key={row.key} className="border-t border-border"><td className="p-2">{row.label}</td><td className="p-2 text-right">{row.count}</td><td className="p-2 text-right tabular-nums">{formatVnd(row.principal)}</td><td className="p-2 text-right tabular-nums">{formatVnd(row.interest)}</td><td className="p-2 text-right font-semibold tabular-nums">{formatVnd(row.total)}</td></tr>)}</tbody></table></div>
    </> : <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    <p className="mt-3 text-xs text-muted">Giả định bạn gửi đúng số tiền mỗi ngày, lãi suất không đổi, mọi khoản đều giữ đến đáo hạn và nhận tiền mặt. Chưa tính thuế, phí, ngày nghỉ, thay đổi lãi suất hoặc việc bạn dùng tiền sau khi nhận. Kết quả là mô phỏng, không phải cam kết lợi nhuận.</p>
  </section>;
}
