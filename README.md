# Lãi kép

Ứng dụng theo dõi tiền gửi tích lũy theo từng khoản, dự kiến lãi và ngày đáo hạn.

## Firebase + Google trên Vercel

1. Firebase Console → Authentication → Sign-in method → bật Google.
2. Authentication → Settings → Authorized domains: thêm domain Vercel (ví dụ `lai-kep.vercel.app`) và domain production tùy chỉnh nếu có.
3. Firebase Console → Firestore Database → tạo database.
4. Deploy file `firestore.rules` lên Firestore Rules.
5. Vercel → Project Settings → Environment Variables: thêm các biến `VITE_FIREBASE_*` theo `.env.example` (Production, Preview, Development nếu cần).
6. Redeploy Vercel sau khi thêm biến.

Firebase Web config/API key được nhúng trong client là cấu hình công khai; không dùng API key để bảo vệ dữ liệu. Firestore Rules khóa dữ liệu theo UID xác thực. Không cấp quyền đọc/ghi công khai.

## Tài khoản và lưu trữ

- Google Sign-In dùng Firebase Authentication.
- Dữ liệu cục bộ được phân vùng theo UID tài khoản.
- Cloud backup nằm tại `users/{uid}/privateData/savings`.
- Người dùng tự bấm Lưu cloud/Tải cloud.
- Xuất/nhập bản sao JSON để chuyển thiết bị hoặc lưu ngoại tuyến.
- Nhập backup sẽ thay thế dữ liệu hiện tại trong vùng tài khoản đang đăng nhập; ứng dụng yêu cầu xác nhận.

## Bảo mật

Không có hệ thống nào có thể cam kết “an toàn tuyệt đối”. Bảo vệ dựa trên tài khoản Google, Authorized domains, Firestore Security Rules, bảo mật thiết bị và giữ kín tệp backup. Firebase config là public; không đưa service-account private key vào Vite/client environment.

## Phát triển

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run lint
npm run build
```
