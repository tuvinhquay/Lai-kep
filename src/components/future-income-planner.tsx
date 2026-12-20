import { useEffect, useMemo, useState } from "react";
import { Compass, TrendingUp } from "lucide-react";
import { useSavings } from "@/lib/savings-store";
import { summarize } from "@/lib/interest";
import { formatVnd, parsePercent, parseVnd } from "@/lib/money";
import { parseStartingCapital, validateFutureIncomeInput } from "@/lib/future-income";

type MonthPoint = { month: number; capital: number; monthlyIncome: number; saving: number };

function forecast(current: number, monthlySaving: number, annualRate: number, annualIncrease: number, months: number): MonthPoint[] {
  const monthlyRate = annualRate / 100 / 12;
  let capital = current;
  let saving = monthlySaving;
  const points: MonthPoint[] = [];
  for (let month = 1; month <= months; month += 1) {
    capital = capital * (1 + monthlyRate) + saving;
    if (month % 12 === 0) saving *= 1 + annualIncrease / 100;
    points.push({ month, capital, monthlyIncome: capital * monthlyRate, saving });
  }
  return points;
}

export function FutureIncomePlanner() {
  const deposits = useSavings((state) => state.deposits);
  const currentCapital = summarize(deposits, new Date()).total;
  const [targetText, setTargetText] = useState("2000000");
  const [rateText, setRateText] = useState("6,5");
  const [capitalText, setCapitalText] = useState(String(currentCapital));
  const [capitalEdited, setCapitalEdited] = useState(false);
  const [savingText, setSavingText] = useState("100000");
  const [increaseText, setIncreaseText] = useState("10");
  const [yearsText, setYearsText] = useState("30");

  // Keep the prefilled balance in sync with saved deposits until the user edits it.
  useEffect(() => {
    if (!capitalEdited) setCapitalText(String(currentCapital));
  }, [currentCapital, capitalEdited]);

  const target = parseVnd(targetText);
  const rate = parsePercent(rateText);
  // An empty field is a deliberate zero-balance scenario, not invalid input.
  const startingCapital = parseStartingCapital(capitalText);
  const monthlySaving = parseVnd(savingText);
  const annualIncrease = parsePercent(increaseText);
  const years = Number(yearsText);
  const validationError = validateFutureIncomeInput({
    target,
    annualRate: rate,
    startingCapital,
    monthlySaving,
    annualIncrease,
    years,
  });

  const result = useMemo(() => {
    if (validationError || target === null || rate === null || startingCapital === null || monthlySaving === null || annualIncrease === null) return null;
    const requiredCapital = target * 12 / (rate / 100);
    const points = forecast(startingCapital, monthlySaving, rate, annualIncrease, years * 12);
    const reached = points.find((point) => point.monthlyIncome >= target) ?? null;
    return { requiredCapital, currentIncome: startingCapital * rate / 100 / 12, points, reached, final: points[points.length - 1] };
  }, [target, rate, startingCapital, monthlySaving, annualIncrease, years, validationError]);

  return <section id="future-income-planner" className="panel p-4">
    <div className="flex items-start gap-3"><div className="rounded-xl bg-emerald-100 p-2 text-emerald-900"><Compass className="size-6"/></div><div><h2 className="text-base font-semibold">Định hướng tương lai</h2><p className="mt-1 text-sm text-muted">Tính số vốn cần có để tạo dòng tiền thụ động mỗi tháng và xem lộ trình tích lũy theo khả năng của bạn.</p></div></div>

    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-medium">Mục tiêu thu nhập thụ động mỗi tháng (đ)<input inputMode="numeric" value={targetText} onChange={e=>setTargetText(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/></label>
      <label className="text-sm font-medium">Lãi suất giả định (%/năm)<input inputMode="decimal" value={rateText} onChange={e=>setRateText(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/></label>

      <div className="sm:col-span-2">
        <label className="text-sm font-medium" htmlFor="future-starting-capital">Số vốn tích lũy hiện tại (đ)</label>
        <input id="future-starting-capital" inputMode="numeric" value={capitalText} onChange={e=>{setCapitalText(e.target.value);setCapitalEdited(true);}} placeholder="Để trống nếu bắt đầu từ 0" className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" onClick={()=>{setCapitalText("");setCapitalEdited(true);}} className="rounded-lg border border-border px-3 py-2 text-xs font-medium">Xóa số vốn · bắt đầu từ 0</button>
          <button type="button" onClick={()=>setCapitalEdited(false)} className="rounded-lg border border-border px-3 py-2 text-xs font-medium">Lấy lại số dư từ sổ tiết kiệm</button>
          <span className="text-xs text-muted">Số dư hiện có trong các sổ: {formatVnd(currentCapital)}</span>
        </div>
      </div>

      <label className="text-sm font-medium">Bắt đầu tích lũy mỗi tháng (đ)<input inputMode="numeric" value={savingText} onChange={e=>setSavingText(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/></label>
      <label className="text-sm font-medium">Mỗi năm tăng tiền tích lũy (%)<input inputMode="decimal" value={increaseText} onChange={e=>setIncreaseText(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"/></label>
      <label className="text-sm font-medium sm:col-span-2">Thời gian lập kế hoạch<select value={yearsText} onChange={e=>setYearsText(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3">{[1,3,5,10,15,20,25,30,40,50].map(y=><option key={y} value={y}>{y} năm</option>)}</select></label>
    </div>

    {validationError ? <p role="alert" className="mt-3 rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger">{validationError}</p> : null}

    <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs leading-5 text-emerald-950"><strong>Giải thích đơn giản:</strong> Vốn mục tiêu = thu nhập mong muốn mỗi tháng × 12 ÷ lãi suất năm. Ví dụ muốn 2.000.000đ/tháng với lãi suất 6%/năm thì cần khoảng 400.000.000đ vốn. Mô phỏng giả định lãi được giữ lại/tái đầu tư, lãi suất không đổi và bạn gửi đều mỗi tháng.</div>

    {result ? <>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-emerald-950 p-3 text-white"><p className="text-xs text-emerald-100">Tổng vốn ước tính cần đạt</p><p className="mt-1 text-lg font-bold tabular-nums">{formatVnd(result.requiredCapital)}</p></div>
        <div className="rounded-xl border border-border p-3"><p className="text-xs text-muted">Vốn ban đầu trong mô phỏng</p><p className="mt-1 text-lg font-bold tabular-nums">{formatVnd(startingCapital ?? 0)}</p></div>
        <div className="rounded-xl border border-border p-3"><p className="text-xs text-muted">Lãi tương đương hiện tại/tháng</p><p className="mt-1 text-lg font-bold tabular-nums">{formatVnd(result.currentIncome)}</p></div>
        <div className="rounded-xl border border-border p-3"><p className="text-xs text-muted">Còn thiếu để đủ vốn</p><p className="mt-1 text-lg font-bold tabular-nums">{formatVnd(Math.max(0, result.requiredCapital - (startingCapital ?? 0)))}</p></div>
      </div>
      <div className="mt-3 rounded-xl border border-border p-3"><div className="flex items-center justify-between text-sm"><strong>Hoàn thành mục tiêu vốn</strong><strong>{Math.min(100, (startingCapital ?? 0) / result.requiredCapital * 100).toFixed(1)}%</strong></div><div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-700" style={{width: Math.min(100, (startingCapital ?? 0) / result.requiredCapital * 100)+"%"}}/></div></div>
      <div className="mt-3 rounded-xl bg-white/60 p-3"><div className="flex items-center gap-2"><TrendingUp className="size-4 text-emerald-800"/><h3 className="text-sm font-semibold">Kết quả theo lộ trình</h3></div>{result.reached ? <p className="mt-2 text-sm">Theo giả định này, mức lãi tương đương mục tiêu có thể đạt sau khoảng <strong>{(result.reached.month/12).toFixed(1)} năm</strong>.</p> : <p className="mt-2 text-sm">Trong {years} năm mô phỏng, chưa đạt mức thu nhập mong muốn. Có thể tăng số tiền gửi, tăng thời gian hoặc điều chỉnh mục tiêu.</p>}<p className="mt-1 text-xs text-muted">Sau {years} năm: vốn dự kiến {formatVnd(result.final.capital)} · lãi tương đương/tháng {formatVnd(result.final.monthlyIncome)}.</p>
        <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[420px] text-xs"><thead><tr className="border-b border-border text-left"><th className="p-2">Mốc</th><th className="p-2 text-right">Tiền gửi/tháng</th><th className="p-2 text-right">Vốn dự kiến</th><th className="p-2 text-right">Lãi/tháng</th></tr></thead><tbody>{[1,3,5,10,15,20,30,40,50].filter((year) => year <= years).map((year) => result.points[year * 12 - 1]).filter(Boolean).map(point=><tr key={point.month} className="border-b border-border"><td className="p-2">{point.month/12} năm</td><td className="p-2 text-right tabular-nums">{formatVnd(point.saving)}</td><td className="p-2 text-right tabular-nums">{formatVnd(point.capital)}</td><td className="p-2 text-right tabular-nums">{formatVnd(point.monthlyIncome)}</td></tr>)}</tbody></table></div>
      </div>
    </> : null}

    <p className="mt-3 text-xs leading-5 text-muted">Số dư sổ tiết kiệm được điền sẵn để tiện tham khảo; bạn có thể sửa, xóa để bắt đầu từ 0 hoặc lấy lại số dư từ các sổ. Không cộng heo đất để tránh tính trùng. Đây là ước tính trước thuế/phí, không đảm bảo lãi suất tương lai. Tiền gửi hằng tháng được cộng vào vốn và lãi được giả định tái đầu tư; đây không phải lời khuyên đầu tư.</p>
  </section>;
}
