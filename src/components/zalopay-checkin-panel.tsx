import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { BellRing, CheckCircle2, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSavings } from "@/lib/savings-store";
import { formatLocalDay, getCheckinStreak } from "@/lib/market-tools";
import { requestReminderPermission } from "@/lib/native-reminders";

const FIRST_NOTIFICATION_ID = 991100;

async function cancelZaloPayNotifications() {
  if (!Capacitor.isNativePlatform()) return;
  const pending = await LocalNotifications.getPending();
  const notifications = pending.notifications
    .filter((item) => item.id >= FIRST_NOTIFICATION_ID && item.id < FIRST_NOTIFICATION_ID + 7)
    .map((item) => ({ id: item.id }));
  if (notifications.length) await LocalNotifications.cancel({ notifications });
}

async function scheduleZaloPayNotifications(time: string, skipToday: boolean) {
  await cancelZaloPayNotifications();
  await LocalNotifications.createChannel({
    id: "savings-reminders",
    name: "Nhắc điểm danh",
    description: "Nhắc điểm danh Xu ZaloPay hằng ngày",
    importance: 5,
    visibility: 1,
  });
  const [hours, minutes] = time.split(":").map(Number);
  const notifications = [];
  for (let offset = 0; notifications.length < 7 && offset < 10; offset += 1) {
    const at = new Date();
    at.setDate(at.getDate() + offset);
    at.setHours(hours || 0, minutes || 0, 0, 0);
    if (at.getTime() <= Date.now()) continue;
    notifications.push({
      id: FIRST_NOTIFICATION_ID + notifications.length,
      title: "Nhắc điểm danh Xu ZaloPay",
      body: "Mở ZaloPay và tự điểm danh nhận Xu hôm nay nhé.",
      schedule: { at, allowWhileIdle: true },
      channelId: "savings-reminders",
      smallIcon: "ic_stat_icon",
    });
  }
  if (notifications.length) await LocalNotifications.schedule({ notifications });
}

export function ZaloPayCheckinPanel() {
  const records = useSavings((state) => state.zaloPayCheckins);
  const add = useSavings((state) => state.addZaloPayCheckin);
  const enabled = useSavings((state) => state.zaloPayReminderEnabled);
  const time = useSavings((state) => state.zaloPayReminderTime);
  const setReminder = useSavings((state) => state.setZaloPayReminder);
  const [coins, setCoins] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [today, setToday] = useState(() => formatLocalDay(new Date()));
  const done = records.some((record) => record.date === today);
  const streak = getCheckinStreak(records, today);
  const recent = records.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);

  // Refresh the local calendar day at midnight and whenever the app returns to foreground.
  useEffect(() => {
    const refresh = () => setToday(formatLocalDay(new Date()));
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 50);
    const timer = window.setTimeout(refresh, midnight.getTime() - now.getTime());
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [today]);

  // Rebuild the next seven Android reminders after opening the app or changing the reminder time.
  useEffect(() => {
    if (!enabled || !Capacitor.isNativePlatform()) return;
    void scheduleZaloPayNotifications(time, done).catch(() => {
      setMessage("Không lên lịch được thông báo Android. Hãy kiểm tra quyền thông báo trong Cài đặt.");
    });
  }, [enabled, time, done]);

  // Browsers can notify only while this app page is open; the in-app badge always remains available.
  useEffect(() => {
    if (!enabled || done || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const key = "lai-kep-zalo-reminder-sent:" + today;
    if (window.localStorage.getItem(key) === today) return;
    const [hours, minutes] = time.split(":").map(Number);
    const target = new Date();
    target.setHours(hours || 0, minutes || 0, 0, 0);
    const timer = window.setTimeout(() => {
      if (Notification.permission === "granted" && window.localStorage.getItem(key) !== today) {
        window.localStorage.setItem(key, today);
        new Notification("Nhắc điểm danh Xu ZaloPay", {
          body: "Mở ZaloPay và tự điểm danh nhận Xu hôm nay nhé.",
        });
      }
    }, Math.max(0, target.getTime() - Date.now()));
    return () => window.clearTimeout(timer);
  }, [enabled, time, done, today]);

  async function toggleReminder(next: boolean) {
    if (!next) {
      setReminder(false, time);
      try { await cancelZaloPayNotifications(); } catch { /* Badge trong app vẫn hoạt động. */ }
      setMessage("Đã tắt nhắc nhở.");
      return;
    }
    const permission = await requestReminderPermission();
    if (permission !== "granted") {
      setMessage("Thiết bị chưa cấp quyền thông báo. Badge trong ứng dụng vẫn hoạt động.");
      return;
    }
    setReminder(true, time);
    setMessage(Capacitor.isNativePlatform()
      ? "Đã bật nhắc hằng ngày trên Android; ứng dụng tự gia hạn lịch 7 ngày khi bạn mở app."
      : "Đã bật thông báo trình duyệt. Trình duyệt chỉ nhắc khi ứng dụng đang mở.");
  }

  function completeCheckin() {
    const value = coins.trim() ? Number(coins.replace(",", ".")) : undefined;
    if (value !== undefined && (!Number.isFinite(value) || value < 0)) {
      setMessage("Số Xu không hợp lệ.");
      return;
    }
    add({ date: today, coins: value, note });
    setCoins("");
    setNote("");
    setMessage("Đã ghi nhận điểm danh hôm nay.");
  }

  return (
    <section id="zalopay-checkin-card" className="panel p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gift className="size-5 text-amber-700" />
          <div>
            <h2 className="font-semibold">Điểm danh nhận Xu ZaloPay</h2>
            <p className="text-xs text-muted">Theo dõi chuỗi điểm danh 7 ngày</p>
          </div>
        </div>
        <span className={"rounded-full px-2 py-1 text-[11px] font-bold " + (done ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900")}>
          {done ? "Đã điểm danh" : "Chưa điểm danh"}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-emerald-950 p-3 text-white">
          <small className="text-emerald-100">Chuỗi liên tiếp</small>
          <strong className="mt-1 block text-2xl">{streak} ngày</strong>
        </div>
        <div className="rounded-xl border border-amber-300/50 bg-amber-50 p-3">
          <small className="text-amber-900">Tiến trình tuần</small>
          <strong className="mt-1 block text-2xl text-amber-900">{Math.min(streak, 7)}/7</strong>
        </div>
      </div>
      {!done ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <input className="h-10 min-w-0 rounded-lg border px-2 text-sm" inputMode="decimal" placeholder="Số Xu (tùy chọn)" value={coins} onChange={(event) => setCoins(event.target.value)} />
          <input className="h-10 min-w-0 rounded-lg border px-2 text-sm" placeholder="Ghi chú" value={note} onChange={(event) => setNote(event.target.value)} />
          <Button className="col-span-2" onClick={completeCheckin}>
            <CheckCircle2 className="size-4" /> Đã nhận Xu hôm nay
          </Button>
        </div>
      ) : (
        <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Bạn đã ghi nhận hôm nay. Hãy quay lại ngày mai để tiếp tục chuỗi 7 ngày.</p>
      )}
      <div className="mt-4 rounded-xl border border-border p-3">
        <div className="flex items-center gap-2"><BellRing className="size-4" /><h3 className="text-sm font-semibold">Nhắc nhở trên thiết bị</h3></div>
        <label className="mt-2 flex items-center justify-between gap-2 text-sm">
          <span>Bật nhắc hằng ngày</span>
          <input type="checkbox" checked={enabled} onChange={(event) => void toggleReminder(event.target.checked)} />
        </label>
        <label className="mt-2 block text-sm">
          Giờ nhắc
          <input type="time" className="mt-1 h-10 w-full rounded-lg border px-2" value={time} onChange={(event) => setReminder(enabled, event.target.value)} />
        </label>
      </div>
      {message ? <p role="status" className="mt-2 text-xs text-muted">{message}</p> : null}
      <div className="mt-3">
        <h3 className="text-sm font-semibold">Lịch sử gần đây</h3>
        {recent.length ? recent.map((record) => (
          <p key={record.date} className="border-b border-border py-1.5 text-xs">
            {record.date} · {record.coins === undefined ? "Đã điểm danh" : record.coins + " Xu"}{record.note ? " · " + record.note : ""}
          </p>
        )) : <p className="mt-1 text-xs text-muted">Chưa có lịch sử điểm danh.</p>}
      </div>
      <p className="mt-3 text-xs leading-5 text-muted">
        Ứng dụng chỉ nhắc nhở và ghi nhận trạng thái do bạn tự đánh dấu; không tự đăng nhập hoặc tự thao tác nhận Xu trên ví ZaloPay.
        Thông báo Android cần được cấp quyền; lịch nhắc được tự gia hạn khi bạn mở ứng dụng.
      </p>
    </section>
  );
}
