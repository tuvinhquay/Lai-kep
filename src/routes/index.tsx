import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/dashboard";
import { LoginScreen } from "@/components/login-screen";
import { PinLockGate } from "@/components/pin-lock-gate";
import { useFirebaseAuth } from "@/components/firebase-auth-provider";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const { user, pending } = useFirebaseAuth();

  if (pending) {
    return (
      <main className="flex min-h-[100svh] items-center justify-center px-4">
        <div className="panel rounded-2xl px-6 py-5 text-center">
          <p className="text-sm font-semibold text-emerald-950">Đang kiểm tra tài khoản…</p>
          <p className="mt-1 text-xs text-slate-700">Vui lòng chờ trong giây lát.</p>
        </div>
      </main>
    );
  }

  return user ? (
    <PinLockGate key={user.uid} uid={user.uid}>
      <Dashboard />
    </PinLockGate>
  ) : <LoginScreen />;
}
