import { useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFirebaseAuth } from "@/components/firebase-auth-provider";

export function LoginScreen() {
  const { signIn, authError } = useFirebaseAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function handleGoogleSignIn() {
    setBusy(true);
    setMessage("");
    try {
      await signIn();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể kết nối tài khoản Google. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-[100svh] items-center justify-center px-4 py-10">
      <section className="panel w-full max-w-md rounded-3xl p-6 sm:p-8">
        <div className="flex size-16 items-center justify-center overflow-hidden rounded-2xl border border-emerald-900/15 bg-white/80 p-1 shadow-sm">
          <img src="/icons/app-icon.png.png" alt="Biểu tượng quản lý tài chính cá nhân" className="size-full rounded-xl object-contain" />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-900/75">
          Ứng dụng tài chính cá nhân
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-emerald-950">
          Quản lý tài chính cá nhân
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-700">
          Đăng nhập bằng tài khoản Google để mở không gian tiết kiệm riêng của bạn.
          Mỗi tài khoản có vùng dữ liệu độc lập trên thiết bị.
        </p>

        <Button className="mt-7 h-12 w-full justify-center gap-3 text-sm font-semibold" onClick={() => void handleGoogleSignIn()} disabled={busy}>
          <span className="flex size-6 items-center justify-center rounded-full bg-white text-base font-bold text-blue-600">G</span>
          {busy ? "Đang kết nối Google…" : "Tiếp tục với Google"}
          {!busy ? <ArrowRight className="size-4" /> : null}
        </Button>

        {message || authError ? (
          <p role="alert" className="mt-4 break-words rounded-xl border border-red-700/20 bg-red-50/90 p-3 text-sm font-medium text-red-900">
            {message || authError}
          </p>
        ) : null}

        <div className="mt-6 flex items-start gap-3 border-t border-emerald-950/15 pt-5">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-emerald-800" aria-hidden="true" />
          <p className="text-xs leading-5 text-slate-700">
            Google chỉ xác thực danh tính. Dữ liệu tài chính được lưu trên thiết bị;
            đăng nhập không tự động đồng bộ dữ liệu sang máy khác.
          </p>
        </div>
      </section>
    </main>
  );
}
