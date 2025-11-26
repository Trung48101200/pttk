 Reuse Marketplace

Ứng dụng web mua bán đồ cũ với backend Java Spring Boot và giao diện Next.js. Người dùng phải đăng ký/đăng nhập trước khi đăng bán hoặc mua hàng. Người mua bắt buộc phải thanh toán trước bằng VNPay QR rồi mới gửi yêu cầu mua hàng, người bán xác nhận yêu cầu để chốt giao dịch.

## Kiến trúc

- `backend`: Spring Boot 3 (Java 17) cung cấp REST API quản lý người dùng, sản phẩm, phiên thanh toán và yêu cầu mua hàng (lưu trữ in-memory demo, token đăng nhập in-memory).
- `frontend`: Next.js 14 + Tailwind hiển thị danh sách sản phẩm, biểu mẫu người bán và luồng thanh toán VNPay QR.

## Chạy ứng dụng

### Backend
```bash
cd backend
# đặt biến môi trường MONGODB_URI trước khi chạy
export MONGODB_URI="mongodb+srv://trungham2004:<db_password>@trung.9cmwymm.mongodb.net/?appName=trung"
mvn spring-boot:run
```
> Server mặc định ở `http://localhost:8080`.

### Frontend
```bash
cd frontend
cp .env.example .env.local # hoặc tự đặt NEXT_PUBLIC_API_BASE_URL
npm run dev
```
> Truy cập `http://localhost:3000`.

## Luồng nghiệp vụ chính

1. **Người dùng** đăng ký/đăng nhập để nhận `X-Auth-Token`. Hệ thống sử dụng MongoDB (URI đặt qua biến `MONGODB_URI`).
2. **Người bán** đăng sản phẩm (tiêu đề, mô tả, giá, tình trạng). Backend tự gán thông tin người bán từ tài khoản đang đăng nhập. Người bán có trang quản lý riêng `/seller` để xem/cập nhật trạng thái sản phẩm.
3. **Người mua** chọn sản phẩm (không thể mua sản phẩm của chính mình), tạo phiên thanh toán (backend tự dùng thông tin tài khoản) → trả về dữ liệu QR chuẩn VNPay.
4. Sau khi quét mã và thanh toán, người mua bấm "Tôi đã thanh toán" để backend xác nhận (`/api/payments/{sessionId}/confirm`).
5. Trạng thái phiên là `PAID` thì người mua gửi yêu cầu mua hàng kèm lời nhắn.
6. **Người bán** xem danh sách yêu cầu chờ và cập nhật trạng thái (API `/api/purchases/{id}/status`). Khi chấp nhận, sản phẩm chuyển `SOLD`; khi từ chối, sản phẩm quay lại `AVAILABLE`.

## API chính (tóm tắt)

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` – quản lý tài khoản, trả về token.
- `POST /api/products` – tạo sản phẩm (cần header `X-Auth-Token`).
- `GET /api/products/mine` – danh sách sản phẩm do tài khoản hiện tại đăng (cần token).
- `GET /api/products` – danh sách sản phẩm.
- `POST /api/payments/session` – tạo phiên VNPay, trả QR data (cần token).
- `POST /api/payments/{sessionId}/confirm` – giả lập callback VNPay (cần token, chỉ đúng buyer).
- `POST /api/purchases` – tạo yêu cầu mua (cần token + phiên `PAID`).
- `PATCH /api/purchases/{id}/status` – người bán xác nhận/huỷ yêu cầu (cần token).

## Ghi chú

- Dữ liệu hiện lưu trong bộ nhớ (demo), có thể thay bằng database thật dễ dàng.
- `PaymentService.buildQrContent` tạo link QR VNPay mô phỏng để hiển thị trên frontend.
- Frontend sử dụng Web Notification API + toast fallback nên hãy cấp quyền thông báo cho trình duyệt khi được hỏi.
- Để tích hợp VNPay thực tế có thể thay phần confirm bằng webhook từ VNPay và cập nhật trạng thái tương ứng.

Chúc bạn giao dịch an toàn!

