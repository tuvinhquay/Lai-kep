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

## Firebase + Google trên Vercel

1. Firebase Console → Authentication → Sign-in method → bật Google.
2. Authentication → Settings → Authorized domains: thêm đúng domain Vercel đang sử dụng và domain production nếu có.
3. Firestore không cần tạo database để ứng dụng chỉ dùng Google Authentication. Nếu đã tạo, deploy file firestore.rules để chặn toàn bộ đọc/ghi.
4. Vercel → Project Settings → Environment Variables: thêm các biến VITE_FIREBASE_* theo .env.example nếu muốn quản lý cấu hình theo môi trường.
5. Redeploy Vercel sau khi thay đổi biến môi trường.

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
