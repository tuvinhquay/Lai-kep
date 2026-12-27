import { useMemo, useState, type FormEvent } from "react";
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDay, formatVnd, parseVnd } from "@/lib/money";
import { summarizeWalletMonth, walletBalance } from "@/lib/wallet-ledger";
import { useSavings } from "@/lib/savings-store";

type EntryKind = "income" | "expense" | "to-piggy" | "to-savings";

const quickAmounts = [10_000, 50_000, 100_000, 500_000, 1_000_000];

export function PersonalWalletPanel() {
  const entries = useSavings((state) => state.walletEntries ?? []);
  const openingBalance = useSavings((state) => state.walletOpeningBalance ?? 0);
  const addEntry = useSavings((state) => state.addWalletEntry);
  const setOpeningBalance = useSavings((state) => state.setWalletOpeningBalance);
  const addPiggyEntry = useSavings((state) => state.addPiggyEntry);
  const addDeposit = useSavings((state) => state.addDeposit);
  const banks = useSavings((state) => state.banks);
  const settings = useSavings((state) => state.settings);
  const [kind, setKind] = useState<EntryKind>("expense");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(formatDay(new Date()));
  const [note, setNote] = useState("");
  const [month, setMonth] = useState(formatDay(new Date()).slice(0, 7));
  const [openingText, setOpeningText] = useState(String(openingBalance));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const balance = walletBalance(entries, openingBalance);
  const monthly = useMemo(() => summarizeWalletMonth(entries, month, openingBalance), [entries, month, openingBalance]);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = parseVnd(amount);
    if (value === null || value <= 0) {
      setError("Nhập số tiền hợp lệ, ví dụ 11k, 50k hoặc 100.000.");
      return;
    }
    if ((kind === "expense" || kind === "to-piggy" || kind === "to-savings") && value > balance) {
      setError("Ví cá nhân không đủ số dư cho giao dịch này.");
      return;
    }
    const detail = note.trim() || (kind === "expense" ? "Chi tiêu cá nhân" : kind === "income" ? "Tiền vào ví" : kind === "to-piggy" ? "Chuyển từ ví sang Heo đất" : "Chuyển từ ví sang sổ tiết kiệm");
    if (kind === "to-piggy") {
      const transferId = crypto.randomUUID();
      addPiggyEntry({ kind: "add", amount: value, date, note: detail + " · chuyển nội bộ", linkedWalletEntryId: transferId });
      addEntry({ id: transferId, date, kind: "transfer-out", amount: value, note: detail + " → Heo đất" });
    } else if (kind === "to-savings") {
      const bank = banks[0];
      if (!bank) {
        setError("Chưa có thông tin ngân hàng để ghi khoản gửi. Hãy thêm sổ tiết kiệm trước.");
        return;
      }
      addDeposit({
        amount: value, date, bankId: bank.id, bankName: bank.name,
        annualRate: bank.rate12 ?? settings.defaultRate,
        note: detail + " · chuyển nội bộ từ ví",
        termMonths: null, renewalMode: "none",
      });
      addEntry({ date, kind: "transfer-out", amount: value, note: detail + " → " + bank.name });
    } else {
      addEntry({ date, kind, amount: value, note: detail });
    }
    setAmount("");
    setNote("");
    setError("");
    setMessage(kind === "income" ? "Đã ghi tiền vào ví." : kind === "expense" ? "Đã ghi khoản chi." : "Đã ghi chuyển tiền nội bộ; không tính là chi tiêu.");
  }

  function saveOpening() {
    const value = parseVnd(openingText);
    if (value === null) {
      setError("Số dư đầu kỳ phải là số tiền hợp lệ.");
      return;
    }
    setOpeningBalance(value);
    setOpeningText(String(value));
    setError("");
    setMessage("Đã cập nhật số dư ban đầu của ví.");
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="panel p-4">
        <div className="flex items-center gap-2">
          <Wallet className="size-5 text-emerald-800" />
          <div>
            <h2 className="text-base font-semibold">Ví tiền cá nhân</h2>
            <p className="text-sm text-muted">Theo dõi tiền mặt, tiền trong ví và các khoản chi hằng ngày.</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">Số dư hiện tại</p>
        <p className="text-2xl font-bold tabular-nums">{formatVnd(balance)}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
          <label className="text-sm font-medium">Số dư ban đầu
            <input inputMode="numeric" value={openingText} onChange={(event) => setOpeningText(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-bg px-3 font-normal" placeholder="0" />
          </label>
          <Button className="self-end" variant="secondary" onClick={saveOpening}>Lưu số dư</Button>
        </div>
      </div>

      <div className="panel p-4">
        <h3 className="font-semibold">Ghi giao dịch</h3>
        <form className="mt-3 flex flex-col gap-3" onSubmit={save}>
          <label className="text-sm font-medium">Loại giao dịch
            <select value={kind} onChange={(event) => setKind(event.target.value as EntryKind)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal">
              <option value="expense">Chi tiêu cá nhân</option>
              <option value="income">Tiền vào ví</option>
              <option value="to-piggy">Chuyển từ ví sang Heo đất</option>
              <option value="to-savings">Chuyển từ ví sang sổ tiết kiệm</option>
            </select>
          </label>
          <label className="text-sm font-medium">Số tiền (có thể nhập 11k, 50k, 1m)
            <input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} onBlur={() => { const value = parseVnd(amount); if (value !== null) setAmount(new Intl.NumberFormat("vi-VN").format(value)); }} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal tabular-nums" placeholder="100.000" />
          </label>
          <div className="flex flex-wrap gap-2">
            {quickAmounts.map((value) => <Button key={value} size="sm" variant="secondary" type="button" onClick={() => setAmount(String(value))}>{value === 1_000_000 ? "1 triệu" : value.toLocaleString("vi-VN")}</Button>)}
          </div>
          <label className="text-sm font-medium">Ngày giao dịch
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal" />
          </label>
          <label className="text-sm font-medium">Nội dung
            <input value={note} onChange={(event) => setNote(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal" placeholder={kind === "expense" ? "Ví dụ: tiền điện thoại" : "Ghi chú giao dịch"} />
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          {message ? <p className="text-sm text-positive">{message}</p> : null}
          <Button type="submit">{kind === "expense" ? "Ghi khoản chi" : kind === "income" ? "Ghi tiền vào ví" : "Xác nhận chuyển tiền"}</Button>
        </form>
      </div>

      <div className="panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Báo cáo theo tháng</h3>
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="h-10 rounded-lg border border-border bg-bg px-3 text-sm" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Summary label="Đầu tháng" value={monthly.openingBalance} />
          <Summary label="Cuối tháng" value={monthly.closingBalance} />
          <Summary label="Tiền vào" value={monthly.income} positive />
          <Summary label="Chi tiêu" value={monthly.expenses} />
          <Summary label="Chuyển sang hệ thống khác" value={monthly.transfersOut} />
        </div>
      </div>

      <div className="panel p-4">
        <h3 className="font-semibold">Lịch sử ví</h3>
        {entries.length ? <ul className="mt-3 flex flex-col gap-2">
          {[...entries].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 100).map((entry) => (
            <li key={entry.id} className="flex items-start justify-between gap-3 rounded-xl bg-bg p-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">{entry.note}</p>
                <p className="text-xs text-muted">{entry.date}</p>
              </div>
              <p className={entry.kind === "income" ? "shrink-0 font-semibold text-positive" : "shrink-0 font-semibold tabular-nums"}>
                {entry.kind === "income" ? <ArrowDownLeft className="mr-1 inline size-4" /> : entry.kind === "transfer-out" ? <PiggyBank className="mr-1 inline size-4" /> : <ArrowUpRight className="mr-1 inline size-4" />}
                {entry.kind === "income" ? "+" : "−"}{formatVnd(entry.amount)}
              </p>
            </li>
          ))}
        </ul> : <p className="mt-2 text-sm text-muted">Chưa có giao dịch nào.</p>}
      </div>
    </section>
  );
}

function Summary({ label, value, positive = false }: { label: string; value: number; positive?: boolean }) {
  return <div className="rounded-xl bg-bg p-3">
    <p className="text-xs text-muted">{label}</p>
    <p className={positive ? "mt-1 font-semibold tabular-nums text-positive" : "mt-1 font-semibold tabular-nums"}>{formatVnd(value)}</p>
  </div>;
}
