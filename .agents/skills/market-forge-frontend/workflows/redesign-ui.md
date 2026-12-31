# Thiết kế lại giao diện

Dùng cùng `frontend-design`. Nếu yêu cầu chỉ là đề xuất, trình bày phương án và tiêu chí kiểm tra trước phần triển khai.

1. **Lập bản đồ màn hình.** Ghi URL, người dùng chính, thông tin họ cần đọc đầu tiên, hành động chính và các trạng thái dễ mất khi đổi bố cục. Ghi nhận hiện trạng desktop và 360px khi có trình duyệt.
2. **Xác định phạm vi.** Tìm phần tử thuộc trang, component chung và token dùng chung. Chọn thay đổi nhỏ nhất có thể phục vụ bố cục mới. Xem [token và selector đặc thù](../references/design-system.md).
3. **Chọn bố cục.** Phác thứ tự đọc trên desktop và mobile. Với thay đổi lớn, so sánh phương án theo số thao tác, độ dễ đọc và khả năng giữ dữ liệu quan trọng trên màn hình. Giải thích quyết định ảnh hưởng đến người dùng.
4. **Triển khai khi được yêu cầu.** Giữ liên kết, callback, nhãn trợ năng, dữ liệu và quyền hiện tại. Dùng thứ tự DOM hợp lý cho bàn phím. Tránh nhân đôi form cho mobile và desktop khiến hai bản nháp tách rời.
5. **Kiểm tra.** Đối chiếu cùng nội dung và viewport trước/sau. Thử Tab, Escape, reduced motion, lỗi dài và trạng thái trống. Nếu sửa header hoặc footer, kiểm tra cả trang có và không có phần chung. Chạy [kiểm tra frontend](../references/testing.md).

## Ví dụ áp dụng — thu gọn trang Trade

Theo luồng chọn mã → xem biểu đồ → xem lệnh và giao dịch. Ở 360px, ưu tiên giữ mã đang chọn và nút chuyển panel luôn truy cập được. Nếu gộp panel vào tab, xác định panel nào còn mount để tránh tiếp tục polling ngoài ý muốn.

Đổi mã lúc panel thứ hai đang mở rồi quay lại biểu đồ. Xác nhận chart, `LiveOrderBook` và `RecentTrades` cùng tham chiếu thị trường đã chọn. Với dữ liệu mô phỏng, nhãn nguồn vẫn phải thấy khi đổi tab. Ghi rõ phần tương tác đã quan sát và phần mới kiểm tra qua mã.
