# TraFyn Design System

Dùng khi tạo, sửa hoặc review giao diện. Đọc mục 3, mục 10 tương ứng với component và checklist ở mục 15. Khi thay cả màn hình, kết hợp với [quy trình thiết kế lại](../workflows/redesign-ui.md).

## 1. Brand Identity

- Viết **TraFyn** trong giao diện. Dùng `tf-wordmark` cho tên thương hiệu dạng chữ, kèm biểu tượng ba nến. Nếu tên là liên kết về trang chủ, dùng một liên kết duy nhất cho cả cụm.
- TraFyn giúp nhóm luyện quyết định trên dữ liệu phát lại. Ưu tiên câu hỏi “Tôi đang ở lượt nào, cần làm gì tiếp theo?”. Dùng nhãn cụ thể như “Ghi quyết định”, “Xem lại lập luận” và “Thử lại”.
- Xanh đêm và kem làm nền. Aqua và xanh đậm xác định thương hiệu. Màu tăng, giảm và cảnh báo có vai trò riêng.

## 2. Design Philosophy

1. **Đọc trước khi thao tác.** Đặt tên thị trường, khung thời gian, trạng thái và nguồn dữ liệu cạnh biểu đồ. Hành động chính nằm ngay sau nội dung cần cân nhắc.
2. **Một việc chính trong mỗi nhóm.** Ví dụ ở hộp sửa hồ sơ, “Lưu thay đổi” nổi bật, “Hủy” có viền. Ba lựa chọn LONG, SHORT, WAIT có trọng lượng ngang nhau trước khi người dùng chọn.
3. **Giữ bố cục ổn định.** Khi giá đổi, giữ chiều rộng cột, vị trí nút và vùng cuộn. Khi đổi theme, giữ dữ liệu nhập, lựa chọn và trạng thái đang xem.
4. **Phân biệt trang giới thiệu và nơi làm việc.** Dành ảnh lớn cho Landing. Trade và Community dành diện tích cho dữ liệu, hội thoại và thao tác.

## 3. Color System

Nguồn triển khai là `frontend/src/styles.css`. Theo ADR-006, dùng Tailwind CSS v4 với `@import "tailwindcss"` và `@theme static`. Dark là mặc định. `:root[data-theme="light"]` ghi đè giá trị cho Light. Mỗi tên ngắn trong bảng tương ứng với `--color-<tên>`. Ví dụ `surface` tạo `bg-surface`, `foreground` tạo `text-foreground`.

`frontend/index.html` đọc `trafyn-theme` trước khi React khởi động. Dùng `ThemeToggle` từ `frontend/src/components/ThemeToggle.tsx` để đổi chế độ. Chỉ dùng `useTheme()` khi cần đổi tài nguyên hoặc cấu hình thư viện bằng JavaScript. Khi trình duyệt chặn lưu trữ, cho phép đổi theme trong phiên trang hiện tại.

### 3.1. Primitive Colors

| Màu gốc | HEX | Vai trò |
|---|---|---|
| Xanh đêm | `#0F172A` | Nền Dark, chữ Light, nhãn nút Dark |
| Kem | `#FFF8F0` | Nền Light, chữ Dark |
| Aqua | `#85CED1` | Tiêu đề và nút Dark, nhãn nút Light |
| Xanh đậm tiêu đề | `#024452` | Tiêu đề Light |
| Xanh đậm hành động | `#024654` | Nút Light |
| Điểm nhấn trang trí `accent` | Dark `#FF98A2`, Light `#A42640` | Nét trang trí và quầng sáng của Landing |

Giữ hai sắc xanh đậm riêng theo vai trò. Trong JSX dùng tên theo chức năng ở các bảng sau để một component chạy được ở cả hai chế độ.

### 3.2. Background Colors

| Token | Dark | Light | Dùng cho |
|---|---|---|---|
| `background` | `#0F172A` | `#FFF8F0` | Toàn trang, khoảng trống giữa các vùng |
| `surface` | `#172338` | `#FFFFFF` | Form, bảng, panel, dialog |
| `elevated` | `#203049` | `#F0F5F4` | Menu, vùng nổi, hover hàng |
| `overlay` | `rgb(5 13 28 / 60%)` | `rgb(15 23 42 / 38%)` | Lớp phủ phía sau dialog |

### 3.3. Typography Colors

| Token | Dark | Light | Dùng cho |
|---|---|---|---|
| `heading` | `#85CED1` | `#024452` | H1, tên trang, điểm nhấn chính |
| `foreground` | `#FFF8F0` | `#0F172A` | H2–H6, nội dung, giá trị, nhãn trường |
| `muted` | `#B7C6D6` | `#485F6D` | Thời gian, chú thích, placeholder |

Trên `background`, tiêu đề đạt 9,99:1 ở Dark và 10,22:1 ở Light. Nội dung đạt 16,95:1 ở cả hai. Giữ chữ ở độ đục đầy đủ. Phân cấp tiêu đề phụ bằng cỡ chữ và độ đậm.

### 3.4. Action Colors

| Token | Dark | Light | Dùng cho |
|---|---|---|---|
| `primary` | `#85CED1` | `#024654` | Nền nút chính |
| `primary-hover` | `#A0DEE0` | `#013945` | Trỏ vào nút |
| `primary-active` | `#70BBBF` | `#012D37` | Đang nhấn |
| `on-primary` | `#0F172A` | `#85CED1` | Chữ và icon trên cả ba nền nút |

Cặp `on-primary` và `primary` đạt 9,99:1 ở Dark và 5,85:1 ở Light. Chữ kem trên aqua chỉ đạt 1,70:1. Vì vậy ở Dark, giữ chữ kem cho nội dung trang và dùng xanh đêm cho nhãn nút.

### 3.5. Border Colors

| Token | Dark | Light | Dùng cho |
|---|---|---|---|
| `line` | `#354761` | `#CDDAD9` | Đường chia hàng, viền trang trí |
| `control` | `#728BA4` | `#687F87` | Viền cần nhận biết để thao tác |
| `focus` | `#A0DEE0` | `#026879` | Vòng focus bàn phím và viền trường đang nhập |

### 3.6. Trading Colors

| Token | Dark | Light | Dấu hiệu đi kèm |
|---|---|---|---|
| `trade-long` | `#67DCB1` | `#07664D` | LONG, mũi tên lên hoặc dấu cộng khi giá tăng |
| `trade-short` | `#FF98A2` | `#A42640` | SHORT, mũi tên xuống hoặc dấu trừ khi giá giảm |
| `foreground` trên `surface` | `#FFF8F0` | `#0F172A` | WAIT, giá không đổi hoặc trạng thái trung tính, ghi rõ từng nhãn |

LONG và SHORT mô tả hướng. Đừng dùng hai màu này để chấm đúng sai. Khi lựa chọn đã khóa, giữ nhãn và thêm trạng thái “Đã ghi”.

### 3.7. Feedback Colors

| Token | Dark | Light | Cách trình bày |
|---|---|---|---|
| `heading` | `#85CED1` | `#024452` | Thông tin hoặc thành công, kèm icon và câu xác nhận |
| `warning` | `#F7C776` | `#86520A` | Cảnh báo, nêu điều cần kiểm tra |
| `danger` | `#FF98A2` | `#A42640` | Lỗi, chỉ rõ trường hoặc bước cần sửa |

Dùng các màu này cho chữ hoặc icon trên nền trung tính. Dù giá trị trùng nhau, lỗi dùng `text-danger`, hướng giảm dùng `text-trade-short`.

### 3.8. Chart Colors

- Vùng vẽ dùng `background` hoặc `surface`. Lưới phụ dùng `grid` (Dark `#293951`, Light `#DDE7E6`), trục dùng `muted`, nhãn giá dùng `foreground`.
- Nến tăng và giảm dùng `trade-long` và `trade-short`. Đường tham chiếu dùng `heading` kèm nét đứt và nhãn. Đường lưới chỉ hỗ trợ căn mắt.
- Với canvas hoặc widget, đọc biến bằng `getComputedStyle(document.documentElement).getPropertyValue('--color-grid').trim()`. Đổi theme phải cập nhật cả vùng vẽ và nhãn. Nếu widget chỉ hỗ trợ preset, truyền đúng chế độ và kiểm tra trực tiếp.

### 3.9. Color Usage Rules

- Dùng utility theo vai trò, ví dụ `bg-surface text-foreground border-line`. Giữ giá trị màu tập trung trong CSS. Tránh thêm nhánh màu riêng theo trang hoặc đặt mã HEX vào JSX.
- Cặp chữ và nền phải thay đổi cùng nhau. Đo lại khi thêm opacity, gradient, lớp phủ ảnh hoặc trạng thái hover. Liên kết trong đoạn văn có gạch chân.
- Với ảnh và video, chọn đúng biến thể qua theme, giữ lớp chữ riêng. Không áp bộ lọc đảo màu lên vùng có cả ảnh lẫn chữ.

## 4. Typography

Dùng `font-sans` hệ thống cho giao diện, `font-mono tabular-nums` cho dữ liệu cần so sánh. Cỡ dưới đây tính theo px khi cỡ gốc là 16px. Ưu tiên rem khi triển khai.

| Vai trò | Cỡ chữ / chiều cao dòng | Độ đậm |
|---|---|---|
| Tiêu đề chính Landing | `clamp(2.75rem, 7.1vw, 6.5rem)`, chiều cao dòng 1,01 | 600 |
| H1 trang làm việc | 24/32 đến 32/40 | 700 |
| H2 panel | 18/28 đến 20/28 | 600 |
| Nội dung và trường nhập | 16/24 | 400 |
| Nhãn, nút, hàng bảng | 14/20 | 500–600 cho nhãn và nút, 400 cho dữ liệu |
| Thời gian, metadata | 12/16 | 400–500 |

Giữ đủ chiều cao cho dấu tiếng Việt. Cho phép tiêu đề xuống dòng. Nếu cắt tên dài trong bảng, cung cấp cách xem tên đầy đủ bằng bàn phím hoặc chạm.

## 5. Spacing System

Theo nhịp 4px. Dùng `gap-1` (4px) giữa nhãn và gợi ý, `gap-2` (8px) giữa icon và chữ, `gap-3` (12px) giữa các nút, `gap-4` (16px) giữa trường, `gap-6` (24px) giữa nhóm. Dùng `p-4 sm:p-6` cho panel thông thường. Trade có thể thu padding ô về 8px và giữ vùng bấm riêng.

## 6. Layout & Grid

| Màn hình | Quy tắc bố cục |
|---|---|
| Landing, About, News | Khung `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`. Một cột trên điện thoại, chia cột khi nội dung vừa. Giữ đoạn đọc dài khoảng 65 ký tự mỗi dòng. |
| Login, Signup | Form một cột, `w-full max-w-md`, nút gửi toàn chiều rộng. Cho cuộn dọc khi bàn phím ảo mở. |
| Profile, Settings | Một cột trước. Từ `lg` có thể tách thanh điều hướng và nội dung `min-w-0`. |
| Trade, Community | Ưu tiên biểu đồ hoặc hội thoại. Dùng `minmax(0,1fr)` cho vùng co giãn, `min-h-0` cho vùng cuộn trong khung viewport. Thu bảng phụ thành tab hoặc panel mở theo nhu cầu khi thiếu chỗ. |

Ví dụ panel dùng lại các lớp đã có, đặt trong một form có xử lý gửi và hủy.

```tsx
<section className="min-w-0 space-y-4 rounded-panel border border-line bg-surface p-4 text-foreground sm:p-6">
  <h2 className="text-xl font-semibold">Chỉnh sửa hồ sơ</h2>
  <label className="grid gap-2 text-sm font-medium">
    Tên hiển thị
    <input className="tf-field" name="displayName" autoComplete="nickname" />
  </label>
  <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
    <button type="button" className="tf-button tf-button-secondary" onClick={onCancel}>Hủy</button>
    <button type="submit" className="tf-button">Lưu thay đổi</button>
  </div>
</section>
```

## 7. Border & Radius

Dùng `rounded-control` (12px) cho nút và input, `rounded-panel` (16px) cho card và menu lớn, `rounded-dialog` (20px) cho hộp thoại. Viền mặc định 1px. Dành `rounded-full` cho avatar, chấm trạng thái và badge ngắn. Kiểm tra góc ngoài không cắt vòng focus của phần tử con.

## 8. Shadows & Elevation

Panel nằm trên trang dùng nền và viền. Menu, tooltip dùng `shadow-popover`. Dialog dùng `shadow-dialog` và một lớp `bg-overlay` phủ màn hình. Các bóng tự đổi độ đậm theo theme. Đặt lớp nổi ngoài vùng `overflow-auto` nếu bị cắt.

## 9. Icons & Illustrations

Dùng SVG `currentColor`, cỡ 16–20px trong nút và 20–24px trên thanh công cụ. Icon đi kèm chữ có `aria-hidden="true"`. Nút chỉ có icon cần tên mô tả hành động. Minh họa trang trí có `alt=""`, ảnh mang thông tin cần mô tả nội dung. Hero có ảnh tĩnh dự phòng theo theme.

## 10. Component Styling

Các lớp dùng chung hiện có là `tf-button`, `tf-button-secondary`, `tf-field` và `tf-wordmark`. Các mục còn lại mô tả cách ghép utility và hành vi khi tạo hoặc sửa component. Kiểm tra [quy tắc component](component-rules.md) trước khi tách thành phần dùng chung.

### 10.1. Buttons

- Hành động chính dùng `tf-button`. Hành động phụ dùng cả `tf-button tf-button-secondary`. Dùng `button type="button"` cho thao tác cục bộ, `type="submit"` khi gửi form và liên kết cho điều hướng.
- Nút chuẩn cao tối thiểu 44px, bo 12px, đệm dọc 10px và ngang 16px, khoảng cách icon 8px. Cho phép nhãn dài xuống dòng. Nút icon dùng `size-11 rounded-control` và `aria-label`.
- Với thao tác phá hủy, ghi rõ đối tượng như “Xóa bản nháp”, dùng `border-danger text-danger` trên nền trung tính. Giữ lối hủy dễ thấy.
- Khi đang gửi, dùng `disabled` và `aria-busy`, đổi nhãn thành “Đang lưu…” và giữ chiều rộng. Khi thất bại, khôi phục khả năng thử lại cùng dữ liệu đã nhập.

### 10.2. Inputs & Textarea

Dùng `tf-field` cho input, textarea hoặc select. Trường có nhãn thường trực, chữ 16px, cao tối thiểu 44px. Textarea dùng thêm `min-h-28 resize-y`. Liên kết hướng dẫn và lỗi bằng `aria-describedby`. Khi sai, đặt `aria-invalid="true"` và thêm câu sửa lỗi bên dưới. Dành khoảng trống cho nút hiện mật khẩu để chữ nhập không bị che.

### 10.3. Dropdown & Select

Ưu tiên `select` gốc cho danh sách đơn giản. Với danh sách quốc gia có tìm kiếm, giữ tên quốc gia bên cạnh cờ. Menu dùng `bg-elevated rounded-panel border border-line shadow-popover max-h-72 overflow-y-auto`. Phân biệt mục đang focus với mục đã chọn bằng dấu chọn. Hỗ trợ phím mũi tên, Enter, Escape và trả focus khi đóng. Nếu không còn chỗ bên dưới, mở lên trên.

### 10.4. Cards & Panels

Dùng `rounded-panel border border-line bg-surface p-4 sm:p-6`. Tên panel ở đầu, hành động liên quan cùng hàng nếu đủ chỗ. Card tĩnh không có hiệu ứng nhấc lên khi hover. Nếu card có nhiều hành động, dùng liên kết ở tiêu đề và các nút riêng, tránh lồng nút vào liên kết.

### 10.5. Modal & Dialog

Dùng `w-full max-w-lg rounded-dialog bg-surface p-4 shadow-dialog sm:p-6`, chừa 16px mỗi bên. Giới hạn chiều cao theo `dvh` và cuộn phần thân nếu dài. Đặt tên bằng `aria-labelledby`. Với `BioEditorDialog`, kiểm tra focus ban đầu, vòng Tab, Escape, lỗi lưu và trả focus về nút mở. Giữ bản nhập khi lưu lỗi.

### 10.6. Navigation

Cho mục hiện tại `aria-current="page"` kèm dấu hiệu như gạch chân hoặc nền chọn. Giữ tên TraFyn và nút chuyển theme dễ tiếp cận. Khi thiếu chỗ, gom liên kết phụ vào menu. Nút mở có `aria-expanded`, `aria-controls` khớp ID menu và đóng được bằng Escape.

### 10.7. Tables

Dùng `table`, `th scope="col"` và tên bảng dễ hiểu. Nhãn căn đầu dòng, số căn phải với `text-right font-mono tabular-nums`. Chừa chỗ cho dấu âm và giá trị dài. Gói bảng rộng trong `min-w-0 overflow-x-auto`, giữ cuộn ngang trong bảng. Giá 0 hợp lệ. Hiển thị “—” cho dữ liệu thiếu và ghi rõ khi đang tải hoặc mất kết nối.

### 10.8. Tabs

Nếu mỗi mục là một URL, dùng liên kết điều hướng. Với các panel thay phiên trong cùng trang, dùng `tablist`, `tab`, `tabpanel` liên kết qua ID. Tab chọn có `aria-selected="true"` và vạch dưới 2px. Chỉ tab đang hoạt động nằm trong thứ tự Tab, phím mũi tên chuyển giữa các tab. Trên màn hình hẹp, cuộn tab được chọn vào vùng nhìn thấy.

### 10.9. Badge & Status

Nhãn ngắn dùng `inline-flex items-center gap-1 rounded-full border border-line px-2 py-1 text-xs font-medium`. Trạng thái luôn có chữ như “Đã khóa”, “Đang kết nối”. Với nhãn dữ liệu mô phỏng dài, cho xuống dòng và giữ nguyên nội dung. Không rút nhãn bắt buộc thành chấm màu hoặc tooltip.

### 10.10. Toast & Notification

Đặt thông báo gọn ở góc trên bên phải dưới header, cách cạnh 16px. Trên điện thoại chừa 16px hai bên. Thành công dùng `role="status"`. Lỗi cần xử lý ngay dùng `role="alert"` và giữ lỗi tại trường liên quan. Cho phép đóng bằng nút có tên. Không chuyển focus vào toast hoặc tự ẩn thông tin cần hành động.

### 10.11. Tooltip

Dùng `max-w-xs rounded-control bg-elevated px-3 py-2 text-sm text-foreground shadow-popover`. Hiện khi hover hoặc focus, liên kết bằng `aria-describedby`, đóng bằng Escape. Đặt hướng dẫn bắt buộc ngay trong giao diện để người dùng cảm ứng cũng đọc được.

### 10.12. Checkbox & Radio

Dùng input gốc, dấu chọn theo `accent-color` của theme. Vùng chạm tính cả label cao tối thiểu 44px, khoảng cách nhãn 8px. Gom nhóm lựa chọn loại trừ nhau bằng `fieldset` và `legend`. Với LONG, SHORT, WAIT, chỉ gửi sau thao tác xác nhận theo luồng hiện có.

### 10.13. Loading & Skeleton

Giữ kích thước gần với nội dung cuối. Dùng `rounded-control bg-elevated` cho khối giả, `aria-hidden="true"` cho chi tiết trang trí và `aria-busy` cho vùng đang tải. Cung cấp một thông báo trạng thái. Khi làm mới bảng, giữ số liệu trước đó nếu còn hợp lệ, ghi rõ trạng thái cũ. Phân biệt đang tải, rỗng và lỗi có thể thử lại.

### 10.14. Charts

Đặt tên thị trường, khung thời gian, nguồn và trạng thái tải ngoài vùng vẽ. Giữ khoảng trống cho trục giá và cập nhật kích thước khi panel thay đổi. Cung cấp giá trị dạng chữ hoặc bảng tương đương để đọc bằng bàn phím. Khi đổi theme, kiểm tra trục, lưới, nến, tooltip và vị trí đang xem. Giữ nguyên giới hạn dữ liệu theo giai đoạn replay.

## 11. Interaction States

| Trạng thái | Phản hồi cần có |
|---|---|
| Mặc định | Nhãn mô tả đúng thao tác, không phụ thuộc hover |
| Hover / nhấn | Đổi nền hoặc viền, giữ kích thước và vị trí |
| Focus bàn phím | Outline `focus` 2px, cách 2px, không bị header hoặc vùng cuộn che |
| Đã chọn | Đánh dấu bằng chữ, dấu chọn hoặc vạch, đồng bộ thuộc tính ARIA thích hợp |
| Vô hiệu hóa | Dùng `disabled` khi hỗ trợ. Nêu lý do cạnh hành động nếu người dùng cần làm bước khác |
| Đang xử lý / lỗi | Chặn gửi trùng, báo trạng thái, giữ nội dung và cho thử lại khi hợp lệ |

## 12. Motion & Animation

Dùng 150ms cho nền và viền nút, 150–200ms cho menu hoặc dialog. Ưu tiên opacity và transform. Không làm giá hoặc hàng bảng dịch chuyển mỗi lần polling. Với `prefers-reduced-motion: reduce`, bỏ transition trang trí, dùng poster tĩnh cho Hero, dừng cả vòng lặp canvas và video do JavaScript điều khiển. Dừng hoạt ảnh khi phần tử ra khỏi vùng nhìn nếu có thể.

## 13. Responsive Design

- **Dưới 640px** — bắt đầu một cột, lề 16px. Cho nút chính của form chiếm trọn dòng. Giữ mã thị trường, giá và hành động thiết yếu thấy được trên Trade.
- **Từ 640px đến dưới 1024px** — tăng lề lên 24px, chỉ ghép cặp trường ngắn. Nếu tên dài làm vỡ hàng, cho xuống dòng trước khi giảm cỡ chữ.
- **Từ 1024px** — lề 32px cho trang nội dung. Mở panel phụ khi đủ chỗ. Giữ chiều rộng đọc hợp lý trên màn hình lớn.
- Kiểm tra ở 360px, 768px và 1366px. Thử bàn phím ảo, phóng to 200%, dữ liệu dài và cuộn nội bộ. Xử lý phần tử gây tràn thay vì ẩn phần tràn của toàn trang.

## 14. Accessibility

- Mục tiêu tương phản tối thiểu 4,5:1 cho chữ thường, 3:1 cho chữ lớn và chi tiết cần để nhận biết điều khiển. Kiểm tra màu thực tế trên từng bề mặt và trạng thái.
- Dùng thứ tự DOM khớp thứ tự đọc và thao tác. Thử Tab, Shift+Tab, Enter, Space, Escape và các phím mũi tên phù hợp. Kiểm tra focus trên cả hai nền.
- Dùng tên truy cập cho nút icon. Đọc lỗi một lần, tránh công bố toàn bộ bảng giá mỗi lần polling. Bảo đảm thông tin quan trọng có dạng chữ và không phụ thuộc màu hoặc chuyển động.

## 15. Design Constraints

1. Trước khi sửa, xác định route, component, token và trạng thái bị ảnh hưởng. Tái dùng utility cho bố cục, CSS chung cho token và mẫu lặp lại. Giới hạn CSS riêng của Landing trong `frontend/src/pages/landing.css`. Không thêm thư viện chỉ để tạo một biến thể nút.
2. Giữ [ràng buộc sản phẩm](product-invariants.md) và quy tắc F1–F15, R1–R10 trong [skill chính](../SKILL.md). Giữ nhãn `SYNTHETIC MARKET DATA — NOT REAL NAS100` khi hiển thị giá mô phỏng. Dùng ticks nguyên và `price_scale`. Không tiết lộ kết quả sớm, sửa quyết định đã khóa hoặc suy diễn lợi nhuận từ biến động giá.
3. Khi thêm token, cập nhật Dark và Light trong CSS cùng bảng tương ứng ở mục 3. Nếu đổi lớp dùng chung, rà các trang đang dùng và kiểm tra cả trạng thái tương tác.
4. Trước khi bàn giao, chạy `node .agents/skills/market-forge-frontend/scripts/verify-frontend.mjs` từ gốc dự án. Kiểm tra màn hình đã sửa ở cả hai theme, chuyển từ `/` sang `/news` để phát hiện CSS lan sang trang khác, tải lại và thử đổi theme khi form đang nhập. Báo rõ phần nào dùng dữ liệu giả, phần nào chưa kiểm tra được.
