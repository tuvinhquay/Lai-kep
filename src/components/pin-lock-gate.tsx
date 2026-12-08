import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Capacitor } from "@capacitor/core";
import { Biometrics } from "@cap-kit/biometrics";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import { GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup } from "firebase/auth";
import { Fingerprint, Lock, LockKeyhole, ScanFace, ShieldCheck } from "lucide-react";
import { firebaseAuth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { createPinVerifier, verifyPin, type PinVerifier } from "@/lib/pin-lock";

const AUTO_LOCK_MS = 5 * 60 * 1000;

type GateStatus = "checking" | "setup" | "locked" | "unlocked" | "error";

function pinStorageKey(uid: string) {
  return "lai-kep-pin-verifier:" + uid;
}

function biometricStorageKey(uid: string) {
  return "lai-kep-biometric-enabled:" + uid;
}

export function PinLockGate({ uid, children }: { uid: string; children: ReactNode }) {
  const [status, setStatus] = useState<GateStatus>("checking");
  const [verifier, setVerifier] = useState<PinVerifier | null>(null);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState("sinh trắc học");
  const [biometricStrength, setBiometricStrength] = useState<"strong" | "weak" | "none" | "unknown">("unknown");

  useEffect(() => {
    setBiometricEnabled(window.localStorage.getItem(biometricStorageKey(uid)) === "1");
    if (!Capacitor.isNativePlatform()) return;
    let active = true;
    void (async () => {
      try {
        const [available, enrolled, types, primary, strength] = await Promise.all([
          Biometrics.isAvailable(),
          Biometrics.isEnrolled(),
          Biometrics.getBiometricTypes(),
          Biometrics.getBiometricType(),
          Biometrics.getBiometricStrengthLevel(),
        ]);
        if (!active) return;
        const typeText = (JSON.stringify(types) + " " + JSON.stringify(primary)).toLowerCase();
        const hasFace = typeText.includes("face");
        const hasFingerprint = typeText.includes("finger") || typeText.includes("touch");
        setBiometricLabel(hasFace && hasFingerprint ? "khuôn mặt/vân tay" : hasFace ? "khuôn mặt" : hasFingerprint ? "vân tay" : "sinh trắc học");
        setBiometricStrength(strength.strengthLevel ?? "unknown");
        setBiometricAvailable(available.isAvailable && enrolled.isEnrolled);
      } catch {
        if (active) {
          setBiometricAvailable(false);
          setBiometricStrength("none");
        }
      }
    })();
    return () => { active = false; };
  }, [uid]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(pinStorageKey(uid));
      if (!saved) {
        setStatus("setup");
        return;
      }
      const parsed = JSON.parse(saved) as PinVerifier;
      if (
        parsed?.version !== 1 ||
        parsed.algorithm !== "PBKDF2-SHA256" ||
        typeof parsed.salt !== "string" ||
        typeof parsed.hash !== "string"
      ) {
        setStatus("error");
        setMessage("Thông tin khóa PIN bị lỗi. Dữ liệu sổ vẫn được giữ nguyên; hãy liên hệ hỗ trợ trước khi xóa dữ liệu trình duyệt.");
        return;
      }
      setVerifier(parsed);
      setStatus("locked");
    } catch {
      setStatus("error");
      setMessage("Không đọc được cài đặt khóa PIN trên thiết bị.");
    }
  }, [uid]);

  useEffect(() => {
    if (status !== "unlocked") return;
    let timeout = window.setTimeout(() => setStatus("locked"), AUTO_LOCK_MS);
    const resetTimer = () => {
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => setStatus("locked"), AUTO_LOCK_MS);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") setStatus("locked");
      else resetTimer();
    };
    const activityEvents: Array<keyof WindowEventMap> = ["pointerdown", "keydown", "touchstart"];
    for (const eventName of activityEvents) window.addEventListener(eventName, resetTimer, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearTimeout(timeout);
      for (const eventName of activityEvents) window.removeEventListener(eventName, resetTimer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [status]);

  function updatePin(value: string, setter: (next: string) => void) {
    setter(value.replace(/\D/g, "").slice(0, 6));
    setMessage("");
  }

  async function authenticateBiometric(enableAfterSuccess = false) {
    setBusy(true);
    setMessage("");
    try {
      await Biometrics.authenticate({
        title: "Mở khóa tài chính cá nhân",
        subtitle: "Xác minh bằng " + biometricLabel,
        description: "Xác thực trên thiết bị của bạn. Ứng dụng không truy cập hoặc lưu ảnh khuôn mặt/vân tay.",
        cancelButtonText: "Dùng mã PIN",
        allowDeviceCredential: true,
      });
      if (enableAfterSuccess) {
        window.localStorage.setItem(biometricStorageKey(uid), "1");
        setBiometricEnabled(true);
      }
      setPin("");
      setStatus("unlocked");
    } catch {
      setMessage("Chưa xác thực được. Bạn có thể tiếp tục mở khóa bằng mã PIN.");
    } finally {
      setBusy(false);
    }
  }

  async function recoverPin() {
    setBusy(true);
    setMessage("");
    try {
      const currentUser = firebaseAuth.currentUser;
      if (!currentUser || currentUser.uid !== uid) {
        throw new Error("Không xác minh được tài khoản Google đang đăng nhập.");
      }
      if (Capacitor.isNativePlatform()) {
        const result = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true });
        const nativeCredential = result.credential as unknown as {
          idToken?: string | null;
          accessToken?: string | null;
        } | null;
        if (!nativeCredential?.idToken && !nativeCredential?.accessToken) {
          throw new Error("Google không trả về thông tin xác thực để khôi phục PIN.");
        }
        const credential = GoogleAuthProvider.credential(
          nativeCredential.idToken ?? null,
          nativeCredential.accessToken ?? null,
        );
        await reauthenticateWithCredential(currentUser, credential);
      } else {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        await reauthenticateWithPopup(currentUser, provider);
      }
      window.localStorage.removeItem(pinStorageKey(uid));
      setVerifier(null);
      setPin("");
      setConfirmPin("");
      setStatus("setup");
      setMessage("Đã xác minh Google. Hãy tạo mã PIN mới; dữ liệu sổ không bị xóa.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không xác minh được tài khoản Google.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (pin.length !== 6) {
      setMessage("Vui lòng nhập đủ 6 chữ số.");
      return;
    }
    setBusy(true);
    try {
      if (status === "setup") {
        if (pin !== confirmPin) {
          setMessage("Hai mã PIN chưa trùng khớp.");
          return;
        }
        const nextVerifier = await createPinVerifier(pin);
        window.localStorage.setItem(pinStorageKey(uid), JSON.stringify(nextVerifier));
        setVerifier(nextVerifier);
        setPin("");
        setConfirmPin("");
        setStatus("unlocked");
      } else if (status === "locked" && verifier) {
        const valid = await verifyPin(pin, verifier);
        if (!valid) {
          setMessage("Mã PIN chưa đúng. Vui lòng thử lại.");
          setPin("");
          return;
        }
        setPin("");
        setStatus("unlocked");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thiết lập được khóa PIN.");
    } finally {
      setBusy(false);
    }
  }

  if (status === "checking") {
    return (
      <main className="flex min-h-[100svh] items-center justify-center px-4">
        <div className="panel px-6 py-5 text-center text-sm">Đang kiểm tra khóa bảo vệ…</div>
      </main>
    );
  }

  if (status !== "unlocked") {
    const isSetup = status === "setup";
    return (
      <main className="flex min-h-[100svh] items-center justify-center px-4 py-8">
        <section className="panel w-full max-w-sm p-6">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border border-amber-400/55 bg-gradient-to-br from-emerald-950 to-emerald-800 text-amber-200 shadow-lg">
            {status === "error" ? <ShieldCheck className="size-8" /> : isSetup ? <LockKeyhole className="size-8" /> : <Lock className="size-8" />}
          </div>
          <p className="mt-4 text-center text-[10px] font-bold uppercase tracking-[0.22em] text-amber-700">Q-89 · BẢO MẬT TÀI CHÍNH</p>
          <h1 className="mt-1 text-center text-xl font-bold tracking-tight text-emerald-950">
            {status === "error" ? "Khóa bảo vệ cần kiểm tra" : isSetup ? "Tạo mã PIN bảo vệ" : "Lãi kép quyền năng"}
          </h1>
          <p className="mt-2 text-center text-sm text-muted">
            {status === "error"
              ? "Không thể mở khóa an toàn."
              : isSetup
                ? "Tạo mã PIN gồm 6 chữ số. Bạn sẽ cần nhập mã này mỗi khi mở lại ứng dụng."
                : "Nhập mã PIN 6 chữ số để tiếp tục vào sổ tiết kiệm."}
          </p>
          {status === "error" ? (
            <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{message}</p>
          ) : (
            <>
              {status === "locked" && biometricAvailable ? (
                <div className="mt-5 rounded-2xl border border-amber-400/70 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 p-4 text-center text-white shadow-lg">
                  <div className="mx-auto grid size-12 place-items-center rounded-xl border border-amber-300/50 bg-white/10 text-amber-200">
                    {biometricLabel.includes("khuôn mặt") ? <ScanFace className="size-7" /> : <Fingerprint className="size-7" />}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-amber-100">Mở khóa sinh trắc học</p>
                  <p className="mt-1 text-xs leading-5 text-emerald-50/85">Chạm nút bên dưới để Android hiện hộp thoại quét {biometricLabel}. Thiết bị sẽ chọn cảm biến được phép dùng cho ứng dụng.</p>
                  <p className="mt-1 text-[10px] text-amber-100/75">Mức bảo mật sinh trắc học: {biometricStrength === "strong" ? "Cao" : biometricStrength === "weak" ? "Cơ bản" : biometricStrength === "none" ? "Không khả dụng" : "Đang kiểm tra"}</p>
                  <Button type="button" className="mt-3 h-12 w-full border border-amber-200/80 bg-gradient-to-r from-amber-200 to-yellow-400 font-bold text-emerald-950 shadow-md hover:from-amber-100 hover:to-amber-300" disabled={busy} onClick={() => void authenticateBiometric(!biometricEnabled)}>
                    {busy ? "Đang mở trình xác thực…" : <><Fingerprint className="size-5" /> Chạm để quét {biometricLabel}</>}
                  </Button>
                </div>
              ) : status === "locked" && Capacitor.isNativePlatform() ? (
                <p className="mt-4 rounded-xl border border-amber-300/70 bg-amber-50 p-3 text-xs leading-5 text-amber-950">Thiết bị chưa cung cấp sinh trắc học đủ điều kiện cho ứng dụng. Hãy kiểm tra mục Vân tay / Mở khóa khuôn mặt trong Cài đặt Android; PIN vẫn dùng được bình thường.</p>
              ) : null}
              <form className="mt-5 flex flex-col gap-3" onSubmit={(event) => void handleSubmit(event)}>
              <label className="text-sm font-medium">
                {isSetup ? "Mã PIN mới" : "Mã PIN"}
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={pin}
                  onChange={(event) => updatePin(event.target.value, setPin)}
                  placeholder="••••••"
                  className="mt-1 h-12 w-full rounded-xl border border-border bg-white px-4 text-center text-xl tracking-[0.5em]"
                  aria-label={isSetup ? "Mã PIN mới gồm 6 chữ số" : "Mã PIN gồm 6 chữ số"}
                />
              </label>
              {isSetup ? (
                <label className="text-sm font-medium">
                  Nhập lại mã PIN
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={confirmPin}
                    onChange={(event) => updatePin(event.target.value, setConfirmPin)}
                    placeholder="••••••"
                    className="mt-1 h-12 w-full rounded-xl border border-border bg-white px-4 text-center text-xl tracking-[0.5em]"
                    aria-label="Xác nhận mã PIN"
                  />
                </label>
              ) : null}
              {message ? <p role="alert" className="text-sm text-danger">{message}</p> : null}
              <Button type="submit" className="w-full" disabled={busy || pin.length !== 6 || (isSetup && confirmPin.length !== 6)}>
                {busy ? "Đang kiểm tra…" : isSetup ? "Lưu mã PIN và mở ứng dụng" : "Mở khóa"}
              </Button>
              {status === "locked" ? (
                <Button type="button" variant="ghost" className="w-full" disabled={busy} onClick={() => void recoverPin()}>
                  Quên PIN? Xác minh tài khoản Google
                </Button>
              ) : null}
              </form>
            </>
          )}
          <p className="mt-4 text-center text-xs text-muted">
            PIN chỉ khóa giao diện ứng dụng; dữ liệu sổ hiện vẫn lưu trong bộ nhớ trình duyệt và chưa được mã hóa tại chỗ. Hãy bật khóa màn hình điện thoại, sao lưu định kỳ và ghi nhớ mã PIN.
          </p>
        </section>
      </main>
    );
  }

  return (
    <>
      <div className="mx-auto flex max-w-6xl justify-end gap-2 px-4 pt-2 lg:px-6">
        {biometricAvailable ? (
          <Button size="sm" variant="secondary" onClick={() => {
            if (biometricEnabled) {
              window.localStorage.removeItem(biometricStorageKey(uid));
              setBiometricEnabled(false);
            } else {
              void authenticateBiometric(true);
            }
          }}>{biometricEnabled ? "Tắt sinh trắc học" : "Bật " + biometricLabel}</Button>
        ) : null}
        <Button size="sm" variant="secondary" onClick={() => setStatus("locked")}>
          <Lock className="size-4" /> Khóa ứng dụng
        </Button>
      </div>
      {children}
    </>
  );
}
