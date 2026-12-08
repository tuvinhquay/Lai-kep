import { useSavings } from "@/lib/savings-store";
import { mergeBankOptions, RATE_AS_OF, RATE_SOURCE_URL } from "@/lib/banks";
import { formatPercent } from "@/lib/money";

export function MarketTicker() {
  const saved = useSavings((state) => state.banks);
  const banks = mergeBankOptions(saved).filter((bank) => bank.rate6 > 0 || bank.rate12 > 0);
  const items = [...banks, ...banks];
  return (
    <section className="border-t border-emerald-900/10 bg-emerald-950 text-white" aria-label="Bảng lãi suất ngân hàng tham khảo">
      <div className="flex items-center gap-3 px-4 py-2">
        <span className="shrink-0 rounded-md bg-amber-400/15 px-2 py-1 text-[10px] font-bold tracking-wider text-amber-200">LÃI SUẤT</span>
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="bank-ticker-track flex w-max items-center gap-7 whitespace-nowrap">
            {items.map((bank, index) => (
              <span key={bank.id + "-" + index} className="inline-flex items-center gap-2 text-xs">
                <strong className="text-white">{bank.name}</strong>
                <span className="text-emerald-200">6T {formatPercent(bank.rate6).replace("/năm", "")}</span>
                <span className="font-semibold text-amber-300">12T {formatPercent(bank.rate12).replace("/năm", "")}</span>
              </span>
            ))}
          </div>
        </div>
        <a href={RATE_SOURCE_URL} target="_blank" rel="noreferrer" className="shrink-0 text-[10px] text-emerald-200 underline">Nguồn · {RATE_AS_OF.split("-").reverse().join("/")}</a>
      </div>
      <style>{`
        @keyframes bank-ticker-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .bank-ticker-track { animation: bank-ticker-scroll 90s linear infinite; }
        .bank-ticker-track:hover { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .bank-ticker-track { animation: none; } }
      `}</style>
    </section>
  );
}
