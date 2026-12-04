import { BookOpen, ChevronDown } from "lucide-react";

const sections = [
  {
    title: "1. Bắt đầu và đăng nhập",
    body: "Đăng nhập bằng tài khoản Google ở màn hình đầu tiên. Mỗi tài khoản có một sổ riêng trên thiết bị đang dùng. Nếu đổi sang điện thoại khác, sổ không tự chuyển theo; bạn cần sao lưu ở máy cũ rồi mở bản sao lưu trên máy mới.",
  },
  {
    title: "2. Ghi một lần gửi tiền",
    body: "Chọn “Ghi lần gửi”, rồi điền số tiền đã gửi, ngày gửi, ngân hàng, mức lãi trên sổ và thời gian gửi. Mỗi lần mang tiền đi gửi, hãy ghi thành một dòng riêng. Bạn có thể sửa lại nếu nhập nhầm; trước khi xóa, hãy kiểm tra kỹ khoản tiền đó.",
  },
  {
    title: "3. Đặt mục tiêu gửi mỗi tháng",
    body: "Ở phần nhắc đầu trang, chọn “Chỉnh mục tiêu”. Ví dụ bạn muốn mỗi tháng để dành 1.000.000 đồng thì nhập 1.000.000 rồi lưu. Ứng dụng sẽ giúp bạn theo dõi tháng này đã gửi được bao nhiêu và còn thiếu bao nhiêu.",
  },
  {
    title: "4. Lên lịch nhắc gửi tiền",
    body: "Bạn có thể tạo lịch nhắc theo ngày, tuần, tháng, quý hoặc năm. Đây chỉ là lời nhắc, ứng dụng không tự rút tiền hay chuyển tiền. Sau khi đã gửi tiền thật, hãy bấm “Ghi đã gửi” để thêm khoản đó vào sổ.",
  },
  {
    title: "5. Heo đất",
    body: "Ghi lại những khoản tiền nhỏ bạn bỏ vào heo. Khi lấy tiền trong heo mang đi gửi ngân hàng, chọn “Chốt heo đất” để chuyển số tiền đó thành một lần gửi trong sổ. Ứng dụng giữ liên kết giữa hai dòng để không tính cùng một khoản tiền hai lần.",
  },
  {
    title: "6. Khi sổ đến ngày nhận tiền",
    body: "Ngày đáo hạn là ngày ngân hàng hẹn trả tiền gốc và lãi. Khi đến ngày này, hãy xem số tiền ngân hàng thực trả trên ứng dụng ngân hàng hoặc giấy xác nhận. Nếu lấy cả tiền về thì chọn tất toán; nếu gửi tiếp thì chọn tái tục. Số tiền ứng dụng dự tính chỉ để tham khảo.",
  },
  {
    title: "7. Xem báo cáo và giữ bản sao",
    body: "Phần báo cáo giúp bạn tìm lại các lần gửi, xem tiền theo tháng, quý hoặc năm và tải bảng thống kê. Bạn cũng có thể tạo bản sao dữ liệu để phòng khi đổi hoặc mất điện thoại. Hãy cất tệp sao lưu và mật khẩu ở nơi an toàn.",
  },
  {
    title: "8. Thông báo và dữ liệu riêng tư",
    body: "Bạn có thể cho phép ứng dụng gửi lời nhắc trên điện thoại. Tuy nhiên, thông báo có thể không chạy nếu bạn đóng hẳn ứng dụng. Sổ được lưu trên thiết bị đang dùng; đăng nhập Google trên máy khác không tự đồng bộ các khoản tiền.",
  },
];

export function HelpGuide() {
  return (
    <section className="panel p-4">
      <div className="flex items-center gap-2">
        <BookOpen className="size-5 text-emerald-800" aria-hidden="true" />
        <div>
          <h2 className="text-base font-semibold">Hướng dẫn sử dụng</h2>
          <p className="mt-1 text-sm text-muted">Giải thích bằng lời dễ hiểu, dành cho người mới bắt đầu.</p>
        </div>
      </div>
      <div className="mt-3 divide-y divide-border">
        {sections.map((section) => (
          <details key={section.title} className="py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-emerald-950">
              {section.title}
              <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
            </summary>
            <p className="mt-2 text-sm leading-6 text-slate-700">{section.body}</p>
          </details>
        ))}
        <details className="py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-emerald-950">
            9. Ứng dụng tính tiền lãi như thế nào?
            <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
          </summary>
          <div className="mt-3 space-y-3 text-sm leading-6 text-slate-700">
            <div>
              <p className="font-semibold text-emerald-950">Mỗi lần gửi được tính riêng</p>
              <p>Ví dụ hôm nay bạn gửi 10.000.000 đồng, ngày mai gửi thêm 5.000.000 đồng. Ứng dụng ghi thành hai khoản riêng vì hai khoản có ngày bắt đầu tính lãi khác nhau. Khoản gửi sau không làm thay đổi tiền lãi của khoản gửi trước.</p>
            </div>
            <div>
              <p className="font-semibold text-emerald-950">Lãi kép nghĩa là gì?</p>
              <p>Hiểu đơn giản: đến mỗi tháng đủ kỳ, tiền lãi được cộng vào tiền gốc. Sang tháng tiếp theo, ngân hàng tính lãi trên cả tiền gốc ban đầu và phần lãi vừa được cộng thêm. Vì vậy, nếu để tiền lâu hơn, tiền lãi có thể tăng dần.</p>
            </div>
            <div className="rounded-lg border border-emerald-900/15 bg-emerald-50/70 p-3">
              <p className="font-semibold text-emerald-950">Ví dụ nhỏ: gửi 10.000.000 đồng</p>
              <p>Bạn gửi 10.000.000 đồng trong 12 tháng, lãi suất 7%/năm. Theo cách tính minh họa của ứng dụng:</p>
              <ul className="ml-5 list-disc">
                <li>Tiền ban đầu: 10.000.000 đồng.</li>
                <li>Lãi ước tính sau 12 tháng: khoảng 722.901 đồng.</li>
                <li>Tổng tiền dự kiến nhận: khoảng 10.722.901 đồng.</li>
              </ul>
              <p className="mt-1">Đây là ví dụ để bạn dễ hình dung, không phải lời hứa ngân hàng sẽ trả đúng số tiền này.</p>
            </div>
            <div>
              <p className="font-semibold text-emerald-950">Nếu gửi chưa tròn tháng thì sao?</p>
              <p>Những tháng đủ kỳ được tính như phần trên. Nếu còn dư vài ngày chưa đủ một tháng, ứng dụng tính thêm tiền lãi theo đúng số ngày còn lại, lấy 365 ngày làm một năm.</p>
            </div>
            <div>
              <p className="font-semibold text-emerald-950">Các con số trên màn hình có nghĩa gì?</p>
              <ul className="ml-5 list-disc">
                <li><strong>Tiền gốc:</strong> số tiền bạn đã mang đi gửi.</li>
                <li><strong>Tiền lãi:</strong> khoản tiền ngân hàng dự kiến trả thêm.</li>
                <li><strong>Tổng gốc và lãi:</strong> tiền gốc cộng với tiền lãi.</li>
                <li><strong>Ngày đáo hạn:</strong> ngày dự kiến bạn được nhận tiền theo kỳ hạn đã chọn.</li>
              </ul>
            </div>
            <div className="rounded-lg border border-amber-700/25 bg-amber-50/80 p-3 text-amber-950">
              <p className="font-semibold">Bạn nhớ giúp một điều</p>
              <p>Ứng dụng giúp bạn ước tính và quản lý các khoản gửi. Ngân hàng có thể tính khác theo hợp đồng, ngày nghỉ, cách trả lãi, thuế hoặc phí. Khi nhận tiền thật, hãy lấy số tiền ngân hàng báo làm căn cứ.</p>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}
