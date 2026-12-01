import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, GoogleAuthProvider, type User } from "firebase/auth";
import { collection, doc, getDoc, getDocs, serverTimestamp, writeBatch, type WriteBatch } from "firebase/firestore";
import { Download, CloudDownload, CloudUpload, LogIn, LogOut, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { firebaseAuth, firestore } from "@/lib/firebase";
import { useSavings, setSavingsAccountScope } from "@/lib/savings-store";

type BackupPayload = {
  schemaVersion: 1;
  app: "lai-kep";
  exportedAt: string;
  deposits: ReturnType<typeof useSavings.getState>["deposits"];
  settings: ReturnType<typeof useSavings.getState>["settings"];
  banks: ReturnType<typeof useSavings.getState>["banks"];
};

function makeBackup(): BackupPayload {
  const state = useSavings.getState();
  return {
    schemaVersion: 1,
    app: "lai-kep",
    exportedAt: new Date().toISOString(),
    deposits: state.deposits,
    settings: state.settings,
    banks: state.banks,
  };
}

function validateBackup(value: unknown): value is BackupPayload {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<BackupPayload>;
  const settings = item.settings as BackupPayload["settings"] | undefined;
  const depositsValid = Array.isArray(item.deposits) && item.deposits.every((deposit) =>
    !!deposit &&
    typeof deposit.id === "string" &&
    typeof deposit.amount === "number" && Number.isFinite(deposit.amount) && deposit.amount > 0 &&
    typeof deposit.date === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(deposit.date) &&
    typeof deposit.bankId === "string" &&
    typeof deposit.bankName === "string" &&
    typeof deposit.annualRate === "number" && Number.isFinite(deposit.annualRate) &&
    typeof deposit.note === "string"
  );
  return item.app === "lai-kep" &&
    item.schemaVersion === 1 &&
    depositsValid &&
    !!settings &&
    Number.isFinite(settings.defaultRate) &&
    Number.isFinite(settings.reminderDay) &&
    Number.isFinite(settings.monthlyTarget) &&
    Array.isArray(item.banks);
}

export function AccountBackupPanel() {
  const [user, setUser] = useState<User | null>(firebaseAuth.currentUser);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [confirmImport, setConfirmImport] = useState<BackupPayload | null>(null);

  useEffect(() => onAuthStateChanged(firebaseAuth, async (nextUser) => {
    setUser(nextUser);
    await setSavingsAccountScope(nextUser?.uid ?? null);
  }), []);

  async function googleSignIn() {
    setBusy("signin");
    setMessage("");
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(firebaseAuth, provider);
      setMessage("Đã đăng nhập Google. Dữ liệu trên thiết bị được tách theo tài khoản.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không đăng nhập được Google.");
    } finally {
      setBusy("");
    }
  }

  async function exportBackup() {
    try {
      const backup = makeBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `lai-kep-backup-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage("Đã xuất bản sao JSON. Hãy lưu ở nơi riêng tư.");
    } catch {
      setMessage("Không xuất được bản sao dữ liệu.");
    }
  }

  async function chooseImport(file?: File) {
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!validateBackup(parsed)) throw new Error("Tệp không đúng định dạng Lãi kép.");
      setConfirmImport(parsed);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Tệp sao lưu không hợp lệ.");
    }
  }

  function applyImport() {
    if (!confirmImport) return;
    useSavings.setState({
      deposits: confirmImport.deposits,
      settings: confirmImport.settings,
      banks: confirmImport.banks,
      lastNotifiedOn: null,
    });
    setConfirmImport(null);
    setMessage("Đã nhập dữ liệu vào vùng lưu trữ của tài khoản/thiết bị hiện tại.");
  }

  async function saveCloud() {
    if (!user) return;
    setBusy("cloud");
    setMessage("");
    try {
      const root = doc(firestore, "users", user.uid, "privateData", "savings");
      const depositsRef = collection(firestore, "users", user.uid, "savingsDeposits");
      const previous = await getDocs(depositsRef);
      const backup = makeBackup();
      const nextIds = new Set(backup.deposits.map((deposit) => deposit.id));
      const operations: ((batch: WriteBatch) => void)[] = [];
      previous.docs.forEach((item) => {
        if (!nextIds.has(item.id)) operations.push((batch) => batch.delete(item.ref));
      });
      operations.push((batch) => batch.set(root, {
        app: backup.app,
        schemaVersion: backup.schemaVersion,
        exportedAt: backup.exportedAt,
        settings: backup.settings,
        banks: backup.banks,
        updatedAt: serverTimestamp(),
      }));
      backup.deposits.forEach((deposit) => {
        operations.push((batch) => batch.set(doc(depositsRef, deposit.id), deposit));
      });
      for (let offset = 0; offset < operations.length; offset += 450) {
        const batch = writeBatch(firestore);
        operations.slice(offset, offset + 450).forEach((operation) => operation(batch));
        await batch.commit();
      }
      setMessage(`Đã lưu cloud riêng tài khoản này: ${backup.deposits.length} khoản gửi.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không lưu được lên Firebase.");
    } finally {
      setBusy("");
    }
  }

  async function loadCloud() {
    if (!user) return;
    setBusy("load");
    setMessage("");
    try {
      const root = await getDoc(doc(firestore, "users", user.uid, "privateData", "savings"));
      if (!root.exists()) {
        setMessage("Tài khoản này chưa có bản sao cloud.");
        return;
      }
      const depositsSnapshot = await getDocs(collection(firestore, "users", user.uid, "savingsDeposits"));
      const data = {
        ...root.data(),
        deposits: depositsSnapshot.docs.map((item) => item.data()),
      };
      if (!validateBackup(data)) throw new Error("Dữ liệu cloud không đúng phiên bản ứng dụng.");
      setConfirmImport(data);
      setMessage(`Đã tìm thấy ${data.deposits.length} khoản gửi cloud. Xác nhận bên dưới để thay dữ liệu trên thiết bị.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không tải được dữ liệu cloud.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="panel p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Tài khoản &amp; sao lưu riêng tư</h2>
          <p className="mt-1 text-sm text-muted">
            Dữ liệu trên máy được chia vùng theo UID Google. Bản sao cloud nằm trong vùng riêng của tài khoản.
          </p>
        </div>
        {user ? (
          <Button variant="secondary" size="sm" onClick={() => void signOut(firebaseAuth)}>
            <LogOut className="size-4" /> Đăng xuất
          </Button>
        ) : (
          <Button size="sm" disabled={busy === "signin"} onClick={() => void googleSignIn()}>
            <LogIn className="size-4" /> Đăng nhập Google
          </Button>
        )}
      </div>
      {user ? <p className="mt-2 break-all text-sm">Đang dùng: <strong>{user.email ?? user.uid}</strong></p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => void exportBackup()}>
          <Download className="size-4" /> Xuất JSON
        </Button>
        <label className="inline-flex cursor-pointer">
          <span className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm">
            <Upload className="size-4" /> Nhập JSON
          </span>
          <input className="sr-only" type="file" accept="application/json,.json" onChange={(event) => void chooseImport(event.target.files?.[0])} />
        </label>
        {user ? (
          <>
            <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void saveCloud()}>
              <CloudUpload className="size-4" /> Lưu cloud
            </Button>
            <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void loadCloud()}>
              <CloudDownload className="size-4" /> Tải cloud
            </Button>
          </>
        ) : null}
      </div>
      {confirmImport ? (
        <div className="mt-3 rounded-xl border border-border p-3">
          <p className="text-sm">Bản sao có {confirmImport.deposits.length} khoản gửi. Nhập sẽ thay thế dữ liệu hiện tại trong vùng tài khoản đang chọn.</p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" onClick={applyImport}>Xác nhận nhập</Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmImport(null)}>Hủy</Button>
          </div>
        </div>
      ) : null}
      {message ? <p role="status" className="mt-3 break-words text-sm text-muted">{message}</p> : null}
      <p className="mt-3 text-xs text-muted">
        Đăng nhập Google không tự đồng nghĩa đã sao lưu. Hãy bấm “Lưu cloud” hoặc xuất tệp JSON. Giữ tệp backup riêng tư.
      </p>
    </section>
  );
}
