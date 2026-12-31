# Kiểm tra frontend TraFyn

## Chọn lệnh theo yêu cầu

Sau khi sửa mã trong `frontend/`, chạy từ gốc repository:

```sh
node .agents/skills/market-forge-frontend/scripts/verify-frontend.mjs
```

[Script kiểm tra](../scripts/verify-frontend.mjs) xác định thư mục theo vị trí file, chạy lần lượt `npm run typecheck`, `npm test` và `npm run build` trong `frontend/`. Script truyền nguyên output, dừng khi một lệnh thất bại và giữ mã thoát của lệnh đó. Mã 2 trước khi chạy npm báo sai đối số hoặc thiếu manifest. Build ghi vào `frontend/dist/`.

Nếu yêu cầu chỉ chạy test, dùng `npm test` trong `frontend/`. Để khoanh vùng, chọn đúng tệp:

| Thay đổi | Lệnh trong `frontend/` |
|---|---|
| Đích sau đăng nhập | `npm test -- src/lib/authNavigation.test.ts` |
| Đếm và cắt tiểu sử | `npm test -- src/lib/__tests__/profileBio.test.ts` |
| Hồ sơ và cài đặt | `npm test -- src/pages/PersonalProfilePage.test.tsx src/pages/ProfilePage.test.tsx` |
| Tên ứng dụng | `npm test -- src/lib/__tests__/constants.test.ts` |

Kiểm tra `package.json` nếu lệnh thay đổi. `test` đã dùng `vitest run`. Dự án hiện không có script lint. Khi thiếu dependency, đối chiếu Node, npm và lockfile trước khi cài lại. `npm ci` thay thế cây dependency hiện có.

## Chọn bằng chứng

| Hành vi | Cách kiểm tra | Điều kiện đạt |
|---|---|---|
| Chuỗi Unicode | Test hàm `clampBio` với 299 chữ và hai emoji. Thử dán cùng chuỗi trong dialog | Giữ được 300 code point, ký tự cuối nguyên vẹn. Kiểm tra riêng `maxLength` của trình duyệt vì nó đếm đơn vị UTF-16 |
| Điều hướng | Test `safeReturnTo` và đi qua login thật trong môi trường được phép | Đích hợp lệ giữ query và anchor. Đích bên ngoài hoặc quay vòng login về `/` |
| Trang tài khoản | Dùng `renderToStaticMarkup` với phiên đã đăng nhập, đã đăng xuất và đang tải | Hiện đúng thông tin hoặc lời mời đăng nhập. Không lộ hồ sơ cũ |
| Thao tác bàn phím | Mở dialog bằng phím, đảo vòng Tab, thử Escape và lưu lỗi | Focus được giữ trong dialog và trả về nút mở khi đóng |
| Tin tức | Làm chậm truy vấn A, chuyển sang B, để A trả sau B | Chỉ B được thay đổi danh sách và cờ loading. Nối trang không lặp ID |
| Replay | Thực hiện [kịch bản hai phiên](product-invariants.md) trên dữ liệu thử được phép | Đúng quyền, đúng thời điểm mở nội dung và outcome |
| Giao diện | Kiểm tra 360px và desktop với dữ liệu dài, trạng thái lỗi và reduced motion | Không tràn ngang toàn trang, nút chính và nhãn giá vẫn truy cập được |

## Giới hạn và cách báo cáo

`renderToStaticMarkup` kiểm tra HTML tại thời điểm render. Effect, cuộn, focus, click và thời gian phản hồi cần bằng chứng runtime riêng. Test hồ sơ hiện stub `useSyncExternalStore`. Khi mở rộng, hoàn tác global và reset module để store của ca trước không ảnh hưởng ca sau.

Khi sửa lỗi, xác định đầu vào tái hiện được và kết quả người dùng quan sát. Kiểm tra lại cùng đầu vào sau sửa. Chỉ thêm test khi cần bắt hồi quy hoặc theo yêu cầu. Giữ các assertion về hành vi. Nếu markup thay đổi có chủ đích, xem lại từng assertion liên quan trước khi cập nhật.

Báo lệnh, kết quả, số test nếu có, luồng đã quan sát và phần bị chặn. Nếu build chưa chạy do typecheck lỗi, ghi rõ bước bị bỏ qua. Đừng suy ra kiểm tra trình duyệt từ kết quả build.
