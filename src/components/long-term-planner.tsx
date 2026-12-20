import { useMemo, useState } from "react";
import { BellRing, CalendarClock, ChartNoAxesCombined, CirclePlus, PiggyBank, Target, TrendingUp, Trash2, Wallet } from "lucide-react";
import { useSavings } from "@/lib/savings-store";
import { estimatePassiveIncome, monthsRemaining } from "@/lib/savings-goals";
import { formatDay, formatVnd, parseDay, parseVnd } from "@/lib/money";

export function LongTermPlanner() {
  const deposits = useSavings((state) => state.deposits);
  const goals = useSavings((state) => state.savingsGoals);
  const setGoals = useSavings((state) => state.setSavingsGoals);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("10000000");
  const [targetDate, setTargetDate] = useState("");
  const today = useMemo(() => new Date(), []);
  const income = useMemo(() => estimatePassiveIncome(deposits, today), [deposits, today]);
  const current = income.currentTotal;

  function updateGoal(id: string, patch: { name?: string; targetAmount?: number; targetDate?: string | null }) {
    setGoals(goals.map((goal) => goal.id === id ? { ...goal, ...patch } : goal));
  }

  function addGoal() {
    const targetAmount = parseVnd(amount);
    if (targetAmount === null || targetAmount <= 0 || goals.length >= 12) return;
    const cleanName = name.trim() || "Mục tiêu mới";
    setGoals([...goals, {
      id: crypto.randomUUID(),
      name: cleanName,
      targetAmount,
      targetDate: targetDate || null,
      createdAt: formatDay(today),
    }]);
    setName("");
    setAmount("10000000");
    setTargetDate("");
  }

  return <section className="panel p-4" id="long-term-planner">
    <div className="flex items-start gap-3">
      <div className="rounded-xl bg-emerald-100 p-2 text-emerald-900"><Target className="size-6" /></div>
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-semibold">Mục tiêu tích lũy & Thu nhập thụ động</h2>
        <p className="mt-1 text-sm text-muted">Theo dõi các mốc tài sản bằng số dư thật của những sổ tiết kiệm đã mở. Bạn có thể mở thêm 1–3 sổ mỗi tháng tùy điều kiện; app không tự giả định hay tạo khoản gửi.</p>
      </div>
    </div>

    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      <div className="rounded-xl bg-emerald-950 p-3 text-white col-span-2"><p className="text-xs text-emerald-100">Tổng tài sản trong sổ</p><p className="mt-1 text-xl font-bold tabular-nums">{formatVnd(income.currentTotal)}</p></div>
      <div className="rounded-xl border border-border p-3"><p className="text-xs text-muted">Tiền gốc</p><p className="mt-1 text-sm font-bold tabular-nums">{formatVnd(income.currentPrincipal)}</p></div>
      <div className="rounded-xl border border-border p-3"><p className="text-xs text-muted">Lãi đã tích lũy</p><p className="mt-1 text-sm font-bold text-emerald-800 tabular-nums">{formatVnd(income.currentInterest)}</p></div>
    </div>

    <div className="mt-4 flex items-center gap-2"><TrendingUp className="size-5 text-emerald-800" /><h3 className="text-sm font-semibold">Thu nhập thụ động từ các sổ đang mở</h3></div>
    <div className="mt-2 grid grid-cols-3 gap-2">
      <div className="rounded-xl border border-border p-3"><p className="text-xs text-muted">Dự kiến 1 ngày</p><p className="mt-1 text-base font-bold tabular-nums">{formatVnd(income.daily)}</p></div>
      <div className="rounded-xl border border-border p-3"><p className="text-xs text-muted">Dự kiến 1 tháng</p><p className="mt-1 text-base font-bold tabular-nums">{formatVnd(income.monthly)}</p></div>
      <div className="rounded-xl border border-border p-3"><p className="text-xs text-muted">Dự kiến 1 năm</p><p className="mt-1 text-base font-bold tabular-nums">{formatVnd(income.yearly)}</p></div>
    </div>
    <p className="mt-2 text-xs leading-5 text-muted">Đây là phần lãi dự kiến phát sinh trong 1 ngày, 1 tháng và 1 năm tới theo đúng lãi suất, ngày gửi và kỳ hạn từng sổ, không phải tiền được ngân hàng trả hằng ngày. Sổ đáo hạn trong khoảng dự báo chỉ được tính lãi đến ngày đáo hạn; chưa giả định tái tục.</p>

    <div className="mt-5 flex items-center justify-between gap-2"><div className="flex items-center gap-2"><ChartNoAxesCombined className="size-5 text-emerald-800" /><h3 className="text-sm font-semibold">Các mục tiêu của bạn</h3></div><span className="text-xs text-muted">{goals.length}/12 mục tiêu</span></div>
    <div className="mt-3 flex flex-col gap-3">
      {goals.map((goal) => {
        const progress = goal.targetAmount > 0 ? Math.min(100, current / goal.targetAmount * 100) : 0;
        const remaining = Math.max(0, goal.targetAmount - current);
        const months = goal.targetDate ? monthsRemaining(today, goal.targetDate) : null;
        const monthlyPace = months && remaining > 0 ? remaining / months : 0;
        const overdue = Boolean(goal.targetDate && parseDay(goal.targetDate).getTime() < new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() && remaining > 0);
        return <article key={goal.id} className="rounded-2xl border border-border bg-white/50 p-3">
          <div className="flex items-center gap-2"><Target className="size-4 shrink-0 text-emerald-800" /><input aria-label="Tên mục tiêu" value={goal.name} onChange={(event) => updateGoal(goal.id, { name: event.target.value })} className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none" /><button type="button" aria-label="Xóa mục tiêu" onClick={() => setGoals(goals.filter((item) => item.id !== goal.id))} className="rounded-lg p-2 text-muted hover:text-danger"><Trash2 className="size-4" /></button></div>
          <label className="mt-2 block text-xs font-medium text-muted">Số tiền mục tiêu (đ)<input inputMode="numeric" value={String(goal.targetAmount)} onChange={(event) => { const value = parseVnd(event.target.value); if (value !== null && value > 0) updateGoal(goal.id, { targetAmount: value }); }} className="mt-1 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm font-semibold text-foreground" /></label>
          <div className="mt-3 flex items-center justify-between gap-2 text-xs"><span>Đã đạt: <strong className="text-emerald-900">{formatVnd(Math.min(current, goal.targetAmount))}</strong></span><strong>{progress.toFixed(1)}%</strong></div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-700 transition-all" style={{ width: progress + "%" }} /></div>
          <p className="mt-2 text-xs text-muted">{remaining > 0 ? "Còn thiếu " + formatVnd(remaining) : "Đã hoàn thành mục tiêu!"}</p>
          <label className="mt-3 flex items-center gap-2 text-xs font-medium text-muted"><CalendarClock className="size-4" /> Hạn hoàn thành
            <input type="date" value={goal.targetDate ?? ""} onChange={(event) => updateGoal(goal.id, { targetDate: event.target.value || null })} className="ml-auto h-9 min-w-0 rounded-lg border border-border bg-bg px-2 text-sm text-foreground" />
          </label>
          {goal.targetDate && remaining > 0 ? <p className={overdue ? "mt-2 text-xs font-semibold text-danger" : "mt-2 text-xs text-muted"}>{overdue ? "Đã quá hạn mục tiêu." : months === 0 ? "Hạn mục tiêu đã đến." : "Cần tích lũy thêm trung bình " + formatVnd(monthlyPace) + "/tháng để kịp hạn."}</p> : null}
          {remaining === 0 ? <p className="mt-2 text-xs font-semibold text-emerald-800">Đôla sẽ ghi nhận khi bạn đạt mốc này.</p> : null}
        </article>;
      })}
      {!goals.length ? <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted">Bạn chưa tạo mục tiêu tích lũy nào.</p> : null}
    </div>

    <div className="mt-4 rounded-2xl border border-emerald-900/15 bg-emerald-50/60 p-3">
      <div className="flex items-center gap-2"><CirclePlus className="size-4 text-emerald-800" /><h3 className="text-sm font-semibold text-emerald-950">Thêm mục tiêu mới</h3></div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Tên mục tiêu, ví dụ: Mục tiêu mua xe" className="h-10 min-w-0 rounded-lg border border-border bg-bg px-3 text-sm" />
        <input inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Số tiền mục tiêu (đ)" className="h-10 min-w-0 rounded-lg border border-border bg-bg px-3 text-sm" />
        <label className="text-xs text-muted sm:col-span-2">Ngày mong muốn hoàn thành (không bắt buộc)<input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} min={formatDay(today)} className="mt-1 h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-foreground" /></label>
      </div>
      <button type="button" disabled={goals.length >= 12 || parseVnd(amount) === null || (parseVnd(amount) ?? 0) <= 0} onClick={addGoal} className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white disabled:opacity-50"><CirclePlus className="size-4" /> Tạo mục tiêu tích lũy</button>
    </div>
    <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-muted"><BellRing className="mt-0.5 size-4 shrink-0" /> Khi bật thông báo, Đôla có thể nhắc lịch hằng ngày, nhắc mục tiêu gần đến hạn và cảnh báo khi tốc độ tích lũy chưa đủ. Các nhắc nhở trên điện thoại được lập lịch sẵn; khi mở app, Đôla sẽ đọc số liệu mới nhất để phân tích.</p>
  </section>;
}
