import { differenceInCalendarDays } from "date-fns";
import { CalendarClock } from "lucide-react";
import type { Deposit } from "@/lib/interest";
import { formatVietnameseDate, parseDay, startOfDay } from "@/lib/money";
import { depositStatus, maturityDateFor, maturityProjection } from "@/lib/deposit-contract";
import { formatVnd } from "@/lib/money";

export function MaturityAlerts({ deposits, today }: { deposits: Deposit[]; today: Date }) {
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

  if (!upcoming.length) {
    return (
      <section className="panel p-4">
        <h2 className="text-base font-semibold">Lịch đáo hạn</h2>
        <p className="mt-1 text-sm text-muted">Chưa có khoản có kỳ hạn đáo hạn trong 30 ngày tới.</p>
      </section>
    );
  }

  return (
    <section className="panel p-4">
      <div className="flex items-center gap-2">
        <CalendarClock className="size-5 text-emerald-800" />
        <div>
          <h2 className="text-base font-semibold">Lịch đáo hạn</h2>
          <p className="text-sm text-muted">Các khoản đã đáo hạn hoặc sẽ đáo hạn trong 30 ngày.</p>
        </div>
      </div>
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
            {projection ? <p className="mt-2 text-sm text-muted">Tổng dự tính: {formatVnd(projection.estimatedTotal)}</p> : null}
            <p className="mt-1 text-xs text-muted">
              {deposit.renewalMode === "principal" ? "Đã chọn tái tục gốc" : deposit.renewalMode === "principal-and-interest" ? "Đã chọn tái tục gốc và lãi" : "Cần tự kiểm tra và xử lý khi đáo hạn"}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
