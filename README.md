# Lãi kép

Ứng dụng theo dõi tiền gửi tích lũy theo từng khoản, dự kiến lãi và ngày đáo hạn.

## Mô hình riêng tư: Firebase xác thực, thiết bị lưu dữ liệu

- Firebase Authentication dùng Google Sign-In để xác thực tài khoản.
- Firebase không lưu sổ tiết kiệm, số tiền, ghi chú hoặc lịch sử giao dịch.
- Firestore Security Rules mặc định từ chối toàn bộ đọc/ghi.
- Dữ liệu ứng dụng lưu cục bộ trên thiết bị/trình duyệt; mỗi UID Google có một vùng lưu trữ riêng trên thiết bị đó.
- Đăng nhập cùng Google trên thiết bị khác không tự mang dữ liệu sang thiết bị mới.
- Chuyển thiết bị bằng cách xuất tệp JSON trên máy cũ và nhập tệp đó trên máy mới.
- Người dùng cần giữ an toàn cho tệp JSON; tệp có thể chứa thông tin tài chính cá nhân.

## Cloudflare và Đôla

- Định hướng triển khai mới: Cloudflare Workers phục vụ API Đôla và (sau khi hoàn tất chuyển đổi frontend) static app; không sử dụng Vercel làm máy chủ.
- Worker cấu hình tại `cloudflare/wrangler.toml`, mã tại `cloudflare/worker.ts`.
- Firebase Authentication tiếp tục dùng Google Sign-In; Worker xác minh Firebase ID token trước khi gọi Gemini.
- Gemini API key chỉ được lưu bằng Cloudflare Worker Secret có tên `GEMINI_API_KEY`. Không đặt key trong `.env`, `VITE_*`, APK hoặc GitHub.
- `VITE_DOLA_API_URL` là URL công khai của Worker, không phải khóa bí mật. Chỉ điền sau khi Worker được triển khai.
- Build/deploy: `npm run deploy:cloudflare`; kiểm tra cấu hình Worker: `npm run test:cloudflare`.
- Hướng dẫn cấu hình Worker và secret: xem `cloudflare/README.md`.
- Firestore hiện không lưu dữ liệu tài chính; dữ liệu vẫn lưu cục bộ theo vùng tài khoản trên từng thiết bị. Đăng nhập cùng Google trên thiết bị khác không tự đồng bộ dữ liệu.

Firebase Web config/API key là cấu hình công khai của ứng dụng client; không dùng API key để bảo vệ dữ liệu. Không đưa service-account private key vào Vite/client environment. Firestore deny-all không thay thế bảo mật tài khoản Google; xác thực được thực hiện bởi Firebase Authentication.

## Sao lưu ngoại tuyến

- Xuất JSON để tạo bản sao dữ liệu trên thiết bị.
- Nhập JSON sau khi ứng dụng kiểm tra định dạng và người dùng xác nhận.
- Nhập bản sao sẽ thay thế dữ liệu trong vùng tài khoản đang hoạt động.
- Không có cloud backup hoặc tự động đồng bộ trong thiết kế hiện tại.

## Phát triển

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run lint
npm run build
```

## Giao diện và media

- Nền giao diện dùng lớp glass emerald sáng, có lớp phủ để chữ luôn dễ đọc.
- Đặt video nền loop, không tiếng tại `public/media/video.mp4` (MP4 H.264, 720p/1080p, tối ưu dung lượng). Nếu chưa có file, app tự hiển thị nền gradient.
- Icon nguồn: `public/icons/app-icon.svg`; favicon đang dùng icon này. PWA icon PNG 192×192 và 512×512 sẽ được xuất khi đóng gói phát hành.
- Chỉ thêm video/hình ảnh có quyền sử dụng.

## Kỳ hạn và báo cáo

- Mỗi khoản gửi có thể lưu kỳ hạn tháng và lựa chọn xử lý khi đáo hạn.
- Ngày đáo hạn và tổng tiền dự tính được tính theo mô hình lãi kép hàng tháng hiện có của ứng dụng; số ngân hàng thực nhận có thể khác theo hợp đồng.
- Báo cáo hỗ trợ tìm kiếm, lọc ngày, nhóm theo tháng/quý/năm và xuất CSV.
- Nhắc đáo hạn qua thông báo trình duyệt chỉ hoạt động khi trình duyệt/app được mở hoặc chạy nền theo quyền và khả năng của thiết bị; không bảo đảm báo thức khi app đã bị đóng hoàn toàn.

## Lịch gửi định kỳ và tất toán

- Tạo lịch gửi mỗi ngày, tuần, tháng, quý hoặc năm; có ngày bắt đầu/kết thúc, ngân hàng, lãi suất và kỳ hạn.
- Lịch không tự chuyển tiền. Người dùng xác nhận “Ghi đã gửi” để tạo giao dịch thật trong sổ; mỗi kỳ đã xác nhận được ghi nhận để tránh tạo trùng.
- Khi đến ngày đáo hạn, người dùng nhập số tiền ngân hàng thực trả rồi chọn tất toán, tái tục gốc hoặc tái tục gốc + lãi.
- Khi tái tục, khoản cũ được lưu trong lịch sử tất toán và một khoản gửi mới được tạo. Lãi dự tính của app không thay thế số tiền thực trả trên chứng từ ngân hàng.

## Backup ngoại tuyến có mật khẩu

Ngoài JSON thông thường, app có tùy chọn backup mã hóa AES-GCM 256-bit, khóa được dẫn xuất bằng PBKDF2-SHA256. Mật khẩu backup không được gửi lên Firebase. Hãy dùng mật khẩu mạnh và cất riêng; quên mật khẩu thì không thể giải mã tệp. JSON thường vẫn chứa dữ liệu tài chính ở dạng đọc được, nên hãy ưu tiên backup mã hóa khi chuyển hoặc lưu trữ.


## Hướng dẫn nhanh cho người dùng
- Đăng nhập Google để mở vùng dữ liệu riêng trên thiết bị.
- Chọn **Ghi lần gửi** để ghi số tiền, ngày, ngân hàng, lãi suất và kỳ hạn.
- Ở thẻ nhắc đầu trang, chọn **Chỉnh mục tiêu** để đặt số tiền muốn gửi mỗi tháng; có thể bỏ mục tiêu khi không cần.
- Dùng **Lịch gửi định kỳ** để lập kế hoạch. App không tự chuyển tiền; chỉ bấm **Ghi đã gửi** sau khi đã gửi thật.
- Dùng **Heo đất** để ghi tiền nhỏ; khi gửi ngân hàng, dùng chức năng chốt để tạo khoản gửi liên kết.
- Xem **Lịch sử & báo cáo**, **Lịch đáo hạn**, và sao lưu trong mục tài khoản.
- Mục **Hướng dẫn sử dụng** trong ứng dụng giải thích chi tiết từng bước.

Ứng dụng quản lý tài chính được phát triển bởi **Q-89**.
