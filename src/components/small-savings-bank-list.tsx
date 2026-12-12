import { ExternalLink } from "lucide-react";
import { formatVnd } from "@/lib/money";
import { SMALL_SAVINGS_PRODUCTS, SMALL_SAVINGS_PRODUCTS_AS_OF, type SmallSavingsProductType } from "@/lib/small-savings-products";

const TYPE_LABELS: Record<SmallSavingsProductType, string> = {
  "online-term": "Tiết kiệm online",
  "flexible-deposit": "Tiền gửi linh hoạt",
  contribution: "Gửi góp / tích lũy",
};

export function SmallSavingsBankList() {
  return (
    <section className="panel p-4 sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Ngân hàng có sản phẩm gửi từ 100.000–300.000đ</h2>
          <p className="mt-1 text-sm text-muted">
            Danh sách sản phẩm có mức gửi ban đầu thấp được công bố trên website/ngân hàng.
          </p>
        </div>
        <span className="shrink-0 rounded-lg bg-bg px-3 py-1 text-xs text-muted">Kiểm tra {SMALL_SAVINGS_PRODUCTS_AS_OF}</span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {SMALL_SAVINGS_PRODUCTS.map((product) => (
          <article key={product.id} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold">{product.bankName}</h3>
                <p className="mt-1 text-sm text-muted">{product.productName}</p>
              </div>
              <span className="shrink-0 rounded-md bg-bg px-2 py-1 text-[11px] text-muted">{TYPE_LABELS[product.type]}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              <div>
                <p className="text-xs text-muted">Gửi lần đầu tối thiểu</p>
                <p className="text-lg font-bold tabular-nums">{formatVnd(product.minimumInitialVnd)}</p>
              </div>
              {product.minimumSubsequentVnd !== undefined ? (
                <div>
                  <p className="text-xs text-muted">Lần gửi tiếp theo</p>
                  <p className="text-lg font-bold tabular-nums">{formatVnd(product.minimumSubsequentVnd)}</p>
                </div>
              ) : null}
            </div>
            <p className="mt-3 text-xs leading-5 text-muted">{product.note}</p>
            <a className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-emerald-800 underline underline-offset-2" href={product.sourceUrl} target="_blank" rel="noreferrer">
              {product.sourceLabel} <ExternalLink className="size-3.5" />
            </a>
          </article>
        ))}
      </div>

      <p className="mt-4 rounded-lg border border-amber-300/70 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
        Lưu ý: mức tối thiểu chỉ áp dụng cho đúng sản phẩm được nêu, không đại diện cho mọi loại sổ của ngân hàng. Một số sản phẩm là gửi góp/tích lũy, không phải sổ kỳ hạn độc lập. Điều kiện có thể thay đổi; hãy kiểm tra lại trong ứng dụng ngân hàng trước khi gửi tiền. Lãi suất không được suy ra từ danh sách này.
      </p>
    </section>
  );
}
