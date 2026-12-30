import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { Deposit, Settings } from "@/lib/interest";
import type { ContributionSchedule } from "@/lib/contribution-schedules";
import { nextScheduleOccurrence } from "@/lib/contribution-schedules";
import { isPiggyReminderDue, type PiggyReminderFrequency } from "@/lib/piggy-bank";
import { maturityDateFor } from "@/lib/deposit-contract";
import { summarize } from "@/lib/interest";
import type { SavingsGoal } from "@/lib/savings-goals";

export type ReminderPermission = "granted" | "denied" | "prompt" | "unsupported";

function notificationId(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 2_000_000_000 + 1;
}

function atTime(dateKey: string, time = "09:00"): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hours || 0, minutes || 0, 0, 0);
}

export async function getReminderPermission(): Promise<ReminderPermission> {
  if (!Capacitor.isNativePlatform()) {
    if (typeof Notification === "undefined") return "unsupported";
    return Notification.permission === "default" ? "prompt" : Notification.permission;
  }
  try {
    const result = await LocalNotifications.checkPermissions();
    return result.display === "granted" ? "granted" : result.display === "denied" ? "denied" : "prompt";
  } catch {
    return "unsupported";
  }
}

export async function requestReminderPermission(): Promise<ReminderPermission> {
  if (!Capacitor.isNativePlatform()) {
    if (typeof Notification === "undefined") return "unsupported";
    const permission = await Notification.requestPermission();
    return permission === "default" ? "prompt" : permission;
  }
  try {
    const current = await LocalNotifications.checkPermissions();
    if (current.display === "granted") return "granted";
    const requested = await LocalNotifications.requestPermissions();
    return requested.display === "granted" ? "granted" : requested.display === "denied" ? "denied" : "prompt";
  } catch {
    return "unsupported";
  }
}

export async function scheduleSavingsReminders(
  deposits: Deposit[],
  schedules: ContributionSchedule[],
  today: Date,
  settings: Settings,
  piggyReminder: { enabled: boolean; frequency: PiggyReminderFrequency; day: number; time: string } = {
    enabled: false,
    frequency: "daily",
    day: 0,
    time: "20:00",
  },
  savingsGoals: SavingsGoal[] = [],
): Promise<number> {
  if (!Capacitor.isNativePlatform()) return 0;
  const permission = await getReminderPermission();
  if (permission !== "granted") return 0;

  const notifications: Array<{
    id: number;
    title: string;
    body: string;
    schedule: { at: Date; allowWhileIdle: boolean };
    channelId: string;
    smallIcon: string;
  }> = [];
  const now = new Date();
  const todayKey = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");

  // Daily Dola check-in: the phone schedules these locally, so no server or AI worker is needed while the app is closed.
  for (let offset = 1; offset <= 7; offset += 1) {
    const reminderDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    const dateKey = [reminderDate.getFullYear(), String(reminderDate.getMonth() + 1).padStart(2, "0"), String(reminderDate.getDate()).padStart(2, "0")].join("-");
    const at = atTime(dateKey, settings.reminderTime ?? "09:00");
    notifications.push({
      id: notificationId("dola-daily-checkin:" + dateKey),
      title: "Đôla hỏi thăm bạn hôm nay",
      body: "Hôm nay bạn đã mở thêm sổ tiết kiệm hoặc bỏ tiền vào Heo đất chưa? Mở Lãi kép để Đôla cập nhật tiến độ cùng bạn nhé.",
      schedule: { at, allowWhileIdle: true },
      channelId: "savings-reminders",
      smallIcon: "ic_stat_icon",
    });
  }

  const portfolioTotal = summarize(deposits, today).total;
  for (const goal of savingsGoals) {
    if (!goal.targetDate || portfolioTotal >= goal.targetAmount) continue;
    const deadline = atTime(goal.targetDate, settings.reminderTime ?? "09:00");
    const warning = new Date(deadline);
    warning.setDate(warning.getDate() - 7);
    for (const [kind, date] of [["near", warning], ["due", deadline]] as const) {
      if (date <= now) continue;
      notifications.push({
        id: notificationId("goal:" + goal.id + ":" + kind),
        title: kind === "near" ? "Đôla nhắc mục tiêu sắp đến hạn" : "Đến hạn mục tiêu tích lũy",
        body: goal.name + ": hiện có " + new Intl.NumberFormat("vi-VN").format(portfolioTotal) + " đồng trong sổ, mục tiêu " + new Intl.NumberFormat("vi-VN").format(goal.targetAmount) + " đồng. Còn thiếu " + new Intl.NumberFormat("vi-VN").format(Math.max(0, goal.targetAmount - portfolioTotal)) + " đồng.",
        schedule: { at: date, allowWhileIdle: true },
        channelId: "savings-reminders",
        smallIcon: "ic_stat_icon",
      });
    }
  }

  for (const deposit of deposits) {
    const dateKey = maturityDateFor(deposit);
    if (!dateKey || dateKey < todayKey) continue;
    const at = atTime(dateKey, settings.reminderTime ?? "09:00");
    if (at <= now) at.setTime(now.getTime() + 60_000);
    notifications.push({
      id: notificationId("maturity:" + deposit.id),
      title: "Sổ tiết kiệm sắp đáo hạn",
      body: deposit.bankName + " · " + new Intl.NumberFormat("vi-VN").format(deposit.amount) + " đồng. Mở ứng dụng để xem gốc và lãi dự kiến.",
      schedule: { at, allowWhileIdle: true },
      channelId: "savings-reminders",
      smallIcon: "ic_stat_icon",
    });
  }

  for (const schedule of schedules) {
    if (!schedule.active) continue;
    const next = nextScheduleOccurrence(schedule, today);
    if (!next || (schedule.endDate && next > schedule.endDate)) continue;
    const at = atTime(next, schedule.reminderTime ?? "09:00");
    if (at <= now) at.setTime(now.getTime() + 60_000);
    notifications.push({
      id: notificationId("schedule:" + schedule.id + ":" + next),
      title: "Đến lịch gửi tiết kiệm",
      body: schedule.name + " · " + new Intl.NumberFormat("vi-VN").format(schedule.amount) + " đồng. Đây là lời nhắc, ứng dụng không tự chuyển tiền.",
      schedule: { at, allowWhileIdle: true },
      channelId: "savings-reminders",
      smallIcon: "ic_stat_icon",
    });
  }

  // Schedule the user's monthly target reminder for the next 12 months at their chosen day and time.
  for (let offset = 0; offset < 12; offset += 1) {
    const monthDate = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const day = Math.min(Math.max(1, settings.reminderDay), new Date(year, month + 1, 0).getDate());
    const dateKey = [year, String(month + 1).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
    const at = atTime(dateKey, settings.reminderTime ?? "09:00");
    if (at <= now) continue;
    notifications.push({
      id: notificationId("monthly-target:" + dateKey),
      title: "Nhắc mục tiêu tiết kiệm tháng",
      body: "Đến ngày nhắc bạn đã chọn. Mở ứng dụng để cập nhật khoản gửi thực tế.",
      schedule: { at, allowWhileIdle: true },
      channelId: "savings-reminders",
      smallIcon: "ic_stat_icon",
    });
  }

  if (piggyReminder.enabled) {
    const horizonDays = piggyReminder.frequency === "monthly" ? 70 : 35;
    for (let offset = 0; offset <= horizonDays; offset += 1) {
      const reminderDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
      if (!isPiggyReminderDue(reminderDate, piggyReminder.frequency, piggyReminder.day)) continue;
      const dateKey = [reminderDate.getFullYear(), String(reminderDate.getMonth() + 1).padStart(2, "0"), String(reminderDate.getDate()).padStart(2, "0")].join("-");
      const at = atTime(dateKey, piggyReminder.time || "20:00");
      if (at <= now) continue;
      notifications.push({
        id: notificationId("piggy-reminder:" + dateKey),
        title: "Đến giờ bỏ tiền vào Heo đất",
        body: "Dành một khoản phù hợp với khả năng hôm nay và ghi lại trong ứng dụng Lãi kép nhé.",
        schedule: { at, allowWhileIdle: true },
        channelId: "savings-reminders",
        smallIcon: "ic_stat_icon",
      });
    }
  }

  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map(({ id }) => ({ id })) });
  }
  await LocalNotifications.createChannel({
    id: "savings-reminders",
    name: "Nhắc lịch tiết kiệm",
    description: "Nhắc ngày gửi định kỳ và ngày đáo hạn từng sổ",
    importance: 5,
    visibility: 1,
    vibration: true,
  });
  // Android limits the number of pending local notifications; keep the nearest 60 events.
  const boundedNotifications = notifications.sort((a, b) => a.schedule.at.getTime() - b.schedule.at.getTime()).slice(0, 60);
  if (boundedNotifications.length) await LocalNotifications.schedule({ notifications: boundedNotifications });
  return boundedNotifications.length;
}
