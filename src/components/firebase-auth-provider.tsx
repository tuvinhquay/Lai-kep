import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { firebaseAuth } from "@/lib/firebase";
import { setSavingsAccountScope } from "@/lib/savings-store";

type FirebaseAuthContextValue = {
  user: User | null;
  pending: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [pending, setPending] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(
      firebaseAuth,
      async (nextUser) => {
        if (active) setPending(true);
        try {
          // Switch the local data namespace before exposing the signed-in screen.
          await setSavingsAccountScope(nextUser?.uid ?? null);
          if (active) {
            setUser(nextUser);
            setAuthError(null);
          }
        } catch (error) {
          if (active) {
            setUser(null);
            setAuthError(error instanceof Error ? error.message : "Không thể mở vùng dữ liệu tài khoản.");
          }
        } finally {
          if (active) setPending(false);
        }
      },
      (error) => {
        if (!active) return;
        setUser(null);
        setAuthError(error.message || "Không kiểm tra được trạng thái đăng nhập.");
        setPending(false);
      },
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await signInWithPopup(firebaseAuth, provider);
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(firebaseAuth);
  }, []);

  const value = useMemo(
    () => ({ user, pending, authError, signIn, signOut }),
    [user, pending, authError, signIn, signOut],
  );

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>;
}

export function useFirebaseAuth() {
  const context = useContext(FirebaseAuthContext);
  if (!context) {
    throw new Error("useFirebaseAuth phải được dùng bên trong FirebaseAuthProvider.");
  }
  return context;
}
