import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Capacitor } from "@capacitor/core";
import { firebaseAuth } from "@/lib/firebase";
import { requestReminderPermission, scheduleSavingsReminders } from "@/lib/native-reminders";
import { formatDay, formatVnd, parsePercent, parseVnd } from "@/lib/money";
import { canTransferFromPiggy, isPiggyReminderDue, isValidPiggyEntryDate, summarizePiggy, type PiggyEntry } from "@/lib/piggy-bank";
import { useSavings } from "@/lib/savings-store";
import { mergeBankOptions } from "@/lib/banks";
import { WALLET_ACCOUNTS, type WalletAccount, walletBalance } from "@/lib/wallet-ledger";
import { Button } from "@/components/ui/button";

const fieldClass = "w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-foreground";

export function PiggyBankPanel() {
  const entries = useSavings((state) => state.piggyEntries ?? []);
  const goal = useSavings((state) => state.piggyGoal ?? 500000);
  const frequency = useSavings((state) => state.piggyReminderFrequency ?? "daily");
  const reminderDay = useSavings((state) => state.piggyReminderDay ?? 0);
  const reminderEnabled = useSavings((state) => state.piggyReminderEnabled ?? false);
  const reminderTime = useSavings((state) => state.piggyReminderTime ?? "20:00");
  const addEntry = useSavings((state) => state.addPiggyEntry);
  const transfer = useSavings((state) => state.transferPiggy);
  const removeEntry = useSavings((state) => state.removePiggyEntry);
  const updateEntry = useSavings((state) => state.updatePiggyEntry);
  const setGoal = useSavings((state) => state.setPiggyGoal);
  const setReminder = useSavings((state) => state.setPiggyReminder);
  const setReminderEnabled = useSavings((state) => state.setPiggyReminderEnabled);
  const setReminderTime = useSavings((state) => state.setPiggyReminderTime);
  const addDeposit = useSavings((state) => state.addDeposit);
  const addWalletEntry = useSavings((state) => state.addWalletEntry);
  const walletEntries = useSavings((state) => state.walletEntries ?? []);
  const walletOpeningBalance = useSavings((state) => state.walletOpeningBalance ?? 92055);
  const walletOpeningDate = useSavings((state) => state.walletOpeningDate ?? "2026-12-30");
  const savedBanks = useSavings((state) => state.banks);
  const banks = mergeBankOptions(savedBanks);
  const settings = useSavings((state) => state.settings);
  const bankOptions = banks;

  const [amount, setAmount] = useState("");
  const [piggySource, setPiggySource] = useState<WalletAccount>("Hộp đựng");
  const [transferSource, setTransferSource] = useState<WalletAccount>("Hộp đựng");
  const [date, setDate] = useState(formatDay(new Date()));
  const [note, setNote] = useState("");
  const [goalText, setGoalText] = useState(String(goal));
  const [goalError, setGoalError] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferDate, setTransferDate] = useState(formatDay(new Date()));
  const [bankId, setBankId] = useState(banks[0]?.id ?? "");
  const [rateText, setRateText] = useState(String(banks[0]?.rate12 ?? settings.defaultRate).replace(".", ","));
  const [term, setTerm] = useState("12");
  const [feedback, setFeedback] = useState("");
  const [notificationNote, setNotificationNote] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [editingEntry, setEditingEntry] = useState<PiggyEntry | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editNote, setEditNote] = useState("");
  const [clock, setClock] = useState(() => new Date());
  const [reportMonth, setReportMonth] = useState(formatDay(new Date()).slice(0, 7));

  const summary = useMemo(() => summarizePiggy(entries), [entries]);
  const todayKey = formatDay(clock);
  const monthKey = reportMonth;
  const yearKey = reportMonth.slice(0, 4);
  const monthAdded = entries.filter((entry) => entry.kind === "add" && entry.date.startsWith(monthKey)).reduce((sum, entry) => sum + entry.amount, 0);
  const yearAdded = entries.filter((entry) => entry.kind === "add" && entry.date.startsWith(yearKey)).reduce((sum, entry) => sum + entry.amount, 0);
  const monthTransferred = entries.filter((entry) => entry.kind === "transfer" && entry.date.startsWith(monthKey)).reduce((sum, entry) => sum + entry.amount, 0);
  const yearTransferred = entries.filter((entry) => entry.kind === "transfer" && entry.date.startsWith(yearKey)).reduce((sum, entry) => sum + entry.amount, 0);
  const monthOpening = summarizePiggy(entries.filter((entry) => entry.date.slice(0, 7) < monthKey)).balance;
  const monthClosing = monthOpening + monthAdded - monthTransferred;
  const history = entries.filter((entry) => (entry.note + " " + entry.date + " " + entry.amount).toLowerCase().includes(historySearch.toLowerCase()));
  const progress = goal > 0 ? Math.min(100, (summary.balance / goal) * 100) : 0;
  const now = clock;
  const [reminderHour, reminderMinute] = reminderTime.split(":").map(Number);
  const reminderTimeReached = now.getHours() > (reminderHour || 0) || (now.getHours() === (reminderHour || 0) && now.getMinutes() >= (reminderMinute || 0));
  const due = reminderEnabled && reminderTimeReached && isPiggyReminderDue(now, frequency, reminderDay);
  const selectedBank = bankOptions.find((bank) => bank.id === bankId) ?? bankOptions[0];

  useEffect(() => setGoalText(String(goal)), [goal]);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!due || Capacitor.isNativePlatform() || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const account = firebaseAuth.currentUser?.uid ?? "guest";
    const key = "lai-kep-piggy-reminder:" + account;
    const todayKey = formatDay(now);
    if (window.localStorage.getItem(key) === todayKey) return;
    new Notification("Heo đất – Lãi kép", { body: "Đến giờ bỏ tiền vào Heo đất. Hãy dành một khoản phù hợp và ghi lại trong ứng dụng." });
    window.localStorage.setItem(key, todayKey);
  }, [due, todayKey, reminderEnabled, reminderTime, frequency, reminderDay]);

  async function enablePiggyNotification() {
    const permission = await requestReminderPermission();
    if (permission !== "granted") {
      setNotificationNote(permission === "unsupported" ? "Thiết bị chưa hỗ trợ thông báo." : "Bạn chưa cấp quyền thông báo. Hãy bật quyền thông báo trong Cài đặt Android.");
      return;
    }
    const state = useSavings.getState();
    try {
      if (Capacitor.isNativePlatform()) {
        const count = await scheduleSavingsReminders(state.deposits, state.schedules, new Date(), state.settings, {
          enabled: true,
          frequency: state.piggyReminderFrequency,
          day: state.piggyReminderDay,
          time: state.piggyReminderTime,
        });
        setReminderEnabled(true);
        setNotificationNote("Đã bật nhắc Heo đất trên Android và lên lịch " + count + " thông báo. App không tự chuyển tiền.");
      } else {
        setReminderEnabled(true);
        setNotificationNote("Đã bật nhắc trên trình duyệt. Trình duyệt cần được mở vào giờ nhắc.");
      }
    } catch {
      setReminderEnabled(false);
      setNotificationNote("Chưa lên lịch được. Hãy kiểm tra quyền thông báo và quyền báo thức trong Cài đặt Android.");
    }
  }

  function disablePiggyNotification() {
    setReminderEnabled(false);
    setNotificationNote("Đã tắt nhắc Heo đất.");
  }

  function saveSmallAmount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseVnd(amount);
    if (parsed === null || parsed <= 0) {
      setFeedback("Nhập số tiền hợp lệ, ví dụ 2.000đ hoặc 5.000đ.");
      return;
    }
    const reservedInWallet = entries.filter((item) => item.sourceAccount === "ZaloPay").reduce((sum, item) => sum + (item.kind === "add" ? item.amount : -item.amount), 0);
    const availableWallet = walletBalance(walletEntries, walletOpeningBalance, walletOpeningDate) - reservedInWallet;
    if (piggySource === "ZaloPay" && parsed > availableWallet) {
      setFeedback("ZaloPay chỉ còn " + formatVnd(Math.max(0, availableWallet)) + " chưa phân bổ. Không thể dành thêm số tiền này.");
      return;
    }
    const linkId = piggySource === "ZaloPay" ? crypto.randomUUID() : undefined;
    addEntry({ kind: "add", amount: parsed, date, note: note.trim(), sourceAccount: piggySource, ...(linkId ? { linkedWalletEntryId: linkId } : {}) });
    if (linkId) addWalletEntry({ id: linkId, date, kind: "reserve", amount: parsed, note: note.trim() || "Phân bổ vào Heo đất", fromAccount: "ZaloPay", toAccount: "Heo đất" });
    setAmount("");
    setNote("");
    setFeedback("Đã ghi " + formatVnd(parsed) + " vào Heo đất từ " + piggySource + ".");
  }

  function beginEditEntry(entry: PiggyEntry) {
    setEditingEntry(entry);
    setEditAmount(String(entry.amount));
    setEditDate(entry.date);
    setEditNote(entry.note);
  }

  function saveEditEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingEntry) return;
    const parsed = parseVnd(editAmount);
    if (parsed === null || parsed <= 0) {
      setFeedback("Số tiền phải lớn hơn 0.");
      return;
    }
    if (!isValidPiggyEntryDate(editDate)) {
      setFeedback("Chọn ngày hợp lệ.");
      return;
    }
    updateEntry(editingEntry.id, { amount: parsed, date: editDate, note: editNote.trim() });
    setEditingEntry(null);
    setFeedback("Đã cập nhật khoản tiền bỏ heo.");
  }

  function saveTransferToWallet() {
    const parsed = parseVnd(transferAmount);
    if (parsed === null || !canTransferFromPiggy(entries, parsed)) {
      setFeedback("Số tiền chuyển phải lớn hơn 0 và không vượt quá số dư heo đất.");
      return;
    }
    const sourceBalance = entries.filter((item) => (item.sourceAccount ?? "Hộp đựng") === transferSource).reduce((sum, item) => sum + (item.kind === "add" ? item.amount : -item.amount), 0);
    if (parsed > sourceBalance) {
      setFeedback("Nguồn " + transferSource + " không đủ số dư.");
      return;
    }
    const ok = transfer({ amount: parsed, date: transferDate, note: "Chuyển từ Heo đất sang ví ZaloPay", sourceAccount: transferSource });
    if (!ok) {
      setFeedback("Số dư Heo đất vừa thay đổi. Hãy kiểm tra lại.");
      return;
    }
    if (transferSource !== "ZaloPay") addWalletEntry({ date: transferDate, kind: "income", amount: parsed, note: "Nhận " + formatVnd(parsed) + " từ Heo đất (" + transferSource + ") vào ZaloPay", fromAccount: transferSource, toAccount: "ZaloPay" });
    setTransferAmount("");
    setFeedback("Đã chuyển từ Heo đất sang ví cá nhân. Tổng tài sản không thay đổi.");
  }

  function saveTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseVnd(transferAmount);
    const rate = parsePercent(rateText);
    if (parsed === null || !canTransferFromPiggy(entries, parsed)) {
      setFeedback("Số tiền chuyển phải lớn hơn 0 và không vượt quá số dư heo đất.");
      return;
    }
    if (!selectedBank || rate === null) {
      setFeedback("Chọn ngân hàng và nhập lãi suất hợp lệ.");
      return;
    }
    const sourceBalance = entries.filter((item) => (item.sourceAccount ?? "Hộp đựng") === transferSource).reduce((sum, item) => sum + (item.kind === "add" ? item.amount : -item.amount), 0);
    if (parsed > sourceBalance) {
      setFeedback("Nguồn " + transferSource + " chỉ có " + formatVnd(Math.max(0, sourceBalance)) + " trong Heo đất.");
      return;
    }
    const depositId = crypto.randomUUID();
    const walletLinkId = transferSource === "ZaloPay" ? crypto.randomUUID() : undefined;
    const ok = transfer({ amount: parsed, date: transferDate, note: "Chuyển heo đất vào tiền gửi ngân hàng · " + transferSource, sourceAccount: transferSource, linkedDepositId: depositId, ...(walletLinkId ? { linkedWalletEntryId: walletLinkId } : {}) });
    if (walletLinkId) addWalletEntry({ id: walletLinkId, date: transferDate, kind: "transfer-out", amount: parsed, note: "Chuyển từ phần Heo đất ZaloPay sang sổ " + selectedBank.name, fromAccount: "ZaloPay", toAccount: "Heo đất" });
    if (!ok) {
      setFeedback("Số dư heo đất vừa thay đổi. Hãy kiểm tra lại.");
      return;
    }
    addDeposit({
      amount: parsed,
      date: transferDate,
      bankId: selectedBank.id,
      bankName: selectedBank.name,
      annualRate: rate,
      note: "Từ Heo đất" + (term ? " · Kỳ hạn " + term + " tháng" : ""),
      termMonths: term ? Number(term) : null,
      renewalMode: "none",
    }, depositId);
    setTransferAmount("");
    setFeedback("Đã chuyển số tiền ghi sổ từ Heo đất sang khoản tiền gửi. Đây chỉ là ghi chép, app không giao dịch ngân hàng.");
  }

  return (
    <section className="panel p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted">Gom tiền nhỏ mỗi ngày</p>
          <h2 className="text-xl font-semibold">Heo đất</h2>
          <p className="mt-1 text-sm text-muted">Ghi 2.000đ, 3.000đ, 5.000đ… rồi chốt gửi ngân hàng khi đủ tiền.</p>
        <Button className="mt-2" size="sm" variant="secondary" onClick={() => void (reminderEnabled ? disablePiggyNotification() : enablePiggyNotification())}>{reminderEnabled ? "Tắt nhắc Heo đất" : "Bật nhắc Heo đất"}</Button>
        {notificationNote ? <p className="mt-2 text-xs text-muted">{notificationNote}</p> : null}
        </div>
        <div className="rounded-2xl bg-bg px-4 py-3 sm:text-right">
          <p className="text-xs text-muted">Đang có trong heo</p>
          <p className="text-2xl font-semibold tabular-nums">{formatVnd(summary.balance)}</p>
        </div>
      </div>

      <section className="mt-4 rounded-2xl border border-border bg-white/55 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Sổ tổng kết Heo đất theo tháng</h3>
          <input type="month" value={reportMonth} onChange={(event) => setReportMonth(event.target.value)} className="h-9 rounded-lg border border-border bg-bg px-2 text-sm" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-lg bg-bg p-2"><p className="text-xs text-muted">Đầu tháng</p><strong className="tabular-nums">{formatVnd(monthOpening)}</strong></div>
          <div className="rounded-lg bg-bg p-2"><p className="text-xs text-muted">Cuối tháng</p><strong className="tabular-nums">{formatVnd(monthClosing)}</strong></div>
          <div className="rounded-lg bg-bg p-2"><p className="text-xs text-muted">Bỏ vào Heo đất</p><strong className="tabular-nums text-positive">+{formatVnd(monthAdded)}</strong></div>
          <div className="rounded-lg bg-bg p-2"><p className="text-xs text-muted">Chuyển ra khỏi Heo đất</p><strong className="tabular-nums">−{formatVnd(monthTransferred)}</strong></div>
        </div>
      </section>

      <div className="mt-4">
        <div className="flex justify-between gap-2 text-sm">
          <span>Mục tiêu {formatVnd(goal)}</span>
          <span className="tabular-nums">{Math.round(progress)}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-bg">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: progress + "%" }} />
        </div>
      </div>

      <section className="mt-4 rounded-2xl border border-emerald-900/15 bg-white/55 p-3">
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-950 text-amber-300">🐷</span>
          <div><h3 className="text-sm font-semibold">Mục tiêu Heo đất</h3><p className="text-xs text-muted">Đặt số tiền muốn gom trước khi chốt gửi ngân hàng.</p></div>
        </div>
        <form className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]" onSubmit={(event) => {
          event.preventDefault();
          const value = parseVnd(goalText);
          if (value === null || value <= 0) { setGoalError("Nhập mục tiêu lớn hơn 0, ví dụ 500000."); return; }
          setGoal(value); setGoalText(String(value)); setGoalError(""); setFeedback("Đã lưu mục tiêu Heo đất.");
        }}>
          <label className="text-sm font-medium">Mục tiêu (đồng)
            <input className={fieldClass + " mt-1"} inputMode="numeric" value={goalText} onChange={(event) => { setGoalText(event.target.value); setGoalError(""); }} placeholder="Ví dụ 500000" />
          </label>
          <div className="flex items-end"><Button type="submit" className="w-full sm:w-auto">Lưu mục tiêu</Button></div>
          {goalError ? <p role="alert" className="text-xs text-danger sm:col-span-2">{goalError}</p> : null}
        </form>
      </section>

      <section className="mt-3 rounded-2xl border border-border bg-white/45 p-3">
        <h3 className="text-sm font-semibold">Lịch nhắc chốt Heo đất</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="text-sm font-medium">Chu kỳ
            <select className={fieldClass + " mt-1"} value={frequency} onChange={(event) => { const next = event.target.value as "daily" | "weekly" | "monthly"; setReminder(next, next === "monthly" ? Math.max(1, reminderDay) : next === "weekly" ? Math.min(6, reminderDay) : 0); }}>
              <option value="daily">Hàng ngày</option><option value="weekly">Hàng tuần</option><option value="monthly">Hàng tháng</option>
            </select>
          </label>
          <label className="text-sm font-medium">Ngày nhắc
            <select className={fieldClass + " mt-1"} value={String(reminderDay)} disabled={frequency === "daily"} onChange={(event) => setReminder(frequency, Number(event.target.value))}>
              {frequency === "daily" ? <option value="0">Mỗi ngày</option> : frequency === "weekly" ? <><option value="0">Chủ nhật</option><option value="1">Thứ 2</option><option value="2">Thứ 3</option><option value="3">Thứ 4</option><option value="4">Thứ 5</option><option value="5">Thứ 6</option><option value="6">Thứ 7</option></> : Array.from({ length: 28 }, (_, index) => <option key={index + 1} value={index + 1}>Ngày {index + 1}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Giờ nhắc
            <input className={fieldClass + " mt-1"} type="time" value={reminderTime} onChange={(event) => setReminderTime(event.target.value)} />
          </label>
        </div>
      </section>

      {due ? (
        <p className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm font-medium">
          Đến giờ bỏ tiền vào Heo đất rồi! Hãy dành một khoản phù hợp và ghi lại số tiền đã bỏ hôm nay.
        </p>
      ) : null}

      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={saveSmallAmount}>
        <label className="text-sm font-medium">Số tiền bỏ heo (đồng)
          <input className={fieldClass + " mt-1"} inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Ví dụ 5000" required />
        </label>
        <label className="text-sm font-medium">Nguồn tiền
          <select className={fieldClass + " mt-1"} value={piggySource} onChange={(event) => setPiggySource(event.target.value as WalletAccount)}>
            {WALLET_ACCOUNTS.filter((account) => account !== "Heo đất").map((account) => <option key={account} value={account}>{account}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Ngày bỏ heo
          <input className={fieldClass + " mt-1"} type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
        </label>
        <label className="text-sm font-medium sm:col-span-2">Ghi chú (không bắt buộc)
          <input className={fieldClass + " mt-1"} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Tiền dư hôm nay…" />
        </label>
        <Button type="submit" className="sm:col-span-2">Bỏ tiền vào Heo đất</Button>
      </form>

      <form className="mt-4 rounded-2xl border border-border p-3" onSubmit={saveTransfer}>
        <h3 className="font-semibold">Chốt heo đất → ghi khoản gửi ngân hàng</h3>
        <p className="mt-1 text-xs text-muted">App sẽ trừ tiền khỏi Heo đất và tạo một khoản tiền gửi trong sổ. Bạn vẫn tự thực hiện giao dịch bên ngoài app.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">Số tiền gửi (đồng)
            <input className={fieldClass + " mt-1"} inputMode="numeric" value={transferAmount} onChange={(event) => setTransferAmount(event.target.value)} placeholder={"Tối đa " + summary.balance.toLocaleString("vi-VN")} required />
          </label>
          <label className="text-sm font-medium">Lấy tiền từ
            <select className={fieldClass + " mt-1"} value={transferSource} onChange={(event) => setTransferSource(event.target.value as WalletAccount)}>
              {WALLET_ACCOUNTS.filter((account) => account !== "Heo đất").map((account) => <option key={account} value={account}>{account}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Ngày gửi thực tế
            <input className={fieldClass + " mt-1"} type="date" value={transferDate} onChange={(event) => setTransferDate(event.target.value)} required />
          </label>
          <label className="text-sm font-medium">Ngân hàng
            <select className={fieldClass + " mt-1"} value={bankId} onChange={(event) => {
              const bank = bankOptions.find((item) => item.id === event.target.value);
              setBankId(event.target.value);
              if (bank) setRateText(String(bank.rate12).replace(".", ","));
            }}>
              {bankOptions.map((bank) => <option key={bank.id} value={bank.id}>{bank.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Lãi suất (%/năm)
            <input className={fieldClass + " mt-1"} value={rateText} onChange={(event) => setRateText(event.target.value)} required />
          </label>
          <label className="text-sm font-medium sm:col-span-2">Kỳ hạn
            <select className={fieldClass + " mt-1"} value={term} onChange={(event) => setTerm(event.target.value)}>
              <option value="1">1 tháng</option><option value="3">3 tháng</option><option value="6">6 tháng</option><option value="12">12 tháng</option><option value="24">24 tháng</option><option value="">Không kỳ hạn</option>
            </select>
          </label>
          <Button type="submit" className="sm:col-span-2" disabled={summary.balance <= 0}>Chốt và ghi khoản tiền gửi</Button>
          <Button type="button" variant="secondary" className="sm:col-span-2" disabled={summary.balance <= 0} onClick={saveTransferToWallet}>Chuyển số tiền này sang ví cá nhân</Button>
        </div>
      </form>



      {feedback ? <p className="mt-3 rounded-xl bg-bg p-3 text-sm" role="status">{feedback}</p> : null}

      <div className="mt-4 border-t border-border pt-3">
        <div className="flex flex-wrap gap-3 text-sm">
          <span>Đã bỏ vào: <strong>{formatVnd(summary.totalAdded)}</strong></span>
          <span>Đã chuyển sang sổ ngân hàng: <strong>{formatVnd(summary.totalTransferred)}</strong></span>
        </div>
        <label className="mt-3 block text-sm font-medium">
          Tìm trong lịch sử Heo đất
          <input className={fieldClass + " mt-1"} value={historySearch} onChange={(event) => setHistorySearch(event.target.value)} placeholder="Tìm theo ngày, số tiền hoặc ghi chú…" />
        </label>
        {history.length ? (
          <ul className="mt-3 flex flex-col gap-2">
            {history.slice(0, 12).map((entry) => (
              <li key={entry.id} className="rounded-xl bg-bg p-3 text-sm">
                {editingEntry?.id === entry.id ? (
                  <form className="grid gap-2 sm:grid-cols-2" onSubmit={saveEditEntry}>
                    <label className="font-medium">Số tiền (đồng)
                      <input className={fieldClass + " mt-1"} inputMode="numeric" value={editAmount} onChange={(event) => setEditAmount(event.target.value)} required />
                    </label>
                    <label className="font-medium">Ngày
                      <input className={fieldClass + " mt-1"} type="date" value={editDate} onChange={(event) => setEditDate(event.target.value)} required />
                    </label>
                    <label className="font-medium sm:col-span-2">Ghi chú
                      <input className={fieldClass + " mt-1"} value={editNote} onChange={(event) => setEditNote(event.target.value)} />
                    </label>
                    <div className="flex gap-2 sm:col-span-2">
                      <Button size="sm" type="submit">Lưu sửa</Button>
                      <Button size="sm" type="button" variant="secondary" onClick={() => setEditingEntry(null)}>Hủy</Button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{entry.kind === "add" ? "Bỏ vào heo" : "Chuyển sang ngân hàng"} · {entry.date}</p>
                      {entry.note ? <p className="truncate text-muted">{entry.note}</p> : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <strong className={entry.kind === "add" ? "text-positive" : "text-muted"}>{entry.kind === "add" ? "+" : "−"}{formatVnd(entry.amount)}</strong>
                      {entry.kind === "add" ? (
                        <>
                          <button type="button" className="text-xs underline" onClick={() => beginEditEntry(entry)}>Sửa</button>
                          <button type="button" className="text-xs text-danger underline" onClick={() => {
                            if (window.confirm("Xóa khoản tiền bỏ heo này?")) removeEntry(entry.id);
                          }}>Xóa</button>
                        </>
                      ) : <span className="text-xs text-muted">Đã liên kết</span>}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-muted">{entries.length ? "Không tìm thấy giao dịch phù hợp." : "Chưa có khoản gom tiền nào."}</p>}
      </div>
    </section>
  );
}
