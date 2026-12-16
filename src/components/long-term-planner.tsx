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
    <div className="flex items-center gap-2"><ChartNoAxesCombined className="size-5 text-emerald-800"/><div><h2 className="text-base font-semibold">Lên kế hoạch để dành tiền lâu dài</h2><p className="text-sm text-muted">Thử xem nếu mỗi ngày bạn gửi một ít tiền thì sau này mỗi tháng có thể nhận về bao nhiêu. Mỗi lần gửi là một sổ riêng; đến ngày hẹn, bạn nhận lại cả tiền đã gửi và tiền lãi, không tự gửi tiếp.</p></div></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-medium">Mỗi ngày bạn muốn gửi bao nhiêu? (đồng)<input inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/></label>
      <label className="text-sm font-medium">Tiền lãi suất ngân hàng (%/năm)<input inputMode="decimal" value={rate} onChange={e=>setRate(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/></label>
      <label className="text-sm font-medium">Mỗi sổ gửi trong bao lâu?<select value={term} onChange={e=>setTerm(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3">{[1,3,6,9,12,18,24,36].map(v=><option key={v} value={v}>{v} tháng</option>)}</select></label>
      <label className="text-sm font-medium">Bạn bắt đầu gửi từ ngày nào?<input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/></label>
      <label className="text-sm font-medium">Muốn xem kế hoạch trong bao lâu?<select value={years} onChange={e=>setYears(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3">{[1,2,3,5,10,15,20,25,30,40,50].map(v=><option key={v} value={v}>{v} năm</option>)}</select></label>
      <label className="text-sm font-medium">Mỗi tháng bạn muốn nhận ít nhất bao nhiêu? (đồng)<input inputMode="numeric" value={target} onChange={e=>setTarget(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/></label>
    </div>
    <div className="mt-3 rounded-xl border border-emerald-900/15 bg-emerald-50/70 p-3 text-sm leading-6 text-slate-700">
      <p className="font-semibold text-emerald-950">Ví dụ nhỏ</p>
      <p>Nếu bạn gửi 10.000 đồng mỗi ngày, lãi suất 6,5%/năm và chọn mỗi sổ gửi 12 tháng, ứng dụng sẽ tính thành từng sổ 10.000 đồng riêng biệt. Sau 12 tháng, các sổ sẽ lần lượt đến ngày nhận tiền theo ngày bạn đã gửi, chứ không gộp thành một sổ lớn.</p>
    </div>
    {result ? <>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl bg-white/60 p-3"><p className="text-xs text-muted">Tổng số tiền bạn đã bỏ vào</p><p className="text-base font-bold tabular-nums">{formatVnd(result.totalDeposited)}</p></div>
        <div className="rounded-xl bg-white/60 p-3"><p className="text-xs text-muted">Tiền lãi dự kiến</p><p className="text-base font-bold text-emerald-800 tabular-nums">{formatVnd(result.totalInterest)}</p></div>
        <div className="rounded-xl bg-white/60 p-3"><p className="text-xs text-muted">Tổng tiền dự kiến nhận</p><p className="text-base font-bold tabular-nums">{formatVnd(result.totalPayout)}</p></div>
        <div className="rounded-xl border border-emerald-900/20 bg-emerald-50/70 p-3"><p className="text-xs text-muted">Bắt đầu đạt mục tiêu</p><p className="text-base font-bold text-emerald-950">{result.targetMonth ?? "Chưa đạt"}</p>{result.targetYears !== null ? <p className="text-xs text-muted">Khoảng {result.targetYears.toFixed(1)} năm</p> : null}</div>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted">
        Ứng dụng chỉ báo đã đạt mục tiêu khi số tiền nhận được bằng hoặc cao hơn mức bạn đặt trong 3 tháng liên tiếp. Như vậy, một tháng nhận nhiều tiền bất thường sẽ không làm bạn tưởng rằng đã đạt mức thu nhập đều đặn.
      </p>
      <div className="mt-3 rounded-xl bg-white/60 p-3"><div className="flex items-center gap-2"><Target className="size-4 text-emerald-800"/><p className="text-sm font-semibold">Mỗi tháng dự kiến nhận được bao nhiêu</p></div><p className="mt-1 text-xs text-muted">Sau khi những sổ đầu tiên đến hạn, bạn sẽ bắt đầu nhận tiền. Mỗi cột cho biết tổng tiền gửi ban đầu cộng tiền lãi của các sổ đến hạn trong tháng đó.</p><div className="mt-3 flex h-36 items-end gap-1 overflow-x-auto">{visible.map(item=><div key={item.key} title={item.key+": "+formatVnd(item.total)} className="flex h-full min-w-4 flex-1 flex-col justify-end"><div className="w-full rounded-t bg-emerald-700" style={{height:(item.total/max*100)+"%"}}/><span className="mt-1 text-[9px] text-muted [writing-mode:vertical-rl]">{item.key.slice(2)}</span></div>)}</div></div>
      <div className="mt-3 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">Xem từng tháng nhận tiền</h3><button type="button" onClick={()=>setShowAll(v=>!v)} className="text-sm font-semibold text-emerald-800">{showAll?"Thu gọn":"Xem toàn bộ"}</button></div>
      <div className="mt-2 max-h-80 overflow-y-auto rounded-xl border border-border"><table className="w-full text-sm"><thead className="sticky top-0 bg-bg"><tr><th className="p-2 text-left">Tháng</th><th className="p-2 text-right">Số sổ</th><th className="p-2 text-right">Tiền đã gửi</th><th className="p-2 text-right">Lãi</th><th className="p-2 text-right">Tổng nhận</th></tr></thead><tbody>{visible.map(row=><tr key={row.key} className="border-t border-border"><td className="p-2">{row.label}</td><td className="p-2 text-right">{row.count}</td><td className="p-2 text-right tabular-nums">{formatVnd(row.principal)}</td><td className="p-2 text-right tabular-nums">{formatVnd(row.interest)}</td><td className="p-2 text-right font-semibold tabular-nums">{formatVnd(row.total)}</td></tr>)}</tbody></table></div>
    </> : <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    <p className="mt-3 text-xs text-muted">Ứng dụng đang giả sử bạn đều đặn gửi đúng số tiền đã chọn mỗi ngày, lãi suất giữ nguyên và không rút tiền trước ngày hẹn. Khi đến hạn, bạn nhận cả tiền đã gửi lẫn tiền lãi và không gửi lại khoản đó. Kết quả chưa tính thuế, phí hoặc thay đổi lãi suất; đây chỉ là cách thử kế hoạch, không phải lời hứa về số tiền ngân hàng sẽ trả.</p>
  </section>;
}
