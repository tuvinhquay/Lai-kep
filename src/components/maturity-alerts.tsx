import { useState } from "react";
import { differenceInCalendarDays } from "date-fns";
import { AlertTriangle, CalendarClock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Deposit } from "@/lib/interest";
import { formatDay, formatVnd, formatVietnameseDate, parseDay, parseVnd, startOfDay } from "@/lib/money";
import { depositStatus, maturityDateFor, maturityProjection, type SettlementAction } from "@/lib/deposit-contract";
import { useSavings } from "@/lib/savings-store";

export function MaturityAlerts({ deposits, today }: { deposits: Deposit[]; today: Date }) {
  const removeDeposit = useSavings((state) => state.removeDeposit);
  const addDeposit = useSavings((state) => state.addDeposit);
  const addSettlement = useSavings((state) => state.addSettlement);
  const handledIds = useSavings((state) => state.maturityHandledIds ?? []);
  const markHandled = useSavings((state) => state.markMaturityHandled);
  const addWalletEntry = useSavings((state) => state.addWalletEntry);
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
      return { deposit, date, days, status, projection: maturityProjection(deposit), handled: handledIds.includes(deposit.id) };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.date.localeCompare(b.date));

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
    const cashReturned = action === "settled" ? payout : action === "renewed-principal" ? Math.max(0, payout - deposit.amount) : 0;
    if (cashReturned > 0) {
      addWalletEntry({
        date: formatDay(today),
        kind: "income",
        amount: cashReturned,
        note: "Tiền nhận từ đáo hạn sổ " + deposit.bankName + (action === "renewed-principal" ? " · phần lãi sau khi tái tục gốc" : ""),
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
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold">Trung tâm cảnh báo đáo hạn</h2>
          <p className="text-sm text-muted">Hiển thị toàn bộ sổ đã đến hạn hoặc sẽ đáo hạn trong 30 ngày tới.</p>
        </div>
        {upcoming.some((item) => !item.handled) ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-800 animate-pulse">
            <AlertTriangle className="size-3.5" /> {upcoming.filter((item) => !item.handled).length} cần xử lý
          </span>
        ) : null}
      </div>
      {upcoming.length ? (
        <ul className="mt-3 flex flex-col gap-2">
          {upcoming.map(({ deposit, date, days, status, projection, handled }) => (
            <li key={deposit.id} className={handled ? "rounded-xl border border-border bg-white/60 p-3" : "rounded-xl border border-red-200 bg-red-50/70 p-3"}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{deposit.bankName} · {formatVnd(deposit.amount)}</p>
                  <p className="mt-1 text-sm text-muted">{formatVietnameseDate(parseDay(date))}</p>
                </div>
                <span className={status === "matured" ? "rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-900" : "rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900"}>
                  {status === "matured" ? "Đã đáo hạn" : days === 0 ? "Đáo hạn hôm nay" : "Còn " + days + " ngày"}
                </span>
              </div>
              {projection ? <p className="mt-2 text-sm text-muted">Tổng tiền dự kiến nhận: {formatVnd(projection.estimatedTotal)}</p> : null}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className={handled ? "inline-flex items-center gap-1 text-xs font-medium text-positive" : "inline-flex items-center gap-1 text-xs font-semibold text-danger"}>
                  {handled ? <><CheckCircle2 className="size-3.5" /> Đã xác nhận xử lý</> : <><AlertTriangle className="size-3.5 animate-pulse" /> Chưa xác nhận xử lý</>}
                </span>
                {!handled ? <Button size="sm" variant="secondary" onClick={() => {
                  if (window.confirm("Xác nhận bạn đã xử lý khoản tiết kiệm này? Cảnh báo nhấp nháy của riêng sổ này sẽ dừng.")) markHandled(deposit.id);
                }}>Tôi đã xử lý khoản này</Button> : null}
              </div>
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
