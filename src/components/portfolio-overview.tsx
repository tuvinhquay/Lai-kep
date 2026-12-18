import { useMemo, useState } from "react";
import { CalendarDays, Landmark, TrendingUp, Wallet, History, ChevronDown } from "lucide-react";
import type { Deposit, Summary } from "@/lib/interest";
import type { SettlementRecord } from "@/lib/deposit-contract";
import { formatVnd, formatVietnameseDate, parseDay } from "@/lib/money";

type Props = {
  deposits: Deposit[];
  settlements: SettlementRecord[];
  summary: Summary | null;
  today: Date | null;
  ready: boolean;
};

const COLORS = ["#0f766e", "#d6a84b", "#3977a8", "#8b6aa8", "#c47745", "#57947a", "#7d8794"];

function point(cx: number, cy: number, radius: number, angle: number) {
  const rad = (angle - 90) * Math.PI / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

function sectorPath(start: number, end: number, depth = 0) {
  const cx = 120;
  const cy = 105 + depth;
  const a = point(cx, cy, 82, start);
  const b = point(cx, cy, 82, end);
  const large = end - start > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${a.x} ${a.y} A 82 82 0 ${large} 1 ${b.x} ${b.y} Z`;
}

function darken(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * 0.68);
  const g = Math.round(((n >> 8) & 255) * 0.68);
  const b = Math.round((n & 255) * 0.68);
  return `#${[r, g, b].map(v => v.toString(16).padStart(2, "0")).join("")}`;
}

export function PortfolioOverview({ deposits, settlements, summary, today, ready }: Props) {
  const [showAllHistory, setShowAllHistory] = useState(false);
  const activeLines = summary?.lines.filter(line => !line.scheduled) ?? [];
  const bankSlices = useMemo(() => {
    const grouped = new Map<string, number>();
    for (const line of activeLines) grouped.set(line.bankName || "Khác", (grouped.get(line.bankName || "Khác") ?? 0) + line.balance);
    return [...grouped.entries()].filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]);
  }, [summary]);
  const history = useMemo(() => {
    const rows = [
      ...deposits.map(item => ({ id: "d-" + item.id, date: item.date, title: item.bankName || "Sổ tiết kiệm", detail: "Gửi tiết kiệm", amount: item.amount, kind: "deposit" as const })),
      ...settlements.map(item => ({ id: "s-" + item.id, date: item.settledAt, title: item.bankName || "Sổ tiết kiệm", detail: item.action === "settled" ? "Tất toán" : "Tái tục", amount: item.actualPayout, kind: "settlement" as const })),
    ];
    return rows.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [deposits, settlements]);
  const firstDate = activeLines.length && today
    ? activeLines.reduce((min, line) => line.date < min ? line.date : min, activeLines[0].date)
    : null;
  const accumulatedDays = firstDate && today
    ? Math.max(0, Math.floor((new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - parseDay(firstDate).getTime()) / 86400000))
    : 0;
  const total = summary?.total ?? 0;
  let angle = 0;

  return (
    <div className="flex flex-col gap-4">
      <section className="overflow-hidden rounded-3xl border border-emerald-900/15 bg-gradient-to-br from-[#073f35] via-[#0b5b4c] to-[#123e37] p-5 text-white shadow-lg sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-100"><Wallet className="size-4" /> TỔNG TÀI SẢN TRONG SỔ TIẾT KIỆM</div>
        <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{ready && summary ? formatVnd(total) : "Đang tải…"}</p>
        <p className="mt-2 text-sm text-emerald-100">Giá trị sổ đang theo dõi, gồm tiền gốc và lãi đã tích lũy đến hôm nay.</p>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/15 pt-4 sm:grid-cols-4">
          <div><p className="text-xs text-emerald-100">Tiền gốc</p><p className="mt-1 text-base font-bold tabular-nums">{ready && summary ? formatVnd(summary.deposited) : "—"}</p></div>
          <div><p className="text-xs text-emerald-100">Lãi tích lũy</p><p className="mt-1 text-base font-bold tabular-nums text-amber-200">{ready && summary ? formatVnd(summary.interest) : "—"}</p></div>
          <div><p className="text-xs text-emerald-100">Số sổ thực gửi</p><p className="mt-1 text-base font-bold tabular-nums">{ready ? activeLines.length : "—"}</p></div>
          <div><p className="text-xs text-emerald-100">Thời gian tích lũy</p><p className="mt-1 text-base font-bold tabular-nums">{ready && firstDate ? accumulatedDays.toLocaleString("vi-VN") + " ngày" : "0 ngày"}</p></div>
        </div>
        {summary && summary.scheduled > 0 ? <p className="mt-3 text-xs text-emerald-100">Chưa cộng {formatVnd(summary.scheduled)} của các khoản gửi trong tương lai.</p> : null}
      </section>

      <section className="panel p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-800">Cơ cấu tài sản</p><h2 className="mt-1 text-lg font-bold text-emerald-950">Phân bổ theo ngân hàng</h2></div><Landmark className="size-5 text-emerald-800" /></div>
        {bankSlices.length ? (
          <div className="mt-3 grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="mx-auto w-full max-w-[300px]">
              <svg viewBox="0 0 240 220" role="img" aria-label="Biểu đồ 3D phân bổ giá trị các sổ tiết kiệm" className="h-auto w-full overflow-visible">
                {(() => {
                  const totalValue = bankSlices.reduce((sum, [, value]) => sum + value, 0);
                  let cursor = 0;
                  return bankSlices.map(([name, value], index) => {
                    const start = cursor;
                    const end = cursor + value / totalValue * 359.9;
                    cursor = end;
                    const color = COLORS[index % COLORS.length];
                    return <path key={name} d={sectorPath(start, end, 13)} fill={darken(color)} stroke="rgba(0,0,0,.12)" strokeWidth="0.6" />;
                  });
                })()}
                {bankSlices.map(([name, value], index) => {
                  const start = angle;
                  const end = angle + value / bankSlices.reduce((sum, item) => sum + item[1], 0) * 359.9;
                  angle = end;
                  return <path key={name} d={sectorPath(start, end)} fill={COLORS[index % COLORS.length]} stroke="#ffffff" strokeWidth="1.5" />;
                })}
                <circle cx="120" cy="105" r="37" fill="#ffffff" />
                <text x="120" y="100" textAnchor="middle" fontSize="9" fill="#47645c">TỔNG GIÁ TRỊ</text>
                <text x="120" y="114" textAnchor="middle" fontSize="10" fontWeight="700" fill="#123e37">{total > 999999 ? (total / 1000000).toFixed(1) + " tr" : Math.round(total / 1000) + " nghìn"}</text>
              </svg>
              <p className="text-center text-xs text-muted">Biểu đồ 3D minh họa tỷ trọng tiền trong các sổ đang theo dõi.</p>
            </div>
            <div className="flex flex-col gap-3">
              {bankSlices.map(([name, value], index) => <div key={name} className="flex items-center gap-2"><span className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: COLORS[index % COLORS.length] }} /><div className="min-w-0 flex-1"><div className="flex justify-between gap-2 text-sm"><span className="truncate font-medium">{name}</span><span className="shrink-0 font-semibold tabular-nums">{total ? (value / total * 100).toFixed(1) : "0"}%</span></div><p className="text-xs text-muted tabular-nums">{formatVnd(value)}</p></div></div>)}
            </div>
          </div>
        ) : <p className="py-8 text-center text-sm text-muted">{ready ? "Chưa có sổ tiết kiệm để hiển thị biểu đồ. Hãy ghi lần gửi đầu tiên." : "Đang đọc dữ liệu sổ tiết kiệm…"}</p>}
      </section>

      <section className="panel p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-800">Dòng thời gian</p><h2 className="mt-1 text-lg font-bold text-emerald-950">Lịch sử gửi và tất toán</h2></div><History className="size-5 text-emerald-800" /></div>
        {history.length ? <div className="mt-3 divide-y divide-border">
          {history.slice(0, showAllHistory ? 100 : 6).map(item => <div key={item.id} className="flex items-center gap-3 py-3"><span className={item.kind === "deposit" ? "grid size-9 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800" : "grid size-9 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-800"}>{item.kind === "deposit" ? <Wallet className="size-4" /> : <TrendingUp className="size-4" />}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.title}</p><p className="text-xs text-muted">{item.detail} · {formatVietnameseDate(parseDay(item.date))}</p></div><p className="shrink-0 text-sm font-semibold tabular-nums">{formatVnd(item.amount)}</p></div>)}
          {history.length > 6 ? <button type="button" className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-border py-2 text-sm font-semibold text-emerald-900" onClick={() => setShowAllHistory(v => !v)}>{showAllHistory ? "Thu gọn lịch sử" : "Xem toàn bộ lịch sử"} <ChevronDown className={showAllHistory ? "size-4 rotate-180" : "size-4"} /></button> : null}
        </div> : <p className="py-8 text-center text-sm text-muted">Chưa có lịch sử. Các lần gửi và tất toán sẽ xuất hiện tại đây.</p>}
      </section>
      <p className="flex items-center justify-center gap-2 px-2 text-center text-xs text-muted"><CalendarDays className="size-3.5" /> Số liệu được tính từ các sổ tiết kiệm trên thiết bị; không bao gồm Heo đất và công cụ mô phỏng.</p>
    </div>
  );
}
