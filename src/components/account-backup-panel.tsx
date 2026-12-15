import { useEffect, useState } from "react";
import { Download, LogOut, Upload } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { Button } from "@/components/ui/button";
import { getSavingsStorageError, hasLegacyUnscopedSavingsData, restoreLegacyUnscopedSavingsData, useSavings } from "@/lib/savings-store";
import { useFirebaseAuth } from "@/components/firebase-auth-provider";
import { decryptBackup, encryptBackup } from "@/lib/backup-crypto";
import { defaultDailyInterest, defaultMarketAssets } from "@/lib/market-tools";
import { isValidCashflowDate, type CashflowEntry } from "@/lib/monthly-cashflow";

type BackupPayload = {
  schemaVersion: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  app: "lai-kep";
  exportedAt: string;
  deposits: ReturnType<typeof useSavings.getState>["deposits"];
  cashflowEntries?: CashflowEntry[];
  cashflowStartingReserve?: number;
  schedules?: ReturnType<typeof useSavings.getState>["schedules"];
  settlements?: ReturnType<typeof useSavings.getState>["settlements"];
  piggyEntries?: ReturnType<typeof useSavings.getState>["piggyEntries"];
  piggyGoal?: number;
  piggyReminderFrequency?: "daily" | "weekly" | "monthly";
  piggyReminderDay?: number;
  piggyReminderEnabled?: boolean;
  piggyReminderTime?: string;
  settings: ReturnType<typeof useSavings.getState>["settings"];
  banks: ReturnType<typeof useSavings.getState>["banks"];
  dailyInterest?: ReturnType<typeof useSavings.getState>["dailyInterest"];
  marketAssets?: ReturnType<typeof useSavings.getState>["marketAssets"];
  marketEndpoint?: string;
  zaloPayCheckins?: ReturnType<typeof useSavings.getState>["zaloPayCheckins"];
  zaloPayReminderEnabled?: boolean;
  zaloPayReminderTime?: string;
};

async function saveBackupFile(filename: string, content: string, successMessage: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const saved = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
    });
    await Share.share({
      title: "Sao lưu Lãi kép",
      text: "Chọn Lưu vào Tệp hoặc một nơi riêng tư để giữ bản sao lưu.",
      files: [saved.uri],
      dialogTitle: "Lưu bản sao lưu Lãi kép",
    });
    return successMessage + " Android đã mở bảng chia sẻ để bạn chọn nơi lưu tệp.";
  }

  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return successMessage + " Hãy kiểm tra thư mục Tải xuống.";
}

function makeBackup(): BackupPayload {
  const state = useSavings.getState();
  return {
    schemaVersion: 7,
    app: "lai-kep",
    exportedAt: new Date().toISOString(),
    deposits: state.deposits,
    cashflowEntries: state.cashflowEntries,
    cashflowStartingReserve: state.cashflowStartingReserve,
    schedules: state.schedules,
    settlements: state.settlements,
    piggyEntries: state.piggyEntries,
    piggyGoal: state.piggyGoal,
    piggyReminderFrequency: state.piggyReminderFrequency,
    piggyReminderDay: state.piggyReminderDay,
    piggyReminderEnabled: state.piggyReminderEnabled,
    piggyReminderTime: state.piggyReminderTime,
    settings: state.settings,
    banks: state.banks,
    dailyInterest: state.dailyInterest,
    marketAssets: state.marketAssets,
    marketEndpoint: state.marketEndpoint,
    zaloPayCheckins: state.zaloPayCheckins,
    zaloPayReminderEnabled: state.zaloPayReminderEnabled,
    zaloPayReminderTime: state.zaloPayReminderTime,
  };
}

function validateBackup(value: unknown): value is BackupPayload {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<BackupPayload>;
  const settings = item.settings as BackupPayload["settings"] | undefined;
  const depositsValid = Array.isArray(item.deposits) && item.deposits.every((deposit) =>
    !!deposit &&
    typeof deposit.id === "string" &&
    typeof deposit.amount === "number" && Number.isSafeInteger(deposit.amount) && deposit.amount > 0 &&
    typeof deposit.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(deposit.date) &&
    typeof deposit.bankId === "string" &&
    typeof deposit.bankName === "string" &&
    typeof deposit.annualRate === "number" && Number.isFinite(deposit.annualRate) && deposit.annualRate >= 0 && deposit.annualRate <= 30 &&
    typeof deposit.note === "string"
  );
  const cashflowEntriesValid = item.cashflowEntries === undefined || (Array.isArray(item.cashflowEntries) && item.cashflowEntries.every((entry) =>
    !!entry && typeof entry.id === "string" && typeof entry.title === "string" && entry.title.trim().length > 0 &&
    (entry.kind === "income" || entry.kind === "expense" || entry.kind === "saving") &&
    typeof entry.amount === "number" && Number.isSafeInteger(entry.amount) && entry.amount > 0 &&
    typeof entry.category === "string" && typeof entry.startDate === "string" && isValidCashflowDate(entry.startDate) &&
    (entry.frequency === "once" || entry.frequency === "monthly") &&
    (entry.endDate === undefined || entry.endDate === null || (isValidCashflowDate(entry.endDate) && entry.endDate >= entry.startDate))
  ));
  const schedulesValid = item.schedules === undefined || (Array.isArray(item.schedules) && item.schedules.every((schedule) =>
    !!schedule &&
    typeof schedule.id === "string" &&
    typeof schedule.name === "string" &&
    typeof schedule.amount === "number" && Number.isSafeInteger(schedule.amount) && schedule.amount > 0 &&
    typeof schedule.frequency === "string" &&
    typeof schedule.startDate === "string" &&
    typeof schedule.bankId === "string" &&
    typeof schedule.bankName === "string" &&
    typeof schedule.annualRate === "number" && Number.isFinite(schedule.annualRate) && schedule.annualRate >= 0 && schedule.annualRate <= 30 &&
    typeof schedule.active === "boolean" &&
    Array.isArray(schedule.completedDates)
  ));
  const settlementsValid = item.settlements === undefined || (Array.isArray(item.settlements) && item.settlements.every((record) =>
    !!record && typeof record.id === "string" && typeof record.sourceDepositId === "string" &&
    typeof record.bankName === "string" && typeof record.settledAt === "string" &&
    typeof record.principal === "number" && Number.isFinite(record.principal) &&
    typeof record.actualPayout === "number" && Number.isFinite(record.actualPayout) &&
    typeof record.action === "string"
  ));
  const piggyEntriesValid = item.piggyEntries === undefined || (
    Array.isArray(item.piggyEntries) &&
    item.piggyEntries.every((entry) =>
      !!entry &&
      typeof entry.id === "string" &&
      (entry.kind === "add" || entry.kind === "transfer") &&
      typeof entry.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(entry.date) &&
      typeof entry.amount === "number" &&
      Number.isSafeInteger(entry.amount) &&
      entry.amount > 0 &&
      typeof entry.note === "string" &&
      (entry.linkedDepositId === undefined || typeof entry.linkedDepositId === "string")
    )
  );
  return item.app === "lai-kep" &&
    (item.schemaVersion === 1 || item.schemaVersion === 2 || item.schemaVersion === 3 || item.schemaVersion === 4 || item.schemaVersion === 5 || item.schemaVersion === 6 || item.schemaVersion === 7) &&
    depositsValid &&
    cashflowEntriesValid &&
    (item.cashflowStartingReserve === undefined || (Number.isSafeInteger(item.cashflowStartingReserve) && item.cashflowStartingReserve >= 0)) &&
    schedulesValid &&
    settlementsValid &&
    piggyEntriesValid &&
    (item.piggyGoal === undefined || (typeof item.piggyGoal === "number" && Number.isSafeInteger(item.piggyGoal) && item.piggyGoal > 0)) &&
    (item.piggyReminderFrequency === undefined || item.piggyReminderFrequency === "daily" || item.piggyReminderFrequency === "weekly" || item.piggyReminderFrequency === "monthly") &&
    (item.piggyReminderDay === undefined || (Number.isInteger(item.piggyReminderDay) && item.piggyReminderDay >= 0 && item.piggyReminderDay <= 28)) &&
    (item.piggyReminderEnabled === undefined || typeof item.piggyReminderEnabled === "boolean") &&
    (item.piggyReminderTime === undefined || (typeof item.piggyReminderTime === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(item.piggyReminderTime))) &&
    !!settings &&
    Number.isFinite(settings.defaultRate) && settings.defaultRate >= 0 && settings.defaultRate <= 30 &&
    Number.isInteger(settings.reminderDay) && settings.reminderDay >= 1 && settings.reminderDay <= 28 &&
    Number.isSafeInteger(settings.monthlyTarget) && settings.monthlyTarget >= 0 &&
    Array.isArray(item.banks) &&
    (item.dailyInterest === undefined || (!!item.dailyInterest &&
      Number.isFinite(item.dailyInterest.initialBalance) && item.dailyInterest.initialBalance >= 0 &&
      Number.isFinite(item.dailyInterest.annualRate) && item.dailyInterest.annualRate >= 0 && item.dailyInterest.annualRate <= 100 &&
      typeof item.dailyInterest.startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.dailyInterest.startDate) &&
      Array.isArray(item.dailyInterest.holidays) && item.dailyInterest.holidays.every((day) => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)) &&
      Array.isArray(item.dailyInterest.transactions) && item.dailyInterest.transactions.every((tx) => !!tx &&
        typeof tx.id === "string" && typeof tx.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(tx.date) &&
        (tx.kind === "deposit" || tx.kind === "withdrawal") && Number.isFinite(tx.amount) && tx.amount > 0 && typeof tx.note === "string"))) &&
    (item.marketAssets === undefined || (Array.isArray(item.marketAssets) && item.marketAssets.every((asset) => !!asset &&
      typeof asset.id === "string" && typeof asset.symbol === "string" && typeof asset.name === "string" &&
      (asset.price === null || (typeof asset.price === "number" && Number.isFinite(asset.price) && asset.price >= 0)) &&
      (asset.previousPrice === null || (typeof asset.previousPrice === "number" && Number.isFinite(asset.previousPrice))) &&
      (asset.source === "manual" || asset.source === "automatic" || asset.source === "none") && typeof asset.visible === "boolean"))) &&
    (item.marketEndpoint === undefined || typeof item.marketEndpoint === "string") &&
    (item.zaloPayCheckins === undefined || (Array.isArray(item.zaloPayCheckins) && item.zaloPayCheckins.every((record) => !!record &&
      typeof record.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(record.date) &&
      (record.coins === undefined || (typeof record.coins === "number" && Number.isFinite(record.coins) && record.coins >= 0)) &&
      typeof record.note === "string"))) &&
    (item.zaloPayReminderEnabled === undefined || typeof item.zaloPayReminderEnabled === "boolean") &&
    (item.zaloPayReminderTime === undefined || typeof item.zaloPayReminderTime === "string");
}

export function AccountBackupPanel() {
  const { user, signOut } = useFirebaseAuth();
  const [message, setMessage] = useState("");
  const [confirmImport, setConfirmImport] = useState<BackupPayload | null>(null);
  const [legacyAvailable, setLegacyAvailable] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(() => getSavingsStorageError());

  useEffect(() => {
    let active = true;
    if (user) void hasLegacyUnscopedSavingsData().then((available) => { if (active) setLegacyAvailable(available); });
    return () => { active = false; };
  }, [user]);

  async function recoverLegacyData() {
    if (!window.confirm("Khôi phục dữ liệu cũ đang nằm trên thiết bị này vào tài khoản Google hiện tại? Chỉ thực hiện nếu đây là dữ liệu của bạn.")) return;
    try {
      const restored = await restoreLegacyUnscopedSavingsData();
      setLegacyAvailable(false);
      setStorageError(getSavingsStorageError());
      setMessage(restored ? "Đã khôi phục dữ liệu cũ vào tài khoản hiện tại. Hãy kiểm tra sổ và xuất một bản sao lưu." : "Không tìm thấy dữ liệu cũ trên thiết bị này.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không khôi phục được dữ liệu cũ.");
    }
  }

  async function exportBackup() {
    try {
      const backup = makeBackup();
      const filename = "lai-kep-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      setMessage(await saveBackupFile(filename, JSON.stringify(backup, null, 2), "Đã tạo bản sao lưu JSON."));
    } catch (error) {
      setMessage(error instanceof Error ? "Không xuất được bản sao dữ liệu: " + error.message : "Không xuất được bản sao dữ liệu.");
    }
  }

  async function exportEncryptedBackup() {
    const password = window.prompt("Tạo mật khẩu backup (ít nhất 10 ký tự). Hãy ghi nhớ mật khẩu này; không thể khôi phục nếu quên.");
    if (!password) return;
    const confirmPassword = window.prompt("Nhập lại mật khẩu backup.");
    if (password !== confirmPassword) {
      setMessage("Hai mật khẩu không trùng nhau.");
      return;
    }
    try {
      const encrypted = await encryptBackup(makeBackup(), password);
      const filename = "lai-kep-backup-encrypted-" + new Date().toISOString().slice(0, 10) + ".json";
      setMessage(await saveBackupFile(filename, JSON.stringify(encrypted, null, 2), "Đã tạo backup AES-GCM có mật khẩu."));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không mã hóa được backup.");
    }
  }

  async function chooseImport(file?: File) {
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      let payload = parsed;
      if (parsed && typeof parsed === "object" && (parsed as { app?: string }).app === "lai-kep-encrypted-backup") {
        const password = window.prompt("Nhập mật khẩu của backup mã hóa.");
        if (!password) return;
        payload = await decryptBackup(parsed, password);
      }
      if (!validateBackup(payload)) throw new Error("Tệp không đúng định dạng Lãi kép.");
      setConfirmImport(payload);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Tệp sao lưu không hợp lệ.");
    }
  }

  function applyImport() {
    if (!confirmImport) return;
    useSavings.setState({
      deposits: confirmImport.deposits,
      cashflowEntries: confirmImport.cashflowEntries ?? [],
      cashflowStartingReserve: confirmImport.cashflowStartingReserve ?? 0,
      schedules: confirmImport.schedules ?? [],
      settlements: confirmImport.settlements ?? [],
      piggyEntries: confirmImport.piggyEntries ?? [],
      piggyGoal: confirmImport.piggyGoal ?? 500000,
      piggyReminderFrequency: confirmImport.piggyReminderFrequency ?? "daily",
      piggyReminderDay: confirmImport.piggyReminderDay ?? 0,
      piggyReminderEnabled: confirmImport.piggyReminderEnabled ?? false,
      piggyReminderTime: confirmImport.piggyReminderTime ?? "20:00",
      settings: confirmImport.settings,
      banks: confirmImport.banks,
      lastNotifiedOn: null,
      dailyInterest: confirmImport.dailyInterest ?? { ...defaultDailyInterest, transactions: [], holidays: [] },
      marketAssets: confirmImport.marketAssets ?? defaultMarketAssets.map((asset) => ({ ...asset })),
      marketEndpoint: confirmImport.marketEndpoint ?? "",
      zaloPayCheckins: confirmImport.zaloPayCheckins ?? [],
      zaloPayReminderEnabled: confirmImport.zaloPayReminderEnabled ?? false,
      zaloPayReminderTime: confirmImport.zaloPayReminderTime ?? "09:00",
    });
    setConfirmImport(null);
    setMessage("Đã nhập dữ liệu vào bộ nhớ trên thiết bị và tài khoản hiện tại.");
  }

  return (
    <section className="panel p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Tài khoản Google &amp; dữ liệu riêng tư</h2>
          <p className="mt-1 text-sm text-muted">
            Google chỉ dùng để xác thực và tách vùng dữ liệu trên thiết bị. Firebase không lưu nội dung sổ tiết kiệm.
          </p>
        </div>
        {user ? (
          <Button variant="secondary" size="sm" onClick={() => void signOut()}>
            <LogOut className="size-4" /> Đăng xuất
          </Button>
        ) : null}
      </div>
      {user ? <p className="mt-2 break-all text-sm">Tài khoản đang sử dụng: <strong>{user.email ?? user.uid}</strong></p> : null}
      {legacyAvailable && user ? <div className="mt-3 rounded-xl border border-amber-400/60 bg-amber-50 p-3">
        <p className="text-sm font-medium text-amber-950">Phát hiện dữ liệu cũ chưa gắn với tài khoản Google trên thiết bị này.</p>
        <p className="mt-1 text-xs text-amber-900">Nếu sổ của bạn bị trống sau khi đăng nhập, có thể khôi phục dữ liệu cũ vào tài khoản hiện tại. Việc này không ghi đè dữ liệu đã có.</p>
        <Button className="mt-2" size="sm" onClick={() => void recoverLegacyData()}>Khôi phục dữ liệu cũ</Button>
      </div> : null}
      {storageError ? <p role="alert" className="mt-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">Cảnh báo bộ nhớ: {storageError}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={exportBackup}>
          <Download className="size-4" /> Xuất JSON
        </Button>
        <Button size="sm" variant="secondary" onClick={() => void exportEncryptedBackup()}>
          <Download className="size-4" /> Backup có mật khẩu
        </Button>
        <label className="inline-flex cursor-pointer">
          <span className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm">
            <Upload className="size-4" /> Nhập JSON
          </span>
          <input className="sr-only" type="file" accept="application/json,.json" onChange={(event) => void chooseImport(event.target.files?.[0])} />
        </label>
      </div>
      {confirmImport ? (
        <div className="mt-3 rounded-xl border border-border p-3">
          <p className="text-sm">Tệp có {confirmImport.deposits.length} khoản gửi, {confirmImport.cashflowEntries?.length ?? 0} khoản thu chi dự kiến, {confirmImport.schedules?.length ?? 0} lịch gửi, {confirmImport.settlements?.length ?? 0} lịch sử tất toán và {confirmImport.piggyEntries?.length ?? 0} giao dịch Heo đất. Nhập sẽ thay dữ liệu hiện tại trong vùng tài khoản đang đăng nhập, gồm cả tài sản theo dõi, mô phỏng lãi kép ngày và lịch sử điểm danh Xu.</p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" onClick={applyImport}>Xác nhận nhập</Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmImport(null)}>Hủy</Button>
          </div>
        </div>
      ) : null}
      {message ? <p role="status" className="mt-3 break-words text-sm text-muted">{message}</p> : null}
      <p className="mt-3 text-xs text-muted">
        Dữ liệu chỉ nằm trên trình duyệt/thiết bị. Để chuyển máy, hãy xuất JSON rồi tự lưu và nhập trên thiết bị mới. Đăng nhập Google không tự đồng bộ dữ liệu.
      </p>
    </section>
  );
}
