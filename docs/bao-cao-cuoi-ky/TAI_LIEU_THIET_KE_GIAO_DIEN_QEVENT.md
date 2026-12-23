---
title: "TÀI LIỆU THIẾT KẾ GIAO DIỆN ỨNG DỤNG"
subtitle: "qEvent Mobile — Design System & thiết kế giao diện trên Figma cho ứng dụng di động đa nền tảng"
doc-kind: "Tài liệu thiết kế giao diện"
course: "Môn học: Phát triển ứng dụng di động đa nền tảng"
institution: "HỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG (PTIT)"
author: "Nhóm thực hiện: Tuấn (nhóm trưởng), Thành, Vũ, Trọng"
date: "23/12/2026"
version: "1.0"
lang: "vi-VN"
cover-note: "Tài liệu này là cơ sở cho hạng mục “Tài liệu thiết kế giao diện” (15%). Thiết kế được thực hiện trực tiếp trên Figma thông qua Figma MCP và được đồng bộ 1:1 với token/code của ứng dụng Expo."
cover-meta:
  - label: "Đề tài"
    value: "qEvent — Quản trị sự kiện, soát vé QR động & tương tác thời gian thực"
  - label: "Tệp thiết kế Figma"
    value: "qEvent Mobile — Thiết kế giao diện & Design System · https://www.figma.com/design/9FLTpPKvI9MgvdW0BwnerZ"
  - label: "File key"
    value: "9FLTpPKvI9MgvdW0BwnerZ"
  - label: "Nhóm thực hiện"
    value: "Tuấn (nhóm trưởng), Thành, Vũ, Trọng"
  - label: "Phiên bản"
    value: "1.0 — 12/2026"
---

# 1. Mục tiêu và nguyên tắc thiết kế

## 1.1. Bối cảnh sử dụng

qEvent Mobile được dùng ở ba bối cảnh rất khác nhau:

- **Cổng soát vé:** đông, ồn, ánh sáng thay đổi, mạng chập chờn; nhân viên cần đọc kết quả trong dưới 1 giây.
- **Hội trường / sân khấu:** khán giả ngồi giữa phiên, dùng điện thoại để hỏi đáp, bình chọn, chơi quiz; cần thao tác nhanh bằng một tay.
- **Văn phòng ban tổ chức:** quản lý sự kiện, đơn hàng, vé, đội ngũ; cần bảng số liệu rõ ràng, thao tác an toàn.

Vì vậy giao diện đi theo hướng **“Operate” — công cụ vận hành rõ ràng, ít trang trí, ưu tiên tốc độ đọc và độ tin cậy**. Màu chỉ dùng để biểu đạt trạng thái; không dùng màu trang trí.

## 1.2. Nguyên tắc thiết kế bắt buộc

| Nguyên tắc | Quy định cụ thể | Lý do |
|---|---|---|
| **Light theme duy nhất** | Nền `#F8FAFC`, thẻ `#FFFFFF`, chữ `#0F172A` / `#475569` | Đồng nhất với thương hiệu qEvent; dễ đọc ngoài trời hơn nền tối trên màn hình điện thoại |
| **Không viền (zero-border)** | Thẻ, nút, input, tab, badge dùng `borderWidth: 0`; phân tách bằng nền và bóng đổ dưới | Giữ giao diện phẳng, sạch; tránh “viền kép” trên màn hình nhỏ |
| **Bóng đổ chỉ hướng xuống** | Thẻ dùng drop shadow `0 4px 12px rgba(15,23,42,0.08)` | Tạo chiều sâu nhẹ, không gây cảm giác lơ lửng |
| **Không blur / glassmorphism** | Scrim phẳng `rgba(15,23,42,0.45)` khi cần | Hiệu năng trên thiết bị tầm trung và khả năng đọc |
| **Tương phản AA** | Mọi văn bản thật ≥ 4.5:1; chữ phụ dùng `#475569` (≈ 7:1 trên trắng), không dùng xám nhạt | Nhân viên soát vé đọc nhanh dưới nắng/ánh đèn |
| **Vùng chạm ≥ 48dp** | Nút, ô nhập, tab, nút quay lại tối thiểu 48dp chiều cao | Thao tác một tay, tránh bấm nhầm |
| **Màu ngữ nghĩa + nhãn** | Xanh lá = hợp lệ, vàng = cảnh báo/chờ/xếp hàng, đỏ = từ chối/huỷ, xanh dương = hành động | Không phụ thuộc màu đơn thuần (mù màu) |
| **Ưu tiên hành động chính ở 2/3 dưới** | Nút “Mở máy quét”, “Đồng bộ ngay”, “Đặt vé” nằm thuận ngón cái | Tăng tốc thao tác tại cổng |

## 1.3. Phong cách thị giác

- **Bề mặt:** nền xám xanh rất nhạt `#F8FAFC`, thẻ trắng bo góc 12px, đổ bóng mềm phía dưới.
- **Hành động:** xanh dương `#2563EB` cho primary button, liên kết, tab đang chọn; nút phụ dùng nền `#F1F5F9`.
- **Trạng thái:** pill nhỏ (bo 4px) gồm chấm màu 6px + nhãn 13px, nền `#F1F5F9`; cảnh báo dùng nền tint `#FEF5E7`/`#FDECEC`/`#E7F8F1`/`#E9F0FD`.
- **Kiểu chữ:** hệ thống sans (Roboto/Inter); trong Figma dùng **Inter** làm đại diện cross-platform cho system font (Android dùng Roboto mặc định, iOS dùng SF Pro). Không dùng quá 5 cấp chữ.
- **Icon:** bộ Lucide dạng nét 2px, kích thước 16/20/22/24px; trong Figma nhập vector SVG gốc từ `lucide-react-native` để giữ nét đồng nhất.

# 2. Quy trình làm việc với Figma

## 2.1. Kết nối và tạo tệp

- Kết nối **Figma MCP Server** (`https://mcp.figma.com/mcp`) qua OpenCode.
- Tạo tệp thiết kế mới trong gói `team::1399279817805018490`:
  - **Tên:** `qEvent Mobile — Thiết kế giao diện & Design System`
  - **URL:** https://www.figma.com/design/9FLTpPKvI9MgvdW0BwnerZ
  - **File key:** `9FLTpPKvI9MgvdW0BwnerZ`
- Tài liệu Figma được tổ chức thành 3 trang:
  1. `00 · Bìa & Design System` — trang bìa/ghi chú nền tảng (phần đồ hoạ bìa chưa hoàn thiện do giới hạn lượt gọi MCP của gói Starter; nội dung nền tảng được trình bày trong tài liệu này).
  2. `01 · Màn hình Ứng dụng` — **6 frame 390×844** cho hành trình attendee cốt lõi: A01 Đăng nhập, A02 Khám phá sự kiện, A03 Vé của tôi, A04 Chi tiết vé — QR động, A05 Live — Hỏi đáp, A06 Mua vé — Checkout.
  3. `02 · Thành phần & Handoff` — thư viện component chính (Button, StatusPill, Input) cùng biến thiết kế.

## 2.2. Cách dựng trong Figma

- **Biến thiết kế (Variables):** tạo bộ sưu tập `qEvent Mobile Tokens` gồm **50 biến**:
  - 17 biến màu gốc (`Base/…`) + 19 biến màu ngữ nghĩa (`color/background`, `color/primary`, `color/success-tint`, …) alias về biến gốc.
  - 14 biến số: thang khoảng cách `space/1..8` (4–32px), bán kính `radius/badge|control|card|full`, kích thước `size/touch-target=48`, `size/screen-width=390`, `size/screen-height=844`.
  - Mỗi biến có `scopes` rõ ràng (fill, text fill, stroke, gap, corner radius) và `code syntax` cho WEB/ANDROID/iOS (ví dụ WEB `var(--background)`, `var(--primary)` khớp `mobile/src/global.css`).
- **Text styles:** `Typography/Display` 28/34 Bold, `Title` 22/28 Semi Bold, `Section` 17/24 Semi Bold, `Body` 16/24 Regular, `Label` 13/18 Medium.
- **Effect styles:** `Elevation/Card` (bóng dưới 4px, blur 12, opacity 8%), `Elevation/Float` (bóng dưới 8px, blur 24, opacity 14%).
- **Auto layout:** mọi khung màn hình, thẻ, hàng, cột dùng auto layout; văn bản dùng text style; màu fill/stroke bind biến; icon là vector SVG editable từ Lucide.
- **Component instances:** nút, pill trạng thái, ô nhập được đặt dưới dạng instance của component chính (không vẽ lại thủ công).

## 2.3. Ghi chú về giới hạn gói Figma Starter

Tài khoản Figma hiện dùng gói **Starter** giới hạn **20 lượt gọi MCP/tháng** và **3 trang/tệp**. Sau khi hoàn thành 50 biến, 5 text style, 2 effect style, 3 họ component và 6 frame attendee, giới hạn lượt gọi đã chạm ngưỡng nên các frame staff/organizer/host chưa được dựng thêm trong Figma. Các màn hình còn lại được triển khai trực tiếp bằng cùng bộ token/component trong app và được chứng minh bằng ảnh chụp ứng dụng thật ở Mục 8. Đây là điểm cần bổ sung khi nhóm nâng cấp gói Figma hoặc sang tháng tiếp theo.

# 3. Design System

## 3.1. Bảng màu

### Màu ngữ nghĩa

| Token | Mã màu | Vai trò | Nơi dùng tiêu biểu |
|---|---|---|---|
| `color/background` | `#F8FAFC` | Nền ứng dụng | Toàn bộ màn hình |
| `color/card` | `#FFFFFF` | Nền thẻ, thanh tab, bottom sheet | Card, tab bar, dialog |
| `color/foreground` | `#0F172A` | Chữ chính, icon chính | Tiêu đề, nội dung |
| `color/muted-foreground` | `#475569` | Chữ phụ, metadata, placeholder | Địa điểm, thời gian, gợi ý |
| `color/primary` | `#2563EB` | Hành động chính, liên kết, tab chọn | Nút chính, QR progress, link |
| `color/primary-foreground` | `#FFFFFF` | Chữ trên nền primary | Nhãn nút chính |
| `color/secondary` | `#F1F5F9` | Nền phụ, input, chip không chọn | Input, nút phụ, pill |
| `color/secondary-foreground` | `#0F172A` | Chữ trên nền phụ | Nhãn nút phụ |
| `color/success` | `#10B981` | Trạng thái hợp lệ | Chấm pill, đèn quét xanh, progress |
| `color/success-strong` | `#047857` | Chữ xanh lá đạt tương phản AA | Kết quả quét “HỢP LỆ” |
| `color/success-tint` | `#E7F8F1` | Nền thông báo thành công | Thẻ kết quả quét hợp lệ |
| `color/warning` | `#F59E0B` | Cảnh báo, chờ xử lý | Chấm pill, đèn quét vàng |
| `color/warning-strong` | `#B45309` | Chữ vàng đậm đạt AA | “Đã xếp hàng”, cảnh báo |
| `color/warning-tint` | `#FEF5E7` | Nền cảnh báo | Banner offline, xác thực offline |
| `color/destructive` | `#EF4444` | Lỗi, từ chối, huỷ | Chấm pill, đèn quét đỏ |
| `color/destructive-strong` | `#B91C1C` | Chữ đỏ đậm / nút nguy hiểm | Lỗi form, nút xoá |
| `color/destructive-tint` | `#FDECEC` | Nền lỗi | Alert lỗi, banner lỗi |
| `color/info-tint` | `#E9F0FD` | Nền thông tin, lựa chọn đang chọn | OptionRow được chọn, chip giá |
| `color/border` | `#E2E8F0` | Viền primitive (chỉ dùng nội bộ component) | Không dùng ở feature code |

### Kiểm tra tương phản (WCAG 2.1 AA — văn bản thường ≥ 4.5:1)

| Cặp màu | Tỉ lệ ước tính | Kết luận |
|---|---|---|
| `#0F172A` trên `#FFFFFF` | ≈ 17.9:1 | ✓ AAA |
| `#475569` trên `#FFFFFF` | ≈ 7.0:1 | ✓ AAA |
| `#475569` trên `#F8FAFC` | ≈ 6.5:1 | ✓ AA/AAA |
| `#FFFFFF` trên `#2563EB` | ≈ 5.1:1 | ✓ AA |
| `#047857` trên `#E7F8F1` | ≈ 4.7:1 | ✓ AA |
| `#B45309` trên `#FEF5E7` | ≈ 4.8:1 | ✓ AA |
| `#B91C1C` trên `#FDECEC` | ≈ 5.9:1 | ✓ AA |

> Quy tắc **Semantic Monosemy**: xanh dương chỉ dùng cho hành động/liên kết; xanh lá/vàng/đỏ chỉ dùng cho trạng thái, luôn đi kèm nhãn chữ hoặc icon.

## 3.2. Kiểu chữ

| Style Figma | Font / cỡ / dòng | Dùng cho |
|---|---|---|
| `Typography/Display` | Inter Bold · 28/34px | Tiêu đề trang, tên sự kiện lớn, số liệu nổi bật |
| `Typography/Title` | Inter Semi Bold · 22/28px | Tiêu đề màn hình chi tiết, giá trị lớn |
| `Typography/Section` | Inter Semi Bold · 17/24px | Tiêu đề thẻ, tên sự kiện trong danh sách, số liệu tile |
| `Typography/Body` | Inter Regular · 16/24px | Nội dung chính, câu hỏi Q&A, input |
| `Typography/Label` | Inter Medium · 13/18px | Nhãn form, metadata, caption, pill, tab label |

Quy tắc: không dùng cỡ ngoài 5 cấp; số liệu tiền/số lượng dùng `tabular-nums`; tên vé/mã đơn dùng font mono khi hiển thị mã.

## 3.3. Khoảng cách, bán kính, đổ bóng

| Token | Giá trị | Ứng dụng |
|---|---|---|
| `space/1 → space/8` | 4, 8, 12, 16, 20, 24, 32 px | Padding thẻ 16px, gap danh sách 12px, padding màn hình 16px, cách nhóm 24px |
| `radius/badge` | 4px | Pill trạng thái, chip giá, badge |
| `radius/control` | 10px | Button, input, option row, ô đáp án |
| `radius/card` | 12px | Thẻ, dialog, bottom sheet |
| `radius/full` | 999px | Progress bar, avatar, chấm trạng thái |
| `size/touch-target` | 48px | Chiều cao tối thiểu nút/input/nút icon |
| `Elevation/Card` | `0 4px 12px rgba(15,23,42,0.08)` | Thẻ nội dung, bottom tab |
| `Elevation/Float` | `0 8px 24px rgba(15,23,42,0.14)` | Dialog, bottom sheet |

# 4. Thư viện thành phần UI (Components)

Các component chính đã tạo trong tệp Figma (trang `02 · Thành phần & Handoff`):

| Component | Biến thể / thuộc tính | Đặc tả | Ánh xạ code |
|---|---|---|---|
| `Button` | `Variant = Primary / Secondary / Danger`; property `Label` (TEXT) | Cao tối thiểu 48px, padding ngang 16px, bo 10px, gap 8px; Primary nền `#2563EB` chữ trắng; Secondary nền `#F1F5F9` chữ `#0F172A`; Danger nền `#B91C1C` chữ trắng; trạng thái disabled mờ 50% | `src/components/ui/button.tsx` (`variant`: default/destructive/outline/secondary/ghost/link; `size`: default/lg/icon) |
| `StatusPill` | `Tone = Success / Warning / Danger / Neutral / Info` | Cao 24px, padding 4×8px, bo 4px, nền `#F1F5F9`, chấm tròn 6px màu theo tone + nhãn `Label` chữ `#0F172A` | `src/features/tickets/components/status-pill.tsx` (dot + label; tone success/warning/danger/neutral) |
| `Input` | Property `Placeholder` (TEXT) | Cao 48px, bo 10px, nền `#F1F5F9`, không viền, padding ngang 12px, chữ `Body`; placeholder `#475569` | `src/components/ui/input.tsx`; form dùng React Hook Form + Zod |
| `Card` (spec) | Thẻ trắng bo 12px, padding 16px, gap 8–12px, shadow dưới, không viền | Dùng cho thẻ vé, sự kiện, câu hỏi, bình chọn, thống kê | `src/components/ui/card.tsx`; feature dùng class `rounded-card bg-card p-4 shadow-sm shadow-black/5` |
| `BottomTabBar` (spec) | 3–5 tab; tab chọn màu primary, tab thường `#475569`; chiều cao 70px; nền trắng; icon 22px + label 11–12px | Attendee 5 tab; Staff 3 tab; Organizer 5 tab; Host 3 tab | Expo Router `Tabs` trong các `_layout.tsx` role |
| `OptionRow` | Chọn / không chọn / vô hiệu | Nền `#F1F5F9` (chọn: `#E9F0FD`), bo 10px, padding 12px; title + mô tả + giá trị bên phải | `src/features/attendee/components.tsx` |
| `Notice / Alert` | info / success / warning / error | Nền tint tương ứng, bo 10px, padding 12px, icon + tiêu đề + mô tả | `src/features/organizer/components.tsx` (`Notice`), `src/components/ui/alert.tsx` |
| `StatTile` | 2 cột | Thẻ trắng, nhãn `Label` viết hoa màu muted, số `Title`/`Display`, ghi chú nhỏ | `src/features/organizer/components.tsx` (`StatTile`) |
| `QR Card` (spec) | Khung QR 232×232px, vòng đếm ngược 6px (primary; ≤ 5s chuyển đỏ), nhãn giây | Kèm bảo vệ chụp màn hình + giữ sáng | `src/features/tickets/components/ticket-qr.tsx`, `qr-countdown.tsx`, `qr-guard.tsx` |
| `Camera Overlay` (spec) | Khung camera ~50% chiều cao, khung ngắm QR nét trắng, dòng quét xanh, thẻ kết quả màu theo tone | Chống lặp quét 3s; nền tối `#0F172A` cho vùng camera | `app/(staff)/scanner.tsx` |

**Trạng thái component:** mọi nút/ô nhập có `disabled` (mờ 50%, không nhận chạm); input lỗi có viền đỏ `#B91C1C` và helper text thay cho gợi ý; tab chọn có màu primary + icon primary.

# 5. Đặc tả màn hình và luồng trải nghiệm

## 5.1. Bản đồ màn hình

![Hình 5.1 — Bản đồ màn hình theo 4 vai trò; RoleGate chặn deep link sai nhóm quyền.](assets/screen-map.svg){width=100%}

## 5.2. Đặc tả chi tiết 6 màn hình đã dựng trên Figma

### A01 · Đăng nhập (`/(auth)/login`)

- **Bố cục:** logo + tên qEvent căn giữa; thẻ trắng chứa tiêu đề “Đăng nhập”, trường Email, trường Mật khẩu (có nút hiện/ẩn), nút Primary “Đăng nhập” full width; dưới thẻ là liên kết “Chưa có tài khoản? Đăng ký” và “Khám phá sự kiện”.
- **Trạng thái:** mặc định; đang gửi (nút “Đang đăng nhập…” + disable); lỗi validate dưới từng trường (viền đỏ + chữ đỏ); lỗi API hiển thị Alert đỏ phía trên form.
- **Tương tác:** Enter từ bàn phím kích hoạt đăng nhập; nút mắt chuyển `secureTextEntry`; đăng ký/khám phá truyền `returnTo`/`eventId` nếu có.

### A02 · Khám phá sự kiện (`/discover`)

- **Bố cục:** tiêu đề Display “Khám phá sự kiện” + nút Secondary “Đăng nhập”; danh sách thẻ sự kiện (tên Section, địa điểm + icon MapPin, thời gian + icon CalendarDays, chip giá nền `#E9F0FD`, nút Primary “Mua vé”).
- **Trạng thái:** đang tải (3 skeleton thẻ); lỗi (thẻ lỗi + “Thử lại”); rỗng (“Chưa có sự kiện mở bán”); sự kiện hết vé (chip “Hết vé”, nút disable).
- **Tương tác:** khách bấm “Mua vé” → chuyển tới đăng nhập kèm `eventId`, sau đăng nhập quay lại chi tiết sự kiện; người đã đăng nhập vai trò khác được đưa về trang chủ vai trò.

### A03 · Vé của tôi (`/(attendee)/(tabs)/tickets`)

- **Bố cục:** tiêu đề “Vé của tôi” + lời chào “Xin chào, &lt;tên&gt;.”; nút Secondary “Mã mời”; danh sách thẻ vé (tên sự kiện, địa điểm, pill trạng thái bên phải, hạng vé, thời gian, liên kết “Xem vé ›”); bottom tab 5 mục với tab **Vé** đang chọn.
- **Trạng thái:** đang tải skeleton; rỗng (“Chưa có vé nào” + nút “Nhập mã mời”); lỗi tải vé (`ErrorState` + thử lại); lỗi tải tên sự kiện (dòng cảnh báo nhỏ, vẫn hiện vé với tên “Sự kiện”).
- **Tương tác:** kéo xuống làm mới; bấm thẻ mở chi tiết vé; nút “Mã mời” mở bottom sheet nhập mã (`QE-INV-…`) và chuyển sang `/join/[code]`.

### A04 · Chi tiết vé — QR động (`/(attendee)/tickets/[ticketId]`)

- **Bố cục:** nút quay lại 48px; tiêu đề “Vé của bạn” + tên hạng vé; pill trạng thái; thẻ thông tin sự kiện (tên, địa điểm, thời gian, người nhận vé nếu khác chủ tài khoản); thẻ QR 232px có vòng đếm ngược và câu nhắc “Không chụp màn hình hoặc chia sẻ mã.”; thẻ “Trạng thái vé”.
- **Trạng thái:** đang tải QR (skeleton 224px + progress); QR hợp lệ; QR hết hạn (thẻ cảnh báo vàng + nút “Lấy mã mới”); lỗi lấy mã (`ErrorState`); mất mạng khi đang hiển thị (vẫn hiện QR cũ đến hết hạn + banner vàng “Mất kết nối…”); vé đã check-in (icon xanh, “Vé đã check-in”); vé huỷ/chưa thanh toán/đơn chưa xác nhận (thẻ lý do, không hiện QR).
- **Tương tác:** QR tự làm mới trước khi hết hạn; vòng đếm chuyển đỏ ≤ 5 giây; `QrGuard` bật chặn chụp màn hình + giữ màn hình sáng; hiển thị mã vé ở cuối.

### A05 · Live — Hỏi đáp (`/(attendee)/live/[sessionId]/qa`)

- **Bố cục:** nút quay lại; tiêu đề “Hỏi đáp” + tên phiên; banner trạng thái realtime (xanh “Đang cập nhật trực tiếp” hoặc vàng “Đang kết nối lại…”/ “Mất kết nối trực tiếp — làm mới mỗi 5 giây”); danh sách câu hỏi (nội dung, số lượt thích, nút Thích/Đã thích nền primary nhạt khi đã thích); thanh nhập câu hỏi đáy màn hình: ô nhập multiline 500 ký tự + đếm ký tự + nút gửi icon 48px.
- **Trạng thái:** đang tải skeleton; rỗng (thẻ minh hoạ bong bóng chat + “Chưa có câu hỏi” + “Gửi câu hỏi đầu tiên cho diễn giả ở ô bên dưới.”); lỗi tải (`ErrorState` + thử lại, ẩn ô nhập); lỗi thao tác (banner đỏ trên danh sách); nút gửi disable khi rỗng/đang gửi.
- **Tương tác:** upvote optimistic, rollback nếu lỗi; gửi câu hỏi xong xoá ô nhập và làm mới danh sách; danh sách tự cập nhật qua WS/polling.

### A06 · Mua vé — Checkout (`/(attendee)/events/[eventId]`)

- **Bố cục:** nút quay lại + tiêu đề “Mua vé”; thẻ thông tin sự kiện; thẻ “Chọn hạng vé” (OptionRow từng hạng: tên, còn N vé/hết vé, giá; hạng chọn nền `#E9F0FD`); thẻ “Số lượng” (stepper − / số / +); thẻ “Phương thức thanh toán” (OptionRow PayOS/MoMo kèm radio); dòng “Tổng cộng” + giá tiền Primary; nút Primary “Đặt vé” full width; ghi chú bảo mật thanh toán.
- **Trạng thái:** đang tải skeleton; lỗi mở sự kiện; hết vé toàn bộ; lỗi đặt vé (banner đỏ theo mã lỗi); nút “Đặt vé” disable khi chưa chọn hạng/thiếu tên người nhận/đang gửi.
- **Tương tác:** chọn hạng reset số lượng về 1; số lượng tối đa `min(10, còn lại)`; nhập người nhận vé cho từng vé khi số lượng &gt; 1; giữ `Idempotency-Key` khi thử lại cùng payload.

## 5.3. Đặc tả các màn hình còn lại (triển khai cùng hệ token)

| Nhóm | Màn hình | Điểm thiết kế chính |
|---|---|---|
| Attendee | Đăng ký, Sự kiện, Đơn hàng, Chi tiết đơn, Lời mời, Bình chọn, Quiz, Hồ sơ | Cùng form/field pattern; tab bar attendee; banner realtime; thẻ poll có thanh %; quiz có đồng hồ và trạng thái đúng/sai |
| Staff | Cổng soát vé, Máy quét QR, Đồng bộ, Tương tác, Hồ sơ | Chọn sự kiện dạng danh sách thẻ; chip cổng 4 nút; khu vực camera nền tối + khung ngắm trắng; kết quả đèn màu; hàng đợi dạng thẻ + pill |
| Organizer | Tổng quan, Sự kiện, Tạo/Sửa sự kiện, Phòng, Phiên, Loại vé, Đội ngũ, Lời mời, Vé, Chi tiết vé, Đơn hàng, Check-in, Tương tác, Hồ sơ | Bố cục dày thông tin kiểu mobile console: thanh lọc ngang, thẻ thống kê 2 cột, form có nhãn trên – lỗi dưới, nút phụ rõ ràng |
| Host | Sự kiện được phân công, Tương tác, Hồ sơ | Thẻ sự kiện + pill trạng thái phiên; tab Hỏi & Đáp / Bình chọn / Quiz; nút mở bản trình chiếu web |

# 6. Đối chiếu thiết kế ↔ triển khai (Design Handoff)

## 6.1. Ánh xạ token thiết kế sang mã nguồn

| Token Figma | Mã nguồn | Tệp |
|---|---|---|
| `color/background` | `bg-background` / `colors.background` | `src/global.css`, `src/theme/tokens.ts` |
| `color/primary` | `bg-primary` / `text-primary` / `colors.primary` | `global.css`, `tailwind.config.js`, `tokens.ts` |
| `color/success`, `warning`, `destructive` | `bg-success`, `bg-warning`, `bg-destructive` + `-strong`, `-tint` | `global.css`, `tailwind.config.js` |
| `Typography/Display…Label` | `text-display`, `text-title`, `text-section`, `text-body`, `text-label` | `tailwind.config.js` (`fontSize` scale) |
| `radius/card`, `radius/control`, `radius/badge` | `rounded-card` (0.75rem = 12px), `rounded-control` (10px), `rounded-badge` (4px) | `tailwind.config.js` |
| `Elevation/Card` | `shadow-sm shadow-black/5` | component/feature class |
| `size/touch-target` | `min-h-12` (48px), `min-h-14` (56px nút lớn) | Button/Input classes |

## 6.2. So sánh thiết kế Figma và ứng dụng thật

| Hạng mục | Figma | Ứng dụng thật | Kết luận |
|---|---|---|---|
| Bảng màu | 50 biến, tên ngữ nghĩa | `tokens.ts` + `global.css` khớp từng mã hex | ✓ 1:1 |
| Kiểu chữ | 5 text style Inter | 5 cấp `text-display/title/section/body/label` | ✓ 1:1 (Android render Roboto hệ thống) |
| Bo góc & bóng đổ | radius 4/10/12, shadow dưới | Tailwind tokens tương ứng | ✓ 1:1 |
| Component | Button 3 biến thể, StatusPill 5 tone, Input | `ui/button.tsx`, `status-pill.tsx`, `ui/input.tsx` | ✓ Tương đương |
| A01 Đăng nhập | Có logo chữ Q minh hoạ | Dùng icon PNG thật + mật khẩu có nút mắt | ◐ Giống bố cục; app dùng asset thật & thêm nút hiện mật khẩu |
| A02 Khám phá | Tiêu đề 28px + nút Đăng nhập | App thu gọn tiêu đề khi hẹp để không rớt chữ | ◐ Cải tiến nhỏ khi triển khai |
| A04 QR | QR minh hoạ + đếm ngược 22/30s | QR thật 232px + vòng đếm theo giờ server + chặn chụp màn hình | ✓ Chức năng đầy đủ hơn bản vẽ |
| A05 Live | 3 câu hỏi mẫu + ô nhập | Dữ liệu thật, thêm banner realtime, trạng thái rỗng/lỗi | ✓ Đầy đủ hơn |

## 6.3. Ảnh thiết kế và ảnh ứng dụng thật

![Hình 6.1 — Ảnh chụp 2 frame mẫu đã dựng trực tiếp trên Figma: A01 Đăng nhập và A02 Khám phá sự kiện (390×844).](assets/figma-login-discover.png){width=74%}

![Hình 6.2 — Ứng dụng thật trên emulator Android: Đăng nhập, Sự kiện (dữ liệu thật từ qevent.io.vn), Vé của tôi (5 vé thật).](assets/app-attendee-1.png){width=74%}

![Hình 6.3 — Ứng dụng thật: Checkout, Live, Hỏi đáp có câu hỏi và Hỏi đáp trạng thái rỗng sau khi sửa lỗi.](assets/app-attendee-2.png){width=86%}

![Hình 6.4 — Ứng dụng thật cho Staff: chọn sự kiện/cổng, máy quét QR (đã cấp quyền camera), đồng bộ offline.](assets/app-staff.png){width=74%}

![Hình 6.5 — Ứng dụng thật cho Organizer: Tổng quan (9 vé bán / 7 đã soát / 78% / 2 còn lại), Sự kiện, Vé.](assets/app-organizer.png){width=74%}

![Hình 6.6 — Ứng dụng thật cho Host: Sự kiện được phân công và Tương tác trực tiếp.](assets/app-host.png){width=62%}

# 7. Tiếp cận & khả dụng (Accessibility)

- **Tương phản:** mọi cặp chữ/nền đạt AA trở lên (bảng ở Mục 3.1); không dùng chữ xám nhạt cho nội dung thật.
- **Vùng chạm:** nút, ô nhập, nút quay lại, tab đạt tối thiểu 48dp; nút gửi câu hỏi dạng icon vuông 48px.
- **Nhãn trợ năng:** `accessibilityLabel` mô tả đầy đủ hành động (“Mua vé AI Workshop 2026”, “Hủy đơn 25f5d79e”, “Quay lại”); trạng thái chọn dùng `accessibilityState`; đếm ngược QR dùng `accessibilityLiveRegion="polite"`; kết quả quét được thông báo bằng `AccessibilityInfo.announceForAccessibility`.
- **Không phụ thuộc màu:** pill luôn có chấm + chữ; kết quả quét có tiêu đề chữ (“HỢP LỆ”, “CẦN KIỂM TRA”, “TỪ CHỐI”) kèm màu, tiếng bíp và rung.
- **Safe area & bàn phím:** `SafeAreaView` theo role/edges; `KeyboardAvoidingView`/`KeyboardAwareScrollView` cho form và màn hình nhập liệu; vùng camera thu gọn khi bàn phím mở.
- **Ngôn ngữ:** toàn bộ copy tiếng Việt tự nhiên, thông báo lỗi theo mã lỗi kỹ thuật (`messageFor`), ngày giờ theo múi giờ `Asia/Ho_Chi_Minh`.

# 8. Hạn chế của tệp thiết kế và hướng mở rộng

- Tệp Figma hiện có **6 màn hình attendee + 50 biến + 3 họ component**; do giới hạn 20 lượt gọi Figma MCP/tháng và 3 trang/tệp của gói Starter, chưa thể bổ sung thêm frame cho Staff/Organizer/Host trong cùng tháng. Hướng xử lý: dùng cùng bộ component/token đã tạo để dựng tiếp các màn hình còn lại (danh sách màn hình đã đặc tả đầy đủ ở Mục 5.3 và có ảnh chụp app thật ở Mục 6.3).
- Chưa có prototype có thể bấm (clickable prototype) trong Figma; nếu bổ sung, nên nối luồng A01 → A02 → A06 → Đơn hàng → A03 → A04 và A03 → Live → A05.
- Hình minh hoạ QR trong A04 chỉ là mẫu đồ hoạ; QR thật do server ký và sinh trong app.
- Thiết kế chưa có biến thể dark mode theo yêu cầu hiện tại (light-only); nếu mở rộng, cần tạo mode Dark trong collection và kiểm tra lại tương phản.
