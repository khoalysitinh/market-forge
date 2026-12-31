# Thêm tính năng

Dùng khi người dùng muốn xây dựng hành vi mới. Với yêu cầu lập kế hoạch hoặc tự học, trả lại kế hoạch và tiêu chí nghiệm thu ở bước 1–3.

1. **Chốt hành vi quan sát được.** Ghi người dùng, điểm vào, thao tác, dữ liệu được phép thấy và kết quả sau tải lại. Xác định trạng thái rỗng, lỗi, đang chờ và thành công. Với phòng luyện tập, xét riêng owner và member.
2. **Lần theo luồng sẵn có.** Đi từ `App.tsx` đến trang, thành phần, hàm trong `src/api/` và kiểu dữ liệu. Đối chiếu [bản đồ route](../references/architecture.md). Chỉ thêm route nếu người dùng cần một đích điều hướng riêng.
3. **Chốt hợp đồng.** Ghi method, path, tham số, trường trả về, quyền và lỗi có thể phục hồi. Nếu thiếu dữ liệu do server sở hữu, mô tả phần cần bổ sung và tiếp tục các phần độc lập. Không dựng endpoint hoặc coi dữ liệu mẫu là response thật.
4. **Triển khai một luồng dùng được.** Nối kiểu và hàm API vào trang, giao cho component con phần hiển thị và callback. Bảo vệ request cũ khi chuyển trang, đổi phiên hoặc đổi bộ lọc. Với ghi dữ liệu, dùng [quy tắc retry](../references/api-integration.md).
5. **Nghiệm thu.** Thực hiện từ đường vào bình thường, thử thao tác lặp và thất bại, kiểm tra nơi khác dùng cùng component. Chạy [kiểm tra frontend](../references/testing.md) và báo kết quả thực tế.

## Ví dụ áp dụng — thêm thao tác xóa bộ lọc tin tức

Trong `NewsPage`, xác định yêu cầu xóa từ khóa hay cả danh mục. Với yêu cầu xóa tất cả, đưa `searchInput` và `search` về chuỗi rỗng, `category` về `all`. Dùng luồng tải hiện có khi truy vấn thay đổi. Nếu chỉ có văn bản chưa gửi, xóa trong ô là đủ.

Kiểm tra từ trang 2 của kết quả đã lọc. Sau khi xóa, danh sách bắt đầu ở trang 1, response cũ không được nối vào, nút tải thêm phản ánh `hasMore` mới. Thử tiếp trường hợp nguồn tin trả lỗi và thao tác thử lại.
