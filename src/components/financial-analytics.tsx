import { useMemo, useState } from "react";
import { addMonths, format } from "date-fns";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarClock, Coins, PiggyBank, Wallet } from "lucide-react";
import type { Deposit } from "@/lib/interest";
import type { ContributionSchedule } from "@/lib/contribution-schedules";
import { maturityProjection, type SettlementRecord } from "@/lib/deposit-contract";
import type { PiggyEntry } from "@/lib/piggy-bank";
import { formatVnd } from "@/lib/money";
import { summarize } from "@/lib/interest";

type Tab = "deposits" | "piggy" | "schedule" | "maturity" | "settlements";
const COLORS = ["#087f5b", "#d69e2e", "#2563eb", "#a855f7", "#e05d44"];
const money = (value: number) => formatVnd(value);
const shortMoney = (value: number) => value >= 1e9 ? (value / 1e9).toFixed(1) + " tỷ" : value >= 1e6 ? (value / 1e6).toFixed(1) + " tr" : value >= 1e3 ? Math.round(value / 1e3) + "k" : String(value);

export function FinancialAnalytics({ deposits, piggyEntries, schedules, settlements, today }: {
  deposits: Deposit[]; piggyEntries: PiggyEntry[]; schedules: ContributionSchedule[];
  settlements: SettlementRecord[]; today: Date;
}) {
  const [tab, setTab] = useState<Tab>("deposits");
  const data = useMemo(() => {
    const valued = summarize(deposits, today).lines.filter((item) => !item.scheduled);
    const principal = valued.reduce((sum, item) => sum + item.amount, 0);
    const interest = valued.reduce((sum, item) => sum + item.interest, 0);
    const activePiggy = piggyEntries.reduce((sum, item) => sum + (item.kind === "add" ? item.amount : -item.amount), 0);
    const piggyAdds = piggyEntries.filter((item) => item.kind === "add").reduce((sum, item) => sum + item.amount, 0);
    const piggyTransfers = piggyEntries.filter((item) => item.kind === "transfer").reduce((sum, item) => sum + item.amount, 0);
    const monthLabels = Array.from({ length: 6 }, (_, i) => {
      const date = addMonths(today, i - 5);
      return { key: format(date, "yyyy-MM"), label: format(date, "MM/yyyy") };
    });
    const monthly = monthLabels.map((month) => ({
      ...month,
      deposited: deposits.filter((d) => d.date.slice(0, 7) === month.key).reduce((sum, d) => sum + d.amount, 0),
      piggy: piggyEntries.filter((entry) => entry.date.slice(0, 7) === month.key && entry.kind === "add").reduce((sum, entry) => sum + entry.amount, 0),
    }));
    const perDeposit = valued.slice().sort((a, b) => b.amount - a.amount).slice(0, 8).map((item) => ({
      name: item.bankName.length > 15 ? item.bankName.slice(0, 15) + "…" : item.bankName,
      principal: item.amount, interest: item.interest, balance: item.balance,
    }));
    const maturity = deposits.filter((d) => d.termMonths && d.termMonths > 0).map((d) => {
      const date = addMonths(new Date(d.date + "T12:00:00"), d.termMonths!);
      return { month: format(date, "MM/yyyy"), date, payout: maturityProjection(d)?.estimatedTotal ?? d.amount, name: d.bankName };
    }).filter((item) => item.date >= today).sort((a, b) => a.date.getTime() - b.date.getTime());
    const scheduleStats = schedules.map((s) => ({ name: s.name || s.bankName || "Lịch gửi", completed: (s.completedDates ?? []).length, active: s.active ? 1 : 0, paused: s.active ? 0 : 1 }));
    const settlementStats = [
      { name: "Tất toán", value: settlements.filter((s) => s.action === "settled").length },
      { name: "Tái tục gốc", value: settlements.filter((s) => s.action === "renewed-principal").length },
      { name: "Tái tục gốc + lãi", value: settlements.filter((s) => s.action === "renewed-principal-and-interest").length },
    ].filter((item) => item.value > 0);
    return { principal, interest, balance: principal + interest, activePiggy, piggyAdds, piggyTransfers, monthly, perDeposit, maturity, scheduleStats, settlementStats };
  }, [deposits, piggyEntries, schedules, settlements, today]);

  const tabs: { id: Tab; label: string; icon: typeof Wallet }[] = [
    { id: "deposits", label: "Sổ tiết kiệm", icon: Wallet },
    { id: "piggy", label: "Heo đất", icon: PiggyBank },
    { id: "schedule", label: "Lịch gửi", icon: CalendarClock },
    { id: "maturity", label: "Đáo hạn", icon: Coins },
    { id: "settlements", label: "Tất toán", icon: Coins },
  ];
  const chartTitle = tabs.find((item) => item.id === tab)?.label ?? "Phân tích";
  return <section className="flex flex-col gap-4">
    <div className="analytics-intro panel p-4">
      <p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-800">Trung tâm dữ liệu</p>
      <h2 className="mt-1 text-xl font-bold text-emerald-950">Phân tích tài chính</h2>
      <p className="mt-1 text-sm text-muted">Biểu đồ được tách theo từng nghiệp vụ. Chọn nhóm để xem số liệu, đơn vị và chú giải tương ứng.</p>
    </div>
    <div className="analytics-tabs" role="tablist" aria-label="Nhóm biểu đồ">
      {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "analytics-tab is-active" : "analytics-tab"} onClick={() => setTab(id)}><Icon className="size-4" />{label}</button>)}
    </div>
    <div className="panel p-4" role="tabpanel">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">Báo cáo theo nhóm</p><h3 className="mt-1 text-lg font-bold text-emerald-950">{chartTitle}</h3></div>
        <span className="rounded-full border border-emerald-800/20 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">Đơn vị: VNĐ, trừ khi ghi khác</span>
      </div>
      {tab === "deposits" ? <>
        <div className="analytics-kpis mt-4">
          <div><small>Tổng tiền gốc đã gửi</small><strong>{money(data.principal)}</strong></div>
          <div><small>Lãi đã phát sinh</small><strong className="text-emerald-700">{money(data.interest)}</strong></div>
          <div><small>Giá trị hiện tại</small><strong>{money(data.balance)}</strong></div>
        </div>
        <div className="mt-5 h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.perDeposit} margin={{ top: 8, right: 8, left: 4, bottom: 28 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" angle={-18} textAnchor="end" interval={0} height={48} tick={{ fontSize: 11 }} /><YAxis tickFormatter={shortMoney} width={62} tick={{ fontSize: 11 }} /><Tooltip formatter={(v, name) => [money(Number(v)), name === "principal" ? "Tiền gốc" : "Tiền lãi"]} /><Legend formatter={(v) => v === "principal" ? "Tiền gốc" : "Tiền lãi"} /><Bar dataKey="principal" stackId="a" fill="#2563eb" name="principal" radius={[0,0,0,0]} /><Bar dataKey="interest" stackId="a" fill="#d69e2e" name="interest" radius={[5,5,0,0]} /></BarChart></ResponsiveContainer></div>
        <p className="analytics-note">Mỗi cột là một sổ (tối đa 8 sổ có tiền gốc lớn nhất). Xanh dương: tiền gốc; vàng: phần lãi. Sổ chưa đến ngày gửi không được tính vào tổng.</p>
        <div className="mt-3 flex flex-col gap-2">{data.perDeposit.map((item) => <div key={item.name} className="flex flex-wrap justify-between gap-2 rounded-xl bg-white/70 p-3 text-sm"><strong>{item.name}</strong><span>Gốc {money(item.principal)} · Lãi <b className="text-emerald-700">{money(item.interest)}</b></span></div>)}</div>
      </> : null}
      {tab === "piggy" ? <>
        <div className="analytics-kpis mt-4"><div><small>Tổng đã bỏ heo</small><strong>{money(data.piggyAdds)}</strong></div><div><small>Đã chuyển sang sổ</small><strong>{money(data.piggyTransfers)}</strong></div><div><small>Số dư heo đất</small><strong>{money(data.activePiggy)}</strong></div></div>
        <div className="mt-5 h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{ name: "Còn trong heo", value: Math.max(0, data.activePiggy) }, { name: "Đã chuyển sang sổ", value: data.piggyTransfers }]} dataKey="value" nameKey="name" outerRadius={90} label={({ name, percent }) => name + " " + (percent * 100).toFixed(0) + "%"}>{[0,1].map((i) => <Cell key={i} fill={COLORS[i]} />)}</Pie><Tooltip formatter={(v) => money(Number(v))} /><Legend /></PieChart></ResponsiveContainer></div>
        <p className="analytics-note">Tổng bỏ heo là các khoản thêm vào; chuyển sang sổ được trừ khỏi số dư heo, không được tính thành tiền gửi mới ở biểu đồ này.</p>
      </> : null}
      {tab === "schedule" ? <>
        <div className="analytics-kpis mt-4"><div><small>Số lịch đang lưu</small><strong>{schedules.length}</strong></div><div><small>Lượt đã đánh dấu hoàn thành</small><strong>{schedules.reduce((sum, s) => sum + (s.completedDates ?? []).length, 0)}</strong></div><div><small>Lịch đang hoạt động</small><strong>{schedules.filter((s) => s.active).length}</strong></div></div>
        {data.scheduleStats.length ? <div className="mt-5 h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.scheduleStats}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /><Tooltip /><Legend /><Bar dataKey="completed" name="Đã hoàn thành" fill="#087f5b" /><Bar dataKey="active" name="Đang hoạt động" fill="#2563eb" /><Bar dataKey="paused" name="Tạm dừng" fill="#d69e2e" /></BarChart></ResponsiveContainer></div> : <p className="mt-5 rounded-xl bg-white/70 p-4 text-sm text-muted">Chưa có lịch gửi nào để thống kê.</p>}
        <p className="analytics-note">Lịch gửi là kế hoạch nhắc việc, không phải giao dịch đã nộp tiền. Chỉ khi ghi nhận lần gửi thì số tiền mới vào nhóm sổ tiết kiệm.</p>
      </> : null}
      {tab === "maturity" ? <>
        <div className="analytics-kpis mt-4"><div><small>Sổ có kỳ hạn</small><strong>{deposits.filter((d) => d.termMonths && d.termMonths > 0).length}</strong></div><div><small>Sắp đáo hạn</small><strong>{data.maturity.length}</strong></div><div><small>Tổng gốc các sổ kỳ hạn</small><strong>{money(deposits.filter((d) => d.termMonths && d.termMonths > 0).reduce((sum,d)=>sum+d.amount,0))}</strong></div></div>
        {data.maturity.length ? <div className="mt-5 flex flex-col gap-2">{data.maturity.map((item, i) => <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-700/20 bg-amber-50/70 p-3 text-sm"><span><strong>{item.name}</strong><small className="ml-2 text-muted">{format(item.date, "dd/MM/yyyy")}</small></span><strong className="text-emerald-800">{money(item.payout)}</strong></div>)}</div> : <p className="mt-5 rounded-xl bg-white/70 p-4 text-sm text-muted">Chưa có sổ kỳ hạn nào còn ở phía trước.</p>}
        <p className="analytics-note">Giá trị đáo hạn ở đây là ước tính tham khảo theo lãi nhập gốc hàng tháng; số thực nhận cần đối chiếu điều khoản ngân hàng và ngày tất toán.</p>
      </> : null}
      {tab === "settlements" ? <>
        <div className="analytics-kpis mt-4"><div><small>Tổng số lần xử lý</small><strong>{settlements.length}</strong></div><div><small>Tổng tiền thực nhận</small><strong>{money(settlements.reduce((sum,s)=>sum+s.actualPayout,0))}</strong></div><div><small>Ghi nhận gần nhất</small><strong>{settlements[0]?.settledAt ?? "Chưa có"}</strong></div></div>
        {data.settlementStats.length ? <div className="mt-5 h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.settlementStats} dataKey="value" nameKey="name" outerRadius={88} label={({ name, value }) => name + ": " + value}><>{data.settlementStats.map((item,i)=><Cell key={item.name} fill={COLORS[i]} />)}</></Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div> : <p className="mt-5 rounded-xl bg-white/70 p-4 text-sm text-muted">Chưa có dữ liệu tất toán hoặc tái tục.</p>}
        <p className="analytics-note">Phân loại theo số lần tất toán, tái tục gốc hoặc tái tục cả gốc và lãi. Tổng tiền thực nhận là số tiền người dùng đã ghi nhận.</p>
      </> : null}
    </div>
  </section>;
}
