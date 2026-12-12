import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { Bot, X } from "lucide-react";
import { DolaAssistant } from "@/components/dola-assistant";
import { firebaseAuth } from "@/lib/firebase";

export function DolaGlobalWidget() {
  const [signedIn, setSignedIn] = useState(Boolean(firebaseAuth.currentUser));
  const [open, setOpen] = useState(false);
  useEffect(() => onAuthStateChanged(firebaseAuth, (user) => {
    setSignedIn(Boolean(user));
    if (!user) setOpen(false);
  }), []);
  if (!signedIn) return null;
  return (
    <>
      {open ? (
        <div className="dola-global-widget__panel" role="dialog" aria-label="Trợ lý Đôla">
          <div className="flex items-center justify-between border-b border-emerald-900/15 bg-emerald-950 px-3 py-2 text-white">
            <span className="flex items-center gap-2 text-sm font-bold"><Bot className="size-4 text-amber-300" /> Đôla luôn sẵn sàng</span>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-amber-100 hover:bg-white/10" aria-label="Đóng Đôla"><X className="size-4" /></button>
          </div>
          <DolaAssistant />
        </div>
      ) : null}
      <button type="button" className="dola-global-widget__trigger" onClick={() => setOpen((value) => !value)} aria-label={open ? "Đóng trợ lý Đôla" : "Mở trợ lý Đôla"} title="Trợ lý Đôla">
        {open ? <X className="size-6" /> : <Bot className="size-7" />}
      </button>
    </>
  );
}
