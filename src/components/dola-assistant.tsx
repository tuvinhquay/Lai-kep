import { useEffect, useMemo, useRef, useState } from "react";
import { Send, LoaderCircle, Sparkles, ShieldCheck } from "lucide-react";
import { firebaseAuth } from "@/lib/firebase";
import { useSavings, verifySavingsGoalPersisted, type DolaChatLine } from "@/lib/savings-store";
import { summarize, valueDeposit } from "@/lib/interest";
import { estimatePassiveIncome } from "@/lib/savings-goals";
import { depositStatus, maturityDateFor } from "@/lib/deposit-contract";
import { summarizePiggy } from "@/lib/piggy-bank";
import { simulateDailyInterest } from "@/lib/market-tools";
import { nextScheduleOccurrence } from "@/lib/contribution-schedules";
import { formatDay, formatVnd } from "@/lib/money";
import { walletBalance } from "@/lib/wallet-ledger";
import { Button } from "@/components/ui/button";
import { DolaMark } from "@/components/dola-mark";

type ChatLine = DolaChatLine;
type GoalChange = { kind: "monthly" | "piggy"; amount: number; previous: number };

function parseVndTarget(value: string): number | null {
  const compact = value.trim().toLowerCase().replace(/\s+/g, "");
  const suffix = compact.match(/(triệu|tr|nghìn|ngàn|k)$/)?.[0] ?? "";
  const raw = suffix ? compact.slice(0, -suffix.length) : compact;
  const numeric = suffix ? Number(raw.replace(",", ".")) : Number(raw.replace(/[.,]/g, ""));
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  const multiplier = suffix === "triệu" || suffix === "tr" ? 1_000_000 : suffix ? 1_000 : 1;
  const amount = Math.round(numeric * multiplier);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

function detectGoalChange(message: string, monthly: number, piggy: number): GoalChange | null {
  if (!/(mục tiêu|đặt mục tiêu|đổi mục tiêu|thay đổi mục tiêu)/i.test(message)) return null;
  const match = message.match(/(?:xuống còn|thành|là|còn|=)\s*([\d][\d.,]*\s*(?:triệu|tr|nghìn|ngàn|k)?)/i);
  if (!match) return null;
  const amount = parseVndTarget(match[1]);
  if (amount === null) return null;
  const kind = /(heo đất|heo dat|mục tiêu heo)/i.test(message) ? "piggy" : "monthly";
  return { kind, amount, previous: kind === "piggy" ? piggy : monthly };
}

function cleanDolaText(value: string) {
  return value
    .replace(/\*\*(.*?)\*\*/gs, "$1")
    .replace(/^#{1,3}\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "• ");
}



const WORKER_URL = "https://lai-kep-dola-api.tuvinhquay.workers.dev";
const API_URL = (import.meta.env.VITE_DOLA_API_URL as string | undefined)?.trim().replace(/\/$/, "") || (typeof window !== "undefined" && window.location.protocol === "capacitor:" ? WORKER_URL : typeof window !== "undefined" ? window.location.origin : WORKER_URL);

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
  const passiveIncome = estimatePassiveIncome(state.deposits ?? [], now);
  const piggy = summarizePiggy(state.piggyEntries ?? []);
  const wallet = walletBalance(state.walletEntries ?? [], state.walletOpeningBalance ?? 0);
  const schedules = (state.schedules ?? []).filter((item) => item.active).map((item) => ({
    amount: item.amount,
    frequency: item.frequency,
    nextDueDate: nextScheduleOccurrence(item, now),
    completedOccurrences: item.completedDates?.length ?? 0,
  }));
  const settlements = state.settlements ?? [];
  const dailySettings = state.dailyInterest ?? { initialBalance: 0, annualRate: 0, startDate: asOf, transactions: [], holidays: [] };
  const dailySimulation = simulateDailyInterest(dailySettings, asOf);
  const actualAssets = Math.round(recorded.total + piggy.balance + wallet);

  return {
    currency: "VND",
    asOf,
    dataSource: "local-device-account-scope",
    assetTotals: {
      totalEstimatedVnd: actualAssets,
      piggyBankBalanceVnd: Math.round(piggy.balance),
      immediatelyAvailableVnd: Math.round(piggy.balance + wallet),
      personalWalletBalanceVnd: Math.round(wallet),
      savingsHeldInTermDepositsVnd: Math.round(recorded.total),
      savingsPrincipalVnd: Math.round(recorded.deposited),
      savingsEstimatedInterestVnd: Math.round(recorded.interest),
      savingsEstimatedTotalVnd: Math.round(recorded.total),
      scheduledDepositsExcludedVnd: Math.round(recorded.scheduled),
    },
    savingsMilestones: (state.savingsGoals ?? []).map((goal) => ({
      name: goal.name,
      targetAmountVnd: goal.targetAmount,
      targetDate: goal.targetDate,
      currentSavingsVnd: Math.round(recorded.total),
      remainingVnd: Math.max(0, Math.round(goal.targetAmount - recorded.total)),
      progressPercent: goal.targetAmount > 0 ? Math.min(100, recorded.total / goal.targetAmount * 100) : 0,
    })),
    passiveIncomeEstimate: {
      dailyVnd: Math.round(passiveIncome.daily),
      nextMonthVnd: Math.round(passiveIncome.monthly),
      nextYearVnd: Math.round(passiveIncome.yearly),
      note: "Ước tính lãi phát sinh từ sổ thực tế theo lãi suất và kỳ hạn đã lưu; không phải tiền ngân hàng trả định kỳ.",
    },
    goals: {
      monthlySavingsTargetVnd: state.settings?.monthlyTarget ?? 0,
      piggyBankTargetVnd: state.piggyGoal ?? 0,
      reminderDay: state.settings?.reminderDay ?? null,
    },
    deposits,
    personalWalletHistory: (state.walletEntries ?? []).slice(0, 60).map((entry) => ({
      date: entry.date,
      type: entry.kind,
      amountVnd: entry.amount,
    })),
    personalWalletOpeningBalanceVnd: state.walletOpeningBalance ?? 0,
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
      "Ví cá nhân và Heo đất là số dư ghi chép nội bộ; chuyển tiền nội bộ không phải chi tiêu tiêu dùng.",
      "Lịch gửi chưa thực hiện không được cộng vào tài sản.",
      "Lãi là số ước tính theo công thức ứng dụng, không phải số ngân hàng xác nhận.",
      "Dữ liệu mô phỏng lãi kép theo ngày và giá thị trường không được tính là tài sản thực tế.",
    ],
  };
}

export function DolaAssistant() {
  const user = firebaseAuth.currentUser;
  const deposits = useSavings((state) => state.deposits);
  const lines = useSavings((state) => state.dolaConversation);
  const setLines = useSavings((state) => state.setDolaConversation);
  const piggyEntries = useSavings((state) => state.piggyEntries);
  const walletEntries = useSavings((state) => state.walletEntries ?? []);
  const walletOpeningBalance = useSavings((state) => state.walletOpeningBalance ?? 0);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pendingGoal, setPendingGoal] = useState<GoalChange | null>(null);
  const latestMessageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Restore the conversation at its newest message whenever the assistant opens
    // or the conversation grows; users should not have to scroll through old history.
    latestMessageRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [lines.length, busy, pendingGoal, error]);
  const visibleLines: ChatLine[] = lines.length ? lines : [{ role: "assistant", text: "Chào bạn! Mình là Đôla. Bạn muốn hỏi gì về tiền tiết kiệm hoặc kế hoạch tích lũy?" }];

  const localSummary = useMemo(() => {
    const total = summarize(deposits, new Date());
    const piggy = summarizePiggy(piggyEntries);
    const wallet = walletBalance(walletEntries, walletOpeningBalance);
    return { total: total.total + piggy.balance + wallet, piggy: piggy.balance, wallet, interest: total.interest };
  }, [deposits, piggyEntries, walletEntries, walletOpeningBalance]);

  async function sendMessage() {
    const message = draft.trim();
    if (!message || busy) return;
    setDraft("");
    setError("");
    const currentLines = useSavings.getState().dolaConversation;
    setLines([...currentLines, { role: "user", text: message }]);
    if (!user) {
      setError("Bạn cần đăng nhập Google để Đôla được phép thay đổi dữ liệu của tài khoản.");
      return;
    }
    const currentState = useSavings.getState();
    const goalChange = detectGoalChange(message, currentState.settings.monthlyTarget, currentState.piggyGoal);
    if (goalChange) {
      setPendingGoal(goalChange);
      setLines([...currentLines, { role: "user", text: message }, { role: "assistant", text: `Mình hiểu bạn muốn đổi mục tiêu ${goalChange.kind === "piggy" ? "heo đất" : "tiết kiệm hàng tháng"} từ ${formatVnd(goalChange.previous)} thành ${formatVnd(goalChange.amount)}. Mình chưa thay đổi dữ liệu. Bạn xác nhận để mình cập nhật nhé.` }]);
      return;
    }
    if (!API_URL) {
      setError("Chưa cấu hình địa chỉ Cloudflare Worker. Hãy hoàn tất triển khai máy chủ trước khi kết nối Gemini.");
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
          history: visibleLines.slice(-6).map((line) => ({ role: line.role, text: line.text.slice(-2000) })),
          financialSnapshot: buildFinancialSnapshot(),
        }),
      });
      const payload = await response.json() as { answer?: string; error?: string };
      if (!response.ok || !payload.answer) {
        const messages: Record<string, string> = {
          ai_not_configured: "Máy chủ đã sẵn sàng nhưng chưa được thêm Gemini API Key.",
          unauthorized: "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.",
          ai_rate_limited: "Đôla đang nhận quá nhiều yêu cầu. Bạn thử lại sau ít phút nhé.",
          ai_provider_unavailable: "Gemini tạm thời chưa phản hồi. Dữ liệu tài chính của bạn vẫn an toàn.",
        };
        throw new Error(messages[payload.error ?? ""] ?? "Chưa thể kết nối Đôla. Vui lòng thử lại.");
      }
      setLines([...useSavings.getState().dolaConversation, { role: "assistant", text: payload.answer! }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Đã xảy ra lỗi kết nối.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmGoalChange() {
    if (!pendingGoal) return;
    const action = pendingGoal;
    try {
      if (action.kind === "piggy") useSavings.getState().setPiggyGoal(action.amount);
      else useSavings.getState().patchSettings({ monthlyTarget: action.amount });
      const verified = useSavings.getState();
      const actual = action.kind === "piggy" ? verified.piggyGoal : verified.settings.monthlyTarget;
      if (actual !== action.amount || !(await verifySavingsGoalPersisted(action.kind, action.amount))) throw new Error("Chưa xác minh được mục tiêu đã lưu xuống bộ nhớ thiết bị. Vui lòng kiểm tra dung lượng hoặc quyền lưu trữ.");
      setLines([...verified.dolaConversation, { role: "assistant", text: `Đã cập nhật và kiểm tra lại thành công. Mục tiêu ${action.kind === "piggy" ? "heo đất" : "tiết kiệm hàng tháng"} hiện là ${formatVnd(actual)}.` }]);
      setPendingGoal(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể lưu mục tiêu.");
    }
  }

  return (
    <section className="panel overflow-hidden">
      <div className="border-b border-border bg-emerald-950 p-4 text-white sm:p-5">
        <div className="flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-100 to-amber-400 text-emerald-950 shadow-sm">
            <DolaMark />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold">Đôla – Trợ lý tài chính</h2>
            <p className="text-xs text-emerald-100/80">Phân tích tài sản · Lập kế hoạch linh hoạt</p>
          </div>
          <Sparkles className="size-5 text-amber-300" />
        </div>
      </div>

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

      <div className="space-y-3 p-3 sm:p-4" aria-live="polite">
        {visibleLines.map((line, index) => (
          <div key={index} className={line.role === "assistant" ? "flex justify-start" : "flex justify-end"}>
            <div className={line.role === "assistant"
              ? "dola-message-assistant max-w-[92%] rounded-2xl rounded-tl-sm px-4 py-3 text-sm leading-6"
              : "dola-message-user max-w-[92%] rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-6 text-white"}>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider opacity-70">{line.role === "assistant" ? "Đôla" : "Bạn"}</p>
              <p className="whitespace-pre-wrap break-words">{line.role === "assistant" ? cleanDolaText(line.text) : line.text}</p>
            </div>
          </div>
        ))}
        {pendingGoal ? <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"><p className="font-semibold">Xác nhận thay đổi mục tiêu</p><p className="mt-1">Từ {formatVnd(pendingGoal.previous)} → {formatVnd(pendingGoal.amount)}</p><div className="mt-3 flex gap-2"><Button size="sm" onClick={() => void confirmGoalChange()}>Xác nhận và lưu</Button><Button size="sm" variant="secondary" onClick={() => setPendingGoal(null)}>Hủy</Button></div></div> : null}
        {busy ? <div className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" /> Đôla đang phân tích dữ liệu…</div> : null}
        {error ? <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{error}</p> : null}
        <div ref={latestMessageRef} aria-hidden="true" className="h-px w-full" />
      </div>

      <div className="border-t border-border p-3 sm:p-4">
        <label htmlFor="dola-message" className="sr-only">Tin nhắn cho Đôla</label>
        <div className="flex items-end gap-2">
          <textarea
            id="dola-message"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }}
            placeholder="Nhập câu hỏi cho Đôla…"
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
          Đôla chỉ cập nhật mục tiêu sau khi bạn xác nhận; ứng dụng đọc lại dữ liệu để kiểm chứng. Các thao tác tài chính khác vẫn cần thực hiện trong từng công cụ chuyên dụng.
        </p>
      </div>
    </section>
  );
}
