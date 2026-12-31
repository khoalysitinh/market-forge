# Component và trạng thái React

Áp dụng R1–R10 trong `docs/frontend/FRONTEND_GUIDE.md` mục 13. Dùng bảng sau để chọn nơi sở hữu dữ liệu trước khi thêm state hoặc tách component.

| Dữ liệu | Nơi sở hữu | Khi thay đổi |
|---|---|---|
| Phiên và trạng thái khôi phục | `src/api/auth.ts` qua `useAuthState()` | Các trang cùng nhận một snapshot. Phân biệt loading, signed-out, error, signed-in |
| Hồ sơ đã lưu | Trang gọi `getAccountProfile` | Nhận `AccountProfile` từ server sau lưu thành công |
| Nội dung đang nhập | `BioEditorDialog` | Khởi tạo từ `initialBio` khi mở. Hủy bỏ bản nháp khi đóng mà chưa lưu |
| Số ký tự còn lại | Tính từ `draft` và `PROFILE_BIO_MAX_CHARS` | Tính khi render bằng `countBioChars`, tránh một effect đồng bộ riêng |
| Khóa thử lại và request đang chạy | Ref của thao tác hoặc controller của effect | Đổi khi thay hành động hoặc truy vấn. Không dùng ref để hiển thị trạng thái chờ |

## Tách component mà vẫn giữ hành vi

1. Tìm JSX gọi component và nơi export. Kiểm tra props, callback, ref và lúc React tạo lại component do `key`. Ví dụ `AuthPage` có `key={route}`, còn `LiveOrderBook` có khóa theo mã thị trường.
2. Với `BioEditorDialog`, giữ `initialBio: string`, `onSaved(profile)`, `onClose()` và `triggerRef`. Để trang quyết định cách cập nhật hồ sơ. Khi lưu thất bại, giữ bản nháp và hiển thị lỗi ngay trong hộp thoại.
3. Đặt handler trên phần tử tương tác. Dùng `button type="button"` cho thao tác phụ trong form. Tránh khiến Enter gửi hai lần qua cả `onClick` và `onSubmit`.
4. Render tên, tiểu sử và nhận xét qua JSX. Giữ ID ổn định cho danh sách sắp xếp lại. Ví dụ tin tức dùng `article.id` để nhận diện bài đã có khi nối trang.
5. Giữ named export và kiểm tra import của test. Chỉ tách phần dùng chung khi có cùng quy tắc dữ liệu và vòng đời. Hai trang cùng hiển thị email có thể có quyền và cách tải khác nhau.

## Effect có thể chạy lại

`main.tsx` bật StrictMode. Mỗi lần thiết lập effect phải có cleanup tương ứng. Tạo controller trong effect, chuyển `signal` xuống hàm API, hủy khi đổi truy vấn hoặc unmount. Dọn timer và listener đúng instance. Chỉ request còn hiệu lực được phép ghi kết quả, lỗi và cờ loading trong `finally`.

Trong `NewsPage`, `searchInput` là văn bản đang gõ và `search` là truy vấn đã gửi. Gộp hai biến sẽ làm thay đổi thời điểm tải. Khi lọc từ A sang B trong lúc trang 2 của A đang tải, B phải bắt đầu từ trang 1 và kết quả A về muộn phải bị bỏ qua.

## TypeScript và biên dữ liệu

- Giữ `strict`, `noUncheckedIndexedAccess` và kiểm tra biến chưa dùng của `frontend/tsconfig.json`. Với `rows[0]`, xét mảng rỗng trước khi đọc thuộc tính.
- Dùng kiểu phân biệt theo `status` nếu từng nhánh cần dữ liệu khác nhau. Chỉ đọc `session` sau khi thu hẹp về `signed-in`. `useAuthSession()` trả `undefined` lúc tải và `null` cho cả lỗi lẫn đã đăng xuất.
- Nhận lỗi dưới dạng `unknown`, thu hẹp với `instanceof ApiError`. Tránh `any` và chỉ thị tắt kiểm tra. Hàm chuẩn hóa thuần thuộc `src/lib/`, kiểu request/response thuộc `src/api/types.ts`.

Xem [quy trình refactor](../workflows/refactor.md) để kiểm tra trước và sau khi tách.
