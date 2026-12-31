# Refactor giữ hành vi hiện có

Dùng `vercel-composition-patterns` khi thay đổi cách ghép component. Với hook, vòng render hoặc store, đối chiếu thêm `vercel-react-best-practices` cho React trên Vite.

## Trước khi tách

- Tìm định nghĩa, export, import và tất cả JSX gọi component. Ghi prop bắt buộc, giá trị mặc định, kiểu callback và thứ tự phát sự kiện.
- Đánh dấu ai sở hữu bản nháp, dữ liệu đã lưu, ref DOM, timer và request đang chờ. Ghi hành vi khi đổi key hoặc unmount.
- Chọn một ví dụ cần giữ nguyên và một trường hợp lỗi. Nếu mục tiêu là hiệu năng, đo cùng thao tác và cùng lượng dữ liệu trước/sau.

## Khi thay đổi

1. Tách logic thuần khi đầu vào và đầu ra độc lập với React. Để UI nhận dữ liệu qua props và phát hành động qua callback. Theo [quy tắc component](../references/component-rules.md).
2. Di chuyển effect cùng cleanup và điều kiện bỏ qua response hết hạn. Tránh tạo component mới bên trong render khiến React mount lại mỗi lần gõ.
3. Giữ import công khai đang có hoặc cập nhật đồng thời mọi caller thuộc phạm vi. Kiểm tra cả test import trực tiếp. Chỉ bỏ mã cũ sau khi tìm lại tham chiếu.
4. So sánh hành vi với ví dụ đã ghi. Kiểm tra cả đường đi bằng bàn phím và lỗi API. Chạy [kiểm tra frontend](../references/testing.md).

## Ví dụ — tách BioEditorDialog khỏi PersonalProfilePage

Giữ `initialBio`, `triggerRef`, `onSaved` và `onClose`. Đối chiếu ba tình huống:

| Tình huống | Điều kiện giữ nguyên |
|---|---|
| Bấm Hủy hoặc Escape khi rảnh | Bỏ bản nháp, trả focus về nút mở, hồ sơ chưa đổi |
| Lỗi mạng rồi thử lại | Còn nội dung và khóa của cùng lần lưu khi dialog vẫn mở. Focus quay về textarea khi lỗi |
| Thành công | Trang nhận `AccountProfile` do server trả qua `onSaved` rồi mới đóng. Mở lại thấy nội dung đã chuẩn hóa |

Nếu muốn thay đổi chính sách đóng dialog khi đang lưu, ghi đó là thay đổi hành vi và xác định phạm vi riêng trước khi thực hiện.
