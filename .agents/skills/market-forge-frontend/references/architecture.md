# Kiến trúc frontend TraFyn

Dùng khi thêm route, đổi khung trang hoặc xác định nơi đặt mã. Các đường dẫn `src/` dưới đây tính từ `frontend/`.

## Từ URL đến màn hình

`src/main.tsx` nạp `styles.css` và mount `App` trong `StrictMode`. Trong `src/App.tsx`, kiểm tra bốn điểm cùng nhau khi thêm trang — kiểu `Route`, hàm `getRoute()`, điều kiện hiển thị khung trang và nhánh render trong `main`. Route chưa khớp sẽ về trang chủ.

| URL | Điểm vào | Bố cục và hành vi |
|---|---|---|
| `/` | `LandingPage` | Header và footer chung, có CSS riêng theo trang |
| `/trade`, `/community` | `TradePage`, `CommunityPage` | Tự quản lý điều hướng, khung `h-dvh`, cuộn bên trong |
| `/community/docs` | `CommunityDocsPage` | Header chung, ẩn footer |
| `/login`, `/signup` và các bước đăng ký | `pages/AuthPage.tsx` xuất lại `components/auth/AuthPage.tsx` | Ẩn header/footer chung. Đổi `key={route}` sẽ tạo lại form |
| `/profile` | `PersonalProfilePage` | Trang cá nhân và hộp thoại sửa tiểu sử |
| `/settings` và các nhánh profile, security, preferences | `ProfilePage` | Khởi động tại `/settings` sẽ thay URL bằng `/settings/profile` |
| `/news`, `/about` | `NewsPage`, `AboutPage` | Header và footer chung |

1. So sánh URL trực tiếp, khi tải lại và khi dùng Back/Forward. `getRoute()` bỏ dấu gạch chéo cuối và xử lý một số hash xác thực trước pathname. Kiểm tra riêng `#/login` nếu đổi thứ tự.
2. `App` nghe `popstate` và `hashchange`. Sau `pushState`, đồng bộ route theo cơ chế trong `src/lib/authNavigation.ts`. Kiểm tra Ctrl/Cmd-click và mở tab mới.
3. Nếu cần quay lại trang sau đăng nhập, đối chiếu `safeReturnTo` và `destinations`. Hiện danh sách có `/profile` nhưng thiếu `/settings/profile`. Một href đúng vẫn có thể đưa người dùng về `/` sau khi đăng nhập. Chỉ mở rộng danh sách cho đích nội bộ đã được yêu cầu.

## Chọn nơi đặt mã

- `src/api/types.ts` mô tả dữ liệu trên đường truyền. `client.ts` xử lý HTTP và các hàm market/news. `auth.ts` quản lý phiên cùng hồ sơ. `signup.ts` xử lý đăng ký nhiều bước.
- `src/pages/` phối hợp dữ liệu, route và hành động. `src/components/` chứa phần giao diện có đầu vào và sự kiện rõ ràng. Tìm mọi nơi import trước khi đổi một prop dùng chung.
- `src/lib/` chứa hàm độc lập như `clampBio`. Kiểm thử quy tắc xác thực dữ liệu thuần ở đây. Quyền, giá và trạng thái round do server quyết định.
- `App` khởi động `restoreSession`. Các thành phần cần trạng thái phiên đăng ký qua `useAuthState` để tránh gọi `/auth/me` riêng cho mỗi widget.

## Môi trường và quyết định kiến trúc

Vite dùng cổng `5180` với `strictPort`. `/api` đi qua proxy đến `MF_API_PROXY` hoặc `http://127.0.0.1:8080`. Giữ đường dẫn tương đối để trình duyệt gửi cookie cùng origin. Xem `vite.config.ts` cho cấu hình, `package.json` cho lệnh và `package-lock.json` cho phiên bản đã khóa.

ADR-003/004 quy định replay và quyết định, ADR-005 quy định polling, ADR-006 quy định Tailwind. Khi đề xuất thêm thư viện, ghi vấn đề cụ thể, giải pháp dùng mã hiện có, giới hạn của nó, kích thước, giấy phép và yêu cầu ghi công. Áp dụng quy trình Issue/ADR trong `READ_FIRST.md` trước khi đổi kiến trúc hoặc thêm dependency.

Xem [quy tắc component](component-rules.md) và [tích hợp API](api-integration.md).
