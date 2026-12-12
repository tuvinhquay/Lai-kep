# Đôla API – Cloudflare Workers

Cloudflare Worker là cổng máy chủ duy nhất cho Đôla/Gemini. Worker không lưu dữ liệu tài chính.

## Cấu hình Cloudflare

Ứng dụng web được build thành Vite SPA trong `dist/`; Workers Assets phục vụ giao diện và API trên cùng hostname.

1. Đăng nhập Wrangler: `npx wrangler login`.
2. Từ thư mục gốc repo, triển khai Worker và giao diện: `npm run deploy:cloudflare`.
3. Lần triển khai đầu tiên không cần Gemini key. Mở `/api/health`; kết quả mong đợi có `ok: true` và `geminiConfigured: false`.
4. Kiểm tra Worker Variables:
   - `FIREBASE_PROJECT_ID=q-bot-fx-c1d1e`
   - `GEMINI_MODEL` là model Gemini được hỗ trợ tại thời điểm triển khai.
   - `ALLOWED_ORIGINS` chỉ chứa các origin chính xác được phép; không dùng `*`.
5. Tạo Cloudflare Rate Limiting rule cho `POST /api/dola/chat`; có thể bắt đầu ở mức 15 yêu cầu/phút/IP rồi điều chỉnh theo lưu lượng thực tế.
6. Chỉ sau khi kiểm tra health, CORS và Firebase token thành công mới thêm Worker Secret:

   ```sh
   npx wrangler secret put GEMINI_API_KEY --config cloudflare/wrangler.toml
   ```

   Dán key trực tiếp vào lời nhắc bảo mật của Wrangler. Không commit key, không đưa vào `VITE_*`, APK hoặc GitHub.

## Cấu hình ứng dụng Android

- Bản web Cloudflare gọi API cùng origin, không cần khai báo URL riêng.
- Bản Android chạy trong WebView có origin `https://localhost`, vì vậy cần đặt GitHub Repository Variable `DOLA_API_URL` bằng URL Worker công khai sau khi triển khai.
- Android workflow truyền biến này vào `VITE_DOLA_API_URL` lúc build offline bundle. Đây là URL công khai, không phải secret.
- Nếu chưa cấu hình `DOLA_API_URL`, Đôla trên Android sẽ báo chưa cấu hình máy chủ thay vì gọi nhầm `https://localhost`.

## API

- `GET /api/health`: công khai; chỉ trả trạng thái dịch vụ và boolean `geminiConfigured`, không tiết lộ secret.
- `POST /api/dola/chat`: yêu cầu Firebase ID token trong `Authorization: Bearer …`. Worker xác minh chữ ký RS256, issuer, audience và subject với Firebase Secure Token JWKS. Response có `answer` và `action`; action chỉ có thể là `piggy_add` hợp lệ hoặc `null`.
- Lịch sử chat gần nhất và snapshot tài chính chỉ được gửi trong request; Worker không lưu trữ hoặc log payload, token hay dữ liệu tài chính.
- Ghi chú cá nhân gắn với giao dịch không được đưa vào snapshot gửi Gemini.

## Ranh giới bảo mật

- Worker vẫn stateless và không ghi dữ liệu; nó chỉ có thể trả về một đề xuất action có schema cố định: `piggy_add` (ghi khoản đã bỏ vào Heo đất).
- Client kiểm tra lại action, chỉ tự ghi nếu người dùng đã nêu rõ số tiền/ngày hôm nay và khoản tiền nằm trong giới hạn tự ghi đã cấu hình; các trường hợp khác cần người dùng xác nhận.
- Không cho phép tạo sổ ngân hàng, chuyển tiền, sửa/xóa giao dịch hoặc thay đổi mục tiêu qua Đôla.
- Không có binding database; không có chuyển tiền ngân hàng hay thao tác đầu tư tự động.
- Client vẫn dùng được các tính năng tài chính cục bộ khi Worker/Gemini không khả dụng.
- CORS chỉ cho phép origin được cấu hình hoặc chính origin của Worker.
- Không bật log chi tiết request body; snapshot tài chính không được xuất hiện trong log.

## Kiểm thử cục bộ trên Termux

Sau khi cài dependencies và build SPA:

```sh
npm install
npm run build:cloudflare
npx wrangler dev --config cloudflare/wrangler.toml --ip 0.0.0.0 --port 8787
```

Mở `http://127.0.0.1:8787/api/health` để kiểm tra Worker. Chat chưa hoạt động nếu chưa có Gemini secret; không cần Gemini key để kiểm tra health, static assets, CORS và xác thực thiếu token.

## Kiểm tra bundle Worker

```sh
npm run test:cloudflare
```

Không đặt `GEMINI_API_KEY` trong Wrangler vars hoặc repository.
