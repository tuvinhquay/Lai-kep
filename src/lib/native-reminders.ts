import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { Deposit } from "@/lib/interest";
import type { ContributionSchedule } from "@/lib/contribution-schedules";
import { nextScheduleOccurrence } from "@/lib/contribution-schedules";
import { maturityDateFor } from "@/lib/deposit-contract";

export type ReminderPermission = "granted" | "denied" | "prompt" | "unsupported";

function notificationId(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 2_000_000_000 + 1;
}

function atNine(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 9, 0, 0, 0);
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

  for (const deposit of deposits) {
    const dateKey = maturityDateFor(deposit);
    if (!dateKey || dateKey < todayKey) continue;
    const at = atNine(dateKey);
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
    const at = atNine(next);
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
  });
  if (notifications.length) await LocalNotifications.schedule({ notifications });
  return notifications.length;
}
