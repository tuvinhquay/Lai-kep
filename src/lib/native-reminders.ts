import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { summarize, type Deposit, type Settings } from "@/lib/interest";
import type { ContributionSchedule } from "@/lib/contribution-schedules";
import { nextScheduleOccurrence } from "@/lib/contribution-schedules";
import { maturityDateFor } from "@/lib/deposit-contract";
import { summarizePiggy, type PiggyEntry } from "@/lib/piggy-bank";
import { localDateKey, nextPiggyReminderDate } from "@/lib/reminder-dates";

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

function accountReminderKey(): string {
  // One device-wide ownership list prevents reminders from a previous signed-in account
  // remaining scheduled after the active local-data scope changes.
  return OWNED_REMINDER_IDS_KEY;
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
  const key = localDateKey(today);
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

  // Smart monthly reminder: skip this month when the target is already met.
  if (settings.monthlyTarget > 0) {
    const actualThisMonth = summarize(deposits, today).deposited;
    const targetStillOpen = actualThisMonth < settings.monthlyTarget;
    const year = today.getFullYear();
    const month = today.getMonth();
    const day = Math.min(Math.max(1, settings.reminderDay), new Date(year, month + 1, 0).getDate());
    let date = new Date(year, month, day);
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (!targetStillOpen) {
      date = new Date(year, month + 1, Math.min(settings.reminderDay, new Date(year, month + 2, 0).getDate()));
    } else if (date.getTime() < todayStart.getTime()) {
      // If the selected reminder day has passed and the target is still short,
      // issue one catch-up reminder now rather than silently waiting a month.
      date = todayStart;
    }
    const dateKey = localDateKey(date);
    push(
      "monthly-target:" + dateKey,
      "Nhắc mục tiêu tiết kiệm tháng",
      targetStillOpen
        ? "Mục tiêu tháng còn thiếu " + new Intl.NumberFormat("vi-VN").format(settings.monthlyTarget - actualThisMonth) + " đồng. Chỉ gửi trong khả năng của bạn."
        : "Mục tiêu tháng này đã hoàn thành. Đây là lời nhắc cho chu kỳ tiếp theo.",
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

  // Reconcile only this app's notifications. Preserve already-pending IDs so
  // React re-renders cannot keep postponing a reminder scheduled for "now".
  const previousIds = readOwnedReminderIds();
  const desiredIds = new Set(notifications.map(({ id }) => id));
  const [pending, delivered] = await Promise.all([
    LocalNotifications.getPending(),
    LocalNotifications.getDeliveredNotifications(),
  ]);
  const pendingIds = new Set(pending.notifications.map(({ id }) => id));
  const deliveredIds = new Set(delivered.notifications.map(({ id }) => id));
  const staleIds = previousIds.filter((id) => !desiredIds.has(id));
  if (staleIds.length) {
    await LocalNotifications.cancel({ notifications: staleIds.map((id) => ({ id })) });
  }
  const toSchedule = notifications.filter(({ id }) => !pendingIds.has(id) && !deliveredIds.has(id));
  if (toSchedule.length) await LocalNotifications.schedule({ notifications: toSchedule });
  saveOwnedReminderIds([...desiredIds]);
  return desiredIds.size;
}
