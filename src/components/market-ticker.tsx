import { useSavings } from "@/lib/savings-store";
import { mergeBankOptions, RATE_AS_OF, RATE_SOURCE_URL } from "@/lib/banks";
import { formatPercent } from "@/lib/money";

export function MarketTicker() {
  const saved = useSavings((state) => state.banks);
  const banks = mergeBankOptions(saved).filter((bank) => bank.rate6 > 0 || bank.rate12 > 0);
  const items = [...banks, ...banks];
  return (
    <section className="app-market-ticker border-t border-amber-300/20 bg-emerald-950 text-white" aria-label="Bảng lãi suất ngân hàng tham khảo">
      <div className="app-market-ticker__inner mx-auto max-w-6xl px-4 lg:px-6">
        <div className="flex items-center justify-between gap-3 pt-1.5">
          <span className="shrink-0 rounded-md border border-amber-300/30 bg-amber-400/10 px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] text-amber-200">LÃI SUẤT THAM KHẢO</span>
          <a href={RATE_SOURCE_URL} target="_blank" rel="noreferrer" className="shrink-0 text-[10px] text-emerald-200/90 underline">Nguồn · {RATE_AS_OF.split("-").reverse().join("/")}</a>
        </div>
        <div className="min-w-0 overflow-hidden py-2">
          <div className="bank-ticker-track flex w-max items-center gap-8 whitespace-nowrap">
            {items.map((bank, index) => (
              <span key={bank.id + "-" + index} className="inline-flex items-center gap-2 text-xs">
                <strong className="text-white">{bank.name}</strong>
                <span className="text-emerald-200">6T {formatPercent(bank.rate6).replace("/năm", "")}</span>
                <span className="font-semibold text-amber-300">12T {formatPercent(bank.rate12).replace("/năm", "")}</span>
              </span>
            ))}
          </div>
        </div>
        </div>
      </div>
      <style>{`
        @keyframes bank-ticker-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .bank-ticker-track { animation: bank-ticker-scroll 72s linear infinite; }
        .bank-ticker-track:hover { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .bank-ticker-track { animation: none; } }
      `}</style>
    </section>
  );
}
