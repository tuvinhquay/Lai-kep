import { useState } from "react";
import { differenceInCalendarDays } from "date-fns";
import { CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Deposit } from "@/lib/interest";
import { formatDay, formatVnd, formatVietnameseDate, parseDay, parseVnd, startOfDay } from "@/lib/money";
import { depositStatus, maturityDateFor, maturityProjection, type SettlementAction } from "@/lib/deposit-contract";
import { useSavings } from "@/lib/savings-store";

export function MaturityAlerts({ deposits, today }: { deposits: Deposit[]; today: Date }) {
  const removeDeposit = useSavings((state) => state.removeDeposit);
  const addDeposit = useSavings((state) => state.addDeposit);
  const addSettlement = useSavings((state) => state.addSettlement);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [payoutInput, setPayoutInput] = useState("");
  const [actionError, setActionError] = useState("");

  const start = startOfDay(today);
  const upcoming = deposits
    .map((deposit) => {
      const date = maturityDateFor(deposit);
      if (!date) return null;
      const days = differenceInCalendarDays(parseDay(date), start);
      const status = depositStatus(deposit, start);
      if (status === "scheduled" || (days > 30 && status !== "matured")) return null;
      return { deposit, date, days, status, projection: maturityProjection(deposit) };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);

  function openSettlement(id: string, estimated: number) {
    setSelectedId(id);
    setPayoutInput(String(Math.round(estimated)));
    setActionError("");
  }

  function processMaturity(action: SettlementAction) {
    const item = upcoming.find((entry) => entry.deposit.id === selectedId);
    if (!item || !item.projection) return;
    const payout = parseVnd(payoutInput);
    if (payout === null || payout <= 0) {
      setActionError("Nhập số tiền thực nhận lớn hơn 0.");
      return;
    }
    const deposit = item.deposit;
    const actionLabel = action === "settled" ? "tất toán" : action === "renewed-principal" ? "tái tục gốc" : "tái tục gốc và lãi";
    if (!window.confirm("Xác nhận " + actionLabel + " khoản " + formatVnd(deposit.amount) + "?")) return;

    addSettlement({
      sourceDepositId: deposit.id,
      bankName: deposit.bankName,
      originalDate: deposit.date,
      maturityDate: item.date,
      settledAt: formatDay(today),
      principal: deposit.amount,
      estimatedInterest: item.projection.estimatedInterest,
      actualPayout: payout,
      action,
    });

    if (action !== "settled") {
      const renewalAmount = action === "renewed-principal" ? deposit.amount : payout;
      addDeposit({
        amount: renewalAmount,
        date: formatDay(today),
        bankId: deposit.bankId,
        bankName: deposit.bankName,
        annualRate: deposit.annualRate,
        note: "Tái tục từ khoản đáo hạn ngày " + item.date,
        termMonths: deposit.termMonths ?? null,
        renewalMode: deposit.renewalMode ?? "none",
      });
    }
    removeDeposit(deposit.id);
    setSelectedId(null);
    setActionError("");
  }

  return (
    <section className="panel p-4">
      <div className="flex items-center gap-2">
        <CalendarClock className="size-5 text-emerald-800" />
        <div>
          <h2 className="text-base font-semibold">Sổ sắp đến ngày nhận tiền</h2>
          <p className="text-sm text-muted">Những sổ đã đến ngày hẹn hoặc sẽ đến ngày hẹn trong 30 ngày tới.</p>
        </div>
      </div>
      {upcoming.length ? (
        <ul className="mt-3 flex flex-col gap-2">
          {upcoming.map(({ deposit, date, days, status, projection }) => (
            <li key={deposit.id} className="rounded-xl bg-white/60 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{deposit.bankName} · {formatVnd(deposit.amount)}</p>
                  <p className="mt-1 text-sm text-muted">{formatVietnameseDate(parseDay(date))}</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
                  {status === "matured" ? "Đã đáo hạn" : days === 0 ? "Đáo hạn hôm nay" : "Còn " + days + " ngày"}
                </span>
              </div>
              {projection ? <p className="mt-2 text-sm text-muted">Tổng tiền dự kiến nhận: {formatVnd(projection.estimatedTotal)}</p> : null}
              <p className="mt-1 text-xs text-muted">
                {deposit.renewalMode === "principal" ? "Bạn đã chọn gửi tiếp tiền gốc" : deposit.renewalMode === "principal-and-interest" ? "Bạn đã chọn gửi tiếp cả tiền gốc và lãi" : "Đến ngày hẹn, bạn cần tự chọn nhận tiền hoặc gửi tiếp"}
              </p>
              {status === "matured" && projection ? (
                <div className="mt-3 border-t border-border pt-3">
                  {selectedId === deposit.id ? (
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Ngân hàng thực tế trả bạn bao nhiêu? (đồng)
                        <input inputMode="numeric" value={payoutInput} onChange={(event) => setPayoutInput(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-white px-3 font-normal" />
                      </label>
                      {actionError ? <p className="text-sm text-danger">{actionError}</p> : null}
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => processMaturity("settled")}>Xác nhận nhận tiền về</Button>
                        <Button size="sm" variant="secondary" onClick={() => processMaturity("renewed-principal")}>Gửi tiếp tiền gốc</Button>
                        <Button size="sm" variant="secondary" onClick={() => processMaturity("renewed-principal-and-interest")}>Gửi tiếp cả gốc và lãi</Button>
                        <Button size="sm" variant="ghost" onClick={() => setSelectedId(null)}>Hủy</Button>
                      </div>
                    </div>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => openSettlement(deposit.id, projection.estimatedTotal)}>Chọn nhận tiền hoặc gửi tiếp</Button>
                  )}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">Chưa có sổ nào đến ngày nhận tiền trong 30 ngày tới.</p>
      )}
    </section>
  );
}
