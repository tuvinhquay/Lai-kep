import { BookOpen, ChevronDown } from "lucide-react";

const sections = [
  {
    title: "1. Bắt đầu và đăng nhập",
    body: "Đăng nhập bằng Google ở màn hình đầu tiên. Mỗi tài khoản có một vùng dữ liệu riêng trên thiết bị. Đăng nhập trên máy khác không tự chuyển sổ sang máy đó; hãy dùng chức năng sao lưu để chuyển dữ liệu.",
  },
  {
    title: "2. Ghi một khoản tiền gửi",
    body: "Chọn “Ghi lần gửi”, nhập số tiền, ngày gửi, ngân hàng, lãi suất trên sổ và kỳ hạn. Bạn có thể sửa từng khoản sau khi lưu. Xóa khoản gửi sẽ loại khoản đó khỏi sổ; hãy xác nhận kỹ trước khi xóa.",
  },
  {
    title: "3. Mục tiêu gửi tiền mỗi tháng",
    body: "Trong thẻ nhắc ở đầu trang, bấm “Chỉnh mục tiêu”. Nhập số tiền muốn gửi, ví dụ 100.000 đồng, rồi lưu. Số đã gửi và số còn thiếu sẽ tự tính theo các khoản gửi trong tháng. Có thể bỏ mục tiêu nếu không muốn theo dõi.",
  },
  {
    title: "4. Lịch gửi định kỳ",
    body: "Tạo lịch theo ngày, tuần, tháng, quý hoặc năm. Đây chỉ là kế hoạch nhắc, ứng dụng không tự chuyển tiền. Khi đã gửi thật, bấm “Ghi đã gửi” để thêm khoản đó vào sổ. Bạn có thể sửa, tạm dừng, tiếp tục hoặc xóa lịch.",
  },
  {
    title: "5. Heo đất",
    body: "Ghi các khoản tiền nhỏ đã bỏ vào heo. Khi mang tiền gửi ngân hàng, dùng “Chốt heo đất” để chuyển số tiền đó thành khoản gửi trong sổ. Giao dịch chuyển được giữ liên kết để tránh cộng trùng; muốn điều chỉnh, hãy sửa khoản gửi liên quan thay vì xóa riêng dòng chuyển.",
  },
  {
    title: "6. Đáo hạn, tất toán và tái tục",
    body: "Khi khoản gửi đến hạn, nhập số tiền ngân hàng thực trả rồi chọn tất toán hoặc tái tục gốc / gốc và lãi. Con số app dự tính chỉ để tham khảo; hãy đối chiếu hợp đồng và chứng từ ngân hàng.",
  },
  {
    title: "7. Báo cáo và sao lưu",
    body: "Dùng Lịch sử & báo cáo để tìm khoản gửi, lọc ngày, xem tổng theo tháng / quý / năm và xuất CSV. Trong phần dữ liệu riêng tư, bạn có thể xuất JSON hoặc bản sao mã hóa có mật khẩu. Hãy cất tệp và mật khẩu ở nơi an toàn.",
  },
  {
    title: "8. Thông báo và quyền riêng tư",
    body: "Cho phép thông báo nếu muốn nhận nhắc trên thiết bị. Thông báo trình duyệt không bảo đảm chạy khi ứng dụng đã bị đóng hoàn toàn. Dữ liệu sổ hiện được lưu cục bộ trên thiết bị; Firebase chỉ xác thực Google, không tự đồng bộ sổ giữa các máy.",
  },
];

export function HelpGuide() {
  return (
    <section className="panel p-4">
      <div className="flex items-center gap-2">
        <BookOpen className="size-5 text-emerald-800" aria-hidden="true" />
        <div>
          <h2 className="text-base font-semibold">Hướng dẫn sử dụng</h2>
          <p className="mt-1 text-sm text-muted">Dành cho người mới — mở từng mục để xem cách dùng.</p>
        </div>
      </div>
      <div className="mt-3 divide-y divide-border">
        {sections.map((section, index) => (
          <details key={section.title} className="py-3" open={index === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-emerald-950">
              {section.title}
              <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
            </summary>
            <p className="mt-2 text-sm leading-6 text-slate-700">{section.body}</p>
          </details>
        ))}
        <details className="py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-emerald-950">
            9. Mô phỏng gửi tiền hằng ngày — hai cách hoạt động
            <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
          </summary>
          <div className="mt-3 space-y-3 text-sm leading-6 text-slate-700">
            <div>
              <p className="font-semibold text-emerald-950">Trước tiên, nhập ví dụ</p>
              <p>Chọn MSB (chỉ để ghi nhớ nơi dự định gửi), số tiền 10.000 đồng/ngày, lãi suất giả định 7%/năm, số ngày góp 365, kỳ hạn 12 tháng và ngày bắt đầu là 01/01/2027. Ứng dụng không tự lấy lãi suất MSB; bạn phải nhập mức đang được sản phẩm thực tế áp dụng.</p>
            </div>
            <div>
              <p className="font-semibold text-emerald-950">Cách 1 — Góp chung, cùng ngày kết thúc</p>
              <p>Bạn góp 10.000 đồng mỗi ngày từ 01/01/2027 đến 31/12/2027. Mỗi khoản có thời gian sinh lãi khác nhau, nhưng tất cả được tính đến cùng ngày kết thúc 01/01/2028. Theo giả định lãi đơn thực tế/365: gốc 3.650.000 đồng, lãi ước tính 128.100 đồng, tổng giá trị dự kiến 3.778.100 đồng. Đây là mô hình một kế hoạch chung; không có nghĩa ngân hàng chắc chắn cung cấp sản phẩm cho phép nạp 10.000 đồng mỗi ngày và gom vào một sổ.</p>
            </div>
            <div>
              <p className="font-semibold text-emerald-950">Cách 2 — Mỗi lần góp là một sổ riêng</p>
              <p>Mỗi ngày mở một khoản 10.000 đồng với kỳ hạn 12 tháng tính từ ngày gửi. Sổ ngày 01/01/2027 dự kiến đáo hạn 01/01/2028; sổ ngày 02/01/2027 đáo hạn 02/01/2028; các sổ sau cũng lần lượt đáo hạn theo ngày gửi. Tại mốc 01/01/2028, ví dụ chỉ sổ đầu tiên đã đến hạn: gốc 10.000 đồng và lãi ước tính 700 đồng. Các sổ còn lại vẫn đang trong kỳ hạn; phần lãi của chúng chỉ là tạm tính, chưa phải tiền đến hạn nhận.</p>
            </div>
            <div>
              <p className="font-semibold text-emerald-950">Vì sao tổng giá trị ước tính có thể gần bằng nhau nhưng tiền nhận ngay lại khác?</p>
              <p>Cả hai cách đều có thể hiển thị tổng gốc 3.650.000 đồng và lãi tích lũy ước tính 128.100 đồng tại cùng mốc xem, theo cùng giả định toán học. Nhưng cách 1 gom ngày kết thúc, còn cách 2 chỉ trả từng sổ khi đến ngày đáo hạn. Ở cách 2, tại mốc đầu tiên chỉ 10.700 đồng đến hạn; phần còn lại vẫn nằm trong các sổ chưa đáo hạn.</p>
            </div>
            <div>
              <p className="font-semibold text-emerald-950">Cách sử dụng công cụ</p>
              <p>Chạm “Góp chung” hoặc “Sổ riêng”, nhập các thông số rồi đọc bảng kết quả. Ở chế độ sổ riêng, chú ý số sổ đã đáo hạn, gốc + lãi đã đến hạn, số sổ còn kỳ hạn và lãi tạm tính. Đổi số ngày góp hoặc kỳ hạn để thử các kịch bản khác.</p>
            </div>
            <div className="rounded-lg border border-amber-700/25 bg-amber-50/80 p-3 text-amber-950">
              <p className="font-semibold">Lưu ý quan trọng</p>
              <p>Đây là mô hình ước tính lãi đơn theo số ngày thực tế/365, chưa mô phỏng lãi nhập gốc, phí, thuế, điều kiện số tiền tối thiểu, ngày làm việc, tất toán trước hạn hoặc quy tắc riêng của từng sản phẩm. Kỳ hạn tháng được tính theo lịch; nếu tháng không có ngày tương ứng thì dùng ngày cuối tháng. Số thực nhận phải căn cứ hợp đồng, biểu lãi và xác nhận của ngân hàng/nhà cung cấp.</p>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}
