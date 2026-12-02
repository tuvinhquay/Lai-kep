import { useMemo, useState } from "react";
import { CalendarDays, Calculator, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDay, formatVnd, parsePercent, parseVnd, startOfDay } from "@/lib/money";

type Simulation = {
  principal: number;
  interest: number;
  total: number;
  deposits: number;
  days: number;
  maturityDate: Date;
};

function simulateDailySavings(amount: number, rate: number, days: number, start: Date): Simulation {
  const annualRate = rate / 100;
  let principal = 0;
  let interest = 0;
  for (let day = 0; day < days; day += 1) {
    principal += amount;
    const remainingDays = days - day;
    interest += amount * annualRate * (remainingDays / 365);
  }
  const maturityDate = new Date(start.getFullYear(), start.getMonth(), start.getDate() + days);
  return { principal, interest, total: principal + interest, deposits: days, days, maturityDate };
}

export function DailySavingsSimulator() {
  const [bank, setBank] = useState("MSB");
  const [dailyText, setDailyText] = useState("10000");
  const [rateText, setRateText] = useState("7");
  const [daysText, setDaysText] = useState("365");
  const [startText, setStartText] = useState(() => formatDay(startOfDay(new Date())));
  const [error, setError] = useState("");

  const result = useMemo(() => {
    const amount = parseVnd(dailyText);
    const rate = parsePercent(rateText);
    const days = Number(daysText);
    if (amount === null || amount <= 0 || rate === null || !Number.isInteger(days) || days < 1 || days > 3650 || !/^\d{4}-\d{2}-\d{2}$/.test(startText)) return null;
    const start = new Date(Number(startText.slice(0, 4)), Number(startText.slice(5, 7)) - 1, Number(startText.slice(8, 10)));
    if (formatDay(start) !== startText) return null;
    return simulateDailySavings(amount, rate, days, start);
  }, [dailyText, rateText, daysText, startText]);

  function validate() {
    const amount = parseVnd(dailyText);
    const rate = parsePercent(rateText);
    const days = Number(daysText);
    if (amount === null || amount <= 0) return "Số tiền gửi mỗi ngày phải lớn hơn 0.";
    if (rate === null) return "Lãi suất phải từ 0 đến 30%/năm.";
    if (!Number.isInteger(days) || days < 1 || days > 3650) return "Thời gian mô phỏng từ 1 đến 3.650 ngày.";
    if (!result) return "Ngày bắt đầu không hợp lệ.";
    return "";
  }

  const amount = parseVnd(dailyText);
  const rate = parsePercent(rateText);
  const days = Number(daysText);

  return (
    <section className="panel overflow-hidden p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="rounded-xl border border-amber-600/40 bg-amber-100/70 p-2 text-amber-800">
          <Calculator className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">Công cụ lập kế hoạch</p>
          <h2 className="mt-1 text-lg font-semibold">Mô phỏng gửi tiền hằng ngày</h2>
          <p className="mt-1 text-sm text-muted">Thử xem mỗi ngày góp một khoản nhỏ thì cuối kỳ có thể tích lũy được bao nhiêu.</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Ngân hàng / nơi dự định gửi
          <select value={bank} onChange={(event) => setBank(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3">
            <option value="MSB">MSB</option>
            <option value="ZaloPay">ZaloPay / sản phẩm liên kết</option>
            <option value="Khác">Ngân hàng / sản phẩm khác</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          Số tiền góp mỗi ngày (đồng)
          <input inputMode="numeric" value={dailyText} onChange={(event) => setDailyText(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 tabular-nums"/>
        </label>
        <label className="block text-sm font-medium">
          Lãi suất giả định (%/năm)
          <input inputMode="decimal" value={rateText} onChange={(event) => setRateText(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 tabular-nums"/>
        </label>
        <label className="block text-sm font-medium">
          Thời gian tích lũy (ngày)
          <input inputMode="numeric" value={daysText} onChange={(event) => setDaysText(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 tabular-nums"/>
        </label>
        <label className="block text-sm font-medium sm:col-span-2">
          Ngày bắt đầu gửi
          <span className="relative mt-1 block">
            <CalendarDays className="pointer-events-none absolute left-3 top-3 size-4 text-muted"/>
            <input type="date" value={startText} onChange={(event) => setStartText(event.target.value)} className="h-11 w-full rounded-lg border border-border bg-bg pl-10 pr-3"/>
          </span>
        </label>
      </div>

      <div className="mt-4 rounded-xl border border-emerald-900/15 bg-emerald-950/[0.04] p-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-muted">Tổng tiền gốc góp</span>
          <strong className="tabular-nums">{result ? formatVnd(result.principal) : "—"}</strong>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-muted">Lãi ước tính</span>
          <strong className="tabular-nums text-emerald-800">{result ? formatVnd(result.interest) : "—"}</strong>
        </div>
        <div className="my-3 border-t border-emerald-900/15"/>
        <p className="text-sm text-muted">Tổng gốc và lãi dự kiến khi kết thúc</p>
        <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-900 tabular-nums">{result ? formatVnd(result.total) : "—"}</p>
        {result ? <p className="mt-1 text-xs text-muted">{result.deposits.toLocaleString("vi-VN")} lần góp · ngày kết thúc {result.maturityDate.toLocaleDateString("vi-VN")}</p> : null}
      </div>

      {error ? <p role="alert" className="mt-2 text-sm text-danger">{error}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={() => setError(validate())}>Kiểm tra mô phỏng</Button>
        <Button type="button" size="sm" variant="secondary" onClick={() => { setBank("MSB"); setDailyText("10000"); setRateText("7"); setDaysText("365"); setStartText(formatDay(startOfDay(new Date()))); setError(""); }}>Đặt ví dụ 10.000đ/ngày</Button>
      </div>

      <div className="mt-4 flex gap-2 rounded-xl border border-amber-700/25 bg-amber-50/70 p-3 text-sm text-amber-950">
        <Info className="mt-0.5 size-4 shrink-0"/>
        <div>
          <p className="font-semibold">Giả định cần đọc trước khi dùng</p>
          <p className="mt-1">Mô hình cộng lãi đơn theo số ngày thực tế/365 cho từng khoản góp, tất cả khoản góp cùng kết thúc vào ngày cuối kỳ. Đây là mô phỏng kế hoạch tích lũy, không phải cam kết lợi nhuận hay xác nhận sản phẩm {bank} cho phép nạp tiền hằng ngày.</p>
          <p className="mt-1">Lãi suất do bạn nhập; thay đổi theo hợp đồng, sản phẩm, số tiền tối thiểu và điều kiện ngân hàng. Không tự động cập nhật lãi suất thị trường.</p>
        </div>
      </div>
    </section>
  );
}
