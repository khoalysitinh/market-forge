# Market Forge — Đăng ký, đăng nhập và tiếp tục đăng ký

**Trạng thái.** Đặc tả để triển khai sau. Các màn hình, API và trường DB dưới đây là thiết kế đề xuất.

## 1. Luồng đăng ký

**Gmail → Mã xác nhận Gmail → Mật khẩu → Thông tin cá nhân → Xác nhận**

| Bước | Màn hình | Các trường theo thứ tự | Điều kiện sang bước tiếp theo |
|---|---|---|---|
| 1 | `/signup` | Gmail | Khi mở trang chỉ hiện một ô Gmail. Khi bấm **Tiếp tục**, Go kiểm tra địa chỉ `@gmail.com`, lưu hồ sơ đăng ký tạm và yêu cầu gửi mã qua email. |
| 2 | `/signup/verify-email` | Passcode | Mã gửi qua Gmail đúng, còn hạn và chưa được sử dụng. Go ghi thời điểm xác nhận email. Luồng này dùng mã do Market Forge gửi. |
| 3 | `/signup/password` | Mật khẩu, nhập lại mật khẩu | Nút **Tiếp theo** khả dụng khi mật khẩu có ít nhất 10 ký tự, tối đa 72 byte theo bcrypt hiện tại, và hai ô khớp. Go kiểm tra lại điều kiện, lưu hash và chuyển sang bước thông tin. |
| 4 | `/signup/profile` | Quốc gia → Họ và tên → Số điện thoại → Đồng ý điều khoản | Nút **Xác nhận** chỉ sáng và bấm được khi tất cả trường hợp lệ và người dùng đã tích đồng ý. Go kiểm tra lại dữ liệu và tiến độ trước khi tạo tài khoản. |

### Form thông tin cá nhân

- **Quốc gia.** Ô đầu tiên là danh sách quốc gia có tìm kiếm, mặc định ở trạng thái **Chọn quốc gia**. Mỗi lựa chọn có tên, mã quốc gia ISO 3166-1 alpha-2 và đầu số gọi quốc tế. Gửi mã quốc gia, chẳng hạn `VN`, để lưu vào `users.country_code`.
- **Họ và tên.** Bắt buộc, từ 1 đến 64 ký tự sau khi bỏ khoảng trắng đầu cuối. Lưu vào `display_name`, là tên hiển thị trong cộng đồng.
- **Số điện thoại.** Khi chọn Việt Nam, ô điện thoại hiện sẵn `+84`. Khi đổi quốc gia, cập nhật đầu số và yêu cầu kiểm tra lại phần số đã nhập. Khi dán một số quốc tế, kiểm tra số với quốc gia đã chọn và báo nếu chúng không khớp. Backend kiểm tra số theo quốc gia và lưu dạng E.164. Ví dụ số nội địa Việt Nam bắt đầu bằng `091…` được chuẩn hóa thành `+8491…`.
- **Điều khoản.** Checkbox mặc định chưa chọn, có liên kết đến điều khoản và chính sách quyền riêng tư. Server ghi phiên bản nội dung mà người dùng đã đồng ý cùng thời điểm xác nhận. Trong lúc gửi form, khóa nút **Xác nhận** để tránh bấm lặp.
- **Username.** Giữ làm định danh hồ sơ và cộng đồng. Go tự sinh username duy nhất khi tạo tài khoản, ưu tiên tên hiển thị đã chuẩn hóa và thêm hậu tố nếu trùng. Nếu tên không chuyển được sang ký tự hợp lệ, dùng định danh sinh ngẫu nhiên. Gmail và số điện thoại không được đưa vào username.

### Hoàn tất đăng ký

Go chỉ tạo dòng `users` sau khi Gmail đã xác nhận, mật khẩu đã đặt, thông tin cá nhân hợp lệ và người dùng đã đồng ý điều khoản. Trong cùng transaction, Go tạo user, đánh dấu hồ sơ đăng ký đã hoàn tất và tạo phiên đăng nhập. Cookie `mf_session` chỉ được trả sau khi transaction commit. `users.created_at` là thời điểm tài khoản chính thức được tạo.

Số điện thoại là trường bắt buộc trong form thông tin. Sau khi tạo tài khoản, người dùng có thể xác nhận số bằng SMS trong hồ sơ để bật đăng nhập bằng số đó. Họ dùng Gmail để đăng nhập trong thời gian chờ xác nhận số.

## 2. Đăng nhập và quay lại đúng bước còn thiếu

Form login nhận **email hoặc số điện thoại đã xác nhận**, rồi nhập mật khẩu. Username không dùng để đăng nhập. Nếu đăng ký chưa xong, Go đọc bước đã lưu trong MariaDB. Frontend chuyển trang theo bước Go trả về sau khi kiểm tra bằng chứng phù hợp.

| Tiến độ trong DB | Cách tiếp tục khi quay lại | Trang đích |
|---|---|---|
| `PENDING_EMAIL` | Nhập Gmail ở trang login và chọn **Tiếp tục đăng ký bằng mã Gmail**. Dùng mã còn hạn hoặc yêu cầu gửi lại. | `/signup/verify-email` |
| `PENDING_PASSWORD` | Nếu cookie đăng ký còn hiệu lực và đã xác nhận Gmail, tiếp tục ngay. Nếu đã đóng trình duyệt, đổi thiết bị hoặc cookie hết hạn, chọn **Tiếp tục đăng ký bằng mã Gmail** để lấy lại quyền đặt mật khẩu. | `/signup/password` sau khi Go xác nhận quyền tiếp tục |
| `PENDING_PROFILE` | Nhập Gmail và mật khẩu đã đặt. Sau khi mật khẩu đúng, Go cấp phiên đăng ký giới hạn cho bước thông tin. | `/signup/profile` |
| Đã tạo user `ACTIVE` | Nhập Gmail, hoặc số điện thoại đã xác nhận, cùng mật khẩu đúng. | Trang sau đăng nhập |

Liên kết **Tiếp tục đăng ký bằng mã Gmail** xuất hiện cho mọi người dùng Gmail ở bước đăng nhập, kể cả khi hệ thống chưa biết họ có hồ sơ đăng ký tạm hay không. Hai bước đầu chưa có mật khẩu nên Gmail passcode là cách lấy lại quyền tiếp tục. Sau khi đã đặt mật khẩu, hồ sơ đang dở chỉ tiếp tục bằng mật khẩu đúng. Phản hồi công khai giữ thông báo chung trước khi người dùng chứng minh quyền sở hữu hoặc nhập đúng mật khẩu. Truy cập trực tiếp các URL từng bước cũng phải qua kiểm tra trạng thái và cookie của Go.

Nếu người dùng đã xác nhận Gmail nhưng chưa đặt mật khẩu, mã Gmail mới chỉ khôi phục phiên đăng ký và đưa họ trở lại bước mật khẩu. Go giữ nguyên tiến độ đã lưu. Nếu người dùng thoát ở form thông tin, hệ thống đưa họ về đúng form đó. Bản đầu tiên lưu tiến độ đến cấp bước, còn các trường đang nhập dở ở form thông tin sẽ được nhập lại.

### Quyền của từng phiên và trang quay lại

Migration `0008_signup_session_proof.sql` bổ sung `signup_sessions.proof`: `NONE` khi mới xin mã, `EMAIL` sau khi phiên xác nhận Gmail thành công, `PASSWORD` sau khi đặt mật khẩu hoặc nhập đúng mật khẩu để tiếp tục bước thông tin. Các phiên cũ được thu hồi vì chưa có bằng chứng riêng. Không sửa các migration đã áp dụng.

Go kiểm tra cả `step`, `proof`, thời hạn, trạng thái thu hồi và `completed_user_id`. Địa chỉ email đã xác nhận trong hồ sơ không chứng minh rằng một phiên mới vừa xin mã đã xác nhận email. Mã mới ở bước `PENDING_PASSWORD` phải được kiểm tra thật trước khi nâng quyền phiên; không đặt lại tiến độ. Bước thông tin chỉ nhận phiên `PASSWORD`. Sau khi hoàn tất, thu hồi mọi phiên đăng ký của hồ sơ.

`GET /api/v1/auth/signup/status` được gọi khi mở lại các trang signup để chuyển tới bước được phép. Link tiếp tục bằng Gmail xuất hiện cho mọi địa chỉ Gmail; yêu cầu mã cho hồ sơ đã đặt mật khẩu/hoàn tất cũng trả phản hồi chung, không cấp quyền thay thế mật khẩu.

Frontend giữ `returnTo` qua các bước, gồm pathname, query và hash của trang trước khi mở login. Chỉ chấp nhận route nội bộ hợp lệ, loại URL ngoài và trang auth. Sau khi đăng nhập hoặc hoàn tất form thông tin thành công mới quay về đích này; thiếu đích thì về `/`. Dữ liệu nhập dở trong form thông tin không được lưu.

## 3. Thiết kế DB đề xuất

### Bảng `users` — tài khoản đã hoàn tất

| Cột | Kiểu MariaDB đề xuất | Quy tắc |
|---|---|---|
| `id` | `BIGINT UNSIGNED` | `PRIMARY KEY`, tự tăng. Giữ kiểu và ID của các tài khoản hiện có. |
| `username` | `VARCHAR(32)` | `NOT NULL`, `UNIQUE`. Go tự sinh cho tài khoản mới. |
| `display_name` | `VARCHAR(64)` | `NOT NULL`. Lấy từ Họ và tên. |
| `email` | `VARCHAR(254)` | Địa chỉ Gmail đã xác nhận, dùng để gửi thư và hiển thị trong hồ sơ riêng. |
| `email_canonical` | `VARCHAR(254)`, đối chiếu nhị phân | Duy nhất. Đăng ký, xác nhận và đăng nhập dùng cùng quy tắc chuẩn hóa. Bỏ khoảng trắng đầu cuối và viết thường phần tên miền. Giữ dấu chấm và hậu tố `+` của địa chỉ nhập vào. |
| `email_verified_at` | `DATETIME(6)` | Thời điểm email hiện tại được xác nhận. Bắt buộc đối với tài khoản tạo theo luồng mới. |
| `password_hash` | `VARCHAR(255)` | `NOT NULL`. Chỉ lưu hash mật khẩu. |
| `country_code` | `CHAR(2)`, ASCII | Quốc gia do người dùng chọn, chẳng hạn `VN`. Bắt buộc khi hoàn thành đăng ký mới. Nếu giữ tài khoản cũ, cho phép `NULL` trong giai đoạn bổ sung hồ sơ. |
| `phone_e164` | `VARCHAR(16)`, ASCII | Số điện thoại chuẩn hóa, gồm dấu `+` và tối đa 15 chữ số. Bắt buộc khi hoàn thành đăng ký mới. |
| `phone_verified_at` | `DATETIME(6) NULL` | Ban đầu là `NULL`. Ghi sau khi xác nhận SMS thành công. |
| `verified_phone_e164` | Cột tính tự động, `VARCHAR(16)` | Có giá trị bằng `phone_e164` khi đã xác nhận SMS, còn lại là `NULL`. Đặt `UNIQUE` để mỗi số đã xác nhận chỉ dùng đăng nhập cho một tài khoản. Số nhập ở form nhưng chưa xác nhận không giữ chỗ. |
| `status` | `ENUM('ACTIVE','DISABLED')` | Tài khoản mới hoàn tất bắt đầu ở `ACTIVE`. |
| `terms_version` | `VARCHAR(32)` | Phiên bản điều khoản đã đồng ý. |
| `privacy_version` | `VARCHAR(32)` | Phiên bản chính sách quyền riêng tư đã đồng ý. |
| `accepted_at` | `DATETIME(6)` | Thời điểm server ghi nhận đồng ý điều khoản. |
| `created_at` | `DATETIME(6)` | Ngày tạo tài khoản chính thức, tại lần xác nhận form thông tin thành công. |
| `updated_at` | `DATETIME(6)` | Thời điểm cập nhật hồ sơ hoặc trạng thái gần nhất. |
| `last_login_at` | `DATETIME(6) NULL` | Lần cấp phiên đăng nhập thành công gần nhất. |
| `birthday` | `DATE NULL` | Ngày sinh, bổ sung sau trong hồ sơ. |
| `avatar_url` | `VARCHAR(2048) NULL` | Link ảnh HTTPS. Hiện chữ cái đầu của tên khi thiếu ảnh hoặc ảnh lỗi. |
| `bio` | `VARCHAR(280) NULL` | Giới thiệu ngắn, tùy chọn. |

Country code ghi nhận lựa chọn quốc gia trong hồ sơ. Đầu số điện thoại được sinh từ danh mục quốc gia trên form và đã có trong số E.164. Email, số điện thoại và ngày sinh chỉ trả về cho chủ tài khoản. Các mốc thời gian do Go ghi theo UTC.

### Các bảng hỗ trợ tiến độ đăng ký

| Bảng | Mục đích và dữ liệu chính |
|---|---|
| `signup_registrations` | Giữ hồ sơ tạm theo Gmail đã chuẩn hóa. Lưu `id`, `email`, `email_canonical`, `step`, `email_verified_at`, `password_hash` có thể trống, thời điểm tạo và cập nhật. Khi hoàn thành, ghi liên kết tới `users.id` và xóa hash mật khẩu khỏi hồ sơ tạm trong cùng transaction. |
| `email_verifications` | Gắn với hồ sơ đăng ký tạm. Lưu dấu kiểm tra mã, thời hạn, số lần thử, thời điểm gửi và thời điểm đã dùng. Tạo mã mới làm mã cũ mất hiệu lực. |
| `signup_sessions` | Giữ dấu băm token cookie đăng ký và thời hạn. Mỗi phiên chỉ được thực hiện bước mà người dùng đã chứng minh đủ quyền. Phiên này chưa có quyền truy cập API của thành viên. |

Migration tương lai cần xác định cách bổ sung Gmail hoặc số điện thoại đã xác nhận cho tài khoản cũ trước khi bật login mới. Giữ ID và các quan hệ hiện có. Dữ liệu cũ thiếu quốc gia, số điện thoại hoặc thông tin đồng ý điều khoản có thể để trống trong giai đoạn chuyển đổi. Không suy ra quốc gia từ số điện thoại và không tự đánh dấu email hay số cũ đã xác nhận.

## 4. API dự kiến

| API | Hành vi |
|---|---|
| `POST /api/v1/auth/signup/start` | Nhận Gmail, bắt đầu hoặc tiếp tục luồng lấy mã. Yêu cầu lặp giữ nguyên tiến độ đã có. |
| `POST /api/v1/auth/signup/verify-email` | Xác nhận mã Gmail. Lần đầu chuyển sang bước mật khẩu, lần quay lại khôi phục quyền tiếp tục theo bước đang lưu. |
| `POST /api/v1/auth/signup/resend-email-code` | Gửi mã Gmail mới theo giới hạn gửi lại. |
| `POST /api/v1/auth/signup/password` | Kiểm tra quyền đã xác nhận Gmail và đang ở bước mật khẩu, rồi lưu hash. |
| `POST /api/v1/auth/signup/complete` | Nhận quốc gia, tên, điện thoại và thông tin đồng ý điều khoản. Tạo tài khoản trong transaction. |
| `GET /api/v1/auth/signup/status` | Trả bước kế tiếp cho cookie đăng ký hợp lệ khi tải lại trang. |
| `POST /api/v1/auth/login` | Nhận `identifier` và mật khẩu. Go cấp phiên thành viên cho tài khoản đã hoàn tất, hoặc trả bước thông tin sau khi xác thực đúng mật khẩu của một hồ sơ đăng ký dở. |

Gmail passcode đề xuất dùng 6 chữ số, hiệu lực 10 phút. Mỗi mã thử tối đa 5 lần, gửi lại cách ít nhất 60 giây và có giới hạn tổng theo tài khoản và IP. Mã lưu dạng HMAC với bí mật phía Go. Cookie đăng ký dùng token ngẫu nhiên, `HttpOnly`, có thời hạn và dùng riêng với cookie thành viên. Go khóa bản ghi khi tiêu thụ mã hoặc hoàn tất để hai request đồng thời chỉ tạo một tài khoản. Mật khẩu, passcode và token không xuất hiện trong URL hay log.

## 5. Gợi ý giao diện và nhật ký

- Hiện tiến độ 4 bước. Ở màn hình mã, hiển thị Gmail đã che một phần, hỗ trợ dán cả mã và có nút **Gửi lại mã** kèm thời gian chờ.
- Có nút **Đổi Gmail** ở bước mã. Đổi địa chỉ sẽ bắt đầu luồng xác nhận cho Gmail mới. Sau khi tải lại trang, giao diện lấy bước tiếp theo từ Go để giữ đúng tiến độ của hồ sơ.
- Ghi các sự kiện bắt đầu đăng ký, đã gửi mã Gmail, đã xác nhận Gmail, đã đặt mật khẩu và đã hoàn thành đăng ký. Sự kiện trước khi tạo user gắn với `registration_id`. Sau khi đã có tài khoản, ghi các sự kiện đăng nhập thành công, đăng xuất và xác nhận số bằng `user_id`. Payload log chỉ cần loại sự kiện, ID và thời gian.

## 6. Tiêu chí nghiệm thu

- Mở trang đăng ký chỉ thấy ô Gmail và nút **Tiếp tục**. Xác nhận mã thành công mới thấy form mật khẩu. Form mật khẩu hợp lệ mới mở form thông tin.
- Form thông tin có đúng thứ tự Quốc gia, Họ và tên, Số điện thoại, Điều khoản. Chọn Việt Nam hiện `+84`. Nút **Xác nhận** chỉ bật khi mọi điều kiện đều đạt.
- Thoát trước hoặc sau bước xác nhận Gmail có thể quay lại qua mã Gmail. Thoát sau khi đặt mật khẩu, đăng nhập bằng Gmail và mật khẩu đúng sẽ vào form thông tin.
- Thử mở thẳng URL bước sau khi chưa đủ điều kiện sẽ được đưa về bước phù hợp. Mã cũ, sai hoặc hết hạn không làm tiến độ nhảy bước.
- Chỉ lần xác nhận form thông tin thành công mới tạo dòng `users`, ghi `country_code`, ngày tạo tài khoản và cấp phiên thành viên. Gửi lại hoặc gửi đồng thời không tạo tài khoản trùng.
- Sau khi hoàn tất, Gmail và mật khẩu đăng nhập được. Số điện thoại chỉ đăng nhập được sau xác nhận SMS. Username không xác thực được.
