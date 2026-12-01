import { useState } from "react";
import { CUSTOM_BANK_ID, MORE_BANKS } from "@/lib/banks";
import type { Deposit } from "@/lib/interest";
import { TERM_OPTIONS, type RenewalMode } from "@/lib/deposit-contract";
import { TERM_OPTIONS, type RenewalMode } from "@/lib/deposit-contract";
import { formatDay, parsePercent, parseVnd, startOfDay } from "@/lib/money";
import { useSavings } from "@/lib/savings-store";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

type Draft = {
  amount: string;
  date: string;
  bankId: string;
  bankName: string;
  rate: string;
  note: string;
  termMonths: string;
  renewalMode: RenewalMode;
};

function draftFrom(deposit: Deposit | null, fallbackRate: number, fallbackBankId: string): Draft {
  if (!deposit) {
    return {
      amount: "",
      date: formatDay(startOfDay(new Date())),
      bankId: fallbackBankId,
      bankName: "",
      rate: String(fallbackRate).replace(".", ","),
      note: "",
      termMonths: "12",
      renewalMode: "none",
    };
  }
  return {
    amount: String(deposit.amount),
    date: deposit.date,
    bankId: deposit.bankId,
    bankName: deposit.bankId === CUSTOM_BANK_ID ? deposit.bankName : "",
    rate: String(deposit.annualRate).replace(".", ","),
    note: deposit.note,
    termMonths: deposit.termMonths ? String(deposit.termMonths) : "",
    renewalMode: deposit.renewalMode ?? "none",
  };
}

export function DepositDialog({
  mode,
  onClose,
}: {
  mode: { type: "new" } | { type: "edit"; deposit: Deposit } | null;
  onClose: () => void;
}) {
  const banks = useSavings((state) => state.banks);
  const settings = useSavings((state) => state.settings);
  const addDeposit = useSavings((state) => state.addDeposit);
  const updateDeposit = useSavings((state) => state.updateDeposit);
  const open = mode !== null;
  const editing = mode?.type === "edit" ? mode.deposit : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={editing ? "Sửa lần gửi" : "Ghi một lần gửi"}
      description="Mỗi lần gửi giữ riêng ngày, số tiền và lãi suất trên sổ."
    >
      {open ? (
        <DepositForm
          key={editing?.id ?? "new"}
          editing={editing}
          banks={banks}
          fallbackRate={banks[0]?.rate12 ?? settings.defaultRate}
          onClose={onClose}
          onSave={(value) => {
            if (editing) updateDeposit(editing.id, value);
            else addDeposit(value);
            onClose();
          }}
        />
      ) : null}
    </Dialog>
  );
}

function DepositForm({
  editing,
  banks,
  fallbackRate,
  onSave,
  onClose,
}: {
  editing: Deposit | null;
  banks: { id: string; name: string; rate12: number }[];
  fallbackRate: number;
  onSave: (value: Omit<Deposit, "id">) => void;
  onClose: () => void;
}) {
  const firstBank = banks[0]?.id ?? CUSTOM_BANK_ID;
  const [draft, setDraft] = useState(() => draftFrom(editing, fallbackRate, firstBank));
  const [error, setError] = useState("");

  const options = [
    ...banks.map((bank) => ({ id: bank.id, name: bank.name, rate12: bank.rate12 })),
    ...MORE_BANKS.map((bank) => ({ id: bank.id, name: bank.name, rate12: bank.rate12 })),
    { id: CUSTOM_BANK_ID, name: "Ngân hàng khác", rate12: fallbackRate },
  ];

  function chooseBank(id: string) {
    const picked = options.find((item) => item.id === id);
    setDraft((current) => ({
      ...current,
      bankId: id,
      rate: picked ? String(picked.rate12).replace(".", ",") : current.rate,
    }));
  }

  function submit() {
    const amount = parseVnd(draft.amount);
    const rate = parsePercent(draft.rate);
    if (amount === null || amount <= 0) {
      setError("Nhập số tiền lớn hơn 0. Có thể gõ 2000000 hoặc 2.000.000.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) {
      setError("Chọn ngày gửi.");
      return;
    }
    if (rate === null) {
      setError("Lãi suất từ 0 đến 30%/năm.");
      return;
    }
    const termMonths = draft.termMonths ? Number(draft.termMonths) : null;
    if (termMonths !== null && !TERM_OPTIONS.some((option) => option.value === termMonths)) {
      setError("Chọn kỳ hạn hợp lệ hoặc không kỳ hạn.");
      return;
    }
    const termMonths = draft.termMonths ? Number(draft.termMonths) : null;
    if (termMonths !== null && !TERM_OPTIONS.some((option) => option.value === termMonths)) {
      setError("Chọn kỳ hạn hợp lệ hoặc không kỳ hạn.");
      return;
    }
    const known = options.find((item) => item.id === draft.bankId);
    const bankName =
      draft.bankId === CUSTOM_BANK_ID
        ? draft.bankName.trim() || "Ngân hàng khác"
        : (known?.name ?? "Ngân hàng");
    onSave({
      amount,
      date: draft.date,
      bankId: draft.bankId,
      bankName,
      annualRate: rate,
      note: draft.note.trim(),
      termMonths,
      renewalMode: draft.renewalMode,
    });
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <label className="block">
        <span className="text-sm font-medium">Số tiền gửi</span>
        <input
          inputMode="numeric"
          autoFocus
          value={draft.amount}
          onChange={(event) => setDraft({ ...draft, amount: event.target.value })}
          placeholder="2.000.000"
          className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 tabular-nums"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Ngày gửi</span>
        <input
          type="date"
          value={draft.date}
          onChange={(event) => setDraft({ ...draft, date: event.target.value })}
          className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Ngân hàng</span>
        <select
          value={draft.bankId}
          onChange={(event) => chooseBank(event.target.value)}
          className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"
        >
          {options.map((bank) => (
            <option key={bank.id} value={bank.id}>
              {bank.name}
            </option>
          ))}
        </select>
      </label>
      {draft.bankId === CUSTOM_BANK_ID ? (
        <label className="block">
          <span className="text-sm font-medium">Tên ngân hàng</span>
          <input
            value={draft.bankName}
            onChange={(event) => setDraft({ ...draft, bankName: event.target.value })}
            placeholder="Ví dụ: PG Bank"
            className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"
          />
        </label>
      ) : null}
      <label className="block">
        <span className="text-sm font-medium">Lãi suất trên sổ (%/năm)</span>
        <input
          inputMode="decimal"
          value={draft.rate}
          onChange={(event) => setDraft({ ...draft, rate: event.target.value })}
          className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 tabular-nums"
        />
        <span className="mt-1 block text-sm text-muted">
          Lấy từ kỳ 12 tháng của ngân hàng vừa chọn. Bạn sửa được nếu sổ của bạn là mức khác.
        </span>
      </label>
      <label className="block">
        <span className="text-sm font-medium">Kỳ hạn</span>
        <select value={draft.termMonths} onChange={(event) => setDraft({ ...draft, termMonths: event.target.value })} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3">
          <option value="">Không kỳ hạn</option>
          {TERM_OPTIONS.map((term) => <option key={term.value} value={term.value}>{term.label}</option>)}
        </select>
        <span className="mt-1 block text-sm text-muted">Ngày đáo hạn dự tính từ ngày gửi và kỳ hạn đã chọn.</span>
      </label>
      {draft.termMonths ? (
        <label className="block">
          <span className="text-sm font-medium">Khi đáo hạn</span>
          <select value={draft.renewalMode} onChange={(event) => setDraft({ ...draft, renewalMode: event.target.value as RenewalMode })} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3">
            <option value="none">Không tự tái tục — nhắc mình xử lý</option>
            <option value="principal">Tái tục gốc</option>
            <option value="principal-and-interest">Tái tục cả gốc và lãi</option>
          </select>
        </label>
      ) : null}
      <label className="block">
        <span className="text-sm font-medium">Kỳ hạn</span>
        <select value={draft.termMonths} onChange={(event) => setDraft({ ...draft, termMonths: event.target.value })} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3">
          <option value="">Không kỳ hạn</option>
          {TERM_OPTIONS.map((term) => <option key={term.value} value={term.value}>{term.label}</option>)}
        </select>
        <span className="mt-1 block text-sm text-muted">Ngày đáo hạn dự tính từ ngày gửi và kỳ hạn đã chọn.</span>
      </label>
      {draft.termMonths ? (
        <label className="block">
          <span className="text-sm font-medium">Khi đáo hạn</span>
          <select value={draft.renewalMode} onChange={(event) => setDraft({ ...draft, renewalMode: event.target.value as RenewalMode })} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3">
            <option value="none">Không tự tái tục — nhắc mình xử lý</option>
            <option value="principal">Tái tục gốc</option>
            <option value="principal-and-interest">Tái tục cả gốc và lãi</option>
          </select>
        </label>
      ) : null}
      <label className="block">
        <span className="text-sm font-medium">Ghi chú</span>
        <input
          value={draft.note}
          onChange={(event) => setDraft({ ...draft, note: event.target.value })}
          placeholder="Ví dụ: sổ online, gửi cuối tháng"
          className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"
        />
      </label>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit">{editing ? "Lưu sửa" : "Ghi vào sổ"}</Button>
      </div>
    </form>
  );
}
