import { useMemo, useState, type FormEvent } from "react";
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Wallet, Landmark, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDay, formatVnd, parseVnd } from "@/lib/money";
import { summarizeWalletMonth, walletBalance, WALLET_ACCOUNTS, type WalletAccount } from "@/lib/wallet-ledger";
import { useSavings } from "@/lib/savings-store";

type EntryKind = "income" | "expense" | "to-piggy" | "to-savings";
const quickAmounts = [3_000, 5_000, 10_000, 50_000, 100_000, 500_000, 1_000_000];
const categories = ["Ăn uống", "Điện thoại", "Điện nước", "Đi lại", "Mua sắm", "Hóa đơn", "Y tế", "Khác"];

export function PersonalWalletPanel() {
  const entries = useSavings((state) => state.walletEntries ?? []);
  const openingBalance = useSavings((state) => state.walletOpeningBalance ?? 92055);
  const openingDate = useSavings((state) => state.walletOpeningDate ?? "2026-12-30");
  const addEntry = useSavings((state) => state.addWalletEntry);
  const setOpeningBalance = useSavings((state) => state.setWalletOpeningBalance);
  const addPiggyEntry = useSavings((state) => state.addPiggyEntry);
  const piggyEntries = useSavings((state) => state.piggyEntries ?? []);
  const addDeposit = useSavings((state) => state.addDeposit);
  const banks = useSavings((state) => state.banks);
  const settings = useSavings((state) => state.settings);
  const [kind, setKind] = useState<EntryKind>("expense");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(formatDay(new Date()));
  const [note, setNote] = useState("");
  const [category, setCategory] = useState("Ăn uống");
  const [fromAccount, setFromAccount] = useState<WalletAccount>("BIDV");
  const [toAccount, setToAccount] = useState<WalletAccount>("ZaloPay");
  const [bankId, setBankId] = useState(banks[0]?.id ?? "");
  const [month, setMonth] = useState(formatDay(new Date()).slice(0, 7));
  const [openingText, setOpeningText] = useState(String(openingBalance));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const balance = walletBalance(entries, openingBalance, openingDate);
  const piggyBalance = piggyEntries.reduce((sum, item) => sum + (item.kind === "add" ? item.amount : -item.amount), 0);
  const monthly = useMemo(() => summarizeWalletMonth(entries, month, openingBalance, openingDate), [entries, month, openingBalance, openingDate]);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = parseVnd(amount);
    if (value === null || value <= 0) { setError("Nhập số tiền hợp lệ, ví dụ 3k, 11k, 50k hoặc 100.000."); return; }
    if ((kind === "expense" || kind === "to-piggy" || kind === "to-savings") && value > balance) {
      setError("Số dư ZaloPay không đủ cho giao dịch này."); return;
    }
    const detail = note.trim() || (kind === "expense" ? category : kind === "income" ? "Tiền chuyển vào ZaloPay" : kind === "to-piggy" ? "Dành riêng vào Heo đất" : "Chuyển từ ZaloPay sang sổ tiết kiệm");
    if (kind === "to-piggy") {
      const transferId = crypto.randomUUID();
      addPiggyEntry({ kind: "add", amount: value, date, note: detail + " · từ ZaloPay", linkedWalletEntryId: transferId });
      addEntry({ id: transferId, date, kind: "reserve", amount: value, note: detail + " · phân bổ nội bộ", fromAccount: "ZaloPay", toAccount: "Heo đất" as WalletAccount });
    } else if (kind === "to-savings") {
      const bank = banks.find((item) => item.id === bankId) ?? banks[0];
      if (!bank) { setError("Chưa có ngân hàng để ghi sổ tiết kiệm."); return; }
      addDeposit({ amount: value, date, bankId: bank.id, bankName: bank.name, annualRate: bank.rate12 ?? settings.defaultRate, note: detail + " · từ ZaloPay", termMonths: null, renewalMode: "none" });
      addEntry({ date, kind: "transfer-out", amount: value, note: detail + " → " + bank.name, fromAccount: "ZaloPay" });
    } else if (kind === "income") {
      addEntry({ date, kind, amount: value, note: detail, fromAccount, toAccount: "ZaloPay" });
    } else {
      addEntry({ date, kind, amount: value, note: detail, fromAccount: "ZaloPay", toAccount, category });
    }
    setAmount(""); setNote(""); setError("");
    setMessage(kind === "income" ? "Đã ghi nhận tiền từ " + fromAccount + " vào ZaloPay." : kind === "expense" ? "Đã ghi khoản chi từ ZaloPay." : kind === "to-piggy" ? "Đã phân bổ tiền vào Heo đất; số dư tổng ZaloPay không bị trừ hai lần." : "Đã ghi chuyển tiền sang sổ tiết kiệm.");
  }

  function saveOpening() {
    const value = parseVnd(openingText);
    if (value === null || value < 0) { setError("Số dư đối chiếu không hợp lệ."); return; }
    setOpeningBalance(value); setOpeningText(String(value)); setError("");
    setMessage("Đã cập nhật mốc đối chiếu ZaloPay. Lịch sử giao dịch cũ vẫn được giữ nguyên.");
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="panel overflow-hidden">
        <div className="bg-emerald-950 p-4 text-white">
          <div className="flex items-center gap-2"><Smartphone className="size-5" /><div><h2 className="font-semibold">Ví chính · ZaloPay</h2><p className="text-xs text-emerald-100">Trung tâm phân phối tiền sinh hoạt</p></div></div>
          <p className="mt-4 text-xs text-emerald-100">Số dư đối chiếu hiện tại</p>
          <p className="text-3xl font-bold tabular-nums">{formatVnd(balance)}</p>
          <p className="mt-1 text-xs text-emerald-100">Mốc đối chiếu: {openingDate.split("-").reverse().join("/")}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4">
          <div className="rounded-xl bg-bg p-3"><p className="text-xs text-muted">Heo đất đang ghi nhận</p><p className="mt-1 font-semibold tabular-nums">{formatVnd(piggyBalance)}</p></div>
          <div className="rounded-xl bg-bg p-3"><p className="text-xs text-muted">Tiền đã chuyển mở sổ</p><p className="mt-1 font-semibold tabular-nums">{formatVnd(entries.filter(x => x.kind === "transfer-out").reduce((s,x)=>s+x.amount,0))}</p></div>
        </div>
        <div className="border-t border-border p-4">
          <details>
            <summary className="cursor-pointer text-sm font-medium">Đối chiếu số dư với ứng dụng ZaloPay</summary>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input inputMode="numeric" value={openingText} onChange={(event) => setOpeningText(event.target.value)} className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-bg px-3" placeholder="92.055" />
              <Button type="button" variant="secondary" onClick={saveOpening}>Cập nhật số dư</Button>
            </div>
            <p className="mt-2 text-xs text-muted">Chỉ nhập lại khi bạn đối chiếu số dư thực tế. Không xóa lịch sử cũ.</p>
          </details>
        </div>
      </div>

      <div className="panel p-4">
        <h3 className="font-semibold">Ghi nhanh giao dịch</h3>
        <form className="mt-3 flex flex-col gap-3" onSubmit={save}>
          <label className="text-sm font-medium">Bạn muốn làm gì?
            <select value={kind} onChange={(event) => setKind(event.target.value as EntryKind)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal">
              <option value="expense">Chi tiêu từ ZaloPay</option><option value="income">Tiền chuyển vào ZaloPay</option><option value="to-piggy">Dành tiền vào Heo đất</option><option value="to-savings">Chuyển tiền mở sổ tiết kiệm</option>
            </select>
          </label>
          {kind === "income" ? <label className="text-sm font-medium">Tiền đến từ
            <select value={fromAccount} onChange={e => setFromAccount(e.target.value as WalletAccount)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal">{WALLET_ACCOUNTS.filter(x=>x!=="ZaloPay").map(x=><option key={x}>{x}</option>)}</select>
          </label> : null}
          {kind === "expense" ? <><label className="text-sm font-medium">Nhóm chi tiêu
            <select value={category} onChange={e=>setCategory(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal">{categories.map(x=><option key={x}>{x}</option>)}</select>
          </label><label className="text-sm font-medium">Nơi nhận / tài khoản đích
            <select value={toAccount} onChange={e=>setToAccount(e.target.value as WalletAccount)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal">{WALLET_ACCOUNTS.map(x=><option key={x}>{x}</option>)}</select>
          </label></> : null}
          {kind === "to-savings" ? <label className="text-sm font-medium">Ngân hàng nhận tiền
            <select value={bankId} onChange={e=>setBankId(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal">{banks.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>
          </label> : null}
          <label className="text-sm font-medium">Số tiền
            <input inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} onBlur={()=>{const v=parseVnd(amount);if(v!==null)setAmount(new Intl.NumberFormat("vi-VN").format(v));}} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal tabular-nums" placeholder="Ví dụ 5k, 11k, 92.055" />
          </label>
          <div className="flex flex-wrap gap-2">{quickAmounts.map(v=><Button key={v} size="sm" variant="secondary" type="button" onClick={()=>setAmount(String(v))}>{v===1_000_000?"1 triệu":v.toLocaleString("vi-VN")}</Button>)}</div>
          <label className="text-sm font-medium">Ngày giao dịch<input type="date" value={date} onChange={e=>setDate(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal" /></label>
          <label className="text-sm font-medium">Ghi chú
            <input value={note} onChange={e=>setNote(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal" placeholder={kind==="income"?"Ví dụ: chuyển 15k từ BIDV vào ZaloPay":kind==="to-piggy"?"Ví dụ: bỏ 5k tiền lẻ vào Heo đất":"Ví dụ: tiền điện thoại"} />
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}{message ? <p className="text-sm text-positive">{message}</p> : null}
          <Button type="submit">{kind==="income"?"Ghi tiền vào ZaloPay":kind==="expense"?"Ghi khoản chi":kind==="to-piggy"?"Bỏ tiền vào Heo đất":"Tạo khoản gửi tiết kiệm"}</Button>
        </form>
      </div>

      <div className="panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Sổ đối chiếu ZaloPay theo tháng</h3><input type="month" value={month} onChange={e=>setMonth(e.target.value)} className="h-10 rounded-lg border border-border bg-bg px-3 text-sm" /></div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Summary label="Đầu kỳ" value={monthly.openingBalance}/><Summary label="Cuối kỳ" value={monthly.closingBalance}/>
          <Summary label="Tiền nhận vào" value={monthly.income} positive/><Summary label="Chi sinh hoạt" value={monthly.expenses}/>
          <Summary label="Chuyển mở sổ" value={monthly.transfersOut}/><Summary label="Phân bổ Heo đất" value={monthly.reserved}/>
        </div>
      </div>

      <div className="panel p-4">
        <h3 className="font-semibold">Lịch sử giao dịch</h3>
        {entries.length ? <ul className="mt-3 flex flex-col gap-2">{[...entries].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)).slice(0,100).map(entry=><li key={entry.id} className="flex items-start justify-between gap-3 rounded-xl bg-bg p-3"><div className="min-w-0"><p className="text-sm font-medium">{entry.note}</p><p className="text-xs text-muted">{entry.date}{entry.fromAccount?" · "+entry.fromAccount:""}{entry.toAccount?" → "+entry.toAccount:""}</p></div><p className={entry.kind==="income"?"shrink-0 font-semibold text-positive":"shrink-0 font-semibold tabular-nums"}>{entry.kind==="income"?<ArrowDownLeft className="mr-1 inline size-4"/>:entry.kind==="reserve"?<PiggyBank className="mr-1 inline size-4"/>:<ArrowUpRight className="mr-1 inline size-4"/>}{entry.kind==="income"?"+":entry.kind==="reserve"?"↔":"−"}{formatVnd(entry.amount)}</p></li>)}</ul>:<p className="mt-2 text-sm text-muted">Chưa có giao dịch nào kể từ mốc đối chiếu.</p>}
      </div>
      <div className="rounded-xl border border-emerald-900/15 bg-emerald-50/70 p-3 text-sm text-emerald-950">
        <p className="font-semibold flex items-center gap-2"><Landmark className="size-4"/> Tài khoản nhanh</p>
        <p className="mt-1">ZaloPay là ví chính. BIDV, Vietcombank, Agribank, MB, Techcombank và Hộp đựng là các nguồn/nơi nhận để chọn nhanh, không tự cộng vào số dư ZaloPay cho đến khi ghi nhận giao dịch chuyển tiền.</p>
      </div>
    </section>
  );
}

function Summary({label,value,positive=false}:{label:string;value:number;positive?:boolean}) {
  return <div className="rounded-xl bg-bg p-3"><p className="text-xs text-muted">{label}</p><p className={positive?"mt-1 font-semibold tabular-nums text-positive":"mt-1 font-semibold tabular-nums"}>{formatVnd(value)}</p></div>;
}
