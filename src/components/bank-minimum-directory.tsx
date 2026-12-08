import { useMemo, useState } from "react";
import { Landmark, Search, ExternalLink } from "lucide-react";

type BankMinimum = {
  id: string;
  name: string;
  product: string;
  minimum: number;
  sourceLabel: string;
  sourceUrl: string;
  checked: string;
  note: string;
};

const BANKS: BankMinimum[] = [
  { id: "techcombank", name: "Techcombank", product: "Giải pháp tiền gửi linh hoạt", minimum: 100000, sourceLabel: "Techcombank", sourceUrl: "https://techcombank.com/thong-tin/blog/mo-so-tiet-kiem-can-bao-nhieu-tien", checked: "02/11/2026", note: "Tối thiểu từ 100.000đ với sản phẩm linh hoạt; sổ thông thường có thể yêu cầu 1.000.000đ." },
  { id: "bidv", name: "BIDV", product: "Tiền gửi tiết kiệm VND", minimum: 100000, sourceLabel: "Techcombank – bảng tổng hợp", sourceUrl: "https://techcombank.com/thong-tin/blog/mo-so-tiet-kiem-can-bao-nhieu-tien", checked: "02/11/2026", note: "Mức tham khảo 100.000đ; kiểm tra lại sản phẩm và kênh giao dịch trên BIDV trước khi mở." },
  { id: "agribank", name: "Agribank", product: "Thẻ tiết kiệm VND", minimum: 100000, sourceLabel: "Agribank – Hỏi đáp", sourceUrl: "https://www.agribank.com.vn/vn/hoi-dap/faq-ca-nhan", checked: "08/12/2026", note: "Mức tối thiểu mỗi lần gửi không thấp hơn 100.000đ; sản phẩm cụ thể có thể có điều kiện riêng." },
  { id: "vietinbank", name: "VietinBank", product: "Tiền gửi tiết kiệm VND", minimum: 100000, sourceLabel: "Techcombank – bảng tổng hợp", sourceUrl: "https://techcombank.com/thong-tin/blog/mo-so-tiet-kiem-can-bao-nhieu-tien", checked: "02/11/2026", note: "Mức tham khảo 100.000đ; xác nhận lại với sản phẩm VietinBank bạn chọn." },
  { id: "tpbank", name: "TPBank", product: "Tiết kiệm gửi góp / Future Savings", minimum: 100000, sourceLabel: "TPBank – Hỏi đáp", sourceUrl: "https://tpb.vn/wps/portal/vni/faqs/ngan-hang-ca-nhan", checked: "08/12/2026", note: "Gửi lần đầu tối thiểu 100.000đ; lần tiếp theo có sản phẩm chỉ yêu cầu từ 50.000đ." },
  { id: "mb", name: "MB", product: "Tiền gửi linh hoạt", minimum: 200000, sourceLabel: "MB – Blog chính thức", sourceUrl: "https://www.mbbank.com.vn/tin-tuc/blog/mo-so-tiet-kiem-can-bao-nhieu-tien", checked: "25/08/2026", note: "Sản phẩm linh hoạt tối thiểu 200.000đ và số tiền là bội số 100.000đ; sản phẩm tích lũy khác có thể thấp hơn." },
];

const formatMoney = (value: number) => new Intl.NumberFormat("vi-VN").format(value) + "đ";

export function BankMinimumDirectory() {
  const [budget, setBudget] = useState("300000");
  const [query, setQuery] = useState("");
  const max = Number(budget);
  const filtered = useMemo(() => BANKS.filter((bank) =>
    bank.name.toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi")) &&
    Number.isFinite(max) && max >= bank.minimum
  ), [max, query]);

  return (
    <section className="panel p-4">
      <div className="flex items-center gap-2">
        <Landmark className="size-5 text-emerald-800" />
        <div><h2 className="text-base font-semibold">Ngân hàng mở sổ từ 100.000–300.000đ</h2><p className="text-sm text-muted">Danh sách theo sản phẩm và mức gửi tối thiểu đã có nguồn tham khảo.</p></div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="text-sm font-medium">Số tiền bạn đang có
          <select value={budget} onChange={(event) => setBudget(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-white px-3">
            <option value="100000">100.000đ</option><option value="200000">200.000đ</option><option value="300000">300.000đ</option>
          </select>
        </label>
        <label className="text-sm font-medium">Tìm ngân hàng
          <span className="mt-1 flex h-10 items-center gap-2 rounded-lg border border-border bg-white px-3"><Search className="size-4 text-muted" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên ngân hàng" className="min-w-0 flex-1 bg-transparent outline-none" /></span>
        </label>
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {filtered.map((bank) => <li key={bank.id} className="rounded-xl border border-border bg-white/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><strong>{bank.name}</strong><span className="text-sm font-semibold text-emerald-800">Từ {formatMoney(bank.minimum)}</span></div>
          <p className="mt-1 text-sm">{bank.product}</p><p className="mt-1 text-xs text-muted">{bank.note}</p>
          <p className="mt-2 text-xs text-muted">Nguồn: {bank.sourceLabel} · kiểm tra {bank.checked}</p>
          <a className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-emerald-800 underline" href={bank.sourceUrl} target="_blank" rel="noreferrer">Xem điều kiện <ExternalLink className="size-3" /></a>
        </li>)}
        {!filtered.length ? <li className="rounded-xl bg-sunken p-3 text-sm text-muted">Chưa có ngân hàng phù hợp trong danh sách đã xác minh ở mức tiền này. Không nên suy đoán mức tối thiểu.</li> : null}
      </ul>
      <p className="mt-3 text-xs text-muted">Lưu ý: mức tối thiểu phụ thuộc sản phẩm, kỳ hạn, kênh online/tại quầy và chính sách từng thời điểm. Danh sách không phải cam kết mở sổ; kiểm tra trong ứng dụng ngân hàng trước khi chuyển tiền.</p>
    </section>
  );
}
