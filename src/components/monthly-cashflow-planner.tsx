import { useMemo, useState, type FormEvent } from "react";
import { CalendarClock, Plus, TrendingDown, TrendingUp, Wallet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { forecastMonthlyCashflow, validateCashflowEntry, type CashflowFrequency, type CashflowKind } from "@/lib/monthly-cashflow";
import { formatDay, formatVnd, parseVnd } from "@/lib/money";
import { useSavings } from "@/lib/savings-store";

const fieldClass = "mt-1 h-11 w-full rounded-xl border border-border bg-white/80 px-3 text-sm font-normal text-slate-900";

const kindLabels: Record<CashflowKind, string> = {
  income: "Thu nhập",
  expense: "Chi tiêu",
  saving: "Dành tiết kiệm",
};

export function MonthlyCashflowPlanner() {
  const entries = useSavings((state) => state.cashflowEntries);
  const startingReserve = useSavings((state) => state.cashflowStartingReserve);
  const addEntry = useSavings((state) => state.addCashflowEntry);
  const updateEntry = useSavings((state) => state.updateCashflowEntry);
  const removeEntry = useSavings((state) => state.removeCashflowEntry);
  const setStartingReserve = useSavings((state) => state.setCashflowStartingReserve);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<CashflowKind>("expense");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Sinh hoạt");
  const [startDate, setStartDate] = useState(() => formatDay(new Date()));
  const [frequency, setFrequency] = useState<CashflowFrequency>("monthly");
  const [endDate, setEndDate] = useState("");
  const [reserveText, setReserveText] = useState(() => String(startingReserve));
  const [horizon, setHorizon] = useState(12);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const forecast = useMemo(
    () => forecastMonthlyCashflow(entries, startingReserve, new Date(), horizon),
    [entries, startingReserve, horizon],
  );
  const current = forecast[0];
  const maxReserve = Math.max(1, ...forecast.map((row) => Math.max(0, row.closingReserve)));

  function saveEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedAmount = parseVnd(amount);
    if (parsedAmount === null) {
      setError("Nhập số tiền hợp lệ, ví dụ 2.000.000.");
      return;
    }
    const draft = {
      title: title.trim(),
      kind,
      amount: parsedAmount,
      category: category.trim() || "Khác",
      startDate,
      frequency,
      endDate: frequency === "monthly" && endDate ? endDate : null,
    };
    const validation = validateCashflowEntry(draft);
    if (validation) {
      setError(validation);
      return;
    }
    if (editingId) updateEntry(editingId, draft);
    else addEntry(draft);
    setEditingId(null);
    setTitle("");
    setAmount("");
    setError("");
    setFeedback(editingId ? "Đã cập nhật khoản dự kiến." : "Đã lưu khoản dự kiến trên thiết bị này.");
  }

  function beginEdit(entry: (typeof entries)[number]) {
    setEditingId(entry.id);
    setTitle(entry.title);
    setKind(entry.kind);
    setAmount(String(entry.amount));
    setCategory(entry.category);
    setStartDate(entry.startDate);
    setFrequency(entry.frequency);
    setEndDate(entry.endDate ?? "");
    setError("");
    setFeedback("");
  }

  function cancelEdit() {
    setEditingId(null);
    setTitle("");
    setAmount("");
    setEndDate("");
    setError("");
  }

  function saveReserve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseVnd(reserveText);
    if (parsed === null) {
      setError("Tiền dự trữ phải là số nguyên không âm.");
      return;
    }
    setStartingReserve(parsed);
    setReserveText(String(parsed));
    setError("");
    setFeedback("Đã cập nhật tiền dự trữ ban đầu.");
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="panel p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-950 text-amber-300"><Wallet className="size-5" /></span>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-800">KẾ HOẠCH TÀI CHÍNH CÁ NHÂN</p>
            <h2 className="mt-1 text-xl font-bold text-emerald-950">Chi tiêu & tiền dư mỗi tháng</h2>
            <p className="mt-1 text-sm leading-6 text-muted">Ghi thu nhập, chi phí và khoản muốn dành tiết kiệm để xem mỗi tháng còn dư bao nhiêu và tiền dự trữ thay đổi thế nào.</p>
          </div>
        </div>

        <form onSubmit={saveReserve} className="mt-4 rounded-2xl border border-emerald-900/15 bg-white/65 p-3">
          <label className="block text-sm font-semibold text-emerald-950">Tiền dự trữ hiện có (đồng)
            <input className={fieldClass} inputMode="numeric" value={reserveText} onChange={(event) => setReserveText(event.target.value)} placeholder="Ví dụ 10000000" />
          </label>
          <p className="mt-1 text-xs text-muted">Đây là khoản tiền mặt/dự trữ ban đầu dùng để tính số dư lũy kế, không tự động lấy số dư sổ tiết kiệm.</p>
          <Button type="submit" size="sm" variant="secondary" className="mt-2">Lưu tiền dự trữ</Button>
        </form>

        {current ? (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl bg-white/70 p-3">
              <p className="text-xs text-muted">Thu tháng này</p>
              <p className="mt-1 text-base font-bold tabular-nums text-emerald-900">{formatVnd(current.income)}</p>
            </div>
            <div className="rounded-xl bg-white/70 p-3">
              <p className="text-xs text-muted">Chi tiêu</p>
              <p className="mt-1 text-base font-bold tabular-nums text-rose-700">{formatVnd(current.expenses)}</p>
            </div>
            <div className="rounded-xl bg-white/70 p-3">
              <p className="text-xs text-muted">Dành tiết kiệm</p>
              <p className="mt-1 text-base font-bold tabular-nums">{formatVnd(current.savings)}</p>
            </div>
            <div className={current.surplus >= 0 ? "rounded-xl border border-emerald-900/20 bg-emerald-50/80 p-3" : "rounded-xl border border-rose-300 bg-rose-50 p-3"}>
              <p className="text-xs text-muted">Tiền dư tháng này</p>
              <p className={"mt-1 text-base font-bold tabular-nums " + (current.surplus >= 0 ? "text-emerald-950" : "text-rose-800")}>{formatVnd(current.surplus)}</p>
            </div>
          </div>
        ) : null}
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-emerald-950 p-3 text-white">
          <div><p className="text-xs text-emerald-100">Dự trữ cuối tháng dự kiến</p><p className="mt-1 text-xl font-bold tabular-nums">{current ? formatVnd(current.closingReserve) : formatVnd(startingReserve)}</p></div>
          {current && current.closingReserve >= 0 ? <TrendingUp className="size-6 text-emerald-200" /> : <TrendingDown className="size-6 text-rose-200" />}
        </div>
      </section>

      <section className="panel p-4">
        <div className="flex items-center gap-2">
          <Plus className="size-5 text-emerald-800" />
          <div><h3 className="font-semibold text-emerald-950">Thêm khoản thu hoặc chi dự kiến</h3><p className="text-xs text-muted">Chọn một lần hoặc lặp lại hằng tháng.</p></div>
        </div>
        <form onSubmit={saveEntry} className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium sm:col-span-2">Tên khoản
            <input className={fieldClass} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ví dụ: Lương, tiền nhà, ăn uống…" required />
          </label>
          <label className="text-sm font-medium">Loại khoản
            <select className={fieldClass} value={kind} onChange={(event) => setKind(event.target.value as CashflowKind)}>
              <option value="income">Thu nhập</option><option value="expense">Chi tiêu</option><option value="saving">Dành tiết kiệm</option>
            </select>
          </label>
          <label className="text-sm font-medium">Số tiền (đồng)
            <input className={fieldClass} inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Ví dụ 5000000" required />
          </label>
          <label className="text-sm font-medium">Danh mục
            <input className={fieldClass} value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Sinh hoạt, nhà ở, lương…" />
          </label>
          <label className="text-sm font-medium">Bắt đầu từ ngày
            <input className={fieldClass} type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required />
          </label>
          <label className="text-sm font-medium">Chu kỳ
            <select className={fieldClass} value={frequency} onChange={(event) => setFrequency(event.target.value as CashflowFrequency)}>
              <option value="monthly">Lặp lại hằng tháng</option><option value="once">Chỉ một lần</option>
            </select>
          </label>
          {frequency === "monthly" ? <label className="text-sm font-medium">Kết thúc (không bắt buộc)
            <input className={fieldClass} type="date" min={startDate} value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </label> : null}
          <div className="flex flex-wrap gap-2 sm:col-span-2"><Button type="submit">{editingId ? "Lưu thay đổi" : "Lưu khoản dự kiến"}</Button>{editingId ? <Button type="button" variant="secondary" onClick={cancelEdit}>Hủy sửa</Button> : null}</div>
        </form>
        {error ? <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-800" role="alert">{error}</p> : null}
        {feedback ? <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900" role="status">{feedback}</p> : null}
      </section>

      <section className="panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="font-semibold text-emerald-950">Dự báo tiền dư và dự trữ</h3><p className="text-xs text-muted">Số dư được cộng dồn qua từng tháng.</p></div>
          <select className="h-10 rounded-xl border border-border bg-white px-3 text-sm" value={horizon} onChange={(event) => setHorizon(Number(event.target.value))} aria-label="Khoảng thời gian dự báo">
            <option value={3}>3 tháng</option><option value={6}>6 tháng</option><option value={12}>12 tháng</option>
          </select>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          {forecast.map((row) => {
            const width = Math.max(0, row.closingReserve) / maxReserve * 100;
            return (
              <article key={row.key} className="rounded-xl border border-border bg-white/55 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="capitalize">{row.label}</strong>
                  <strong className={row.surplus >= 0 ? "text-emerald-900 tabular-nums" : "text-rose-700 tabular-nums"}>{row.surplus >= 0 ? "Dư " : "Thiếu "}{formatVnd(Math.abs(row.surplus))}</strong>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-700 transition-all" style={{ width: width + "%" }} /></div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <p className="text-muted">Thu <strong className="block text-slate-800">{formatVnd(row.income)}</strong></p>
                  <p className="text-muted">Chi <strong className="block text-slate-800">{formatVnd(row.expenses)}</strong></p>
                  <p className="text-muted">Tiết kiệm <strong className="block text-slate-800">{formatVnd(row.savings)}</strong></p>
                  <p className="text-muted">Dự trữ cuối kỳ <strong className="block text-emerald-900">{formatVnd(row.closingReserve)}</strong></p>
                </div>
                {row.closingReserve < 0 ? <p className="mt-2 text-xs font-medium text-rose-700">Cảnh báo: dự trữ dự kiến âm trong tháng này.</p> : null}
              </article>
            );
          })}
        </div>
      </section>

      <section className="panel p-4">
        <div className="flex items-center gap-2"><CalendarClock className="size-5 text-emerald-800" /><h3 className="font-semibold text-emerald-950">Các khoản đang theo dõi ({entries.length})</h3></div>
        {entries.length ? <ul className="mt-3 flex flex-col gap-2">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/65 p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{entry.title}</p>
                <p className="mt-1 text-xs text-muted">{kindLabels[entry.kind]} · {entry.category} · {entry.frequency === "monthly" ? "Hằng tháng" : "Một lần"} · từ {entry.startDate}{entry.endDate ? " đến " + entry.endDate : ""}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <strong className="text-sm tabular-nums">{formatVnd(entry.amount)}</strong>
                <button type="button" onClick={() => beginEdit(entry)} className="rounded-lg px-2 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50" aria-label={"Sửa " + entry.title}>Sửa</button>
                <button type="button" onClick={() => { removeEntry(entry.id); if (editingId === entry.id) cancelEdit(); setFeedback("Đã xóa khoản dự kiến."); }} className="grid size-9 place-items-center rounded-lg text-rose-700 hover:bg-rose-50" aria-label={"Xóa " + entry.title}><X className="size-4" /></button>
              </div>
            </li>
          ))}
        </ul> : <p className="mt-3 rounded-xl bg-white/60 p-3 text-sm text-muted">Chưa có khoản nào. Hãy thêm thu nhập và các khoản chi dự kiến để ứng dụng bắt đầu tính tiền dư.</p>}
      </section>

      <p className="px-1 text-xs leading-5 text-muted">Đây là dự báo dựa trên các khoản bạn nhập, giả định các khoản lặp lại giữ nguyên và không phát sinh giao dịch ngoài kế hoạch. Khoản dành tiết kiệm được tách riêng khỏi chi tiêu tiêu dùng. Kết quả không tự động trích tiền hoặc thay đổi sổ tiết kiệm. Dữ liệu được lưu cục bộ theo tài khoản trên thiết bị này.</p>
    </div>
  );
}
