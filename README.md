Reuse Marketplace

Ứng dụng web mua bán đồ cũ với backend Java Spring Boot và giao diện Next.js. Người dùng phải đăng ký/đăng nhập trước khi đăng bán hoặc mua hàng. Người mua bắt buộc phải thanh toán trước bằng VNPay QR rồi mới gửi yêu cầu mua hàng, người bán xác nhận yêu cầu để chốt giao dịch.

## Kiến trúc

- `backend`: Spring Boot 3 (Java 17) + MongoDB cung cấp REST API quản lý người dùng, sản phẩm, giỏ hàng, phiên thanh toán và yêu cầu mua hàng. Người dùng, sản phẩm, cart, purchase, payment session đều được lưu trong MongoDB; token đăng nhập được lưu in-memory (Map) cho mục đích demo.
- `frontend`: Next.js 14 + Tailwind hiển thị danh sách sản phẩm, biểu mẫu người bán, giỏ hàng, trang chi tiết sản phẩm và luồng thanh toán VNPay QR.

## Chạy ứng dụng

### Backend
```bash
cd backend
mvn spring-boot:run
```
> Server mặc định ở `http://localhost:8080`. Kết nối MongoDB được cấu hình trong `application.yml` (hoặc biến môi trường).

### Frontend
```bash
cd frontend
cp .env.example .env.local
npm run dev
```
> Truy cập `http://localhost:3000`.

## Luồng nghiệp vụ chính

1. **Người dùng** đăng ký/đăng nhập để nhận `X-Auth-Token`. Hệ thống sử dụng MongoDB làm cơ sở dữ liệu, URI đặt qua cấu hình backend.
2. **Người bán**:
   - Cập nhật thông tin **tài khoản ngân hàng** (số tài khoản, ngân hàng thụ hưởng) tại trang `/sell`.
   - Đăng sản phẩm mới (tên, mô tả chi tiết, giá, giảm giá %, số lượng, tình trạng, danh mục cố định: Đồ công nghệ, Đồ gia dụng, Quần áo, Khác, kèm nhiều hình ảnh).
   - Quản lý sản phẩm và yêu cầu mua tại trang `/seller` (xem danh sách sản phẩm, sửa, xoá, cập nhật trạng thái, xử lý yêu cầu mua hàng).
3. **Người mua**:
   - Xem danh sách sản phẩm trên trang chủ `/` (kèm ô tìm kiếm theo tên) và trang chi tiết `/products/[id]` (hiển thị đầy đủ ảnh, mô tả, trạng thái, danh mục, người bán).
   - Thêm sản phẩm vào **giỏ hàng** tại `/cart`, chọn một sản phẩm trong giỏ rồi bấm thanh toán VNPay để tạo phiên thanh toán.
4. **Thanh toán VNPay (mô phỏng)**:
   - Khi thanh toán từ trang chi tiết hoặc giỏ hàng, backend tạo **PaymentSession** và trả về nội dung QR; frontend hiển thị mã QR bằng `qrcode.react`.
   - Sau khi người dùng quét mã và thanh toán, họ bấm "Tôi đã thanh toán" để backend xác nhận (`POST /api/payments/{sessionId}/confirm`), chuyển trạng thái phiên sang `PAID`.
5. **Yêu cầu mua hàng**:
   - Khi phiên thanh toán ở trạng thái `PAID`, người mua gửi yêu cầu mua hàng kèm lời nhắn (`POST /api/purchases`), hệ thống tạo `PurchaseRequest` và chuyển trạng thái sản phẩm sang `PENDING_CONFIRMATION`.
   - Người mua có thể xem lịch sử yêu cầu đã gửi tại trang `/purchases`.
6. **Người bán**:
   - Xem danh sách yêu cầu chờ xử lý tại trang `/seller` và cập nhật trạng thái qua API `/api/purchases/{id}/status`.
   - Khi chấp nhận, sản phẩm chuyển `SOLD`; khi từ chối, sản phẩm quay lại `AVAILABLE`.

## API chính (tóm tắt)

- Auth & người dùng:
  - `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` – quản lý tài khoản, trả về token.
  - `GET /api/users/me` – lấy thông tin người dùng hiện tại.
  - `PUT /api/users/me/bank` – cập nhật tài khoản ngân hàng (số tài khoản, tên ngân hàng, số điện thoại).
- Sản phẩm:
  - `GET /api/products` – danh sách sản phẩm (hỗ trợ tìm kiếm theo `q`).
  - `GET /api/products/{id}` – lấy chi tiết một sản phẩm.
  - `GET /api/products/mine` – danh sách sản phẩm do tài khoản hiện tại đăng (cần token).
  - `GET /api/products/categories` – danh sách danh mục cố định.
  - `POST /api/products` – tạo sản phẩm (cần header `X-Auth-Token`).
  - `PUT /api/products/{id}` – sửa thông tin sản phẩm.
  - `DELETE /api/products/{id}` – xoá sản phẩm.
  - `PATCH /api/products/{id}/status` – cập nhật trạng thái sản phẩm (AVAILABLE, PENDING_CONFIRMATION, SOLD).
- Giỏ hàng:
  - `GET /api/cart` – xem giỏ hàng của người dùng hiện tại.
  - `POST /api/cart` – thêm sản phẩm vào giỏ.
  - `PUT /api/cart/{id}` – cập nhật số lượng một dòng giỏ hàng.
  - `DELETE /api/cart/{id}` – xoá một dòng khỏi giỏ.
  - `DELETE /api/cart` – xoá toàn bộ giỏ hàng.
- Thanh toán VNPay (mô phỏng):
  - `POST /api/payments/session` – tạo phiên VNPay, trả về QR data (cần token).
  - `POST /api/payments/{sessionId}/confirm` – giả lập callback VNPay (cần token, chỉ đúng buyer).
- Yêu cầu mua:
  - `GET /api/purchases` – danh sách tất cả yêu cầu (dùng cho admin/debug).
  - `GET /api/purchases/mine` – yêu cầu do người dùng hiện tại gửi.
  - `GET /api/purchases/seller` – yêu cầu liên quan tới sản phẩm của người bán hiện tại.
  - `POST /api/purchases` – tạo yêu cầu mua (cần token + phiên `PAID`).
  - `PATCH /api/purchases/{id}/status` – người bán xác nhận/huỷ yêu cầu (cần token).

## Ghi chú

- Dữ liệu chính được lưu trong MongoDB; token đăng nhập lưu in-memory, phù hợp cho demo và bài tập môn học.
- `PaymentService.buildQrContent` tạo link VNPay mô phỏng để hiển thị dưới dạng QR code trên frontend.
- Frontend sử dụng hàm `notify` để hiển thị thông báo dưới dạng **popup dialog (`window.alert`)** trên mọi trang.
- Để tích hợp VNPay thực tế có thể thay phần confirm bằng webhook từ VNPay và cập nhật trạng thái phiên/đơn hàng tương ứng.

Chúc bạn giao dịch an toàn!
