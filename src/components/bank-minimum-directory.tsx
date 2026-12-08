import { useMemo, useState } from "react";
import { Landmark, Search, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";

type BankMinimum = {
  id: string; name: string; product: string; minimum: number;
  sourceLabel: string; sourceUrl: string; checked: string; note: string;
};
const BANKS: BankMinimum[] = [
  { id: "techcombank", name: "Techcombank", product: "Tiền gửi linh hoạt", minimum: 100000, sourceLabel: "Techcombank", sourceUrl: "https://techcombank.com/thong-tin/blog/mo-so-tiet-kiem-can-bao-nhieu-tien", checked: "02/11/2026", note: "Từ 100.000đ với giải pháp linh hoạt; sổ thông thường có thể cần 1.000.000đ." },
  { id: "bidv", name: "BIDV", product: "Tiền gửi tiết kiệm VND", minimum: 100000, sourceLabel: "Techcombank – bảng tổng hợp", sourceUrl: "https://techcombank.com/thong-tin/blog/mo-so-tiet-kiem-can-bao-nhieu-tien", checked: "02/11/2026", note: "Mức tham khảo 100.000đ; xác nhận sản phẩm và kênh gửi trên BIDV." },
  { id: "agribank", name: "Agribank", product: "Tiết kiệm gửi góp", minimum: 100000, sourceLabel: "Agribank – trang sản phẩm", sourceUrl: "https://www.agribank.com.vn/vn/hoi-dap/faq-ca-nhan", checked: "08/12/2026", note: "Sản phẩm gửi góp từ 100.000đ; sản phẩm khác có thể có điều kiện riêng." },
  { id: "vietinbank", name: "VietinBank", product: "Tiền gửi tiết kiệm VND", minimum: 100000, sourceLabel: "Techcombank – bảng tổng hợp", sourceUrl: "https://techcombank.com/thong-tin/blog/mo-so-tiet-kiem-can-bao-nhieu-tien", checked: "02/11/2026", note: "Mức tham khảo 100.000đ; kiểm tra lại trên sản phẩm VietinBank chọn." },
  { id: "tpbank", name: "TPBank", product: "Tiết kiệm Gửi góp trên App", minimum: 100000, sourceLabel: "TPBank – Hỏi đáp", sourceUrl: "https://tpb.vn/wps/portal/vni/faqs/ngan-hang-ca-nhan", checked: "08/12/2026", note: "Lần đầu từ 100.000đ, các lần tiếp theo từ 50.000đ; LiveBank và tiết kiệm điện tử có mức khác." },
  { id: "mb", name: "MB", product: "Tiền gửi linh hoạt", minimum: 200000, sourceLabel: "MB – Blog chính thức", sourceUrl: "https://www.mbbank.com.vn/tin-tuc/blog/mo-so-tiet-kiem-can-bao-nhieu-tien", checked: "08/12/2026", note: "Sản phẩm linh hoạt từ 200.000đ; sản phẩm Tiền gửi số tích lũy có thể từ 50.000đ." },
  { id: "saigonbank", name: "Saigonbank", product: "Tiền gửi tiết kiệm có kỳ hạn", minimum: 200000, sourceLabel: "Saigonbank – sản phẩm", sourceUrl: "https://www.saigonbank.com.vn/vi/khach-hang/khach-hang-ca-nhan/huy-dong-von/tien-gui-tiet-kiem-1", checked: "08/12/2026", note: "Tối thiểu 200.000đ mỗi lần gửi theo trang sản phẩm." },
  { id: "vikki", name: "Vikki Bank", product: "Tiết kiệm Chắp cánh cho con yêu", minimum: 200000, sourceLabel: "Vikki Bank", sourceUrl: "https://vikkibank.vn/mo-so-tiet-kiem-can-bao-nhieu-tien-nen-gui-bao-nhieu/", checked: "08/12/2026", note: "Sản phẩm này từ 200.000đ; Tiết kiệm Online thông thường từ 1.000.000đ." },
  { id: "vpbank", name: "VPBank", product: "Tiết kiệm cá nhân – mức tham khảo", minimum: 100000, sourceLabel: "MB – bảng tổng hợp", sourceUrl: "https://www.mbbank.com.vn/tin-tuc/blog/mo-so-tiet-kiem-can-bao-nhieu-tien", checked: "08/12/2026", note: "Khoảng tham khảo 100.000–1.000.000đ tùy sản phẩm; xác nhận mức áp dụng trên VPBank." },
  { id: "ocb", name: "OCB", product: "Tiết kiệm thông thường / tích lũy", minimum: 100000, sourceLabel: "OCB – trang sản phẩm", sourceUrl: "https://www.ocb.com.vn/vi/ca-nhan/tiet-kiem/tiet-kiem-thong-thuong", checked: "08/12/2026", note: "Trang sản phẩm nêu mức tối thiểu 100.000đ; gửi góp online có sản phẩm tích lũy từ 100.000đ." },
  { id: "vib", name: "VIB", product: "Tiền gửi tiết kiệm – mức tham khảo", minimum: 100000, sourceLabel: "Người Đồng Hành – dữ liệu VIB", sourceUrl: "https://ndh.vn/gui-tiet-kiem/vib/", checked: "23/10/2026", note: "Nguồn tổng hợp ghi mức từ 100.000đ; một số sản phẩm VIB khác yêu cầu từ 1.000.000đ trở lên." },
  { id: "vietcombank", name: "Vietcombank", product: "Tiền gửi tiết kiệm thông thường", minimum: 1000000, sourceLabel: "MB – bảng tổng hợp", sourceUrl: "https://www.mbbank.com.vn/tin-tuc/blog/mo-so-tiet-kiem-can-bao-nhieu-tien", checked: "08/12/2026", note: "Mức tham khảo thường từ 1.000.000đ; không phù hợp bộ lọc 100.000–300.000đ." },
];
const formatMoney = (value: number) => new Intl.NumberFormat("vi-VN").format(value) + "đ";

export function BankMinimumDirectory() {
  const [expanded, setExpanded] = useState(false);
  const [budget, setBudget] = useState("300000");
  const [query, setQuery] = useState("");
  const max = Number(budget);
  const filtered = useMemo(() => BANKS.filter((bank) =>
    bank.name.toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi")) &&
    Number.isFinite(max) && max >= bank.minimum
  ), [max, query]);
  return (
    <section className="panel overflow-hidden p-3 sm:p-4">
      <button type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} className="flex w-full items-center justify-between gap-3 text-left">
        <span className="flex min-w-0 items-center gap-2"><Landmark className="size-5 shrink-0 text-emerald-800" /><span className="min-w-0"><strong className="block text-sm">Danh mục ngân hàng theo mức gửi tối thiểu</strong><small className="text-muted">{BANKS.length} ngân hàng/sản phẩm có thông tin mức gửi tham khảo · chạm để {expanded ? "thu gọn" : "mở rộng"}</small></span></span>
        {expanded ? <ChevronUp className="size-5 shrink-0" /> : <ChevronDown className="size-5 shrink-0" />}
      </button>
      {expanded ? <>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="text-sm font-medium">Ngân sách gửi
            <select value={budget} onChange={(event) => setBudget(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-white px-3"><option value="100000">100.000đ</option><option value="200000">200.000đ</option><option value="300000">300.000đ</option><option value="1000000">1.000.000đ</option></select>
          </label>
          <label className="text-sm font-medium">Tìm ngân hàng
            <span className="mt-1 flex h-10 items-center gap-2 rounded-lg border border-border bg-white px-3"><Search className="size-4 text-muted" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên ngân hàng" className="min-w-0 flex-1 bg-transparent outline-none" /></span>
          </label>
        </div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {filtered.map((bank) => <li key={bank.id} className="rounded-xl border border-border bg-white/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{bank.name}</strong><span className="text-xs font-semibold text-emerald-800">Từ {formatMoney(bank.minimum)}</span></div>
            <p className="mt-1 text-xs font-medium">{bank.product}</p><p className="mt-1 text-xs text-muted">{bank.note}</p>
            <p className="mt-2 text-[10px] text-muted">Nguồn: {bank.sourceLabel} · {bank.checked}</p>
            <a className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-800 underline" href={bank.sourceUrl} target="_blank" rel="noreferrer">Điều kiện gửi <ExternalLink className="size-3" /></a>
          </li>)}
          {!filtered.length ? <li className="rounded-xl bg-sunken p-3 text-sm text-muted sm:col-span-2">Chưa có sản phẩm phù hợp ở mức tiền đã chọn trong danh sách được xác minh.</li> : null}
        </ul>
        <p className="mt-3 text-[11px] text-muted">Mức tối thiểu là theo từng sản phẩm, không phải quy định chung của toàn ngân hàng. Kiểm tra lại trong ứng dụng/ngân hàng trước khi chuyển tiền.</p>
      </> : null}
    </section>
  );
}
