import { useMemo, useState } from "react";
import { CalendarDays, Calculator, Info } from "lucide-react";
import { TERM_OPTIONS, maturityProjection } from "@/lib/deposit-contract";
import type { Deposit } from "@/lib/interest";
import { formatDay, formatVnd, parsePercent, parseVnd, startOfDay } from "@/lib/money";

export function DailySavingsSimulator() {
  const [amountText, setAmountText] = useState("10000");
  const [rateText, setRateText] = useState("7");
  const [termText, setTermText] = useState("12");
  const [dateText, setDateText] = useState(() => formatDay(startOfDay(new Date())));

  const result = useMemo(() => {
    const amount = parseVnd(amountText);
    const annualRate = parsePercent(rateText);
    const termMonths = Number(termText);

    if (
      amount === null ||
      amount <= 0 ||
      annualRate === null ||
      !Number.isInteger(termMonths) ||
      termMonths < 1 ||
      termMonths > 120 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dateText)
    ) {
      return null;
    }

    const [year, month, day] = dateText.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (formatDay(date) !== dateText) return null;

    const deposit: Deposit = {
      id: "single-deposit-simulation",
      amount,
      date: dateText,
      bankId: "simulation",
      bankName: "Khoản gửi mô phỏng",
      annualRate,
      note: "",
      termMonths,
      renewalMode: "none",
    };

    return maturityProjection(deposit);
  }, [amountText, rateText, termText, dateText]);

  const invalidMessage =
    parseVnd(amountText) === null || (parseVnd(amountText) ?? 0) <= 0
      ? "Số tiền gửi phải lớn hơn 0."
      : parsePercent(rateText) === null
        ? "Lãi suất phải từ 0 đến 30%/năm."
        : !Number.isInteger(Number(termText)) || Number(termText) < 1 || Number(termText) > 120
          ? "Kỳ hạn phải từ 1 đến 120 tháng."
          : "Ngày gửi không hợp lệ.";

  return (
    <section className="panel overflow-hidden p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="rounded-xl border border-amber-600/40 bg-amber-100/70 p-2 text-amber-800">
          <Calculator className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">Công cụ tính lãi</p>
          <h2 className="mt-1 text-lg font-semibold">Tính lãi cho từng lần gửi</h2>
          <p className="mt-1 text-sm text-muted">
            Mỗi lần gửi được tính như một khoản riêng, có ngày gửi và ngày đáo hạn riêng.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Số tiền của lần gửi này (đồng)
          <input
            inputMode="numeric"
            value={amountText}
            onChange={(event) => setAmountText(event.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 tabular-nums"
          />
        </label>
        <label className="block text-sm font-medium">
          Lãi suất ngân hàng (%/năm)
          <input
            inputMode="decimal"
            value={rateText}
            onChange={(event) => setRateText(event.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 tabular-nums"
          />
          <span className="mt-1 block text-xs font-normal text-muted">Ví dụ 7%/năm nghĩa là mức lãi tính theo một năm, không phải 7% mỗi tháng.</span>
        </label>
        <label className="block text-sm font-medium">
          Bạn muốn gửi trong bao lâu?
          <select
            value={termText}
            onChange={(event) => setTermText(event.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"
          >
            {TERM_OPTIONS.map((term) => (
              <option key={term.value} value={term.value}>{term.label}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Ngày bạn gửi tiền
          <span className="relative mt-1 block">
            <CalendarDays className="pointer-events-none absolute left-3 top-3 size-4 text-muted" />
            <input
              type="date"
              value={dateText}
              onChange={(event) => setDateText(event.target.value)}
              className="h-11 w-full rounded-lg border border-border bg-bg pl-10 pr-3"
            />
          </span>
        </label>
      </div>

      <div className="mt-4 rounded-xl border border-emerald-900/15 bg-emerald-950/[0.04] p-3">
        {result ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-muted">Tiền bạn gửi ban đầu</span>
              <strong className="tabular-nums">{formatVnd(result.principal)}</strong>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-muted">Tiền lãi dự kiến</span>
              <strong className="tabular-nums text-emerald-800">{formatVnd(result.estimatedInterest)}</strong>
            </div>
            <div className="my-3 border-t border-emerald-900/15" />
            <p className="text-sm text-muted">Tổng tiền dự kiến nhận vào ngày đáo hạn</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-900 tabular-nums">
              {formatVnd(result.estimatedTotal)}
            </p>
            <p className="mt-2 text-sm text-muted">
              Bạn gửi ngày: {new Date(dateText + "T00:00:00").toLocaleDateString("vi-VN")}
              {" · "}Ngày dự kiến nhận tiền: {new Date(result.maturityDate + "T00:00:00").toLocaleDateString("vi-VN")}
            </p>
          </>
        ) : (
          <p role="alert" className="text-sm text-danger">{invalidMessage}</p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setAmountText("10000");
            setRateText("7");
            setTermText("12");
            setDateText(formatDay(startOfDay(new Date())));
          }}
          className="min-h-10 rounded-lg border border-border bg-white/60 px-3 text-sm font-semibold"
        >
          Đặt ví dụ 10.000đ · 7% · 12 tháng
        </button>
      </div>

      <details className="mt-3 rounded-xl border border-amber-700/25 bg-amber-50/70 p-3 text-sm text-amber-950">
        <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold">
          <Info className="size-4 shrink-0" />
          Ứng dụng tính tiền lãi thế nào?
          <span className="ml-auto text-xs font-medium text-amber-800">Xem thêm</span>
        </summary>
        <div className="mt-2 space-y-2 leading-5">
          <p>Mỗi lần bạn gửi tiền, hãy tính thành một khoản riêng. Ví dụ hôm nay gửi 10.000 đồng, ngày mai gửi thêm 10.000 đồng thì đó là hai khoản có ngày nhận tiền khác nhau.</p>
          <p>Đến mỗi tháng đủ kỳ, tiền lãi được cộng vào tiền ban đầu. Tháng sau, lãi được tính trên cả tiền ban đầu và phần lãi đã cộng. Nếu còn vài ngày lẻ, ứng dụng tính thêm theo số ngày thực tế.</p>
          <div className="rounded-lg bg-white/70 p-3">
            <p className="font-semibold">Ví dụ nhỏ</p>
            <p>Gửi 10.000.000 đồng, lãi suất 7%/năm, trong 12 tháng: tiền lãi dự kiến khoảng 722.901 đồng, tổng tiền dự kiến nhận khoảng 10.722.901 đồng.</p>
          </div>
          <p className="text-xs text-amber-900/80">Đây là số tiền ước tính theo cách tính của ứng dụng. Ngân hàng có thể trả khác theo hợp đồng; ứng dụng không tự chuyển tiền.</p>
        </div>
      </details>
    </section>
  );
}
