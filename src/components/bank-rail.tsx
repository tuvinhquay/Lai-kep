import { useState } from "react";
import { RATE_AS_OF, RATE_SOURCE, MORE_BANKS, findReferenceBank, withCurrentBankRates } from "@/lib/banks";
import { formatPercent, parsePercent } from "@/lib/money";
import { useSavings } from "@/lib/savings-store";
import { Button } from "@/components/ui/button";

function RateField({ label, value, onCommit }: { label: string; value: number; onCommit: (next: number) => void }) {
  const [text, setText] = useState(String(value).replace(".", ","));
  const [error, setError] = useState("");
  return <label className="block"><span className="text-sm text-muted">{label}</span><span className="mt-1 flex items-center gap-2"><input inputMode="decimal" value={text} onChange={(event) => { setText(event.target.value); setError(""); }} onBlur={() => { const parsed = parsePercent(text); if (parsed === null) { setError("Từ 0 đến 30"); setText(String(value).replace(".", ",")); return; } onCommit(parsed); setText(String(parsed).replace(".", ",")); }} className="h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm tabular-nums" aria-label={label} /><span className="text-sm text-muted">%</span></span>{error ? <span className="mt-1 block text-sm text-danger">{error}</span> : null}</label>;
}

export function BankRail() {
  const banks = useSavings((state) => state.banks);
  const setBankRates = useSavings((state) => state.setBankRates);
  const resetBanks = useSavings((state) => state.resetBanks);
  const [openId, setOpenId] = useState<string | null>(null);
  const currentBanks = banks.map(withCurrentBankRates);
  const allBanks = [...currentBanks, ...MORE_BANKS.filter((item) => !currentBanks.some((bank) => bank.id === item.id))];
  return <div className="flex flex-col gap-3">
    <div><h2 className="text-base font-semibold">{allBanks.length} ngân hàng trong danh sách</h2><p className="mt-1 text-sm text-muted">Lãi suất online kỳ 6 và 12 tháng, tham khảo ngày {RATE_AS_OF.split("-").reverse().join("/")}. Bấm một ngân hàng để xem/sửa mức lãi.</p></div>
    <ol className="flex flex-col gap-2">{allBanks.map((bank, index) => {
      const original = findReferenceBank(bank.id);
      const edited = original !== undefined && (original.rate6 !== bank.rate6 || original.rate12 !== bank.rate12);
      const open = openId === bank.id;
      return <li key={bank.id} className="rounded-2xl border border-border bg-surface">
        <button type="button" className="flex w-full items-start gap-3 rounded-2xl p-3 text-left hover:bg-sunken" onClick={() => setOpenId(open ? null : bank.id)} aria-expanded={open}>
          <span className="mt-0.5 w-6 text-sm font-medium tabular-nums text-muted">{index + 1}</span>
          <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><span className="font-medium">{bank.name}</span><span className="text-sm font-medium tabular-nums text-positive">{bank.rate12 > 0 ? formatPercent(bank.rate12) : "Chưa có số liệu"}</span></span><span className="mt-0.5 block text-sm text-muted">6 tháng {bank.rate6 > 0 ? formatPercent(bank.rate6).replace("/năm", "") : "chưa có số liệu"}{edited ? " · đã sửa" : ""}</span></span>
        </button>
        {open ? <div className="grid gap-3 border-t border-border px-3 pt-3 pb-3"><p className="text-sm text-muted">{bank.fullName}</p><p className="text-sm">{bank.note}</p><div className="grid grid-cols-2 gap-3"><RateField key={bank.id + "-12-" + bank.rate12} label="Kỳ 12 tháng" value={bank.rate12} onCommit={(rate12) => setBankRates(bank.id, { rate12 })} /><RateField key={bank.id + "-6-" + bank.rate6} label="Kỳ 6 tháng" value={bank.rate6} onCommit={(rate6) => setBankRates(bank.id, { rate6 })} /></div><p className="text-sm text-muted">Sửa ở đây chỉ đổi gợi ý khi tạo sổ mới. Sổ đã ghi giữ nguyên lãi đã thỏa thuận.</p></div> : null}
      </li>;
    })}</ol>
    <Button variant="secondary" onClick={resetBanks}>Khôi phục 7 ngân hàng mặc định</Button>
    <p className="text-sm text-muted">{RATE_SOURCE}</p>
  </div>;
}
