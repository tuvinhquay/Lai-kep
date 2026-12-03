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
            9. Tính lãi riêng cho từng lần gửi
            <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
          </summary>
          <div className="mt-3 space-y-3 text-sm leading-6 text-slate-700">
            <div>
              <p className="font-semibold text-emerald-950">Mỗi lần gửi là một khoản riêng</p>
              <p>Khi gửi tiền lần nào, bạn ghi lần đó thành một khoản riêng trong sổ. Mỗi khoản có số tiền gốc, ngày gửi, lãi suất, kỳ hạn và ngày đáo hạn riêng. Không cộng nhiều lần gửi thành một sổ chung và không lấy ngày gửi đầu tiên làm ngày bắt đầu tính lãi cho các lần gửi sau.</p>
            </div>
            <div>
              <p className="font-semibold text-emerald-950">Ví dụ: gửi 10.000 đồng, lãi suất 7%/năm, kỳ hạn 12 tháng</p>
              <p>Giả sử bạn gửi 10.000 đồng ngày 01/01/2027. Ứng dụng tính lãi riêng trên đúng 10.000 đồng này và xác định ngày đáo hạn là 01/01/2028. Khi ngày mai bạn gửi thêm 10.000 đồng, hãy tạo một khoản gửi mới ngày 02/01/2027; khoản mới có kỳ hạn và ngày đáo hạn riêng là 02/01/2028.</p>
            </div>
            <div>
              <p className="font-semibold text-emerald-950">Xem lãi và tiền nhận của từng khoản</p>
              <p>Trong công cụ mô phỏng, nhập số tiền của một lần gửi, lãi suất, kỳ hạn và ngày gửi. Kết quả hiển thị tiền gốc, lãi ước tính riêng và tổng tiền dự kiến khi đáo hạn. Muốn tính lần gửi khác, thay thông tin hoặc đặt lại ví dụ rồi tính lại. Muốn lưu khoản đã gửi thật, dùng chức năng “Ghi lần gửi” trên ứng dụng.</p>
            </div>
            <div className="rounded-lg border border-amber-700/25 bg-amber-50/80 p-3 text-amber-950">
              <p className="font-semibold">Lưu ý về công thức</p>
              <p>Ứng dụng dùng cùng công thức tính lãi với sổ tiền gửi: lãi nhập gốc theo từng tháng đủ kỳ, ngày lẻ (nếu có) tính theo số ngày thực tế/365. Đây là kết quả ước tính; số thực nhận phụ thuộc biểu lãi, hợp đồng, cách trả lãi, phí, thuế và điều kiện của ngân hàng hoặc nhà cung cấp. Công cụ không tự chuyển tiền và không xác nhận mức gửi tối thiểu của bất kỳ sản phẩm nào.</p>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}
