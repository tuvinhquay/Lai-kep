import { useEffect, useMemo, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Bot, Send, LoaderCircle, Sparkles, ShieldCheck } from "lucide-react";
import { firebaseAuth } from "@/lib/firebase";
import { useSavings } from "@/lib/savings-store";
import { summarize, valueDeposit } from "@/lib/interest";
import { depositStatus, maturityDateFor } from "@/lib/deposit-contract";
import { summarizePiggy } from "@/lib/piggy-bank";
import { simulateDailyInterest } from "@/lib/market-tools";
import { nextScheduleOccurrence } from "@/lib/contribution-schedules";
import { formatDay, formatVnd } from "@/lib/money";
import { Button } from "@/components/ui/button";

type DolaAction = { type: "piggy_add"; amountVnd: number; date: string; status: "pending" | "recorded" };
type ChatLine = { role: "user" | "assistant"; text: string; action?: DolaAction };
const WELCOME_LINE: ChatLine = { role: "assistant", text: "Chào bạn, mình là Đôla. Mình có thể phân tích tài sản, lập kế hoạch tích lũy linh hoạt và tính số tiền gợi ý theo ngày, tuần hoặc tháng. Mọi con số sẽ ghi rõ dữ liệu thực tế hay dự báo." };

function explicitlyRequestsPiggyRecord(message: string, amountVnd: number): boolean {
  const normalized = message.toLocaleLowerCase("vi-VN");
  const mentionsPiggy = /heo\s*đất|heo/.test(normalized);
  const negated = /(?:không|đừng|chưa)\s+(?:cần\s+)?(?:ghi|bỏ|thêm|nạp)/.test(normalized);
  const requestsRecord = /ghi(?:\s+nhận|\s+lại)?|bỏ(?:\s+\d[\d.,]*)?\s+vào|thêm(?:\s+\d[\d.,]*)?\s+vào|nạp(?:\s+\d[\d.,]*)?\s+vào/.test(normalized);
  if (!mentionsPiggy || !requestsRecord || negated) return false;
  const amounts = [...message.matchAll(/\d[\d.,]*/g)]
    .map((match) => Number((match[0] ?? "").replace(/\D/g, "")))
    .filter((value) => Number.isSafeInteger(value));
  return amounts.includes(amountVnd);
}

const CONFIGURED_API_URL = (import.meta.env.VITE_DOLA_API_URL as string | undefined)?.replace(/\/$/, "") || "";
const API_URL = CONFIGURED_API_URL || (!import.meta.env.DEV && !Capacitor.isNativePlatform() && typeof window !== "undefined" ? window.location.origin : "");

function buildFinancialSnapshot() {
  const state = useSavings.getState();
  const now = new Date();
  const asOf = formatDay(now);
  const deposits = (state.deposits ?? []).slice(0, 100).map((deposit) => {
    const valued = valueDeposit(deposit, now);
    return {
      amount: deposit.amount,
      date: deposit.date,
      bank: deposit.bankName,
      annualRatePercent: deposit.annualRate,
      termMonths: deposit.termMonths ?? null,
      estimatedBalance: Math.round(valued.balance),
      estimatedInterest: Math.round(valued.interest),
      status: depositStatus(deposit, now),
      maturityDate: maturityDateFor(deposit),
    };
  });
  const recorded = summarize(state.deposits ?? [], now);
  const piggy = summarizePiggy(state.piggyEntries ?? []);
  const schedules = (state.schedules ?? []).filter((item) => item.active).map((item) => ({
    amount: item.amount,
    frequency: item.frequency,
    nextDueDate: nextScheduleOccurrence(item, now),
    completedOccurrences: item.completedDates?.length ?? 0,
  }));
  const settlements = state.settlements ?? [];
  const dailySettings = state.dailyInterest ?? { initialBalance: 0, annualRate: 0, startDate: asOf, transactions: [], holidays: [] };
  const dailySimulation = simulateDailyInterest(dailySettings, asOf);
  const actualAssets = Math.round(recorded.total + piggy.balance);

  return {
    currency: "VND",
    asOf,
    dataSource: "local-device-account-scope",
    assetTotals: {
      totalEstimatedVnd: actualAssets,
      piggyBankBalanceVnd: Math.round(piggy.balance),
      immediatelyAvailableVnd: Math.round(piggy.balance),
      savingsHeldInTermDepositsVnd: Math.round(recorded.total),
      savingsPrincipalVnd: Math.round(recorded.deposited),
      savingsEstimatedInterestVnd: Math.round(recorded.interest),
      savingsEstimatedTotalVnd: Math.round(recorded.total),
      scheduledDepositsExcludedVnd: Math.round(recorded.scheduled),
    },
    goals: {
      monthlySavingsTargetVnd: state.settings?.monthlyTarget ?? 0,
      piggyBankTargetVnd: state.piggyGoal ?? 0,
      reminderDay: state.settings?.reminderDay ?? null,
    },
    deposits,
    piggyBankHistory: (state.piggyEntries ?? []).slice(0, 50).map((entry) => ({
      date: entry.date,
      type: entry.kind,
      amountVnd: entry.amount,
      // User notes are not sent to the external model.
    })),
    contributionSchedules: schedules,
    settlementHistory: settlements.slice(0, 30).map((record) => ({
      bank: record.bankName,
      originalDate: record.originalDate,
      maturityDate: record.maturityDate,
      settledAt: record.settledAt,
      principalVnd: record.principal,
      estimatedInterestVnd: record.estimatedInterest,
      actualPayoutVnd: record.actualPayout,
      action: record.action,
    })),
    dailyCompoundSimulation: {
      label: "Mô phỏng riêng, không phải tài sản thực tế",
      initialBalanceVnd: state.dailyInterest?.initialBalance ?? 0,
      annualRatePercent: state.dailyInterest?.annualRate ?? 0,
      simulatedBalanceVnd: Math.round(dailySimulation.balance),
      simulatedInterestVnd: Math.round(dailySimulation.totalInterest),
      transactions: (dailySettings.transactions ?? []).slice(0, 50).map((item) => ({
        date: item.date,
        type: item.kind,
        amountVnd: item.amount,
        // User notes are not sent to the external model.
      })),
    },
    dataLimitations: [
      "Tài sản chỉ phản ánh dữ liệu đã lưu trên thiết bị và tài khoản hiện tại.",
      "Lịch gửi chưa thực hiện không được cộng vào tài sản.",
      "Lãi là số ước tính theo công thức ứng dụng, không phải số ngân hàng xác nhận.",
      "Dữ liệu mô phỏng lãi kép theo ngày và giá thị trường không được tính là tài sản thực tế.",
    ],
  };
}

function readScopedStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try { const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
}
function writeScopedStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage unavailable. */ }
}

export function DolaAssistant() {
  const user = firebaseAuth.currentUser;
  const storageScope = user?.uid ?? "guest";
  const chatStorageKey = "lai-kep-dola-chat:" + storageScope;
  const memoryStorageKey = "lai-kep-dola-memory:" + storageScope;
  const deposits = useSavings((state) => state.deposits);
  const piggyEntries = useSavings((state) => state.piggyEntries);
  const autoWriteLimit = useSavings((state) => state.settings.dolaAutoWriteLimitVnd ?? 0);
  const addPiggyEntry = useSavings((state) => state.addPiggyEntry);
  const [draft, setDraft] = useState("");
  const [memoryDraft, setMemoryDraft] = useState("");
  const [showMemory, setShowMemory] = useState(false);
  const [memory, setMemory] = useState<string[]>(() => readScopedStorage(memoryStorageKey, []));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lines, setLines] = useState<ChatLine[]>(() => readScopedStorage(chatStorageKey, [WELCOME_LINE]));
  const [loadedScope, setLoadedScope] = useState(storageScope);

  useEffect(() => {
    setLoadedScope(storageScope);
    setLines(readScopedStorage(chatStorageKey, [WELCOME_LINE]));
    setMemory(readScopedStorage(memoryStorageKey, []));
  }, [storageScope, chatStorageKey, memoryStorageKey]);
  useEffect(() => {
    if (loadedScope !== storageScope) return;
    // Never persist pending write proposals: a crash after a write but before the chat status update
    // must not leave a stale confirmation button that could record the same contribution twice.
    const safeLines = lines.slice(-40).map((line) =>
      line.action?.status === "recorded" ? line : { role: line.role, text: line.text },
    );
    writeScopedStorage(chatStorageKey, safeLines);
  }, [loadedScope, storageScope, chatStorageKey, lines]);
  useEffect(() => {
    if (loadedScope === storageScope) writeScopedStorage(memoryStorageKey, memory.slice(-30));
  }, [loadedScope, storageScope, memoryStorageKey, memory]);

  function addMemoryItem(value: string) {
    const item = value.trim().slice(0, 500);
    if (!item) return;
    setMemory((current) => {
      const next = [...current.filter((entry) => entry !== item), item].slice(-30);
      while (JSON.stringify(next).length > 6_000) next.shift();
      return next;
    });
  }

  function saveMemoryItem() {
    addMemoryItem(memoryDraft);
    setMemoryDraft("");
  }

  const localSummary = useMemo(() => {
    const total = summarize(deposits, new Date());
    const piggy = summarizePiggy(piggyEntries);
    return { total: total.total + piggy.balance, piggy: piggy.balance, interest: total.interest };
  }, [deposits, piggyEntries]);

  async function sendMessage() {
    const message = draft.trim();
    if (!message || busy) return;
    setDraft("");
    setError("");
    setLines((current) => [...current, { role: "user", text: message }]);
    if (!API_URL) {
      setError("Đôla đã lưu tin nhắn trên thiết bị, nhưng Gemini chưa được kết nối: bản chạy thử chưa có địa chỉ Cloudflare Worker. Khi Worker được triển khai, ứng dụng sẽ kết nối mà không cần nhúng API Key vào APK.");
      return;
    }
    if (!user) {
      setError("Bạn cần đăng nhập Google để sử dụng Đôla.");
      return;
    }

    setBusy(true);
    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_URL}/api/dola/chat`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({
          message,
          history: lines.slice(-6).map((line) => ({ role: line.role, text: line.text.slice(-2000) })),
          memory: memory.slice(-30),
          financialSnapshot: buildFinancialSnapshot(),
        }),
      });
      const rawResponse = await response.text();
      let payload: {
        answer?: string;
        error?: string;
        action?: { type?: string; amountVnd?: number; date?: string } | null;
      };
      try {
        payload = JSON.parse(rawResponse) as typeof payload;
      } catch {
        throw new Error(response.status === 404
          ? "Không tìm thấy API Đôla tại địa chỉ đã cấu hình. Hãy kiểm tra Cloudflare Worker."
          : "Máy chủ trả về dữ liệu không hợp lệ hoặc chưa khởi chạy API Đôla. Tin nhắn vẫn được lưu trên thiết bị.");
      }
      if (!response.ok || !payload.answer) {
        const messages: Record<string, string> = {
          ai_not_configured: "Máy chủ đã sẵn sàng nhưng chưa được thêm Gemini API Key.",
          unauthorized: "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.",
          ai_rate_limited: "Đôla đang nhận quá nhiều yêu cầu. Bạn thử lại sau ít phút nhé.",
          ai_provider_unavailable: "Gemini tạm thời chưa phản hồi. Dữ liệu tài chính của bạn vẫn an toàn.",
        };
        throw new Error(messages[payload.error ?? ""] ?? "Chưa thể kết nối Đôla. Vui lòng thử lại.");
      }
      const proposed = payload.action;
      const validAction = proposed?.type === "piggy_add"
        && Number.isSafeInteger(proposed.amountVnd)
        && (proposed.amountVnd ?? 0) > 0
        && (proposed.amountVnd ?? 0) <= 1_000_000_000
        && typeof proposed.date === "string"
        && /^\d{4}-\d{2}-\d{2}$/.test(proposed.date)
        && proposed.date <= formatDay(new Date());
      if (validAction && proposed) {
        const action: DolaAction = {
          type: "piggy_add",
          amountVnd: proposed.amountVnd!,
          date: proposed.date!,
          status: "pending",
        };
        if (autoWriteLimit > 0 && action.amountVnd <= autoWriteLimit && action.date === formatDay(new Date()) && explicitlyRequestsPiggyRecord(message, action.amountVnd)) {
          addPiggyEntry({ kind: "add", amount: action.amountVnd, date: action.date, note: "Đôla ghi theo yêu cầu của bạn" });
          action.status = "recorded";
        }
        setLines((current) => [...current, { role: "assistant", text: payload.answer!, action }]);
      } else {
        setLines((current) => [...current, { role: "assistant", text: payload.answer! }]);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Đã xảy ra lỗi kết nối.");
    } finally {
      setBusy(false);
    }
  }

  function confirmAction(index: number) {
    const line = lines[index];
    const action = line?.action;
    if (!action || action.status !== "pending") return;
    addPiggyEntry({
      kind: "add",
      amount: action.amountVnd,
      date: action.date,
      note: "Đôla ghi theo yêu cầu của bạn",
    });
    setLines((current) => current.map((item, itemIndex) =>
      itemIndex === index && item.action?.status === "pending"
        ? { ...item, action: { ...item.action, status: "recorded" } }
        : item,
    ));
  }

  return (
    <section className="panel overflow-hidden">
      <div className="border-b border-border bg-emerald-950 p-4 text-white sm:p-5">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl border border-amber-300/60 bg-gradient-to-br from-amber-100 to-amber-400 text-emerald-950">
            <Bot className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold">Đôla – Trợ lý tài chính</h2>
            <p className="text-xs text-emerald-100/80">Phân tích tài sản · Lập kế hoạch linh hoạt</p>
          </div>
          <Sparkles className="size-5 text-amber-300" />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-b border-border bg-emerald-50/90 px-3 py-2">
        <p className="text-xs font-semibold text-emerald-950">Bộ nhớ riêng trên thiết bị · {memory.length} ghi chú</p>
        <Button size="sm" variant="secondary" onClick={() => setShowMemory((value) => !value)}>{showMemory ? "Ẩn bộ nhớ" : "Quản lý bộ nhớ"}</Button>
      </div>
      {showMemory ? (
        <div className="space-y-2 border-b border-border bg-white/95 p-3">
          <p className="text-xs leading-5 text-muted">Lưu mục tiêu, công việc, kế hoạch và điều quan trọng để Đôla tham khảo trong những lần trò chuyện sau. Bộ nhớ này nằm trên thiết bị và tách riêng theo tài khoản.</p>
          <div className="flex gap-2">
            <input value={memoryDraft} onChange={(event) => setMemoryDraft(event.target.value)} maxLength={500} placeholder="Ví dụ: Mục tiêu tích lũy 100 triệu trước năm 2030" className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm" />
            <Button size="sm" disabled={!memoryDraft.trim()} onClick={saveMemoryItem}>Lưu</Button>
          </div>
          {memory.length ? <ul className="space-y-2">{memory.map((item, index) => (
            <li key={index} className="flex items-start gap-2 rounded-lg border border-emerald-900/10 bg-emerald-50/70 p-2 text-sm text-emerald-950">
              <span className="min-w-0 flex-1">{item}</span>
              <button type="button" className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-red-700" onClick={() => setMemory((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Xóa</button>
            </li>
          ))}</ul> : <p className="text-xs text-muted">Chưa có ghi chú bộ nhớ.</p>}
        </div>
      ) : null}
      <div className="grid gap-3 border-b border-border bg-bg p-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-muted">Tổng tài sản ước tính</p>
          <p className="mt-1 text-base font-bold tabular-nums">{formatVnd(localSummary.total)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-muted">Heo đất</p>
          <p className="mt-1 text-base font-bold tabular-nums">{formatVnd(localSummary.piggy)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-muted">Lãi sổ tạm tính</p>
          <p className="mt-1 text-base font-bold tabular-nums">{formatVnd(localSummary.interest)}</p>
        </div>
      </div>

      <div className="dola-chat-history space-y-3 p-3 sm:p-4" aria-live="polite">
        {lines.map((line, index) => (
          <div key={index} className={line.role === "assistant" ? "flex justify-start" : "flex justify-end"}>
            <div className={line.role === "assistant"
              ? "max-w-[92%] rounded-2xl rounded-tl-sm bg-muted/70 px-4 py-3 text-sm leading-6"
              : "max-w-[92%] rounded-2xl rounded-tr-sm bg-emerald-800 px-4 py-3 text-sm leading-6 text-white"}>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider opacity-70">{line.role === "assistant" ? "Đôla" : "Bạn"}</p>
              <p className="whitespace-pre-wrap">{line.text}</p>
              <button type="button" className="mt-2 text-[10px] font-semibold text-emerald-800 underline underline-offset-2" onClick={() => {
                addMemoryItem(line.text);
              }}>Lưu nội dung này vào bộ nhớ công việc</button>
              {line.action ? (
                <div className="mt-3 rounded-xl border border-emerald-700/20 bg-bg p-3">
                  <p className="text-xs font-semibold text-emerald-900">Ghi Heo đất · {formatVnd(line.action.amountVnd)}</p>
                  <p className="mt-1 text-xs text-muted">Ngày ghi: {line.action.date}</p>
                  {line.action.status === "pending" ? (
                    <Button size="sm" className="mt-2" onClick={() => confirmAction(index)}>Xác nhận ghi khoản này</Button>
                  ) : (
                    <p className="mt-2 text-xs font-semibold text-emerald-800">Đã ghi vào Heo đất trên thiết bị này.</p>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        ))}
        {busy ? <div className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" /> Đôla đang phân tích dữ liệu…</div> : null}
        {error ? <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{error}</p> : null}
      </div>

      <div className="border-t border-border p-3 sm:p-4">
        <label htmlFor="dola-message" className="sr-only">Tin nhắn cho Đôla</label>
        <div className="flex items-end gap-2">
          <textarea
            id="dola-message"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }}
            placeholder="Ví dụ: Hãy lập kế hoạch để mình tích lũy 100 triệu trong 3 năm…"
            rows={2}
            maxLength={4000}
            className="min-h-12 flex-1 resize-y rounded-xl border border-border bg-bg px-3 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
          />
          <Button onClick={() => void sendMessage()} disabled={busy || !draft.trim()} className="h-12 shrink-0 px-4">
            <Send className="size-4" /><span className="hidden sm:inline">Gửi</span>
          </Button>
        </div>
        <p className="mt-2 flex items-start gap-2 text-[11px] leading-5 text-muted">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
          Đôla chỉ được ghi khoản bỏ Heo đất theo yêu cầu rõ ràng. Mức tự ghi tối đa hiện đặt là {formatVnd(autoWriteLimit)}/lần; khoản vượt giới hạn cần bạn xác nhận. Đôla không được sửa/xóa sổ, tạo tiền gửi ngân hàng hay chuyển tiền.
        </p>
      </div>
    </section>
  );
}
