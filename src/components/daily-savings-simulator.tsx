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
      !/^\\d{4}-\\d{2}-\\d{2}$/.test(dateText)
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
          Lãi suất (%/năm)
          <input
            inputMode="decimal"
            value={rateText}
            onChange={(event) => setRateText(event.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 tabular-nums"
          />
        </label>
        <label className="block text-sm font-medium">
          Kỳ hạn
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
          Ngày gửi khoản này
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
              <span className="text-sm font-medium text-muted">Tiền gốc của lần gửi</span>
              <strong className="tabular-nums">{formatVnd(result.principal)}</strong>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-muted">Lãi ước tính riêng khoản này</span>
              <strong className="tabular-nums text-emerald-800">{formatVnd(result.estimatedInterest)}</strong>
            </div>
            <div className="my-3 border-t border-emerald-900/15" />
            <p className="text-sm text-muted">Tổng gốc + lãi dự kiến khi đáo hạn</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-900 tabular-nums">
              {formatVnd(result.estimatedTotal)}
            </p>
            <p className="mt-2 text-sm text-muted">
              Ngày gửi: {new Date(dateText + "T00:00:00").toLocaleDateString("vi-VN")}
              {" · "}Ngày đáo hạn: {new Date(result.maturityDate + "T00:00:00").toLocaleDateString("vi-VN")}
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

      <div className="mt-4 flex gap-2 rounded-xl border border-amber-700/25 bg-amber-50/70 p-3 text-sm text-amber-950">
        <Info className="mt-0.5 size-4 shrink-0" />
        <div>
          <p className="font-semibold">Cách tính và cách ghi sổ</p>
          <p className="mt-1">
            Công cụ chỉ tính cho một lần gửi đang nhập. Khi bạn gửi thêm lần khác, hãy ghi thành một khoản mới với số tiền,
            ngày gửi, lãi suất và kỳ hạn riêng; ứng dụng không gộp các khoản lại để tính lãi chung.
          </p>
          <p className="mt-1">
            Kết quả dùng cùng công thức tính lãi của sổ tiền gửi trong ứng dụng: lãi nhập gốc theo từng tháng đủ kỳ,
            ngày lẻ (nếu có) tính theo số ngày thực tế/365. Lãi suất do bạn nhập, không phải báo giá tự động của ngân hàng.
            Số thực nhận còn phụ thuộc hợp đồng, cách trả lãi, phí, thuế và điều kiện sản phẩm.
          </p>
          <p className="mt-1">
            Đây là công cụ ước tính, không tự chuyển tiền và không xác nhận ngân hàng cho phép gửi số tiền tối thiểu
            như 10.000 đồng.
          </p>
        </div>
      </div>
    </section>
  );
}
