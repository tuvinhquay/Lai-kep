import { useMemo, useState } from "react";
import { CalendarDays, Calculator, Info, Layers3, WalletCards } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDay, formatVnd, parsePercent, parseVnd, startOfDay } from "@/lib/money";

type Mode = "shared" | "separate";
type Simulation = {
  principal: number;
  interest: number;
  totalValue: number;
  deposits: number;
  endDate: Date;
  maturedCount: number;
  maturedPrincipal: number;
  maturedInterest: number;
  activePrincipal: number;
  activeInterest: number;
  firstMaturity: Date;
  lastMaturity: Date;
};

function addCalendarMonths(date: Date, months: number): Date {
  const day = date.getDate();
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return target;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function simulate(amount: number, rate: number, days: number, termMonths: number, start: Date, mode: Mode): Simulation {
  const annualRate = rate / 100;
  const endDate = addDays(start, days);
  let principal = 0;
  let interest = 0;
  let maturedCount = 0;
  let maturedPrincipal = 0;
  let maturedInterest = 0;
  let activePrincipal = 0;
  let activeInterest = 0;
  let firstMaturity = addCalendarMonths(start, termMonths);
  let lastMaturity = firstMaturity;

  for (let index = 0; index < days; index += 1) {
    const depositDate = addDays(start, index);
    const maturity = mode === "shared" ? endDate : addCalendarMonths(depositDate, termMonths);
    const accrualDays = Math.max(0, Math.round((endDate.getTime() - depositDate.getTime()) / 86_400_000));
    const interestAtEnd = amount * annualRate * (accrualDays / 365);
    principal += amount;
    interest += interestAtEnd;

    if (index === 0) firstMaturity = maturity;
    if (index === days - 1) lastMaturity = maturity;

    if (mode === "separate" && maturity <= endDate) {
      maturedCount += 1;
      maturedPrincipal += amount;
      maturedInterest += amount * annualRate * (Math.max(0, Math.round((maturity.getTime() - depositDate.getTime()) / 86_400_000)) / 365);
    } else if (mode === "separate") {
      activePrincipal += amount;
      activeInterest += interestAtEnd;
    } else {
      maturedCount = days;
      maturedPrincipal = principal;
      maturedInterest = interest;
    }
  }

  return {
    principal, interest, totalValue: principal + interest, deposits: days, endDate,
    maturedCount, maturedPrincipal, maturedInterest, activePrincipal, activeInterest,
    firstMaturity, lastMaturity,
  };
}

export function DailySavingsSimulator() {
  const [mode, setMode] = useState<Mode>("shared");
  const [bank, setBank] = useState("MSB");
  const [dailyText, setDailyText] = useState("10000");
  const [rateText, setRateText] = useState("7");
  const [daysText, setDaysText] = useState("365");
  const [termText, setTermText] = useState("12");
  const [startText, setStartText] = useState(() => formatDay(startOfDay(new Date())));
  const [error, setError] = useState("");

  const result = useMemo(() => {
    const amount = parseVnd(dailyText);
    const rate = parsePercent(rateText);
    const days = Number(daysText);
    const termMonths = Number(termText);
    if (amount === null || amount <= 0 || rate === null || !Number.isInteger(days) || days < 1 || days > 3650 ||
      !Number.isInteger(termMonths) || termMonths < 1 || termMonths > 120 || !/^\\d{4}-\\d{2}-\\d{2}$/.test(startText)) return null;
    const start = new Date(Number(startText.slice(0, 4)), Number(startText.slice(5, 7)) - 1, Number(startText.slice(8, 10)));
    if (formatDay(start) !== startText) return null;
    return simulate(amount, rate, days, termMonths, start, mode);
  }, [dailyText, rateText, daysText, termText, startText, mode]);

  function validate() {
    const amount = parseVnd(dailyText);
    const rate = parsePercent(rateText);
    const days = Number(daysText);
    const termMonths = Number(termText);
    if (amount === null || amount <= 0) return "Số tiền góp mỗi ngày phải lớn hơn 0.";
    if (rate === null) return "Lãi suất phải từ 0 đến 30%/năm.";
    if (!Number.isInteger(days) || days < 1 || days > 3_650) return "Số ngày góp từ 1 đến 3.650 ngày.";
    if (!Number.isInteger(termMonths) || termMonths < 1 || termMonths > 120) return "Kỳ hạn từ 1 đến 120 tháng.";
    if (!result) return "Ngày bắt đầu không hợp lệ.";
    return "";
  }

  return (
    <section className="panel overflow-hidden p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="rounded-xl border border-amber-600/40 bg-amber-100/70 p-2 text-amber-800">
          <Calculator className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">Công cụ lập kế hoạch</p>
          <h2 className="mt-1 text-lg font-semibold">Mô phỏng gửi tiền hằng ngày</h2>
          <p className="mt-1 text-sm text-muted">So sánh góp chung một ngày đáo hạn với việc mở một sổ riêng cho từng lần gửi.</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2" role="group" aria-label="Chọn phương thức mô phỏng">
        <button type="button" onClick={() => { setMode("shared"); setError(""); }} aria-pressed={mode === "shared"}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-all ${mode === "shared" ? "border-amber-600 bg-amber-100 text-amber-950 shadow-sm" : "border-border bg-white/60 text-muted"}`}>
          <Layers3 className="size-4" /> Góp chung
        </button>
        <button type="button" onClick={() => { setMode("separate"); setError(""); }} aria-pressed={mode === "separate"}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-all ${mode === "separate" ? "border-amber-600 bg-amber-100 text-amber-950 shadow-sm" : "border-border bg-white/60 text-muted"}`}>
          <WalletCards className="size-4" /> Sổ riêng
        </button>
      </div>

      <div className="mt-3 rounded-xl bg-emerald-950/[0.045] p-3 text-sm">
        {mode === "shared" ? (
          <>
            <p className="font-semibold text-emerald-950">Cách 1 · Góp chung, cùng ngày kết thúc</p>
            <p className="mt-1 text-muted">Mỗi ngày thêm một khoản vào kế hoạch chung. Tất cả khoản góp được tính lãi đến cùng ngày kết thúc và tổng tiền được xem tại mốc đó.</p>
          </>
        ) : (
          <>
            <p className="font-semibold text-emerald-950">Cách 2 · Mỗi lần gửi là một sổ riêng</p>
            <p className="mt-1 text-muted">Mỗi khoản 10.000đ có ngày bắt đầu và ngày đáo hạn riêng. Đến ngày xem kết quả, ứng dụng tách rõ sổ đã đáo hạn và sổ vẫn đang chạy.</p>
          </>
        )}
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
          Số ngày góp liên tiếp
          <input inputMode="numeric" value={daysText} onChange={(event) => setDaysText(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 tabular-nums"/>
        </label>
        <label className="block text-sm font-medium">
          Kỳ hạn mỗi sổ (tháng)
          <input inputMode="numeric" value={termText} onChange={(event) => setTermText(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 tabular-nums"/>
          <span className="mt-1 block text-xs text-muted">Dùng cho chế độ sổ riêng; ví dụ 12 tháng.</span>
        </label>
        <label className="block text-sm font-medium">
          Ngày bắt đầu góp
          <span className="relative mt-1 block">
            <CalendarDays className="pointer-events-none absolute left-3 top-3 size-4 text-muted"/>
            <input type="date" value={startText} onChange={(event) => setStartText(event.target.value)} className="h-11 w-full rounded-lg border border-border bg-bg pl-10 pr-3"/>
          </span>
        </label>
      </div>

      <div className="mt-4 rounded-xl border border-emerald-900/15 bg-emerald-950/[0.04] p-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-muted">Tổng tiền gốc đã góp</span>
          <strong className="tabular-nums">{result ? formatVnd(result.principal) : "—"}</strong>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-muted">Lãi ước tính đã tích lũy</span>
          <strong className="tabular-nums text-emerald-800">{result ? formatVnd(result.interest) : "—"}</strong>
        </div>
        <div className="my-3 border-t border-emerald-900/15"/>
        <p className="text-sm text-muted">Giá trị gốc + lãi ước tính tại ngày xem kết quả</p>
        <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-900 tabular-nums">{result ? formatVnd(result.totalValue) : "—"}</p>
        {result ? <p className="mt-1 text-xs text-muted">{result.deposits.toLocaleString("vi-VN")} lần góp · ngày xem kết quả {result.endDate.toLocaleDateString("vi-VN")}</p> : null}
        {result && mode === "shared" ? (
          <div className="mt-3 rounded-lg border border-emerald-900/15 bg-white/55 p-3 text-sm">
            <p className="font-semibold">Tại ngày kết thúc chung</p>
            <p className="mt-1">Toàn bộ {result.deposits} lần góp được tính đến cùng ngày {result.endDate.toLocaleDateString("vi-VN")}.</p>
            <p className="mt-1 font-semibold text-emerald-900">Tổng dự kiến nhận: {formatVnd(result.totalValue)}</p>
          </div>
        ) : null}
        {result && mode === "separate" ? (
          <div className="mt-3 space-y-2 rounded-lg border border-amber-700/20 bg-amber-50/65 p-3 text-sm">
            <p className="font-semibold text-amber-950">Tình trạng các sổ tại ngày xem kết quả</p>
            <div className="flex justify-between gap-3"><span>Đã đáo hạn</span><strong>{result.maturedCount} sổ</strong></div>
            <div className="flex justify-between gap-3"><span>Gốc + lãi đã đến hạn</span><strong>{formatVnd(result.maturedPrincipal + result.maturedInterest)}</strong></div>
            <div className="flex justify-between gap-3"><span>Đang còn kỳ hạn</span><strong>{result.deposits - result.maturedCount} sổ</strong></div>
            <div className="flex justify-between gap-3"><span>Gốc của sổ chưa đáo hạn</span><strong>{formatVnd(result.activePrincipal)}</strong></div>
            <div className="flex justify-between gap-3"><span>Lãi tạm tính của sổ chưa đáo hạn</span><strong>{formatVnd(result.activeInterest)}</strong></div>
            <p className="border-t border-amber-800/15 pt-2 text-xs text-amber-950">Sổ đầu tiên đáo hạn: {result.firstMaturity.toLocaleDateString("vi-VN")} · Sổ cuối cùng đáo hạn: {result.lastMaturity.toLocaleDateString("vi-VN")}</p>
            <p className="text-xs text-amber-950">“Lãi tạm tính” chưa phải tiền được nhận ngay. Chỉ khoản đã đến ngày đáo hạn mới được tính vào gốc + lãi đã đến hạn trong mô phỏng.</p>
          </div>
        ) : null}
      </div>

      {error ? <p role="alert" className="mt-2 text-sm text-danger">{error}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={() => setError(validate())}>Kiểm tra mô phỏng</Button>
        <Button type="button" size="sm" variant="secondary" onClick={() => { setMode("shared"); setBank("MSB"); setDailyText("10000"); setRateText("7"); setDaysText("365"); setTermText("12"); setStartText(formatDay(startOfDay(new Date()))); setError(""); }}>Đặt ví dụ 10.000đ/ngày</Button>
      </div>

      <div className="mt-4 flex gap-2 rounded-xl border border-amber-700/25 bg-amber-50/70 p-3 text-sm text-amber-950">
        <Info className="mt-0.5 size-4 shrink-0"/>
        <div>
          <p className="font-semibold">Giả định tính toán và giới hạn thực tế</p>
          <p className="mt-1">Mô phỏng dùng lãi đơn theo số ngày thực tế/365 cho từng khoản góp; chưa tự nhập lãi vào gốc để tính lãi kép. Chế độ góp chung cho tất cả khoản cùng ngày kết thúc. Chế độ sổ riêng lấy ngày gửi cộng kỳ hạn theo tháng lịch, ngày không tồn tại trong tháng thì dùng ngày cuối tháng.</p>
          <p className="mt-1">Lãi suất do bạn nhập, không phải báo giá tự động của {bank}. Công cụ không xác nhận {bank} hoặc sản phẩm liên kết cho phép nạp 10.000đ mỗi ngày hay áp dụng mức lãi này. Phí, mức gửi tối thiểu, ngày làm việc, thuế (nếu có), quy tắc trả lãi và tất toán sớm chưa được mô phỏng.</p>
        </div>
      </div>
    </section>
  );
}
