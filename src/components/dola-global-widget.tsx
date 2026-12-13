import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Bot, X } from "lucide-react";
import { DolaAssistant } from "@/components/dola-assistant";

export function DolaGlobalWidget() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  return createPortal(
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
    </>,
    document.body,
  );
}
