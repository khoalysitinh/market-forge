# Review thay đổi frontend

Với yêu cầu review, trả phát hiện và bằng chứng. Chỉ sửa các vấn đề khi người dùng yêu cầu. Nếu có cả review và sửa, giữ lại mô tả lỗi gốc để đối chiếu sau sửa.

## Chọn phạm vi

- Với diff, xác định mốc so sánh, phần staged, unstaged và file mới liên quan. Đọc cả caller của đoạn thay đổi. Phân biệt lỗi do diff gây ra với giới hạn đã có.
- Với một màn hình đang tồn tại, bắt đầu từ URL và theo luồng dữ liệu đến component. Với đề xuất kiến trúc, kiểm tra ADR liên quan và nêu rõ giả định chưa xác minh.
- Đọc [quy tắc nghiệp vụ](../references/product-invariants.md) cho replay, [API](../references/api-integration.md) cho thao tác mạng và [giao diện](../references/design-system.md) cho thay đổi trực quan. Dùng `web-design-guidelines` khi audit UI.

## Ưu tiên theo tác động

| Mức | Khi nào dùng | Ví dụ |
|---|---|---|
| Nghiêm trọng | Lộ dữ liệu hoặc phá tính toàn vẹn phiên luyện tập | Xem quyết định của người khác khi sealed, hiển thị hồ sơ của phiên cũ |
| Cao | Luồng chính hỏng hoặc ghi sai dữ liệu | Thử lại tạo thao tác trùng, mất bản nháp khi lưu lỗi, build hỏng do thay đổi |
| Trung bình | Có điều kiện tái hiện và ảnh hưởng rõ tới một nhóm người dùng | Nút xác nhận bị cắt ở 360px, không thoát dialog bằng bàn phím |
| Thấp | Tác động hẹp, có lý do cụ thể để sửa | Thông báo sai tên trường khiến người dùng phải thử lại |

## Cách báo cáo

Mỗi phát hiện gồm mức độ, file và dòng, điều kiện kích hoạt, hành vi quan sát được, hậu quả và hướng sửa nhỏ nhất. Dẫn chứng bằng đoạn mã, hợp đồng hoặc kết quả chạy. Đánh dấu giả thuyết chưa xác minh. Không đưa sở thích định dạng vào danh sách lỗi.

Ví dụ khi diff thay khóa retry bằng UUID mới ở mỗi lần gọi:

> **Cao · BioEditorDialog.saveBio** — Nếu server đã ghi nhưng mạng ngắt trước phản hồi, lần bấm lại nhận khóa khác. Server sẽ coi đây là thao tác mới. Giữ khóa cùng bản nháp đến khi thành công hoặc nội dung thay đổi. Kiểm tra với hai request cùng payload sau timeout.

Nếu chưa thấy lỗi, nêu phạm vi đã đọc, những bước đã thực hiện và khoảng trống bằng chứng cụ thể, ví dụ chỉ kiểm tra HTML tĩnh nên chưa xác nhận vòng focus khi mở dialog.
