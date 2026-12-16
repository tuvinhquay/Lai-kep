import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { AppBackground } from "@/components/app-background";
import { Dashboard } from "@/components/dashboard";
import { FirebaseAuthProvider, useFirebaseAuth } from "@/components/firebase-auth-provider";
import { LoginScreen } from "@/components/login-screen";
import { PinLockGate } from "@/components/pin-lock-gate";
import "./styles.css";

function OfflineFirstApp() {
  const { user, pending } = useFirebaseAuth();
  let screen: ReactNode;

  if (pending) {
    screen = (
      <main className="flex min-h-[100svh] items-center justify-center px-4">
        <section className="panel w-full max-w-sm p-6 text-center">
          <p className="font-semibold">Lãi kép</p>
          <p className="mt-2 text-sm text-muted">Đang mở dữ liệu đã lưu trên thiết bị…</p>
        </section>
      </main>
    );
  } else if (!user) {
    screen = <LoginScreen />;
  } else {
    screen = (
      <PinLockGate key={user.uid} uid={user.uid}>
        <Dashboard />
      </PinLockGate>
    );
  }

  return (
    <div className="app-shell min-h-screen">
      <AppBackground />
      <div className="app-content min-h-screen">{screen}</div>
    </div>
  );
}

const mount = document.getElementById("root");
if (!mount) throw new Error("Không tìm thấy vùng hiển thị ứng dụng.");

createRoot(mount).render(
  <StrictMode>
    <FirebaseAuthProvider>
      <OfflineFirstApp />
    </FirebaseAuthProvider>
  </StrictMode>,
);
