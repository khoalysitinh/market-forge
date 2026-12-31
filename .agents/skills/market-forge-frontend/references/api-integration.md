# Tích hợp API TraFyn

Đọc quy ước chung và mục endpoint trong `docs/api/API.md`, sau đó đối chiếu `frontend/src/api/types.ts` và hàm gọi hiện có. Các đường dẫn dưới đây đã lược tiền tố `/api/v1`.

## Hợp đồng của client

`request<T>` trong `frontend/src/api/client.ts` tự thêm tiền tố, `credentials: "same-origin"` và mã hóa body JSON. Truyền object đúng các field cho phép. Với endpoint không có body, bỏ thuộc tính `body`. Phản hồi 204 trả `undefined`. Kiểu `T` giúp kiểm tra tĩnh, dữ liệu thực vẫn phải khớp schema.

| Trường hợp | Hàm và quy tắc |
|---|---|
| Tin tức | `getNews(category, search, page, signal)` dùng `URLSearchParams`. Từ khóa tối đa 100 ký tự, trang 1–100. Dựa vào `hasMore` và giới hạn trang |
| Khôi phục phiên | `restoreSession(signal)` đọc `GET /auth/me` khi cần. So sánh request đang chờ trước khi cập nhật để kết quả cũ không ghi đè login/logout mới |
| Hồ sơ | `getAccountProfile(session, signal)` có thể trả `null` khi phiên đổi, bị hủy hoặc hết hạn. Bỏ kết quả cũ và theo dõi state phiên |
| Sửa tiểu sử | `updateAccountBio(bio, key)` gửi `PATCH /me/profile`. Nhận cả `AccountProfile` sau khi server trim. Chuỗi rỗng xóa nội dung và server trả `bio: null` |
| Đăng ký | `src/api/signup.ts` có các hàm start, verify, password, complete và status. Chuyển bước theo `next_step` từ server |

## Phiên và CSRF

`publish` trong `auth.ts` đồng bộ token bộ nhớ qua `setCSRFToken`. Client gắn `X-CSRF-Token` cho thao tác ghi khi có token. Trước một mutation được bảo vệ, xác định phiên đã sẵn sàng. Cả PATCH và POST trên route khóa đều cần token. Đăng nhập và các bước signup công khai theo hợp đồng riêng.

Trình duyệt quản lý cookie HttpOnly `mf_session` và `mf_signup`. Không đọc chúng bằng JavaScript. Giữ khóa dịch vụ, mật khẩu và token ngoài log, localStorage, sessionStorage và client bundle. Khi mất phản hồi `POST /auth/signup/complete`, kiểm tra `GET /auth/me` vì cookie đăng ký cũ có thể đã bị thu hồi. Lưu ý `restoreSession` bỏ qua khi state đã là `signed-out` hoặc `signed-in`.

## Một thao tác lưu và các lần thử lại

Ví dụ cho `BioEditorDialog` trong `frontend/src/pages/PersonalProfilePage.tsx`. Khóa mặc định của `updateAccountBio` được tạo lại khi gọi hàm mà không truyền đối số thứ hai.

1. Người dùng bấm Lưu. Chụp payload, tạo khóa K1 và khóa nút trong lúc chờ. Để client thêm CSRF và truyền `Idempotency-Key` qua hàm endpoint.
2. Nếu timeout, giữ cặp payload và K1. Hủy fetch chưa chứng minh server đã hủy ghi. Khi người dùng thử lại cùng thao tác, gửi chính cặp này.
3. Khi nhận hồ sơ mới, bỏ cặp đang chờ, cập nhật từ response và đóng dialog. Lần lưu mới dùng K2 kể cả khi nội dung giống lần đã thành công.
4. Nếu người dùng đổi nội dung, coi đó là hành động mới. Khi kết quả cũ còn chưa rõ, đối chiếu hồ sơ server trước khi ghi đè. Ref trong dialog chỉ sống đến khi unmount.

Áp dụng F7 cho thao tác tạo bản ghi và các route hỗ trợ idempotency. Kiểm tra endpoint trước khi suy luận cơ chế retry. `lock`, `reveal` và `complete` có quy ước lặp transition riêng.

## Xử lý lỗi

| Dấu hiệu | Cách xử lý |
|---|---|
| `401 UNAUTHENTICATED` | Ngừng hiển thị dữ liệu riêng, cập nhật phiên, dùng đích quay lại hợp lệ |
| `403 CSRF_TOKEN_INVALID` | Kiểm tra token và phiên hiện tại trước khi gửi lại. Không lặp vô hạn |
| `403 OWNER_ONLY` hoặc `409 INVALID_ROUND_TRANSITION` | Lấy lại vai trò và trạng thái round. Đóng thao tác không còn hợp lệ |
| `404` khi mở phòng | Dùng thông báo chung cho không tìm thấy hoặc không có quyền |
| `409 IDEMPOTENCY_KEY_REUSED` | Kiểm tra việc ghép khóa với payload. Tránh tự tạo khóa mới để bỏ qua xung đột |
| `400 BIO_TOO_LONG` hoặc `422 INVALIDATION_REQUIRED` | Giữ dữ liệu nhập, gắn lỗi với đúng trường và đưa focus về chỗ cần sửa |
| `503 NEWS_PROVIDER_NOT_CONFIGURED` | Báo nguồn tin chưa cấu hình. Khóa nhà cung cấp thuộc backend |

Dùng `ApiError.code` để rẽ nhánh. Nếu cần tra log, lấy `X-Request-ID` từ response trong Network. Client hiện không giữ header này trong `ApiError`. Xem [debugging](debugging.md) khi lỗi phụ thuộc thứ tự phản hồi.
