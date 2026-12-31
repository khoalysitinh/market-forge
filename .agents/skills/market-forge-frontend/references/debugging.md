# Chẩn đoán lỗi TraFyn

Ghi lại URL gồm query/hash, trạng thái đăng nhập, thao tác cuối, kết quả mong đợi và kết quả thật. Xác định lỗi có phụ thuộc thời gian, viewport, mã thị trường hay quyền trong phòng. Khi cần bằng chứng mạng, chỉ ghi method, path đã che dữ liệu riêng, status, mã lỗi và request ID.

## Lần theo triệu chứng

| Triệu chứng | Kiểm tra phân biệt | Bước tiếp theo |
|---|---|---|
| Chạy nhầm app hoặc Vite không lên | Xem URL Vite in ra và cấu hình `strictPort` | Dùng cổng 5180. Nếu bận, xác định tiến trình sở hữu trước khi đề xuất xử lý |
| Giao diện lên nhưng gọi API thất bại | So sánh `GET /api/v1/health` và `GET /api/v1/ready` qua proxy. Kiểm tra status và loại nội dung | HTML thay JSON gợi ý sai đường dẫn. Nếu health được nhưng ready báo lỗi, đọc chi tiết readiness trước khi sửa React |
| Login xong quay về `/` | So sánh href, URL sau `captureAuthNavigation`, kết quả `getReturnTo` và đích của `finishLogin` | Kiểm tra `destinations`. Ví dụ `/settings/profile` có route riêng nhưng có thể bị loại khi lọc returnTo |
| Trang hồ sơ hiện nhầm tài khoản | Đổi phiên ở tab khác trong lúc `getAccountProfile` đang chờ | Theo dõi `public_id`, session đang hoạt động và abort. Kết quả của phiên cũ phải bị bỏ qua |
| Lưu bio bị từ chối | Phân biệt 400 dữ liệu, 401 phiên, 403 CSRF và 409 trùng khóa | Kiểm tra [API và retry](api-integration.md). Ghi nhận khóa có được tái sử dụng đúng cặp payload, không in token |
| Tin tức quay lại kết quả cũ | So sánh thứ tự gửi/nhận của search, tải thêm và refresh 90 giây | Kiểm tra controller trong `NewsPage.loadNews`, cả nhánh lỗi và `finally`. Tách sự cố provider khỏi lỗi lọc |
| Biểu đồ và danh sách giao dịch khác mã | Đổi mã nhanh khi response trước còn chờ | Đối chiếu `tvSymbol` của chart và `tickerSymbol` của API cho cùng thị trường. Kiểm tra key, cleanup và response muộn |
| Lặp request khi phát triển | Đếm timer còn sống sau mount, cleanup và mount lại trong StrictMode | Tìm listener, timer và request chưa hủy. Phân biệt request đã abort với hai vòng polling cùng tồn tại |
| Form review không xuất hiện | Đọc `round.status`, `decisions_sealed`, tác giả và review đã gửi | Đối chiếu [điều kiện hiển thị](product-invariants.md) trước khi thay guard |
| Landing mất màu header | Kiểm tra cây DOM giữa `main` và `.landing-page`, style computed và selector `:has` | So sánh với `/news` để xác định lỗi phạm vi CSS hoặc token chung |

## Thu hẹp và kết luận

1. Thay một biến mỗi lần. Ví dụ giữ nguyên phiên và nội dung khi kiểm tra retry, chỉ đổi thời điểm nhận response.
2. Tìm ranh giới đầu tiên có sai lệch — dữ liệu API, chuyển đổi kiểu, state, JSX hay CSS. Nếu dữ liệu server sai, ghi điều kiện và hợp đồng liên quan. Tránh tự bù dữ liệu trên client.
3. Với yêu cầu giải thích, trình bày nguyên nhân đã xác nhận, giả thuyết còn lại và cách phân biệt. Với yêu cầu sửa, theo [quy trình sửa lỗi](../workflows/fix-bug.md).
4. Nếu thiếu phiên, endpoint hoặc môi trường, ghi bằng chứng đang có và giới hạn tái hiện. Không dùng timeout tùy ý, bỏ qua lỗi hoặc làm yếu test để che triệu chứng.
