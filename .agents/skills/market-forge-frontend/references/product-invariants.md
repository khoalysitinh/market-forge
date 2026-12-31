# Ràng buộc nghiệp vụ TraFyn

Tra `READ_FIRST.md` mục 7 và 10, `docs/api/API.md` phần Trials và Rounds, ADR-003/004/005. Các điều kiện dưới đây dùng để triển khai hoặc review replay. Kiểm tra route và API đã nối thực tế trước khi mô tả tính năng là đang chạy.

## F1–F3 · Mốc thời gian

- Server quyết định `clock_index`. Với một trial, tải `GET /trials/{id}/candles` lúc vào và tải lại sau thay đổi clock từ server. Khi đổi trial, bỏ dữ liệu cũ kể cả hai trial trùng chỉ số.
- Nếu clock là 119, mọi nến được hiển thị phải có `seq <= 119`. Không truyền cutoff, seq hay timestamp. Không tải trước dataset, seed hoặc nến chưa mở. Nếu response vi phạm mốc, ngừng hiển thị dữ liệu sai và báo sai lệch hợp đồng.
- Theo ADR-005, poll trial và round mỗi 3 giây, timeline mỗi 5 giây. Khi đổi phòng hay rời trang, hủy timer và request cũ. Chỉ reveal của owner từ `REVIEW_BLIND` làm clock tiến. Client đọc clock mới từ server.

## F4–F6, F13 · Ai được làm gì

| Dữ liệu server | UI của thành viên | Thao tác riêng của OWNER |
|---|---|---|
| `DECISION_OPEN`, chưa commit | Form LONG/SHORT/WAIT, xác nhận trước khi gửi | Lock. Nếu chưa ai commit, hiển thị `NO_DECISIONS_TO_LOCK` khi server từ chối |
| `DECISION_OPEN`, đã commit | Xem `my_decision` ở chế độ chỉ đọc, không sửa hay xóa | Lock |
| `REVIEW_BLIND` | Đánh giá mỗi quyết định của người khác tối đa một lần. Giữ nguyên chart, ẩn outcome | Reveal |
| `REVEALED` | Đóng form review, hiện biến động và `outcome.note` từ server | Complete |
| `COMPLETED` | Chỉ đọc. Xác định vòng mới hoặc trial kết thúc qua server | Không có nút điều khiển vòng cũ |

Khi `decisions_sealed` là true, chỉ hiện `participants[].committed` của người khác, kể cả sau khi chính mình đã commit. Nếu dữ liệu tạm thời mâu thuẫn, giữ kín nội dung và lấy lại trạng thái. Blind review che kết quả tương lai. `author_name` có thể có trong quyết định đã mở.

Trước khi hiện form review, đối chiếu `decision.user_id` với người dùng hiện tại và tìm review cùng `decision_id` và `reviewer_id`. Chỉ hiện nút owner khi `my_role === "OWNER"` và trạng thái cho phép. Server vẫn kiểm tra quyền.

## F7–F9, F12 · Gửi dữ liệu

Áp dụng [quy tắc API](api-integration.md) cho phiên, CSRF và chống trùng. Khi commit, gửi `direction`, `thesis` (10–2000 ký tự), `invalidation` (tối đa 1000, tối thiểu 5 với LONG/SHORT), `confidence` (số nguyên 1–5) và `risk_note` tùy chọn (tối đa 500). Server điền danh tính, clock, thời gian và fingerprint.

Khi `ROUND_ALREADY_LOCKED` hoặc `DECISION_ALREADY_COMMITTED`, tải lại round thay vì tiếp tục cho gửi. Phân biệt đang tải, chưa có dữ liệu, lỗi có mã và dữ liệu đã tải. Đừng dùng mảng rỗng khi đang niêm phong để kết luận chưa ai commit.

## F10–F11, F14–F15 · Giá và nguồn dữ liệu

- Giữ nhãn `SYNTHETIC MARKET DATA — NOT REAL NAS100` cạnh giá giả lập ở mọi kích thước. Hiện biến động thị trường, loại bỏ cách diễn giải thành P&L hay tỷ lệ thắng thật. Ghi rõ nội dung mẫu và phòng demo.
- Trong replay, định dạng số nguyên ticks bằng dấu, phần nguyên và phần dư có đủ `price_scale` chữ số. Ví dụ `-7` với scale 2 thành `-0.07`, `125` với scale 0 thành `125`. Thời gian nến theo UTC, sự kiện người dùng theo giờ địa phương.
- Hai API công khai `/markets/{symbol}/orderbook` và `/markets/{symbol}/trades` trả `price` và `quantity` dạng chuỗi thập phân. Giữ độ chính xác gốc. Tách nguồn này khỏi replay có giới hạn clock. Không lấy giá công khai để lấp nến thiếu.
- Ở 360px, kiểm tra nhãn, giá dài, nút xác nhận và trạng thái lỗi. Xem [hướng dẫn hiển thị](design-system.md).

## Kịch bản hai phiên

Mở hai phiên độc lập A (owner) và B (member) trong cùng phòng. B commit trước, A chỉ thấy trạng thái B. A commit tiếp, cả hai vẫn chưa đọc được bài của nhau. Sau khi A lock, B được chấm A một lần và không thể chấm mình. Kiểm tra clock trước và sau khi A reveal. Sau complete, tải lại trang và xác nhận vòng cũ vẫn chỉ đọc.
