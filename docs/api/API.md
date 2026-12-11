# MARKET FORGE API v1

Base path: `/api/v1`. JSON UTF-8. Thời gian ISO-8601 UTC. Giá là **số nguyên ticks**; giá thật = `ticks / 10^price_scale`.

## Quy ước chung

| Chủ đề | Quy tắc |
|---|---|
| Xác thực | Cookie `mf_session` (HttpOnly) do `POST /auth/login` đặt. Route đánh dấu 🔒 cần cookie, thiếu/sai → `401 UNAUTHENTICATED`. |
| CSRF | Mọi method không phải GET trên route 🔒 phải gửi header `X-CSRF-Token: <csrf_token>` (lấy từ login hoặc `/auth/me`). Sai/thiếu → `403 CSRF_TOKEN_INVALID`. |
| Body | Chỉ `Content-Type: application/json`, tối đa 64 KiB, đúng một object, **field lạ bị từ chối** (`400 INVALID_JSON`). Sai content type → `400 UNSUPPORTED_MEDIA_TYPE`. |
| Idempotency | Route ghi chú "idempotent" nhận header `Idempotency-Key` (1–128 ký tự ASCII nhìn thấy được). Cùng key + cùng request → trả kết quả cũ kèm `Idempotent-Replayed: true`. Cùng key + request khác → `409 IDEMPOTENCY_KEY_REUSED`. Key lưu theo user + operation. |
| Người ngoài phòng | Nhận `404` (không phải 403) để không lộ ID nào tồn tại. |
| Lỗi | `{"error": {"code": "ROUND_ALREADY_LOCKED", "message": "..."}}`. `code` là hợp đồng ổn định; `message` để người đọc. Lỗi nội bộ: `500 INTERNAL` kèm request id, không có chi tiết. |
| Request ID | Mọi response có header `X-Request-ID`; dùng để tìm log. |

Mã trạng thái: `200` OK · `201` Created · `204` No Content · `400` input sai định dạng · `401` chưa đăng nhập · `403` không có quyền · `404` không tồn tại/không thuộc phòng · `409` xung đột trạng thái/trùng · `422` đúng định dạng nhưng vi phạm luật nghiệp vụ · `500` lỗi server.

---

## Probes

### `GET /health`
Luôn `200 {"status":"ok"}` khi process sống (không kiểm tra DB).

### `GET /ready`
`200 {"status":"ready","migrations":8}` khi DB trả lời và mọi migration đã chạy; ngược lại `503 {"status":"not_ready","reason":"..."}`.

---

## Public markets

### `GET /news`

Public financial headlines supplied by Marketaux; no login is required. The API key stays on the backend and is read from `MF_MARKETAUX_API_KEY`. If it is not configured, the endpoint returns `503 NEWS_PROVIDER_NOT_CONFIGURED`.

Optional query parameters: `category` (`all`, `macro`, `stocks`, `forex`, `crypto`, `commodities`; default `all`), `search` (up to 100 characters), and `page` (1–100; 20 articles per page). Responses are cached by the backend briefly to reduce provider requests.

```json
{ "articles": [{ "id": "provider-id", "title": "...", "summary": "...", "source": "...",
  "sourceUrl": "https://...", "publishedAt": "2026-11-27T10:00:00Z", "category": "all",
  "entities": [{ "symbol": "BTC", "name": "Bitcoin", "type": "cryptocurrency" }] }],
  "page": 1, "hasMore": false, "updatedAt": "2026-11-27T10:01:00Z" }
```

The endpoint can also return `400 INVALID_NEWS_CATEGORY | NEWS_SEARCH_TOO_LONG | INVALID_NEWS_PAGE`, `429 NEWS_PROVIDER_RATE_LIMITED`, or `502 NEWS_PROVIDER_UNAVAILABLE`. A provider credential failure returns `503 NEWS_PROVIDER_AUTH_FAILED`.

### `GET /markets/{symbol}/orderbook`

Khách có thể lấy snapshot 20 mức giá mua và 20 mức giá bán từ Binance USDⓈ-M cho hợp đồng được chọn. Giá và khối lượng là chuỗi thập phân. `lastUpdateId` xác định snapshot này, nhưng endpoint không phát sự kiện cập nhật liên tục.

`200 { "symbol": "BTCUSDT", "lastUpdateId": 123, "bids": [{ "price": "1", "quantity": "2" }], "asks": [{ "price": "3", "quantity": "4" }] }` · `400 INVALID_MARKET_SYMBOL`.

### `GET /markets/{symbol}/trades`

Khách có thể lấy tối đa 20 mục giao dịch gộp gần nhất của một hợp đồng Binance USDⓈ-M, mới nhất trước. Mỗi mục có `id` dạng chuỗi, `price` và `quantity` dạng chuỗi thập phân từ sàn, `time` là Unix timestamp theo mili giây và `side` là `buy` hoặc `sell` theo phía chủ động khớp.

`200 {"trades":[...]}` · `400 INVALID_MARKET_SYMBOL`.

## Auth

### `POST /auth/signup/start`
Bắt đầu đăng ký bằng Gmail hoặc gửi lại mã khi hồ sơ còn ở bước xác nhận email. Body:
```json
{ "email": "you@gmail.com" }
```
- Chỉ chấp nhận địa chỉ `@gmail.com`. Mã xác nhận có 6 chữ số, hiệu lực 10 phút; mỗi email chỉ gửi lại sau ít nhất 60 giây.
- `202 { "next_step": "VERIFY_EMAIL" }` và đặt cookie đăng ký `mf_signup` (HttpOnly, Path `/api/`, hết hạn sau 24 giờ).
- `400 INVALID_GMAIL` · `409 SIGNUP_CODE_WAIT` nếu gửi quá sớm · `409 SIGNUP_ALREADY_ADVANCED` nếu hồ sơ đã qua bước nhập mật khẩu.
- Cần cấu hình SMTP Gmail và `MF_SIGNUP_CODE_HMAC_SECRET` (ít nhất 32 bytes). Mã chỉ lưu dưới dạng HMAC trong DB.

### `POST /auth/signup/verify-email`
Body `{ "code": "123456" }`. Yêu cầu cookie `mf_signup` được cấp bởi `/auth/signup/start`.
- Mã có tối đa 5 lần nhập. Khi hợp lệ, đánh dấu email đã xác nhận, cập nhật bước sang `PENDING_PASSWORD`, và trả `200 { "next_step": "PENDING_PASSWORD" }`. Nếu đã xác nhận trước đó, trả bước đang làm để tiếp tục.
- `400 INVALID_PASSCODE` · `401 SIGNUP_SESSION_INVALID` · `409 PASSCODE_EXPIRED | PASSCODE_ATTEMPTS_EXCEEDED`.

### `POST /auth/signup/password`
Body `{ "password": "..." }`. Yêu cầu cookie `mf_signup` và email đã xác nhận.
- Mật khẩu phải dài 8–64 ký tự, tối đa 72 bytes (giới hạn bcrypt), có chữ hoa, chữ thường, số và ký tự đặc biệt.
- Lưu mật khẩu dạng bcrypt, cập nhật bước sang `PENDING_PROFILE`, trả `200 { "next_step": "PENDING_PROFILE" }`. Nếu request lặp sau khi đã lưu mật khẩu, trả bước hiện tại.
- `400 INVALID_PASSWORD` · `401 SIGNUP_SESSION_INVALID` · `409 SIGNUP_STEP_CONFLICT`.

### `POST /auth/signup/complete`
Yêu cầu cookie `mf_signup` còn hạn và hồ sơ ở `PENDING_PROFILE`.
```json
{ "country_code": "VN", "display_name": "Nguyễn Văn An", "phone": "0912345678", "birthday": "1995-04-23",
  "accept_terms": true, "terms_version": "2026-12-04", "privacy_version": "2026-12-04" }
```
- Kiểm tra số điện thoại theo quốc gia, lưu E.164; số điện thoại chưa được xác nhận SMS. Tên dài 1–64 ký tự. `birthday` tùy chọn, theo định dạng `YYYY-MM-DD` và không được là ngày trong tương lai. Phiên bản điều khoản và quyền riêng tư phải khớp phiên bản server; đây là mã phiên bản ban đầu, cần gắn với nội dung pháp lý được hiển thị trước khi công bố.
- Tạo user với role `USER`, username tự sinh từ tên kèm hậu tố ngẫu nhiên, UUID công khai. Chỉ lưu hash mật khẩu, xóa hash khỏi hồ sơ tạm sau khi tạo user.
- Tạo phiên thành viên và thu hồi các phiên đăng ký trong cùng transaction. `201` trả cùng cấu trúc login (`user`, `csrf_token`, `expires_at`), đặt cookie `mf_session`, xóa cookie `mf_signup`. Request lặp bằng cookie đăng ký cũ trả `401 SIGNUP_SESSION_INVALID`; kiểm tra `/auth/me` nếu mất phản hồi sau khi commit.
- `400 INVALID_COUNTRY | INVALID_PHONE | INVALID_BIRTHDAY | INVALID_DISPLAY_NAME | TERMS_ACCEPTANCE_REQUIRED` · `401 SIGNUP_SESSION_INVALID` · `409 SIGNUP_STEP_CONFLICT | EMAIL_ALREADY_REGISTERED`.

### `POST /auth/register`
```json
{ "username": "khoa_01", "password": "at least 10 chars", "display_name": "Khoa" }
```
- `username`: 3–32 ký tự `[a-z0-9_]` (tự chuyển chữ thường). `password`: ≥10 ký tự, ≤72 byte. `display_name`: 1–64, mặc định = username.
- `201 {"user": User}` · `400 INVALID_USERNAME | INVALID_PASSWORD | INVALID_DISPLAY_NAME` · `409 USERNAME_TAKEN`.

### `GET /auth/signup/status`
Yêu cầu cookie `mf_signup`. Trả `{ "next_step": "VERIFY_EMAIL | PENDING_PASSWORD | PENDING_PROFILE", "email": "..." }` theo cả tiến độ hồ sơ và bằng chứng của phiên. Phiên chưa xác nhận không được đi thẳng tới bước đặt mật khẩu dù hồ sơ đã xác nhận từ trước. Phiên hết hạn, bị thu hồi, đã hoàn tất hoặc thiếu quyền bước thông tin: `401 SIGNUP_SESSION_INVALID`.

### `POST /auth/login`
```json
{ "identifier": "you@gmail.com", "password": "..." }
```
Hoặc số điện thoại đã xác nhận SMS dạng E.164; số nội địa cần thêm `country_code`, ví dụ `VN`. Không nhận username.
- User `ACTIVE`, email đã xác nhận và mật khẩu đúng: `200` + cookie `mf_session`; body `{ "user": User, "csrf_token": "...", "expires_at": "..." }`. Cập nhật `last_login_at`.
- Hồ sơ `PENDING_PROFILE`: chỉ Gmail và mật khẩu đúng mới cấp cookie `mf_signup` có quyền tiếp tục form thông tin, body `200 { "next_step": "PENDING_PROFILE" }`. Không cấp phiên thành viên.
- Hai bước chưa đặt mật khẩu tiếp tục qua mã Gmail từ liên kết luôn xuất hiện khi nhập Gmail. Mất phiên ở bước mật khẩu phải xác nhận mã mới; không chỉ dựa vào `email_verified_at` của hồ sơ.
- `401 INVALID_CREDENTIALS` cho sai mật khẩu, không có tài khoản, số chưa xác nhận hoặc tài khoản bị vô hiệu hóa. Không trả tiến độ đăng ký khi chưa chứng minh quyền sở hữu.
- Frontend giữ `returnTo` nội bộ xuyên suốt login/signup và quay lại sau khi cấp phiên thành viên; URL ngoài hoặc trang auth được thay bằng `/`.

### `POST /auth/logout` 🔒
Thu hồi session, xoá cookie. `204`.

### `GET /auth/me` 🔒
`200` cùng shape với login (dùng để lấy lại `csrf_token` sau khi tải lại trang).

`User = { public_id, username, display_name, created_at }` — `public_id` là UUID ngẫu nhiên; ID số nội bộ không được trả trong đối tượng user.

### `GET /me/profile` 🔒

`200` trả thông tin liên hệ của tài khoản đang đăng nhập. Phản hồi có `Cache-Control: no-store`.

```json
{
  "public_id": "e388f9ad-e59b-48ee-88e0-01a18d9da935",
  "email": "user@example.com",
  "email_verified": true,
  "phone_e164": "+84912345678",
  "phone_verified": false,
  "country_code": "VN",
  "birthday": null,
  "bio": null
}
```

`email`, `phone_e164`, `country_code`, `birthday` và `bio` có thể là `null`. Trạng thái xác minh dựa trên dữ liệu đã lưu. Phiên thiếu hoặc hết hạn trả `401 UNAUTHENTICATED`.

### `PATCH /me/profile` 🔒

`{ "bio": "Trader đang học hỏi" }` cập nhật tiểu sử cho tài khoản đang đăng nhập và trả về cùng `AccountProfile` như `GET /me/profile`. Tiểu sử được trim khoảng trắng đầu/cuối; chuỗi rỗng sẽ xóa tiểu sử và trả `bio: null`. Giới hạn 300 Unicode ký tự, tính theo rune. Hỗ trợ `Idempotency-Key`; cùng key và nội dung sẽ không lặp thao tác, dùng cùng key với nội dung khác trả `409 IDEMPOTENCY_KEY_REUSED`. Thiếu/null `bio` trả `400 BIO_REQUIRED`; quá giới hạn trả `400 BIO_TOO_LONG`; phiên thiếu hoặc hết hạn trả `401 UNAUTHENTICATED`. Yêu cầu thay đổi cần `X-CSRF-Token` hợp lệ.

---

## Rooms

### `POST /rooms` 🔒 idempotent
`{ "name": "Morning session" }` (1–80 ký tự) → `201 RoomDetail` · `400 INVALID_ROOM_NAME`.
Người tạo là `OWNER`. Event `ROOM_CREATED`.

### `GET /rooms` 🔒
`200 {"rooms": Room[]}` — các phòng mình là thành viên, mới nhất trước.

### `POST /rooms/join` 🔒
`{ "invite_code": "EDJSBR3K2Z" }` (không phân biệt hoa thường)
- `201 RoomDetail` khi mới tham gia (event `MEMBER_JOINED`), `200 RoomDetail` khi đã là thành viên.
- `404 INVITE_CODE_NOT_FOUND`.

### `GET /rooms/{id}` 🔒 member
`200 RoomDetail` · `404 ROOM_NOT_FOUND`.

```text
Room       = { id, name, owner_id, invite_code, status: "ACTIVE"|"ARCHIVED", created_at }
RoomDetail = { room: Room, my_role: "OWNER"|"MEMBER", members: [{ user_id, username, display_name, role, joined_at }] }
```

### `GET /rooms/{id}/events?after=0&limit=500` 🔒 member
Audit timeline, cũ nhất trước, `sequence > after`.
```json
{ "events": [ { "id": 1, "room_id": 1, "sequence": 1, "type": "ROOM_CREATED", "actor_id": 3,
                "subject_type": "ROOM", "subject_id": 1, "payload": {"name": "..."}, "created_at": "..." } ] }
```
Loại event: `ROOM_CREATED, MEMBER_JOINED, TRIAL_CREATED, TRIAL_STARTED, ROUND_OPENED, DECISION_COMMITTED, ROUND_LOCKED, REVIEW_SUBMITTED, MARKET_REVEALED, ROUND_COMPLETED, TRIAL_FINISHED`.

---

## Trials

### `POST /rooms/{id}/trials` 🔒 OWNER, idempotent, không body
Sinh dataset giả lập 600 nến M1 (seed bí mật), tạo trial `CREATED` với clock = 119 (120 nến warm-up).
- `201 TrialView` · `403 OWNER_ONLY` · `404 ROOM_NOT_FOUND` · `409 ACTIVE_TRIAL_EXISTS` (đã có trial chưa FINISHED).

### `GET /rooms/{id}/trials` 🔒 member
`200 {"trials": Trial[]}`.

### `GET /trials/{id}` 🔒 member
`200 TrialView` · `404 TRIAL_NOT_FOUND`.

```text
Trial     = { id, room_id, dataset_id, dataset_fingerprint, engine_version, status: "CREATED"|"RUNNING"|"FINISHED",
              clock_index, round_bars, created_by, created_at, updated_at }
TrialView = { trial: Trial,
              dataset: { id, label, symbol, timeframe, generator_version, start_time, candle_count, price_scale, fingerprint },
              clock_time,            // open time của nến tại clock_index
              my_role, rounds: Round[], current_round_id: number|null }
```
`dataset` **không bao giờ** chứa seed.

### `POST /trials/{id}/start` 🔒 OWNER, không body
`CREATED → RUNNING`, mở round 1. Lặp lại khi đã RUNNING → `200` (no-op).
- `200 TrialView` · `403 OWNER_ONLY` · `404` · `409 TRIAL_FINISHED`.

### `GET /trials/{id}/candles` 🔒 member
Trả **mọi** nến `seq ≤ clock_index` và không gì khác. Query param bị bỏ qua.
```json
{ "trial_id": 1, "clock_index": 119, "label": "SYNTHETIC MARKET DATA — NOT REAL NAS100",
  "symbol": "SYN-IDX", "timeframe": "M1", "price_scale": 2,
  "candles": [ { "seq": 0, "open_time": "2000-01-03T14:30:00Z", "o": 1800000, "h": 1800412, "l": 1799650, "c": 1800120, "v": 312 } ] }
```

---

## Rounds

```text
Round = { id, trial_id, round_no, status: "DECISION_OPEN"|"REVIEW_BLIND"|"REVEALED"|"COMPLETED",
          decision_clock_index, reveal_clock_index|null, opened_at, locked_at|null, revealed_at|null, completed_at|null }
```

### `GET /rounds/{id}` 🔒 member → `200 RoundView`
```text
RoundView = {
  round: Round, room_id, my_role,
  participants: [{ user_id, display_name, role, committed: bool }],
  my_decision: Decision|null,          // luôn thấy quyết định của mình
  decisions_sealed: bool,              // true khi DECISION_OPEN
  decisions: Decision[],               // [] khi sealed
  reviews: Review[],                   // [] khi sealed
  outcome: Outcome|null                // chỉ khi REVEALED/COMPLETED
}
Decision = { id, round_id, user_id, author_name, direction, thesis, invalidation, confidence, risk_note,
             dataset_fingerprint, known_at_clock_index, known_at_candle_time, committed_at }
Review   = { id, round_id, decision_id, reviewer_id, reviewer_name, thesis_clear, invalidation_defined,
             risk_defined, evidence_based, feedback, created_at }
Outcome  = { from_clock_index, to_clock_index, decision_close, reveal_close, window_high, window_low,
             move_ticks, price_scale, note }   // biến động thị trường, KHÔNG phải P&L
```

### `POST /rounds/{id}/decisions` 🔒 member, idempotent
```json
{ "direction": "LONG", "thesis": "≥10 ký tự", "invalidation": "≥5 ký tự nếu LONG/SHORT",
  "confidence": 3, "risk_note": "tuỳ chọn, ≤500" }
```
- `confidence` 1–5: mức tin rằng kế hoạch đúng trong cửa sổ reveal tới (1 = đoán, 5 = rất chắc).
- Server tự điền `user_id`, `known_at_clock_index`, `known_at_candle_time`, `dataset_fingerprint`, `committed_at`.
- `201 {"decision": Decision}`
- `400 INVALID_DIRECTION | INVALID_THESIS | INVALID_INVALIDATION | INVALID_CONFIDENCE | INVALID_RISK_NOTE`
- `422 INVALIDATION_REQUIRED` · `404 ROUND_NOT_FOUND`
- `409 ROUND_ALREADY_LOCKED` (không còn DECISION_OPEN) · `409 DECISION_ALREADY_COMMITTED` (đã có; **không thể sửa**)

### `POST /rounds/{id}/lock` 🔒 OWNER
`DECISION_OPEN → REVIEW_BLIND`. Cần ≥1 decision. Event `ROUND_LOCKED`.
- `200 RoundView` · `403 OWNER_ONLY` · `404` · `409 INVALID_ROUND_TRANSITION` · `422 NO_DECISIONS_TO_LOCK`.

### `POST /rounds/{id}/reviews` 🔒 member, idempotent
```json
{ "decision_id": 12, "thesis_clear": true, "invalidation_defined": true,
  "risk_defined": false, "evidence_based": true, "feedback": "tuỳ chọn, ≤2000" }
```
- Chỉ khi `REVIEW_BLIND`. Không review quyết định của chính mình. Một review / reviewer / decision.
- `201 {"review": Review}` · `404 DECISION_NOT_FOUND | ROUND_NOT_FOUND` · `409 REVIEW_NOT_ALLOWED | REVIEW_ALREADY_SUBMITTED` · `422 CANNOT_REVIEW_OWN_DECISION`.

### `POST /rounds/{id}/reveal` 🔒 OWNER
`REVIEW_BLIND → REVEALED`; clock tiến `round_bars` (30) nến, cùng transaction. Event `MARKET_REVEALED`.
- `200 RoundView` (có `outcome`) · `403` · `404` · `409 INVALID_ROUND_TRANSITION`.

### `POST /rounds/{id}/complete` 🔒 OWNER
`REVEALED → COMPLETED`. Nếu còn đủ dữ liệu: mở round kế tiếp tại clock hiện tại (`ROUND_OPENED`); nếu không: trial `FINISHED` (`TRIAL_FINISHED`).
- `200 RoundView` · `403` · `404` · `409 INVALID_ROUND_TRANSITION`.

**Lặp lại transition:** gọi lại `lock`/`reveal`/`complete` khi round đã ở đúng trạng thái đích → `200`, không ghi gì thêm.

---

## Thử nhanh bằng curl

```bash
B=http://127.0.0.1:8080/api/v1
curl -s -c jar -H 'Content-Type: application/json' -d '{"username":"khoa","password":"correct horse battery"}' $B/auth/register
# Với tài khoản Gmail đã hoàn tất signup:
CSRF=$(curl -s -c jar -H 'Content-Type: application/json' -d '{"identifier":"you@gmail.com","password":"correct horse battery"}' $B/auth/login | sed 's/.*"csrf_token":"\([0-9a-f]*\)".*/\1/')
curl -s -b jar -H "X-CSRF-Token: $CSRF" -H 'Content-Type: application/json' -H 'Idempotency-Key: demo-1' -d '{"name":"Dojo"}' $B/rooms
```
