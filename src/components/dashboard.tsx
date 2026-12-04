import { useEffect, useState } from "react";
import { Bell, Landmark, Plus } from "lucide-react";
import { BankRail } from "@/components/bank-rail";
import { AccountBackupPanel } from "@/components/account-backup-panel";
import { DepositDialog } from "@/components/deposit-dialog";
import { GrowthChart } from "@/components/growth-chart";
import { SavingsReports } from "@/components/savings-reports";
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
import { Dialog } from "@/components/ui/dialog";
import {
  defaultSettings,
  describeAccrual,
  project,
  reminderFor,
  summarize,
  type Deposit,
} from "@/lib/interest";
import { formatDay, formatPercent, formatVnd, formatVietnameseDate, parseDay, parsePercent, parseVnd } from "@/lib/money";
import { useSavings } from "@/lib/savings-store";
import { cn } from "@/lib/utils";

function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const api = useSavings.persist;
    if (api.hasHydrated()) {
      setReady(true);
      return;
    }
    const unsub = api.onFinishHydration(() => setReady(true));
    void api.rehydrate();
    return unsub;
  }, []);
  return ready;
}

const QUICK_LINKS = [
  ["overview", "Tổng quan"],
  ["simulator", "Mô phỏng từng sổ"],
  ["deposits", "Các lần gửi"],
  ["piggy-bank", "Heo đất"],
  ["schedule", "Lịch gửi"],
  ["reports", "Báo cáo"],
  ["maturity", "Đáo hạn"],
  ["maturity-cashflow", "Dòng tiền đáo hạn"],
  ["long-term-planner", "Kế hoạch dài hạn"],
  ["guide", "Hướng dẫn"],
  ["backup", "Sao lưu"],
  ["settings", "Thông số"],
] as const;

export function Dashboard() {
  const ready = useReady();
  const deposits = useSavings((state) => state.deposits);
  const schedules = useSavings((state) => state.schedules);
  const settlements = useSavings((state) => state.settlements);
  const settings = useSavings((state) => state.settings);
  const patchSettings = useSavings((state) => state.patchSettings);
  const lastNotifiedOn = useSavings((state) => state.lastNotifiedOn);
  const markNotified = useSavings((state) => state.markNotified);
  const removeDeposit = useSavings((state) => state.removeDeposit);
  const [today, setToday] = useState<Date | null>(null);
  const [editor, setEditor] = useState<{ type: "new" } | { type: "edit"; deposit: Deposit } | null>(
    null,
  );
  const [banksOpen, setBanksOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [notifyNote, setNotifyNote] = useState("");
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetText, setTargetText] = useState(String(settings.monthlyTarget));
  const [targetError, setTargetError] = useState("");

  useEffect(() => {
    setToday(new Date());
  }, []);

  useEffect(() => {
    if (!ready || !today) return;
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
      new Notification("Lãi kép", { body });
      markNotified(key);
    } catch {
      /* Trình duyệt chặn thông báo — nhắc trong trang vẫn còn. */
    }
  }, [ready, today, deposits, schedules, settings, lastNotifiedOn, markNotified]);

  const summary = ready && today ? summarize(deposits, today) : null;
  const reminder = ready && today ? reminderFor(deposits, settings, today) : null;
  const points = ready && today ? project(deposits, settings, today, 12) : [];

  async function enableNotify() {
    if (!today) return;
    if (typeof Notification === "undefined") {
      setNotifyNote("Máy này không hiện thông báo ngoài app. Nhắc trên trang vẫn còn.");
      return;
    }
    const result = await Notification.requestPermission();
    if (result !== "granted") {
      setNotifyNote("Chưa được phép thông báo. Bạn vẫn thấy nhắc ngay trên trang.");
      return;
    }
    setNotifyNote("Đã bật nhắc trên máy này, mỗi ngày một lần khi quá ngày gửi.");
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
      new Notification("Lãi kép", { body });
      state.markNotified(key);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-4 px-4 py-5 lg:px-6">
          <div>
            <p className="text-sm font-medium text-muted">Sổ tiết kiệm</p>
            <h1 className="text-2xl font-semibold tracking-tight">Lãi kép</h1>
          </div>
          <p className="text-right text-sm text-muted">
            {today ? formatVietnameseDate(today) : "Đang lấy ngày"}
          </p>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:px-6">
        <aside className="hidden lg:block">
          <div className="panel sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto p-3">
            <div className="px-2 pb-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800">Điều hướng</p>
              <h2 className="mt-1 text-base font-semibold">Không gian tiết kiệm</h2>
            </div>
            <nav aria-label="Điều hướng nhanh" className="flex flex-col gap-1">
              {QUICK_LINKS.map(([id, label]) => (
                <a key={id} href={`#${id}`} className="rounded-xl px-3 py-2 text-sm font-medium text-emerald-950 transition hover:bg-emerald-900/10 focus-visible:outline-2 focus-visible:outline-amber-700">
                  {label}
                </a>
              ))}
            </nav>
            <details className="mt-3 border-t border-emerald-900/15 pt-3">
              <summary className="cursor-pointer rounded-xl px-3 py-2 text-sm font-semibold text-emerald-950 hover:bg-emerald-900/10">Lãi suất 7 ngân hàng</summary>
              <div className="mt-3"><BankRail /></div>
            </details>
          </div>
        </aside>

        <main className="flex min-w-0 flex-col gap-4">
          <nav aria-label="Điều hướng nhanh" className="sticky top-0 z-20 -mx-1 flex gap-2 overflow-x-auto rounded-2xl border border-emerald-900/15 bg-white/85 p-2 shadow-sm backdrop-blur lg:hidden">
            {QUICK_LINKS.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="shrink-0 rounded-xl bg-emerald-900/8 px-3 py-2 text-xs font-semibold text-emerald-950">{label}</a>
            ))}
          </nav>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button className="lg:hidden" variant="secondary" onClick={() => setBanksOpen(true)}>
              <Landmark className="size-4" />
              Top 7 ngân hàng
            </Button>
            <Button onClick={() => setEditor({ type: "new" })}>
              <Plus className="size-4" />
              Ghi lần gửi
            </Button>
          </div>

          {reminder ? (
            <section
              className={cn(
                "panel p-4",
                reminder.tone === "due" && "border-danger",
                reminder.tone === "ok" && "border-positive",
              )}
            >
              <h2 className="text-base font-semibold">{reminder.title}</h2>
              <p className="mt-1 text-sm">{reminder.body}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" onClick={() => {
                  setTargetText(settings.monthlyTarget > 0 ? String(settings.monthlyTarget) : "");
                  setTargetError("");
                  setEditingTarget((value) => !value);
                }}>
                  {editingTarget ? "Đóng chỉnh sửa" : "Chỉnh mục tiêu"}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => void enableNotify()}>
                  <Bell className="size-4" />
                  Bật nhắc trên máy
                </Button>
                {notifyNote ? <p className="text-sm text-muted">{notifyNote}</p> : null}
              </div>
              {editingTarget ? (
                <form className="mt-3 rounded-xl border border-emerald-900/15 bg-white/65 p-3" onSubmit={(event) => {
                  event.preventDefault();
                  const value = targetText.trim() === "" ? 0 : parseVnd(targetText);
                  if (value === null || value < 0) {
                    setTargetError("Nhập số tiền hợp lệ, ví dụ 100000 hoặc 100.000.");
                    return;
                  }
                  patchSettings({ monthlyTarget: value });
                  setTargetText(value ? String(value) : "");
                  setTargetError("");
                  setEditingTarget(false);
                }}>
                  <label className="block text-sm font-medium">
                    Mục tiêu muốn gửi mỗi tháng (đồng)
                    <input
                      autoFocus
                      inputMode="numeric"
                      value={targetText}
                      onChange={(event) => { setTargetText(event.target.value); setTargetError(""); }}
                      placeholder="Ví dụ 100000"
                      className="mt-1 h-11 w-full rounded-lg border border-border bg-white px-3 font-normal tabular-nums text-slate-900"
                    />
                  </label>
                  <p className="mt-1 text-xs text-muted">Nhập 100000 để đặt mục tiêu 100.000đ. Để trống hoặc chọn bỏ mục tiêu nếu không muốn theo dõi.</p>
                  {targetError ? <p role="alert" className="mt-2 text-sm text-danger">{targetError}</p> : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="submit" size="sm">Lưu mục tiêu</Button>
                    <Button type="button" variant="secondary" size="sm" onClick={() => {
                      patchSettings({ monthlyTarget: 0 });
                      setTargetText("");
                      setTargetError("");
                      setEditingTarget(false);
                    }}>Bỏ mục tiêu</Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setEditingTarget(false)}>Hủy</Button>
                  </div>
                </form>
              ) : null}
            </section>
          ) : (
            <section className="panel h-28 p-4" />
          )}

          <section id="overview" className="scroll-mt-24 grid gap-3 sm:grid-cols-2">
            <article className="panel p-4 sm:col-span-2">
              <h2 className="text-sm font-medium text-muted">Tổng cộng, gốc và lãi tới hôm nay</h2>
              <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">
                {summary ? formatVnd(summary.total) : "—"}
              </p>
              {summary && summary.scheduled > 0 ? (
                <p className="mt-2 text-sm text-muted">
                  Chưa tính {formatVnd(summary.scheduled)} ghi cho ngày mai trở đi.
                </p>
              ) : null}
            </article>
            <article className="panel p-4">
              <h2 className="text-sm font-medium text-muted">Tổng đã gửi</h2>
              <p className="mt-2 text-2xl font-semibold tabular-nums">
                {summary ? formatVnd(summary.deposited) : "—"}
              </p>
            </article>
            <article className="panel p-4">
              <h2 className="text-sm font-medium text-muted">Lãi đã sinh ra</h2>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-positive">
                {summary ? formatVnd(summary.interest) : "—"}
              </p>
            </article>
          </section>

          <div id="simulator" className="scroll-mt-24"><DailySavingsSimulator /></div>

          <div id="piggy-bank" className="scroll-mt-24"><PiggyBankPanel /></div>

          <div id="guide" className="scroll-mt-24"><HelpGuide /></div>

          <div id="backup" className="scroll-mt-24"><AccountBackupPanel /></div>

          <div id="reports" className="scroll-mt-24"><SavingsReports deposits={deposits} settlements={settlements} /></div>
          <div id="maturity" className="scroll-mt-24"><MaturityAlerts deposits={deposits} today={today ?? new Date()} /></div>
          <MaturityCashflowPanel deposits={deposits} today={today ?? new Date()} />
          <LongTermPlanner />
          <div id="schedule" className="scroll-mt-24"><SchedulePanel today={today ?? new Date()} /></div>

          <div id="settings" className="scroll-mt-24"><SettingsBar ready={ready} /></div>

          {today && ready ? (
            <GrowthChart points={points} showPlan={settings.monthlyTarget > 0} />
          ) : null}

          <section id="deposits" className="scroll-mt-24 panel p-4">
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
          </section>

          <details className="panel p-4 text-sm">
            <summary className="cursor-pointer font-medium">Ứng dụng tính tiền lãi ra sao?</summary>
            <div className="mt-3 flex flex-col gap-3 text-muted">
              <p>
                Nói đơn giản, cứ đủ một tháng kể từ ngày gửi, tiền lãi của tháng đó được cộng vào
                tiền gốc. Tháng sau, ứng dụng tính lãi trên số tiền mới này. Đó là cách tính thường
                được gọi là “lãi kép”.
              </p>
              <div className="rounded-xl border border-emerald-900/15 bg-emerald-50/70 p-3 text-emerald-950">
                <p className="font-semibold">Ví dụ dễ hiểu</p>
                <p className="mt-1">Gửi 10.000.000 đồng, lãi suất 7%/năm trong 12 tháng:</p>
                <ul className="ml-5 list-disc">
                  <li>Tiền gửi ban đầu: 10.000.000 đồng.</li>
                  <li>Tiền lãi ước tính: khoảng 722.901 đồng.</li>
                  <li>Tổng tiền dự kiến nhận: khoảng 10.722.901 đồng.</li>
                </ul>
              </div>
              <p>
                Nếu còn vài ngày chưa đủ một tháng, ứng dụng tính thêm lãi theo số ngày thực tế,
                lấy 365 ngày làm một năm. Số tiền hiển thị được làm tròn đến đồng.
              </p>
              <p>
                Mỗi lần gửi có mức lãi riêng. Nếu bạn sửa bảng lãi suất ngân hàng, những khoản đã
                ghi trước đó vẫn giữ nguyên mức lãi đã nhập. Khoản gửi trong tương lai chưa được
                tính vào số tiền đã gửi hôm nay.
              </p>
              <p>
                Đây là số tiền ước tính để bạn dễ theo dõi, không phải bảng tính chính thức của
                ngân hàng. Khi nhận tiền, hãy đối chiếu số thực trả trên hợp đồng hoặc ứng dụng
                ngân hàng.
              </p>
            </div>
          </details>
        </main>
      </div>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-center lg:px-6">
        <p className="border-t border-emerald-950/15 pt-5 text-sm font-medium tracking-wide text-emerald-950">
          Ứng dụng quản lý tài chính được phát triển bởi Q-89
        </p>
      </footer>

      <DepositDialog mode={editor} onClose={() => setEditor(null)} />
      <Dialog
        open={banksOpen}
        onOpenChange={setBanksOpen}
        title="7 ngân hàng lãi đều"
        description="Chọn mức gần với sổ của bạn, rồi ghi lần gửi."
        wide
      >
        <BankRail />
      </Dialog>
    </div>
  );
}

function SettingsBar({ ready }: { ready: boolean }) {
  const settings = useSavings((state) => state.settings);
  const patchSettings = useSavings((state) => state.patchSettings);
  const [target, setTarget] = useState(() => defaultSettings.monthlyTarget.toLocaleString("vi-VN"));
  const [rate, setRate] = useState(() => String(defaultSettings.defaultRate).replace(".", ","));
  const [day, setDay] = useState(() => String(defaultSettings.reminderDay));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    const current = useSavings.getState().settings;
    setTarget(current.monthlyTarget.toLocaleString("vi-VN"));
    setRate(String(current.defaultRate).replace(".", ","));
    setDay(String(current.reminderDay));
  }, [ready]);

  function commit() {
    const nextTarget = parseVnd(target);
    const nextRate = parsePercent(rate);
    const nextDay = Number(day);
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
    setError("");
    patchSettings({ monthlyTarget: nextTarget, defaultRate: nextRate, reminderDay: nextDay });
    setTarget(nextTarget.toLocaleString("vi-VN"));
    setRate(String(nextRate).replace(".", ","));
  }

  function reset() {
    patchSettings(defaultSettings);
    setTarget(defaultSettings.monthlyTarget.toLocaleString("vi-VN"));
    setRate(String(defaultSettings.defaultRate).replace(".", ","));
    setDay(String(defaultSettings.reminderDay));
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
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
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
          </>
        ) : (
          <p className="text-sm text-muted sm:col-span-3">Đang mở thông số đã lưu trên máy này.</p>
        )}
      </div>
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
      {ready ? (
        <p className="mt-3 text-sm text-muted">
          Đang dùng: gửi {formatVnd(settings.monthlyTarget)} vào ngày {settings.reminderDay}, lãi
          gợi ý {formatPercent(settings.defaultRate)}.
        </p>
      ) : null}
    </section>
  );
}
