# Sửa lỗi có thể kiểm chứng

Khi người dùng hỏi nguyên nhân, dùng [bảng chẩn đoán](../references/debugging.md) và trả kết luận theo bằng chứng. Chỉ triển khai sửa khi yêu cầu bao gồm việc xử lý lỗi.

## Trình tự

1. Ghi URL, phiên hoặc vai trò, thao tác tối thiểu, kết quả thật và kết quả đúng theo tài liệu. Kiểm tra thay đổi đang có trong vùng ảnh hưởng để giữ phần việc của người dùng.
2. Tái hiện qua điểm vào bình thường. Nếu thiếu dữ liệu hoặc môi trường, cô lập hàm hay response liên quan và ghi rõ phần chưa tái hiện được.
3. Chọn giả thuyết có thể phân biệt bằng một quan sát. Kiểm tra dữ liệu đầu vào và đầu ra ở ranh giới nghi ngờ. Loại giả thuyết khi bằng chứng trái với nó.
4. Sửa nơi đầu tiên vi phạm hợp đồng. Giữ hành vi của caller khác, kiểm tra thao tác đổi phiên, điều hướng giữa chừng hoặc gửi lặp nếu có liên quan.
5. Thử lại kịch bản ban đầu và một trường hợp lân cận. Dùng [hướng dẫn kiểm tra](../references/testing.md) để chọn test bắt hồi quy và chạy ba bước kiểm tra sau chỉnh sửa.
6. Báo triệu chứng, nguyên nhân, thay đổi và bằng chứng. Nếu bước kiểm tra lỗi, đọc lỗi đầu tiên, sửa phần liên quan rồi chạy lại. Phân biệt lỗi đã có sẵn bằng dữ liệu trước sửa khi có.

## Ví dụ — quay về sai trang sau đăng nhập

Đi từ `/settings/profile` khi chưa đăng nhập. Kiểm tra lần lượt href, URL sau click, `returnTo` sau giải mã, kết quả `safeReturnTo` và đích sau `finishLogin`. Nếu href đúng nhưng đích bị thay bằng `/`, kiểm tra danh sách `destinations` trước khi đổi component.

Khi yêu cầu cho phép quay về trang cài đặt đó, chỉ bổ sung đích nội bộ được xác nhận. Kiểm tra `/news?page=2#article` vẫn giữ query và anchor, còn `//example.test`, `/login` và `/news#/login` vẫn bị đưa về `/`. Kiểm tra thêm Back sau đăng nhập để phát hiện vòng lặp.
