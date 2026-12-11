import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { Deposit, Settings } from "@/lib/interest";
import type { ContributionSchedule } from "@/lib/contribution-schedules";
import { nextScheduleOccurrence } from "@/lib/contribution-schedules";
import { maturityDateFor } from "@/lib/deposit-contract";
import { summarizePiggy, type PiggyEntry } from "@/lib/piggy-bank";

export type ReminderPermission = "granted" | "denied" | "prompt" | "unsupported";
export type PiggyReminderConfig = {
  entries: PiggyEntry[];
  goal: number;
  frequency: "weekly" | "monthly";
  day: number;
};

const OWNED_REMINDER_IDS_KEY = "lai-kep-native-reminder-ids";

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

function todayKey(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function nextPiggyReminderDate(
  today: Date,
  frequency: "weekly" | "monthly",
  day: number,
): string | null {
  if (!Number.isInteger(day)) return null;
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (frequency === "weekly") {
    if (day < 0 || day > 6) return null;
    date.setDate(date.getDate() + ((day - date.getDay() + 7) % 7));
    return todayKey(date);
  }
  if (day < 1 || day > 28) return null;
  date.setDate(day);
  if (date.getTime() < new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) {
    date.setMonth(date.getMonth() + 1);
  }
  return todayKey(date);
}

function accountReminderKey(): string {
  const account = typeof window === "undefined"
    ? "guest"
    : window.localStorage.getItem("lai-kep-active-uid") || "guest";
  return OWNED_REMINDER_IDS_KEY + ":" + account;
}

function readOwnedReminderIds(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(accountReminderKey()) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((value): value is number => Number.isSafeInteger(value) && value > 0)
      : [];
  } catch {
    return [];
  }
}

function saveOwnedReminderIds(ids: number[]): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(accountReminderKey(), JSON.stringify(ids));
  }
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
  piggy?: PiggyReminderConfig,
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
  const key = todayKey(today);
  const push = (id: string, title: string, body: string, dateKey: string, time: string) => {
    const at = atTime(dateKey, time);
    if (at <= now) at.setTime(now.getTime() + 60_000);
    notifications.push({
      id: notificationId(id),
      title,
      body,
      schedule: { at, allowWhileIdle: true },
      channelId: "savings-reminders",
      smallIcon: "ic_stat_icon",
    });
  };

  for (const deposit of deposits) {
    const dateKey = maturityDateFor(deposit);
    if (!dateKey || dateKey < key) continue;
    push(
      "maturity:" + deposit.id,
      "Sổ tiết kiệm sắp đáo hạn",
      deposit.bankName + " · " + new Intl.NumberFormat("vi-VN").format(deposit.amount) + " đồng. Mở ứng dụng để xem gốc và lãi dự kiến.",
      dateKey,
      settings.reminderTime ?? "09:00",
    );
  }

  for (const schedule of schedules) {
    if (!schedule.active) continue;
    const next = nextScheduleOccurrence(schedule, today);
    if (!next || (schedule.endDate && next > schedule.endDate)) continue;
    push(
      "schedule:" + schedule.id + ":" + next,
      "Đến lịch gửi tiết kiệm",
      schedule.name + " · " + new Intl.NumberFormat("vi-VN").format(schedule.amount) + " đồng. Đây là lời nhắc, ứng dụng không tự chuyển tiền.",
      next,
      schedule.reminderTime ?? "09:00",
    );
  }

  // Only schedule a piggy-bank reminder while the user's target is still unmet.
  if (piggy && piggy.goal > 0) {
    const balance = summarizePiggy(piggy.entries).balance;
    const shortfall = Math.max(0, piggy.goal - balance);
    const dateKey = nextPiggyReminderDate(today, piggy.frequency, piggy.day);
    if (shortfall > 0 && dateKey) {
      push(
        "piggy-goal:" + dateKey,
        "Nhắc tích lũy Heo đất",
        "Heo đất còn thiếu " + new Intl.NumberFormat("vi-VN").format(shortfall) + " đồng so với mục tiêu. Góp trong khả năng của bạn; app không tự trích tiền.",
        dateKey,
        settings.reminderTime ?? "09:00",
      );
    }
  }

  // Keep the existing monthly target reminder, but only maintain one upcoming reminder.
  if (settings.monthlyTarget > 0) {
    const year = today.getFullYear();
    const month = today.getMonth();
    const day = Math.min(Math.max(1, settings.reminderDay), new Date(year, month + 1, 0).getDate());
    let date = new Date(year, month, day);
    if (date.getTime() < new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) {
      date = new Date(year, month + 1, Math.min(settings.reminderDay, new Date(year, month + 2, 0).getDate()));
    }
    const dateKey = todayKey(date);
    push(
      "monthly-target:" + dateKey,
      "Nhắc mục tiêu tiết kiệm tháng",
      "Đến ngày nhắc bạn đã chọn. Mở ứng dụng để cập nhật khoản gửi thực tế.",
      dateKey,
      settings.reminderTime ?? "09:00",
    );
  }

  await LocalNotifications.createChannel({
    id: "savings-reminders",
    name: "Nhắc lịch tiết kiệm",
    description: "Nhắc ngày gửi định kỳ, mục tiêu Heo đất và ngày đáo hạn từng sổ",
    importance: 5,
    visibility: 1,
  });

  // Cancel only notifications previously scheduled by this app/account.
  // Do not cancel notifications belonging to other plugins or apps.
  const previousIds = readOwnedReminderIds();
  if (previousIds.length) {
    await LocalNotifications.cancel({ notifications: previousIds.map((id) => ({ id })) });
  }
  const nextIds = notifications.map(({ id }) => id);
  if (notifications.length) await LocalNotifications.schedule({ notifications });
  saveOwnedReminderIds(nextIds);
  return notifications.length;
}
