import { useMemo, useState } from "react";
import { CalendarClock, Wallet } from "lucide-react";
import type { Deposit } from "@/lib/interest";
import { maturityCashflow } from "@/lib/future-cashflow";
import { formatVnd, formatVietnameseDate, parseDay } from "@/lib/money";

export function MaturityCashflowPanel({ deposits, today }: { deposits: Deposit[]; today: Date }) {
  const [windowDays, setWindowDays] = useState(30);
  const rows = useMemo(() => maturityCashflow(deposits, today, windowDays), [deposits, today, windowDays]);
  const totals = rows.reduce(
    (sum, row) => ({
      count: sum.count + row.count,
      principal: sum.principal + row.principal,
      interest: sum.interest + row.interest,
      total: sum.total + row.total,
    }),
    { count: 0, principal: 0, interest: 0, total: 0 },
  );

  return (
    <section className="panel p-4" id="maturity-cashflow">
      <div className="flex items-center gap-2">
        <Wallet className="size-5 text-emerald-800" />
        <div>
          <h2 className="text-base font-semibold">Tiền dự kiến nhận khi sổ đến hạn</h2>
          <p className="text-sm text-muted">
            Xem những sổ sắp đến ngày ngân hàng trả tiền. Ứng dụng cộng tiền bạn đã gửi với tiền lãi dự kiến; tiền nhận về sẽ không tự động gửi lại.
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {[30, 60, 90].map((days) => (
          <button
            key={days}
            type="button"
            onClick={() => setWindowDays(days)}
            aria-pressed={windowDays === days}
            className={"rounded-full px-4 py-2 text-sm font-semibold " + (windowDays === days ? "bg-emerald-900 text-white" : "border border-border bg-white/70")}
          >
            Trong {days} ngày tới
          </button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl bg-white/60 p-3">
          <p className="text-xs text-muted">Số sổ sắp đến hạn</p>
          <p className="text-xl font-bold tabular-nums">{totals.count}</p>
        </div>
        <div className="rounded-xl bg-white/60 p-3">
          <p className="text-xs text-muted">Tiền bạn đã gửi</p>
          <p className="text-base font-bold tabular-nums">{formatVnd(totals.principal)}</p>
        </div>
        <div className="rounded-xl bg-white/60 p-3">
          <p className="text-xs text-muted">Tiền lãi dự kiến</p>
          <p className="text-base font-bold text-emerald-800 tabular-nums">{formatVnd(totals.interest)}</p>
        </div>
        <div className="rounded-xl border border-emerald-900/20 bg-emerald-50/70 p-3">
          <p className="text-xs text-muted">Tổng tiền dự kiến nhận</p>
          <p className="text-base font-bold text-emerald-950 tabular-nums">{formatVnd(totals.total)}</p>
        </div>
      </div>

      <div className="mt-3 rounded-xl bg-white/60 p-3 text-sm leading-6 text-slate-700">
        <p className="font-semibold text-emerald-950">Ví dụ nhỏ</p>
        <p>Nếu một sổ có 10.000.000 đồng tiền gửi và dự kiến được thêm 700.000 đồng tiền lãi, thì tổng số tiền dự kiến nhận là 10.700.000 đồng.</p>
      </div>

      {rows.length ? (
        <ul className="mt-3 flex flex-col gap-2">
          {rows.map((row) => (
            <li key={row.date} className="rounded-xl bg-white/60 p-3">
              <div className="flex flex-wrap justify-between gap-2">
                <strong>{formatVietnameseDate(parseDay(row.date))}</strong>
                <span className="text-sm text-muted">{row.count} sổ</span>
              </div>
              <p className="mt-1 text-sm">Tiền đã gửi {formatVnd(row.principal)} · Lãi dự kiến {formatVnd(row.interest)}</p>
              <p className="mt-1 text-lg font-bold text-emerald-900 tabular-nums">{formatVnd(row.total)}</p>
              <details className="mt-2 text-xs text-muted">
                <summary className="cursor-pointer">Xem chi tiết từng sổ</summary>
                <ul className="mt-2 space-y-1">
                  {row.deposits.map((item) => (
                    <li key={item.id}>{item.bankName}: dự kiến nhận {formatVnd(item.total)} (tiền gửi {formatVnd(item.principal)} + lãi {formatVnd(item.interest)})</li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-xl bg-white/50 p-3 text-sm text-muted">
          <CalendarClock className="mr-1 inline size-4" /> Chưa có sổ nào đến hạn trong {windowDays} ngày tới.
        </p>
      )}

      <p className="mt-3 text-xs text-muted">
        Các khoản đã đến hạn từ trước hôm nay không nằm trong danh sách này. Số tiền chỉ là dự tính; khi ngân hàng trả tiền, hãy kiểm tra số thực nhận.
      </p>
    </section>
  );
}
