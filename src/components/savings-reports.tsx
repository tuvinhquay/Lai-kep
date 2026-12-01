import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import type { Deposit } from "@/lib/interest";
import type { SettlementRecord } from "@/lib/deposit-contract";
import { formatVnd } from "@/lib/money";

type Period = "month" | "quarter" | "year";

function bucketFor(date: string, period: Period): { key: string; label: string } {
  const [year, month] = date.split("-").map(Number);
  if (period === "year") return { key: String(year), label: String(year) };
  if (period === "quarter") {
    const quarter = Math.floor((month - 1) / 3) + 1;
    return { key: year + "-Q" + quarter, label: "Quý " + quarter + "/" + year };
  }
  return { key: year + "-" + String(month).padStart(2, "0"), label: String(month).padStart(2, "0") + "/" + year };
}

export function SavingsReports({ deposits, settlements = [] }: { deposits: Deposit[]; settlements?: SettlementRecord[] }) {
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState<Period>("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("vi");
    return deposits.filter((deposit) => {
      if (from && deposit.date < from) return false;
      if (to && deposit.date > to) return false;
      if (!query) return true;
      return [deposit.bankName, deposit.note, deposit.date, String(deposit.amount)]
        .some((value) => value.toLocaleLowerCase("vi").includes(query));
    });
  }, [deposits, search, from, to]);

  const groups = useMemo(() => {
    const map = new Map<string, { key: string; label: string; amount: number; count: number }>();
    for (const deposit of filtered) {
      const bucket = bucketFor(deposit.date, period);
      const item = map.get(bucket.key) ?? { ...bucket, amount: 0, count: 0 };
      item.amount += deposit.amount;
      item.count += 1;
      map.set(bucket.key, item);
    }
    return [...map.values()].sort((a, b) => b.key.localeCompare(a.key)).slice(0, 12);
  }, [filtered, period]);

  const total = filtered.reduce((sum, item) => sum + item.amount, 0);
  const peak = Math.max(1, ...groups.map((item) => item.amount));

  function exportCsv() {
    const rows = [
      ["Ngày gửi", "Ngân hàng", "Số tiền VND", "Lãi suất %/năm", "Kỳ hạn tháng", "Ghi chú"],
      ...filtered.map((item) => [item.date, item.bankName, String(item.amount), String(item.annualRate), item.termMonths ? String(item.termMonths) : "", item.note]),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map((cell) => '"' + cell.replaceAll('"', '""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "lai-kep-lich-su-" + new Date().toISOString().slice(0, 10) + ".csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="panel p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Lịch sử &amp; báo cáo</h2>
          <p className="mt-1 text-sm text-muted">Tìm các lần gửi và xem tổng tiền theo kỳ.</p>
        </div>
        <button type="button" onClick={exportCsv} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-white/70 px-3 text-sm font-medium">
          <Download className="size-4" /> Xuất CSV
        </button>
      </div>
      <label className="mt-4 flex h-11 items-center gap-2 rounded-xl border border-border bg-white/70 px-3">
        <Search className="size-4 text-muted" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm ngân hàng, ghi chú, ngày, số tiền…" className="min-w-0 flex-1 border-0 bg-transparent outline-none" />
      </label>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="text-sm text-muted">Từ ngày<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border px-2 text-foreground" /></label>
        <label className="text-sm text-muted">Đến ngày<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border px-2 text-foreground" /></label>
      </div>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Nhóm báo cáo">
        {([{ value: "month", label: "Tháng" }, { value: "quarter", label: "Quý" }, { value: "year", label: "Năm" }] as const).map((option) => (
          <button key={option.value} type="button" onClick={() => setPeriod(option.value)} aria-pressed={period === option.value} className={"rounded-full px-4 py-2 text-sm font-medium " + (period === option.value ? "bg-emerald-900 text-white" : "border border-border bg-white/65 text-foreground")}>
            {option.label}
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-2xl bg-white/55 p-3">
        <p className="text-sm text-muted">Số lần gửi phù hợp</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums">{filtered.length} <span className="text-sm font-normal text-muted">lần</span></p>
        <p className="text-sm font-medium text-emerald-800">Tổng gốc đã gửi: {formatVnd(total)}</p>
      </div>
      {groups.length ? (
        <div className="mt-4 flex flex-col gap-3">
          {groups.map((group) => (
            <div key={group.key} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3">
              <div className="text-sm font-medium">{group.label}</div>
              <div>
                <div className="h-3 overflow-hidden rounded-full bg-emerald-100">
                  <div className="h-full rounded-full bg-emerald-700" style={{ width: (group.amount / peak * 100) + "%" }} />
                </div>
                <div className="mt-1 flex justify-between gap-2 text-xs text-muted">
                  <span>{formatVnd(group.amount)}</span><span>{group.count} lần</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : <p className="mt-4 text-sm text-muted">Không tìm thấy giao dịch phù hợp.</p>}
      {settlements.length ? (
        <div className="mt-5 border-t border-border pt-4">
          <h3 className="text-sm font-semibold">Tất toán &amp; tái tục gần đây</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {settlements.slice(0, 5).map((record) => (
              <li key={record.id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-white/55 p-2 text-sm">
                <span>{record.settledAt} · {record.bankName} · {record.action === "settled" ? "Tất toán" : record.action === "renewed-principal" ? "Tái tục gốc" : "Tái tục gốc + lãi"}</span>
                <strong className="tabular-nums">{formatVnd(record.actualPayout)}</strong>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
