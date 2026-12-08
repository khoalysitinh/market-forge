## 1. Nhóm Tìm lỗi & Tấn công kiểm thử (Testing / Pentest)
| Tên Skill | Công dụng chính | Khi nào nên gọi? |
| --- | --- | --- |
| `find-security-vulnerabilities-in-code` | Rà soát bảo mật mã nguồn (white-box): phân tích luồng dữ liệu, route, check phân quyền (IDOR, injection, XSS, SSRF, lộ secrets, lỗi logic...). | Ngay sau khi viết xong code (ví dụ `login`, `signup`) mà chưa cần bật server. |
| `web-app-penetration-testing` | Pentest ứng dụng web đang chạy (localhost/staging): dò bề mặt web, thử bypass xác thực/phân quyền và tạo PoC chứng minh lỗi khai thác được thật. | Khi đã bật server local/staging và muốn giả lập hacker tấn công trực tiếp vào web. |
| `api-security-testing` | Kiểm thử bảo mật chuyên sâu cho API (REST, GraphQL, gRPC) theo OWASP API Top 10 (BOLA/IDOR, mass assignment, broken auth, SSRF...). | Khi muốn test riêng các endpoint backend API (như `/api/auth/login`, `/api/users`). |
| `owasp-top-10-testing` | Kiểm thử lần lượt từng nhóm lỗ hổng theo bộ tiêu chuẩn OWASP Top 10 và xác thực bằng PoC. | Khi muốn rà soát toàn diện theo chuẩn OWASP trước khi release. |
| `application-security-testing` | Đánh giá AppSec tổng thể cho toàn sản phẩm, kết hợp giữa source code, app đang chạy và quy trình phát triển. | Khi muốn audit tổng thể cả dự án thay vì chỉ 1 phần nhỏ. |

## 2. Nhóm Vận hành Strix & Vá lỗi (Workflow / Fix / CI)

| Tên Skill | Công dụng chính | Khi nào nên gọi? |
| --- | --- | --- |
| `penetration-testing-with-strix` | Dạy Codex cách gọi trực tiếp lệnh Strix CLI (`strix -n --target ...`) trên máy (qua Docker) để chạy scan theo mục tiêu và ngân sách. | Khi muốn Codex tự động hóa việc chạy lệnh `strix` cục bộ. |
| `fix-security-vulnerabilities-with-strix` | Đọc báo cáo lỗ hổng từ Strix, truy vết đúng dòng code gây lỗi, sửa code vá lỗi và chạy kiểm tra lại để xác nhận đã fix xong. | Sau khi scan ra lỗi và bạn muốn Codex sửa code + verify lại. |
| `ci-security-scanning-with-strix` | Thiết lập quét bảo mật tự động trong CI/CD (ví dụ chạy kiểm tra mỗi khi mở Pull Request trên GitHub Actions). | Khi dự án đã ổn định và muốn tự động check bảo mật mỗi lần push/PR. |
| `managed-pentesting-with-strix` | Kết nối và chạy scan qua Strix Cloud (`app.strix.ai` / `strix cloud`) thông qua REST/CLI mà không cần chạy Docker trên máy cá nhân. | Khi máy yếu không muốn chạy Docker local hoặc dùng tài khoản Strix Cloud. |