import { useState, type FormEvent } from "react";
import { CalendarPlus, Pause, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TERM_OPTIONS } from "@/lib/deposit-contract";
import { FREQUENCY_LABELS, nextScheduleOccurrence, type ContributionFrequency } from "@/lib/contribution-schedules";
import { formatDay, formatPercent, formatVnd } from "@/lib/money";
import { useSavings } from "@/lib/savings-store";
import { mergeBankOptions } from "@/lib/banks";

const frequencies = Object.entries(FREQUENCY_LABELS) as [ContributionFrequency, string][];

export function SchedulePanel({ today }: { today: Date }) {
  const schedules = useSavings((state) => state.schedules);
  const savedBanks = useSavings((state) => state.banks);
  const banks = mergeBankOptions(savedBanks);
  const addSchedule = useSavings((state) => state.addSchedule);
  const updateSchedule = useSavings((state) => state.updateSchedule);
  const removeSchedule = useSavings((state) => state.removeSchedule);
  const addDeposit = useSavings((state) => state.addDeposit);
  const completeScheduleOccurrence = useSavings((state) => state.completeScheduleOccurrence);
  const bankOptions = banks;

  const [name, setName] = useState("Gửi tiết kiệm định kỳ");
  const [amount, setAmount] = useState("100000");
  const [frequency, setFrequency] = useState<ContributionFrequency>("monthly");
  const [startDate, setStartDate] = useState(formatDay(today));
  const [reminderTime, setReminderTime] = useState("09:00");
  const [endDate, setEndDate] = useState("");
  const [bankId, setBankId] = useState(banks[0]?.id ?? "custom");
  const [rate, setRate] = useState(String(banks[0]?.rate12 ?? 6.6).replace(".", ","));
  const [term, setTerm] = useState("12");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  function chooseBank(nextId: string) {
    const bank = bankOptions.find((item) => item.id === nextId);
    setBankId(nextId);
    if (bank) setRate(String(bank.rate12).replace(".", ","));
  }

  function createSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedAmount = Number(amount.replace(/[.,\s]/g, ""));
    const parsedRate = Number(rate.replace(",", "."));
    const termMonths = term ? Number(term) : null;
    const bank = bankOptions.find((item) => item.id === bankId);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Nhập số tiền gửi định kỳ lớn hơn 0.");
      return;
    }
    if (!Number.isFinite(parsedRate) || parsedRate < 0 || parsedRate > 30) {
      setError("Lãi suất từ 0 đến 30%/năm.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      setError("Chọn ngày bắt đầu cho lịch gửi.");
      return;
    }
    if (endDate && (!/^\d{4}-\d{2}-\d{2}$/.test(endDate) || endDate < startDate)) {
      setError("Ngày kết thúc phải hợp lệ và không được trước ngày bắt đầu.");
      return;
    }
    if (termMonths !== null && !TERM_OPTIONS.some((item) => item.value === termMonths)) {
      setError("Kỳ hạn không hợp lệ.");
      return;
    }
    const values = {
      name: name.trim() || "Gửi tiết kiệm định kỳ",
      amount: parsedAmount,
      frequency,
      startDate,
      reminderTime,
      endDate: endDate || null,
      bankId,
      bankName: bank?.name ?? "Ngân hàng khác",
      annualRate: parsedRate,
      termMonths,
      renewalMode: "none" as const,
    };
    if (editingId) {
      updateSchedule(editingId, values);
      setEditingId(null);
      setError("");
      return;
    }
    addSchedule({ ...values, active: true });
    setError("");
  }

  function editSchedule(id: string) {
    const item = schedules.find((schedule) => schedule.id === id);
    if (!item) return;
    setEditingId(item.id);
    setName(item.name);
    setAmount(String(item.amount));
    setFrequency(item.frequency);
    setStartDate(item.startDate);
    setReminderTime(item.reminderTime ?? "09:00");
    setEndDate(item.endDate ?? "");
    setBankId(item.bankId);
    setRate(String(item.annualRate).replace(".", ","));
    setTerm(item.termMonths ? String(item.termMonths) : "");
    setError("");
  }

  function cancelEdit() {
    setEditingId(null);
    setName("Gửi tiết kiệm định kỳ");
    setAmount("100000");
    setFrequency("monthly");
    setStartDate(formatDay(today));
    setReminderTime("09:00");
    setEndDate("");
    setBankId(banks[0]?.id ?? "custom");
    setRate(String(banks[0]?.rate12 ?? 6.6).replace(".", ","));
    setTerm("12");
    setError("");
  }

  function recordDeposit(scheduleId: string, occurrence: string) {
    const schedule = schedules.find((item) => item.id === scheduleId);
    if (!schedule) return;
    addDeposit({
      amount: schedule.amount,
      date: formatDay(today),
      bankId: schedule.bankId,
      bankName: schedule.bankName,
      annualRate: schedule.annualRate,
      termMonths: schedule.termMonths,
      renewalMode: schedule.renewalMode,
      note: "Gửi theo lịch: " + schedule.name + " (kỳ " + occurrence + ")",
    });
    completeScheduleOccurrence(schedule.id, occurrence);
  }

  return (
    <section className="panel p-4">
      <div className="flex items-center gap-2">
        <CalendarPlus className="size-5 text-emerald-800" />
        <div>
          <h2 className="text-base font-semibold">Lịch gửi định kỳ</h2>
          <p className="mt-1 text-sm text-muted">Lên kế hoạch ngày, tuần, tháng, quý hoặc năm. App không tự chuyển tiền.</p>
        </div>
      </div>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={createSchedule}>
        <label className="text-sm font-medium sm:col-span-2">Tên lịch
          <input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border px-3 font-normal" />
        </label>
        <label className="text-sm font-medium">Số tiền mỗi kỳ
          <input inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border px-3 font-normal" />
        </label>
        <label className="text-sm font-medium">Chu kỳ
          <select value={frequency} onChange={(event) => setFrequency(event.target.value as ContributionFrequency)} className="mt-1 h-10 w-full rounded-lg border border-border px-3 font-normal">
            {frequencies.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Ngày bắt đầu
          <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border px-3 font-normal" />
        </label>
        <label className="text-sm font-medium">Giờ nhận thông báo\n          <input type="time" value={reminderTime} onChange={(event) => setReminderTime(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border px-3 font-normal" />\n        </label>\n        <label className="text-sm font-medium">Ngày kết thúc (không bắt buộc)
          <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border px-3 font-normal" />
        </label>
        <label className="text-sm font-medium">Ngân hàng
          <select value={bankId} onChange={(event) => chooseBank(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border px-3 font-normal">
            {bankOptions.map((bank) => <option key={bank.id} value={bank.id}>{bank.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Lãi suất (%/năm)
          <input inputMode="decimal" value={rate} onChange={(event) => setRate(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border px-3 font-normal" />
        </label>
        <label className="text-sm font-medium">Kỳ hạn mỗi lần gửi
          <select value={term} onChange={(event) => setTerm(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border px-3 font-normal">
            <option value="">Không kỳ hạn</option>
            {TERM_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <div className="flex items-end sm:col-span-2">
          <div className="flex flex-wrap gap-2"><Button type="submit"><CalendarPlus className="size-4" /> {editingId ? "Lưu chỉnh sửa" : "Tạo lịch"}</Button>{editingId ? <Button type="button" variant="secondary" onClick={cancelEdit}>Hủy sửa</Button> : null}</div>
        </div>
        {error ? <p className="text-sm text-danger sm:col-span-2">{error}</p> : null}
      </form>

      <div className="mt-4 border-t border-border pt-4">
        <h3 className="text-sm font-semibold">Lịch đã tạo ({schedules.length})</h3>
        {schedules.length ? (
          <ul className="mt-3 flex flex-col gap-2">
            {schedules.map((schedule) => {
              const next = nextScheduleOccurrence(schedule, today);
              const overdue = next !== null && next < formatDay(today);
              return (
                <li key={schedule.id} className="rounded-xl bg-white/60 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium">{schedule.name}</p>
                      <p className="mt-1 text-sm text-muted">{formatVnd(schedule.amount)} · {FREQUENCY_LABELS[schedule.frequency]} · {schedule.bankName} · nhắc {schedule.reminderTime ?? "09:00"}</p>
                      <p className="text-xs text-muted">{formatPercent(schedule.annualRate)} {schedule.termMonths ? "· kỳ hạn " + schedule.termMonths + " tháng" : "· không kỳ hạn"}</p>
                      <p className={"mt-1 text-sm font-medium " + (overdue ? "text-danger" : "text-emerald-800")}>
                        {next ? (overdue ? "Chưa ghi kỳ đến " : "Kỳ tiếp theo: ") + next : "Đã hết lịch"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {next && schedule.active && next <= formatDay(today) ? (
                        <Button size="sm" onClick={() => recordDeposit(schedule.id, next)}>Ghi đã gửi</Button>
                      ) : null}
                      <Button size="sm" variant="secondary" onClick={() => editSchedule(schedule.id)}>Sửa</Button>
                      <Button size="sm" variant="secondary" onClick={() => updateSchedule(schedule.id, { active: !schedule.active })}>
                        {schedule.active ? <Pause className="size-4" /> : <Play className="size-4" />}
                        {schedule.active ? "Tạm dừng" : "Tiếp tục"}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => {
                        if (window.confirm("Xóa lịch gửi định kỳ này? Các lần gửi đã ghi vẫn được giữ trong sổ.")) {
                          removeSchedule(schedule.id);
                          if (editingId === schedule.id) cancelEdit();
                        }
                      }}><Trash2 className="size-4" /> Xóa</Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">Chưa có lịch gửi định kỳ.</p>}
      </div>
    </section>
  );
}
