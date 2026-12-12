import { useEffect, useState } from "react";
import {
  Bell, Plus, Menu, X, ChevronLeft, Wallet, PiggyBank, Bot,
  CalendarClock, ChartNoAxesCombined, CalendarDays, BookOpen, ShieldCheck,
  Settings, FileText, Clock3, TrendingUp, Coins, BarChart3,
} from "lucide-react";
import { CompoundInterestCalculator } from "@/components/compound-interest-calculator";
import { Capacitor } from "@capacitor/core";
import { requestReminderPermission, scheduleSavingsReminders } from "@/lib/native-reminders";
import { AccountBackupPanel } from "@/components/account-backup-panel";
import { DepositDialog } from "@/components/deposit-dialog";
import { DailyInterestPanel } from "@/components/daily-interest-panel";
import { DolaAssistant } from "@/components/dola-assistant";
import { SmallSavingsBankList } from "@/components/small-savings-bank-list";
import { GrowthChart } from "@/components/growth-chart";
import { SavingsReports } from "@/components/savings-reports";
import { FinancialAnalytics } from "@/components/financial-analytics";
import { MaturityAlerts } from "@/components/maturity-alerts";
import { SchedulePanel } from "@/components/schedule-panel";
import { PiggyBankPanel } from "@/components/piggy-bank-panel";
import { HelpGuide } from "@/components/help-guide";
import { DailySavingsSimulator } from "@/components/daily-savings-simulator";
import { MaturityCashflowPanel } from "@/components/maturity-cashflow-panel";
import { LongTermPlanner } from "@/components/long-term-planner";
import { nextScheduleOccurrence } from "@/lib/contribution-schedules";
import { maturityDateFor, maturityProjection, depositStatus } from "@/lib/deposit-contract";
import { Button } from "@/components/ui/button";
import {
  defaultSettings, describeAccrual, project, reminderFor, summarize, type Deposit,
} from "@/lib/interest";
import {
  formatDay, formatPercent, formatVnd, formatVietnameseDate, parseDay, parsePercent, parseVnd,
} from "@/lib/money";
import { getSavingsAccountScope, useSavings } from "@/lib/savings-store";
import { cn } from "@/lib/utils";

function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const api = useSavings.persist;
    if (api.hasHydrated()) { setReady(true); return; }
    const unsub = api.onFinishHydration(() => setReady(true));
    void api.rehydrate();
    return unsub;
  }, []);
  return ready;
}

type FeatureKey = "dola" | "compound" | "deposits" | "simulator" | "piggy-bank" | "schedule" | "small-banks" | "maturity" | "planner" | "reports" | "analytics" | "guide" | "backup" | "settings" | "daily-interest";

const FEATURE_GROUPS = [
  { title: "TRỢ LÝ TÀI CHÍNH", items: [
    { id: "dola", label: "Đôla – Trợ lý tài chính", description: "Phân tích tài sản và lập kế hoạch tích lũy linh hoạt", icon: Bot, meta: "Đôla" },
  ]},
  { title: "TÍNH TOÁN", items: [
    { id: "compound", label: "Máy tính lãi kép", description: "Tính vốn, lãi và tổng tiền theo tháng, ngày hoặc giờ", icon: TrendingUp, meta: "Lãi kép" },
  ]},
  { title: "TÀI SẢN & MÔ PHỎNG", items: [
    { id: "daily-interest", label: "Lãi kép theo ngày", description: "Mô phỏng số dư, nạp/rút và lãi tích lũy từng ngày", icon: TrendingUp, meta: "Lãi ngày" },
  ]},
  { title: "SỔ TIẾT KIỆM", items: [
    { id: "deposits", label: "Các lần gửi", description: "Quản lý từng sổ và khoản tiền gửi", icon: Wallet, meta: "Sổ" },
    { id: "simulator", label: "Mô phỏng từng sổ", description: "Tính lãi và ngày đáo hạn riêng", icon: TrendingUp, meta: "Tính lãi" },
  ]},
  { title: "TÍCH LŨY", items: [
    { id: "piggy-bank", label: "Heo đất", description: "Gom tiền nhỏ và chốt thành khoản gửi", icon: PiggyBank, meta: "Tiết kiệm nhỏ" },
    { id: "schedule", label: "Lịch gửi định kỳ", description: "Nhắc ngày gửi và ghi nhận sau giao dịch", icon: CalendarClock, meta: "Nhắc lịch" },
    { id: "small-banks", label: "Ngân hàng gửi nhỏ", description: "Sản phẩm tiết kiệm có mức mở từ 100.000 đến 300.000đ", icon: Wallet, meta: "Gửi nhỏ" },
  ]},
  { title: "ĐÁO HẠN & KẾ HOẠCH", items: [
    { id: "maturity", label: "Đáo hạn & dòng tiền", description: "Theo dõi sổ đến hạn và tiền dự kiến nhận", icon: Clock3, meta: "Đáo hạn" },
    { id: "planner", label: "Kế hoạch dài hạn", description: "Mô phỏng thói quen tích lũy theo thời gian", icon: ChartNoAxesCombined, meta: "Dự phóng" },
  ]},
  { title: "PHÂN TÍCH & HỆ THỐNG", items: [
    { id: "analytics", label: "Phân tích & biểu đồ", description: "Số liệu riêng cho sổ, heo đất, lịch gửi, đáo hạn", icon: BarChart3, meta: "Phân tích" },
    { id: "reports", label: "Báo cáo & lịch sử", description: "Xem dòng tiền và tổng hợp theo kỳ", icon: FileText, meta: "Thống kê" },
    { id: "guide", label: "Cẩm nang sử dụng", description: "Giải thích cách dùng từng tính năng", icon: BookOpen, meta: "Trợ giúp" },
    { id: "backup", label: "Sao lưu & tài khoản", description: "Xuất, nhập và bảo vệ dữ liệu", icon: ShieldCheck, meta: "An toàn" },
    { id: "settings", label: "Cài đặt", description: "Thông số tính toán và nhắc nhở", icon: Settings, meta: "Thiết lập" },
  ]},
] as const;

const FEATURE_TITLES: Record<FeatureKey, string> = {
  dola: "Đôla – Trợ lý tài chính",
  compound: "Máy tính lãi kép", deposits: "Các lần gửi", simulator: "Mô phỏng từng sổ", "piggy-bank": "Heo đất",
  schedule: "Lịch gửi định kỳ", "small-banks": "Ngân hàng gửi nhỏ", maturity: "Đáo hạn & dòng tiền", planner: "Kế hoạch dài hạn",
  reports: "Báo cáo & lịch sử", analytics: "Phân tích & biểu đồ", guide: "Cẩm nang sử dụng", backup: "Sao lưu & tài khoản",
  settings: "Cài đặt",
  "daily-interest": "Lãi kép theo ngày",
};

export function Dashboard() {
  const ready = useReady();
  const deposits = useSavings((state) => state.deposits);
  const schedules = useSavings((state) => state.schedules);
  const settlements = useSavings((state) => state.settlements);
  const piggyEntries = useSavings((state) => state.piggyEntries);
  const piggyGoal = useSavings((state) => state.piggyGoal);
  const piggyReminderFrequency = useSavings((state) => state.piggyReminderFrequency);
  const piggyReminderDay = useSavings((state) => state.piggyReminderDay);
  const settings = useSavings((state) => state.settings);
  const patchSettings = useSavings((state) => state.patchSettings);
  const lastNotifiedOn = useSavings((state) => state.lastNotifiedOn);
  const markNotified = useSavings((state) => state.markNotified);
  const removeDeposit = useSavings((state) => state.removeDeposit);
  const [today, setToday] = useState<Date | null>(null);
  const [editor, setEditor] = useState<{ type: "new" } | { type: "edit"; deposit: Deposit } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [notifyNote, setNotifyNote] = useState("");
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetText, setTargetText] = useState(String(settings.monthlyTarget));
  const [targetError, setTargetError] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeFeature, setActiveFeature] = useState<FeatureKey | null>(null);
  const [selectedRate] = useState<{ rate: number; label: string } | null>(null);

  useEffect(() => { setToday(new Date()); }, []);
  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") { setDrawerOpen(false); setActiveFeature(null); } };
    window.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKeyDown); };
  }, [drawerOpen]);

  useEffect(() => {
    if (!ready || !today) return;
    if (Capacitor.isNativePlatform()) {
      void scheduleSavingsReminders(deposits, schedules, today, settings, { entries: piggyEntries, goal: piggyGoal, frequency: piggyReminderFrequency, day: piggyReminderDay }, getSavingsAccountScope()).catch(() => undefined);
      return;
    }
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const key = formatDay(today);
    if (lastNotifiedOn === key) return;
    const reminder = reminderFor(deposits, settings, today);
    const maturedToday = deposits.filter((deposit) => maturityDateFor(deposit) === key);
    const dueSchedules = schedules.filter((schedule) => schedule.active && (nextScheduleOccurrence(schedule, today) ?? "") <= key);
    if (!reminder.shouldPing && maturedToday.length === 0 && dueSchedules.length === 0) return;
    try {
      const parts = [];
      if (maturedToday.length) parts.push(maturedToday.length + " khoản tiết kiệm đến hạn");
      if (dueSchedules.length) parts.push(dueSchedules.length + " lịch gửi đang đến kỳ/chưa ghi");
      const body = parts.length ? parts.join("; ") + ". Mở app để kiểm tra." : reminder.title + ". " + reminder.body;
      new Notification("Quản lý tài chính cá nhân", { body }); markNotified(key);
    } catch { /* Trình duyệt chặn thông báo — nhắc trên trang vẫn còn. */ }
  }, [ready, today, deposits, schedules, settings, piggyEntries, piggyGoal, piggyReminderFrequency, piggyReminderDay, lastNotifiedOn, markNotified]);

  const summary = ready && today ? summarize(deposits, today) : null;
  const reminder = ready && today ? reminderFor(deposits, settings, today) : null;
  const points = ready && today ? project(deposits, settings, today, 12) : [];

  async function enableNotify() {
    if (!today) return;
    const permission = await requestReminderPermission();
    if (permission !== "granted") {
      setNotifyNote(permission === "unsupported" ? "Thiết bị chưa hỗ trợ thông báo; lời nhắc vẫn hiển thị trong ứng dụng." : "Bạn chưa cấp quyền thông báo. Hãy bật quyền trong Cài đặt Android để nhận nhắc khi đóng ứng dụng.");
      return;
    }
    if (Capacitor.isNativePlatform()) {
      try {
        const state = useSavings.getState();
        const count = await scheduleSavingsReminders(state.deposits, state.schedules, today, state.settings, { entries: state.piggyEntries, goal: state.piggyGoal, frequency: state.piggyReminderFrequency, day: state.piggyReminderDay }, getSavingsAccountScope());
        setNotifyNote("Đã bật thông báo Android và lên lịch " + count + " lời nhắc. Thông báo sẽ đến cả khi ứng dụng đóng; lịch gửi chỉ là lời nhắc, không tự chuyển tiền.");
      } catch {
        setNotifyNote("Chưa lên lịch được thông báo Android. Hãy kiểm tra quyền thông báo và quyền báo thức của ứng dụng trong Cài đặt.");
      }
      return;
    }
    setNotifyNote("Đã bật nhắc trên trình duyệt này, mỗi ngày một lần khi đến hạn.");
    const state = useSavings.getState();
    const due = reminderFor(state.deposits, state.settings, today);
    const key = formatDay(today);
    const maturedToday = state.deposits.filter((deposit) => maturityDateFor(deposit) === key);
    const dueSchedules = state.schedules.filter((schedule) => schedule.active && (nextScheduleOccurrence(schedule, today) ?? "") <= key);
    if ((due.shouldPing || maturedToday.length > 0 || dueSchedules.length > 0) && state.lastNotifiedOn !== key) {
      const parts = [];
      if (maturedToday.length) parts.push(maturedToday.length + " khoản tiết kiệm đến hạn");
      if (dueSchedules.length) parts.push(dueSchedules.length + " lịch gửi đang đến kỳ/chưa ghi");
      const body = parts.length ? parts.join("; ") + ". Mở app để kiểm tra." : due.title + ". " + due.body;
      if (typeof Notification !== "undefined") new Notification("Quản lý tài chính cá nhân", { body });
      state.markNotified(key);
    }
  }
  function openFeature(id: FeatureKey) { if (id === "daily-interest") { closeDrawer(); document.getElementById("daily-interest-dashboard-card")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; } setActiveFeature(id); setDrawerOpen(true); }
  function closeDrawer() { setDrawerOpen(false); setActiveFeature(null); }

  return (
    <div className="app-shell min-h-screen">
      <header className="app-market-header sticky top-0 z-30 border-b border-amber-400/50">
        <div className="app-market-header__masthead mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-100 to-amber-400 text-emerald-950 shadow-[0_4px_14px_rgba(0,0,0,0.22)]"><Coins className="size-5" /></div>
            <div className="min-w-0">
              <h1 className="app-market-header__title">ỨNG DỤNG QUẢN LÝ TÀI CHÍNH</h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden text-[11px] font-medium text-emerald-100/80 sm:block">{today ? formatVietnameseDate(today) : "Đang lấy ngày"}</span>
            <Button variant="secondary" size="sm" className="app-market-header__action" onClick={() => { setActiveFeature(null); setDrawerOpen(true); }}><Menu className="size-4" /> Tính năng</Button>
            <Button size="sm" className="app-market-header__primary" onClick={() => setEditor({ type: "new" })}><Plus className="size-4" /><span className="hidden sm:inline">Ghi lần gửi</span><span className="sm:hidden">Ghi gửi</span></Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-5 lg:px-6">
        <section className="brand-intro panel p-4 sm:p-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">Không gian quản lý tài chính của bạn</p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-emerald-950 sm:text-2xl">Ứng dụng Quản lý Tài chính Cá nhân</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">Theo dõi các khoản tiết kiệm riêng lẻ, quản lý tiền tích lũy, chủ động lịch gửi và ngày đáo hạn. Xem rõ tiền gốc, lãi phát sinh và kế hoạch tài chính trên một giao diện dễ hiểu.</p>
        </section>
        <nav className="dashboard-topnav" aria-label="Điều hướng chính">
          <button type="button" className="dashboard-topnav__item is-current" onClick={() => { closeDrawer(); }}>Tổng quan</button>
          <button type="button" className="dashboard-topnav__item" onClick={() => openFeature("deposits")}>Sổ tiết kiệm</button>
          <button type="button" className="dashboard-topnav__item" onClick={() => openFeature("piggy-bank")}>Tích lũy</button>
          <button type="button" className="dashboard-topnav__item" onClick={() => openFeature("maturity")}>Đáo hạn</button>
          <button type="button" className="dashboard-topnav__item" onClick={() => openFeature("analytics")}>Phân tích</button>
          <button type="button" className="dashboard-topnav__item" onClick={() => openFeature("daily-interest")}>Lãi kép theo ngày</button><button type="button" className="dashboard-topnav__item" onClick={() => openFeature("compound")}>Máy tính lãi kép</button>
        </nav>
        <DailyInterestPanel />
        <section className="grid gap-3 sm:grid-cols-3">
          <article className="panel p-4 sm:col-span-3">
            <p className="text-sm font-medium text-muted">Tổng giá trị các sổ tới hôm nay</p>
            <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight text-emerald-950">{summary ? formatVnd(summary.total) : "—"}</p>
            {summary && summary.scheduled > 0 ? <p className="mt-1 text-xs text-muted">Chưa tính {formatVnd(summary.scheduled)} ghi cho ngày mai trở đi.</p> : null}
          </article>
          <article className="panel p-4"><p className="text-xs font-medium text-muted">Tổng đã gửi</p><p className="mt-2 text-xl font-bold tabular-nums">{summary ? formatVnd(summary.deposited) : "—"}</p></article>
          <article className="panel p-4"><p className="text-xs font-medium text-muted">Lãi đã sinh ra</p><p className="mt-2 text-xl font-bold tabular-nums text-positive">{summary ? formatVnd(summary.interest) : "—"}</p></article>
          <article className="panel p-4"><p className="text-xs font-medium text-muted">Số khoản đang theo dõi</p><p className="mt-2 text-xl font-bold tabular-nums">{ready ? deposits.length : "—"} <span className="text-xs font-normal text-muted">sổ</span></p></article>
        </section>

        {reminder ? (
          <section className={cn("panel p-4", reminder.tone === "due" && "border-danger", reminder.tone === "ok" && "border-positive")}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Nhắc việc tài chính</p><h2 className="mt-1 text-base font-semibold">{reminder.title}</h2><p className="mt-1 text-sm text-muted">{reminder.body}</p></div>
              <div className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={() => { setTargetText(settings.monthlyTarget > 0 ? String(settings.monthlyTarget) : ""); setTargetError(""); setEditingTarget(v => !v); }}>{editingTarget ? "Đóng" : "Mục tiêu tháng"}</Button><Button size="sm" variant="secondary" onClick={() => void enableNotify()}><Bell className="size-4" /> Bật nhắc</Button></div>
            </div>
            {editingTarget ? <form className="mt-3 grid gap-2 rounded-xl border border-emerald-900/15 bg-white/70 p-3 sm:grid-cols-[1fr_auto]" onSubmit={(event) => { event.preventDefault(); const value = targetText.trim() === "" ? 0 : parseVnd(targetText); if (value === null || value < 0) { setTargetError("Nhập số tiền hợp lệ, ví dụ 100000."); return; } patchSettings({ monthlyTarget: value }); setTargetText(value ? String(value) : ""); setTargetError(""); setEditingTarget(false); }}><label className="text-sm font-medium">Mục tiêu gửi mỗi tháng (đồng)<input autoFocus inputMode="numeric" value={targetText} onChange={event => { setTargetText(event.target.value); setTargetError(""); }} placeholder="Ví dụ 2000000" className="mt-1 h-11 w-full rounded-xl border border-border bg-white px-3 font-normal" /></label><div className="flex items-end gap-2"><Button type="submit" size="sm">Lưu mục tiêu</Button><Button type="button" size="sm" variant="ghost" onClick={() => setEditingTarget(false)}>Hủy</Button></div>{targetError ? <p role="alert" className="text-sm text-danger sm:col-span-2">{targetError}</p> : null}</form> : null}
          </section>
        ) : null}

        <section className="panel p-4">
          <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-800">Trung tâm chức năng</p><h2 className="mt-1 text-lg font-bold text-emerald-950">Bạn muốn làm gì hôm nay?</h2><p className="mt-1 text-sm text-muted">Chọn một khu vực để mở công cụ riêng, không cần cuộn cả trang.</p></div><Button size="sm" variant="secondary" onClick={() => { setActiveFeature(null); setDrawerOpen(true); }}>Tất cả</Button></div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            <button type="button" onClick={() => openFeature("deposits")} className="feature-tile"><Wallet className="size-5" /><span>Các lần gửi</span><small>{ready ? deposits.length + " sổ" : "…"}</small></button>
            <button type="button" onClick={() => openFeature("piggy-bank")} className="feature-tile"><PiggyBank className="size-5" /><span>Heo đất</span><small>Gom tiền nhỏ</small></button>
            <button type="button" onClick={() => openFeature("schedule")} className="feature-tile"><CalendarDays className="size-5" /><span>Lịch gửi</span><small>Nhắc định kỳ</small></button>
            <button type="button" onClick={() => openFeature("maturity")} className="feature-tile"><Clock3 className="size-5" /><span>Đáo hạn</span><small>Gốc và lãi dự kiến</small></button>
            <button type="button" onClick={() => openFeature("planner")} className="feature-tile"><ChartNoAxesCombined className="size-5" /><span>Kế hoạch</span><small>Dài hạn</small></button><button type="button" onClick={() => openFeature("analytics")} className="feature-tile"><BarChart3 className="size-5" /><span>Phân tích</span><small>Biểu đồ tài chính</small></button>
            <button type="button" onClick={() => openFeature("compound")} className="feature-tile"><TrendingUp className="size-5" /><span>Máy tính lãi kép</span><small>Tháng · ngày · giờ</small></button>
          </div>
        </section>

        {notifyNote ? <p className="text-center text-xs text-muted" role="status">{notifyNote}</p> : null}
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-center lg:px-6"><p className="border-t border-emerald-950/15 pt-5 text-sm font-medium tracking-wide text-emerald-950">Ứng dụng quản lý tài chính cá nhân</p><p className="mt-1 text-xs text-muted">Phát triển bởi Q-89</p></footer>

      <div className={cn("feature-drawer-backdrop", drawerOpen && "is-open")} onClick={closeDrawer} aria-hidden={!drawerOpen}>
        <aside className={cn("feature-drawer", drawerOpen && "is-open")} role="dialog" aria-modal="true" aria-label="Trung tâm tính năng" onClick={event => event.stopPropagation()}>
          <div className="feature-drawer__header">
            <div className="flex min-w-0 items-center gap-3">
              {activeFeature ? <button type="button" className="drawer-icon-button" onClick={() => setActiveFeature(null)} aria-label="Quay lại danh sách tính năng"><ChevronLeft className="size-5" /></button> : <div className="grid size-10 place-items-center rounded-xl bg-emerald-950 text-amber-300"><Coins className="size-5" /></div>}
              <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-800">QUẢN LÝ TÀI CHÍNH CÁ NHÂN</p><h2 className="truncate text-base font-bold text-emerald-950">{activeFeature ? FEATURE_TITLES[activeFeature] : "Trung tâm tính năng"}</h2></div>
            </div>
            <button type="button" className="drawer-icon-button" onClick={closeDrawer} aria-label="Đóng bảng tính năng"><X className="size-5" /></button>
          </div>
          {activeFeature === null ? (
            <div className="feature-drawer__body">
              <div className="rounded-2xl bg-emerald-950 p-4 text-white"><p className="text-xs text-emerald-100">Tổng giá trị các sổ</p><p className="mt-1 text-2xl font-bold tabular-nums">{summary ? formatVnd(summary.total) : "—"}</p><p className="mt-1 text-xs text-emerald-100">{ready ? deposits.length + " khoản đang theo dõi" : "Đang tải dữ liệu"}</p></div>
              {FEATURE_GROUPS.map(group => <section key={group.title} className="mt-5"><h3 className="mb-2 px-1 text-[10px] font-bold tracking-[0.16em] text-emerald-800">{group.title}</h3><div className="flex flex-col gap-2">{group.items.map(item => { const Icon=item.icon; return <button key={item.id} type="button" className="feature-menu-item" onClick={() => { if (item.id === "daily-interest") { closeDrawer(); document.getElementById("daily-interest-dashboard-card")?.scrollIntoView({ behavior: "smooth", block: "start" }); } else { setActiveFeature(item.id); } }}><span className="feature-menu-item__icon"><Icon className="size-5" /></span><span className="min-w-0 flex-1 text-left"><strong>{item.label}</strong><small>{item.description}</small></span><span className="feature-menu-item__meta">{item.meta}</span><ChevronLeft className="size-4 rotate-180 text-emerald-700" /></button>; })}</div></section>)}
              <div className="mt-5"><Button className="w-full" onClick={() => { closeDrawer(); setEditor({ type: "new" }); }}><Plus className="size-4" /> Ghi lần gửi mới</Button></div>
            </div>
          ) : (
            <div key={activeFeature} className="feature-drawer__body feature-drawer__content">
              {activeFeature === "deposits" ? <>          <section className="panel p-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-base font-semibold">Các lần gửi</h2>
              <p className="text-sm text-muted">{ready ? `${deposits.length} dòng` : ""}</p>
            </div>

            {!ready ? <p className="mt-4 text-sm text-muted">Đang mở sổ trên máy này…</p> : null}

            {ready && deposits.length === 0 ? (
              <div className="mt-4">
                <p className="text-sm">
                  Chưa có lần gửi nào. Ghi số tiền, ngày và lãi suất ngân hàng đang áp cho sổ của
                  bạn. App sẽ cộng lãi kép tới hôm nay.
                </p>
                <Button className="mt-4" onClick={() => setEditor({ type: "new" })}>
                  Ghi lần gửi đầu
                </Button>
              </div>
            ) : null}

            {ready && summary ? (
              <ul className="mt-4 flex flex-col gap-3">
                {summary.lines.map((line) => {
                  const confirming = pendingDelete === line.id;
                  return (
                    <li key={line.id} className="rounded-2xl bg-bg p-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="font-medium">{formatVietnameseDate(parseDay(line.date))}</p>
                          <p className="mt-1 text-sm text-muted">
                            {line.bankName} · {formatPercent(line.annualRate)}
                            {line.note ? " · " + line.note : ""}
                          </p>
                          {maturityDateFor(line) ? (
                            <p className="mt-1 text-xs font-medium text-emerald-800">
                              {depositStatus(line, today ?? new Date()) === "matured" ? "Đã đáo hạn" : "Đáo hạn dự kiến"}: {formatVietnameseDate(parseDay(maturityDateFor(line)!))}
                              {line.renewalMode === "principal" ? " · Tái tục gốc" : line.renewalMode === "principal-and-interest" ? " · Tái tục gốc + lãi" : ""}
                            </p>
                          ) : null}
                          {maturityProjection(line) ? (
                            <p className="text-xs text-muted">Dự kiến khi đáo hạn: {formatVnd(maturityProjection(line)!.estimatedTotal)} (ước tính theo cách tính của app)</p>
                          ) : null}
                          <p className="mt-2 text-lg font-semibold tabular-nums">
                            {formatVnd(line.amount)}
                          </p>
                          <p className="text-sm text-positive tabular-nums">
                            Lãi {formatVnd(line.interest)} · còn lại {formatVnd(line.balance)}
                          </p>
                          <p className="text-sm text-muted">{describeAccrual(line)}</p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setEditor({ type: "edit", deposit: line })}
                          >
                            Sửa
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPendingDelete(line.id)}
                          >
                            Xóa
                          </Button>
                        </div>
                      </div>
                      {confirming ? (
                        <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-sm">Xóa lần gửi này khỏi sổ?</p>
                          <div className="flex gap-2">
                            <Button variant="secondary" size="sm" onClick={() => setPendingDelete(null)}>
                              Giữ lại
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => {
                                removeDeposit(line.id);
                                setPendingDelete(null);
                              }}
                            >
                              Xóa hẳn
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}

            {summary && summary.lines.length > 0 ? (
              <div className="mt-4 border-t border-border pt-4">
                <p className="text-sm text-muted">Tổng kết</p>
                <p className="mt-1 text-sm">
                  Đã gửi <span className="font-medium tabular-nums">{formatVnd(summary.deposited)}</span>
                </p>
                <p className="text-sm">
                  Lãi <span className="font-medium tabular-nums text-positive">{formatVnd(summary.interest)}</span>
                </p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  Tổng cộng {formatVnd(summary.total)}
                </p>
              </div>
            ) : null}
          </section></> : null}
              {activeFeature === "dola" ? <DolaAssistant /> : null}
              {activeFeature === "compound" ? <CompoundInterestCalculator market={null} selectedRate={selectedRate} /> : null}
              {activeFeature === "simulator" ? <DailySavingsSimulator /> : null}
              {activeFeature === "piggy-bank" ? <PiggyBankPanel /> : null}
              {activeFeature === "schedule" ? <SchedulePanel today={today ?? new Date()} /> : null}
              {activeFeature === "small-banks" ? <SmallSavingsBankList /> : null}
              {activeFeature === "maturity" ? <div className="flex flex-col gap-4"><MaturityAlerts deposits={deposits} today={today ?? new Date()} /><MaturityCashflowPanel deposits={deposits} today={today ?? new Date()} /></div> : null}
              {activeFeature === "planner" ? <div className="flex flex-col gap-4"><LongTermPlanner />{today && ready ? <GrowthChart points={points} showPlan={settings.monthlyTarget > 0} /> : null}</div> : null}
              {activeFeature === "reports" ? <SavingsReports deposits={deposits} settlements={settlements} /> : null}
              {activeFeature === "analytics" ? <FinancialAnalytics deposits={deposits} piggyEntries={piggyEntries} schedules={schedules} settlements={settlements} today={today ?? new Date()} /> : null}
              {activeFeature === "guide" ? <HelpGuide /> : null}
              {activeFeature === "backup" ? <AccountBackupPanel /> : null}
              {activeFeature === "settings" ? <SettingsBar ready={ready} /> : null}
            </div>
          )}
        </aside>
      </div>

      <DepositDialog mode={editor} onClose={() => setEditor(null)} />
    </div>
  );
}

function SettingsBar({ ready }: { ready: boolean }) {
  const settings = useSavings((state) => state.settings);
  const patchSettings = useSavings((state) => state.patchSettings);
  const [target, setTarget] = useState(() => defaultSettings.monthlyTarget.toLocaleString("vi-VN"));
  const [rate, setRate] = useState(() => String(defaultSettings.defaultRate).replace(".", ","));
  const [day, setDay] = useState(() => String(defaultSettings.reminderDay));
  const [time, setTime] = useState(() => defaultSettings.reminderTime ?? "09:00");
  const [dolaLimit, setDolaLimit] = useState(() => String(defaultSettings.dolaAutoWriteLimitVnd ?? 0));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    const current = useSavings.getState().settings;
    setTarget(current.monthlyTarget.toLocaleString("vi-VN"));
    setRate(String(current.defaultRate).replace(".", ","));
    setDay(String(current.reminderDay));
    setTime(current.reminderTime ?? "09:00");
    setDolaLimit(String(current.dolaAutoWriteLimitVnd ?? 0));
  }, [ready]);

  function commit() {
    const nextTarget = parseVnd(target);
    const nextRate = parsePercent(rate);
    const nextDay = Number(day);
    const nextDolaLimit = parseVnd(dolaLimit);
    if (nextTarget === null) {
      setError("Số tiền mỗi tháng không đọc được.");
      return;
    }
    if (nextRate === null) {
      setError("Lãi suất mặc định từ 0 đến 30%/năm.");
      return;
    }
    if (!Number.isInteger(nextDay) || nextDay < 1 || nextDay > 28) {
      setError("Ngày nhắc từ 1 đến 28, để tháng nào cũng có ngày đó.");
      return;
    }
    if (nextDolaLimit === null || !Number.isSafeInteger(nextDolaLimit) || nextDolaLimit > 5_000_000) {
      setError("Giới hạn Đôla phải từ 0 đến 5.000.000 đồng mỗi lần.");
      return;
    }
    setError("");
    patchSettings({ monthlyTarget: nextTarget, defaultRate: nextRate, reminderDay: nextDay, reminderTime: time, dolaAutoWriteLimitVnd: nextDolaLimit });
    setTarget(nextTarget.toLocaleString("vi-VN"));
    setRate(String(nextRate).replace(".", ","));
  }

  function reset() {
    patchSettings(defaultSettings);
    setTarget(defaultSettings.monthlyTarget.toLocaleString("vi-VN"));
    setRate(String(defaultSettings.defaultRate).replace(".", ","));
    setDay(String(defaultSettings.reminderDay));
    setTime(defaultSettings.reminderTime ?? "09:00");
    setDolaLimit(String(defaultSettings.dolaAutoWriteLimitVnd ?? 0));
    setError("");
  }

  return (
    <section className="panel p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Thông số</h2>
          <p className="mt-1 text-sm text-muted">
            Sửa rồi bấm ra ngoài ô để lưu. Các lần gửi đã ghi không bị đổi theo.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={reset}>
          Về mặc định
        </Button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {ready ? (
          <>
            <label className="block text-sm font-medium">
              Muốn gửi mỗi tháng
              <input
                inputMode="numeric"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                onBlur={commit}
                className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal tabular-nums"
              />
            </label>
            <label className="block text-sm font-medium">
              Lãi mặc định (%/năm)
              <input
                inputMode="decimal"
                value={rate}
                onChange={(event) => setRate(event.target.value)}
                onBlur={commit}
                className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal tabular-nums"
              />
            </label>
            <label className="block text-sm font-medium">
              Ngày nhắc trong tháng
              <input
                inputMode="numeric"
                value={day}
                onChange={(event) => setDay(event.target.value)}
                onBlur={commit}
                className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal tabular-nums"
              />
            </label>
            <label className="block text-sm font-medium">
              Giờ nhận thông báo
              <input
                type="time"
                value={time}
                onChange={(event) => { setTime(event.target.value); }}
                onBlur={commit}
                className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal tabular-nums"
              />
            </label>
            <label className="block text-sm font-medium">
              Đôla tự ghi Heo đất tối đa/lần
              <input
                inputMode="numeric"
                value={dolaLimit}
                onChange={(event) => setDolaLimit(event.target.value)}
                onBlur={commit}
                className="mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal tabular-nums"
              />
              <span className="mt-1 block text-xs font-normal text-muted">0 = luôn cần bạn xác nhận. Tối đa 5 triệu đồng/lần.</span>
            </label>
          </>
        ) : (
          <p className="text-sm text-muted sm:col-span-3">Đang mở thông số đã lưu trên máy này.</p>
        )}
      </div>
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
      {ready ? (
        <p className="mt-3 text-sm text-muted">
          Đang dùng: gửi {formatVnd(settings.monthlyTarget)} vào ngày {settings.reminderDay}, lúc {settings.reminderTime ?? "09:00"}, lãi
          gợi ý {formatPercent(settings.defaultRate)}. Đôla tự ghi Heo đất tối đa {formatVnd(settings.dolaAutoWriteLimitVnd ?? 0)}/lần.
        </p>
      ) : null}
    </section>
  );
}
