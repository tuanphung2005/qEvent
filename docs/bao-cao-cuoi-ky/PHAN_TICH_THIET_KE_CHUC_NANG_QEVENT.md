---
title: "TÀI LIỆU PHÂN TÍCH & THIẾT KẾ CHỨC NĂNG"
subtitle: "qEvent Mobile — Ứng dụng quản trị sự kiện, soát vé QR động và tương tác thời gian thực trên iOS / Android"
doc-kind: "Phân tích thiết kế chức năng"
course: "Môn học: Phát triển ứng dụng di động đa nền tảng"
institution: "HỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG (PTIT)"
author: "Nhóm thực hiện: Tuấn (nhóm trưởng), Thành, Vũ, Trọng"
date: "23/12/2026"
version: "1.0"
lang: "vi-VN"
cover-note: "Tài liệu này là cơ sở cho hạng mục “Phân tích thiết kế chức năng” (15%). Toàn bộ yêu cầu, quy tắc nghiệp vụ, sơ đồ và ma trận kiểm thử được đối chiếu trực tiếp với mã nguồn đang chạy trong kho Git."
cover-meta:
  - label: "Đề tài"
    value: "qEvent (QUICKEVENT) — Hệ thống quản trị sự kiện, soát vé động và tương tác thời gian thực"
  - label: "Sản phẩm"
    value: "Ứng dụng di động Expo SDK 56 (React Native 0.85, TypeScript strict) kết nối API Gateway thật tại https://qevent.io.vn"
  - label: "Nhóm thực hiện"
    value: "Tuấn (nhóm trưởng), Thành, Vũ, Trọng"
  - label: "Phiên bản"
    value: "1.0 — 12/2026"
  - label: "Mã nguồn"
    value: "mobile/ (app), gateway/, services/ (hệ microservices đi kèm)"
---

# 1. Giới thiệu bài toán và phạm vi ứng dụng di động

## 1.1. Bài toán thực tế

Các sự kiện có quy mô từ vài trăm đến vài nghìn người thường gặp bốn vấn đề vận hành lặp lại:

1. **Nghẽn tại cổng soát vé** — kiểm tra thủ công hoặc quét mã QR tĩnh khiến hàng đợi kéo dài vào giờ cao điểm.
2. **Gian lận vé chụp màn hình** — mã QR tĩnh có thể bị chụp lại và gửi cho người khác sử dụng.
3. **Mất kết nối tại cổng** — Wi-Fi/4G tại sân vận động hoặc hội trường không ổn định; hệ thống soát vé không được dừng hoàn toàn khi mạng chập chờn.
4. **Tương tác trong phiên bị phân tán** — câu hỏi, bình chọn và quiz đang chạy bằng nhiều công cụ rời rạc, không gắn với quyền tham gia thực tế của người đã check-in.

**qEvent** giải quyết các vấn đề trên bằng một nền tảng thống nhất:

- Ban tổ chức tạo sự kiện, phòng, phiên và hạng vé với sức chứa xác định; cấu hình đội ngũ, lời mời và vòng đời bán vé.
- Người tham dự khám phá sự kiện đang mở bán, đặt vé (có thanh toán trực tuyến hoặc vé mời), nhận vé điện tử và xuất trình **QR động** được ký RSA-SHA256, đổi mã theo TOTP 30 giây.
- Nhân viên soát vé quét QR bằng camera, nhận phản hồi đèn màu — tiếng bíp — rung ngay lập tức; hệ thống chống quét trùng và cho phép quét offline bằng cache SQLite, tự đồng bộ khi có mạng.
- Trong phiên đang diễn ra, người đã check-in có thể đặt câu hỏi, bình chọn và chơi quiz; Host điều khiển nội dung theo thời gian thực qua WebSocket.

## 1.2. Vì sao chọn ứng dụng di động đa nền tảng

| Yếu tố | Lý do thiết kế trên mobile |
|---|---|
| **Tính cơ động tại cổng** | Nhân viên cần cầm điện thoại quét QR ở nhiều cổng khác nhau; không thể phụ thuộc máy tính để bàn. |
| **Camera & phản hồi đa giác quan** | Tận dụng camera, loa, động cơ rung của điện thoại để soát vé dưới 1 giây, kể cả khi ánh sáng màn hình yếu. |
| **Offline-first thực sự** | SQLite trên thiết bị lưu cache vé, public key và hàng đợi quét; máy vẫn soát được khi mất mạng. |
| **Một mã nguồn, hai nền tảng** | Expo/React Native cho phép chia sẻ mã nguồn TypeScript giữa Android và iOS, giảm chi phí phát triển và kiểm thử. |
| **Tương tác trong phiên** | Khán giả dùng điện thoại để hỏi đáp, bình chọn, chơi quiz ngay khi ngồi trong hội trường. |

## 1.3. Phạm vi hệ thống và phạm vi tài liệu

- **Phạm vi ứng dụng di động:** 4 vai trò `ATTENDEE`, `STAFF`, `ORGANIZER`, `HOST`; 49 tệp route/screen trong `mobile/app/`; 95 tệp mã nguồn TypeScript trong `mobile/src` và `mobile/app`.
- **Phạm vi backend liên quan:** API Gateway + 3 service nghiệp vụ (`event-service`, `admission-service`, `engagement-service`) và 3 PostgreSQL độc lập. Ứng dụng chỉ giao tiếp qua một cổng công khai.
- **Môi trường thật đã kiểm chứng:** `https://qevent.io.vn` (HTTPS/WSS), dữ liệu demo và dữ liệu vận hành thật trên máy chủ; chi tiết ở Mục 10.
- **Ngoài phạm vi:** ứng dụng web console và màn trình chiếu máy chiếu (đã có trên web); push notification và gửi email giao dịch (chưa triển khai ở cả hai nền tảng).

## 1.4. Kiến trúc tổng thể phục vụ phân tích chức năng

![Hình 1.1 — Kiến trúc tổng thể qEvent: app di động giao tiếp một cổng API Gateway, mỗi service sở hữu cơ sở dữ liệu riêng.](assets/architecture.svg){width=100%}

Các bất biến kiến trúc ảnh hưởng trực tiếp đến thiết kế chức năng mobile:

- Chỉ gateway mở cổng công khai; service không publish port ra host.
- Gateway xác thực JWT, xoá `x-user-id`/`x-user-role` do client gửi và tiêm lại từ token đã xác thực.
- Service chỉ gọi nhau qua HTTP nội bộ kèm `x-service-token`, có timeout ngắn (1 giây) dưới ngân sách gateway (2 giây).
- Mỗi service sở hữu migration riêng; không join chéo cơ sở dữ liệu.
- App dùng hợp đồng OpenAPI được sinh tự động vào `mobile/src/api/generated/*` — không viết tay kiểu dữ liệu API.

# 2. Người dùng, vai trò và ma trận phân quyền

## 2.1. Hồ sơ người dùng

| Vai trò | Mô tả | Nhu cầu chính trên mobile | Màn hình mặc định sau đăng nhập |
|---|---|---|---|
| **ATTENDEE** | Khách tham dự | Xem sự kiện, mua vé, nhận vé mời, xem QR động, tham gia Q&A/poll/quiz trong phiên đã check-in | Tab **Vé** (`/(attendee)/(tabs)/tickets`) |
| **STAFF** | Nhân viên soát vé | Chọn sự kiện/cổng, tải cache, quét QR online/offline, đồng bộ hàng đợi, hỗ trợ tương tác | Tab **Quét** (`/(staff)/events`) |
| **ORGANIZER** | Ban tổ chức | Theo dõi tổng quan, CRUD sự kiện/phòng/phiên/loại vé, phân công đội ngũ, lời mời, đơn hàng, vé, check-in | Tab **Tổng quan** (`/(organizer)/dashboard`) |
| **HOST** | Người dẫn phiên được phân công | Xem sự kiện được giao, điều khiển Q&A/poll/quiz, mở bản trình chiếu web | Tab **Sự kiện** (`/(host)/events`) |

## 2.2. Ma trận phân quyền chức năng

Ký hiệu: ✓ được phép · ❌ không được phép · ◐ chỉ với dữ liệu được phân công/giới hạn theo sự kiện.

| Chức năng | ATTENDEE | STAFF | ORGANIZER | HOST |
|---|:---:|:---:|:---:|:---:|
| Đăng ký công khai (luôn tạo ATTENDEE) | ✓ | ❌ | ❌ | ❌ |
| Đăng nhập / đăng xuất / xem hồ sơ | ✓ | ✓ | ✓ | ✓ |
| Khám phá sự kiện ẩn danh | ✓ | ❌ | ❌ | ❌ |
| Xem sự kiện đang mở bán, chi tiết sự kiện | ✓ | ✓ (danh sách phục vụ soát vé) | ✓ (toàn bộ) | ◐ (sự kiện được phân công) |
| Đặt vé, thanh toán, huỷ đơn, yêu cầu hoàn tiền | ✓ | ❌ | ◐ (duyệt hoàn tiền) | ❌ |
| Nhận vé mời qua mã `/join/:code` | ✓ | ❌ | ❌ (tạo/thu hồi lời mời) | ❌ |
| Xem vé của tôi + QR động 30 giây | ✓ | ❌ | ◐ (xem QR vé trong sự kiện) | ❌ |
| Tạo mã QR / soát vé tại cổng | ❌ | ✓ | ✓ | ❌ |
| Đồng bộ hàng đợi offline | ❌ | ✓ | ✓ | ❌ |
| Xem thống kê check-in, đơn hàng, vé theo sự kiện | ❌ | ◐ (check-in) | ✓ | ❌ |
| Quản lý sự kiện, phòng, phiên, loại vé | ❌ | ❌ | ✓ | ❌ |
| Quản lý tài khoản HOST/STAFF & phân công | ❌ | ❌ | ✓ | ❌ |
| Tạo/thu hồi lời mời | ❌ | ❌ | ✓ | ❌ |
| Đặt câu hỏi / upvote / vote poll / trả lời quiz | ◐ (đã check-in) | ✓ (hỗ trợ) | ✓ | ✓ (điều khiển) |
| Duyệt/sửa/xoá câu hỏi, mở/đóng poll, điều khiển quiz | ❌ | ◐ | ✓ | ◐ (phiên được phân công) |
| Mở màn trình chiếu trên web | ❌ | ❌ | ✓ | ✓ |

**Cơ chế thực thi quyền:**

- **Phía server là ranh giới phân quyền thật:** JWT mang `role`; gateway kiểm tra chữ ký và tiêm `x-user-role`; từng service kiểm tra quyền theo route. Ví dụ `requireOrganizer` trong event-service chặn STAFF tạo sự kiện; check-in yêu cầu STAFF/ORGANIZER; Q&A/poll/quiz yêu cầu vé đã check-in (kiểm tra qua admission-service).
- **Phía app chỉ là lớp điều hướng:** `RoleGate` đọc segment hiện tại và chuyển hướng nếu người dùng mở sai nhóm màn hình; đây là lớp UX, không thay thế kiểm tra phía server.
- **HOST bị giới hạn theo từng sự kiện:** quan hệ `EventHost` trong event-service xác định HOST nào được xem/điều khiển sự kiện nào; API `/api/events/{id}/hosts` và `/internal/users/{userId}/assignments` phục vụ kiểm tra này.

# 3. Danh sách chức năng và đặc tả use case

## 3.1. Danh sách chức năng theo nhóm

| Mã | Nhóm chức năng | Mô tả ngắn | Ưu tiên |
|---|---|---|---|
| F-01 | Xác thực & phiên | Đăng ký, đăng nhập, khôi phục phiên, đăng xuất, lưu token an toàn | Bắt buộc |
| F-02 | Khám phá & mua vé | Danh sách sự kiện công khai/đã đăng nhập, chi tiết, chọn hạng vé, số lượng, người nhận vé, thanh toán PayOS/MoMo, idempotency | Bắt buộc |
| F-03 | Đơn hàng & hoàn tiền | Xem đơn của tôi, chi tiết, đếm ngược thanh toán, huỷ đơn, yêu cầu hoàn tiền | Bắt buộc |
| F-04 | Vé & QR động | Danh sách vé, trạng thái vé, chi tiết vé, QR RSA+TOTP 30s, chống chụp màn hình, tự làm mới | Bắt buộc |
| F-05 | Lời mời | Nhập mã mời, xem trước lời mời, nhận vé miễn phí, đăng nhập/đăng ký rồi nhận vé | Bắt buộc |
| F-06 | Tương tác phiên live | Danh sách phiên đang live của sự kiện đã check-in; Hỏi đáp + upvote; Bình chọn; Quiz + bảng xếp hạng; realtime WS + fallback polling | Bắt buộc |
| F-07 | Cổng soát vé | Chọn sự kiện/cổng, tải cache vé theo cursor, đồng bộ giờ máy chủ, trạng thái mạng | Bắt buộc |
| F-08 | Máy quét & offline | Quét QR camera/nhập tay, chống lặp, xác thực online/offline, phản hồi đèn–bíp–rung, hàng đợi SQLite, mã hoá token trong hàng đợi | Bắt buộc |
| F-09 | Đồng bộ hàng đợi | Tự động đồng bộ khi có mạng, phân loại synced/conflict/duplicate/error/transient, giới hạn 3 lần thử | Bắt buộc |
| F-10 | Quản trị sự kiện | Tổng quan số liệu, CRUD sự kiện, phòng, phiên, loại vé, trạng thái bán vé | Bắt buộc |
| F-11 | Đội ngũ & lời mời | Tạo tài khoản HOST/STAFF, gán vào sự kiện, tạo/xem/thu hồi lời mời, chia sẻ mã | Bắt buộc |
| F-12 | Đơn hàng, vé, check-in (organizer) | Danh sách/lọc đơn, chi tiết đơn, duyệt hoàn tiền, danh sách vé + QR, danh sách check-in + thống kê | Bắt buộc |
| F-13 | Điều khiển tương tác (host/organizer) | Duyệt/sửa/xoá/khôi phục câu hỏi; tạo/mở/đóng poll; tạo câu hỏi quiz, start/reveal/next/end/restart, xem BXH | Bắt buộc |
| F-14 | Hồ sơ & trải nghiệm chung | Hồ sơ theo vai trò, đăng xuất, banner offline, lỗi/ rỗng/ tải lại, accessibility | Bắt buộc |

## 3.2. Sơ đồ màn hình theo vai trò

![Hình 3.1 — Sơ đồ màn hình và điều hướng theo 4 vai trò (Expo Router + RoleGate).](assets/screen-map.svg){width=100%}

## 3.3. Đặc tả use case chính

### UC-01 — Đăng nhập và điều hướng theo vai trò

| Thành phần | Nội dung |
|---|---|
| **Tác nhân** | Cả 4 vai trò |
| **Tiền điều kiện** | Chưa có phiên hợp lệ hoặc phiên hết hạn |
| **Luồng chính** | 1. Người dùng nhập email + mật khẩu (validate định dạng email, mật khẩu bắt buộc). 2. App gọi `POST /api/auth/login`. 3. Gateway chuyển tới admission-service; kiểm tra thông tin, trả `token` + `user`. 4. App lưu token/user vào `expo-secure-store`, xoá cache query và điều hướng theo vai trò (`postAuthTarget`). |
| **Luồng thay thế** | Sai thông tin → `401 INVALID_CREDENTIALS`, hiển thị “Email hoặc mật khẩu không đúng.”; quá giới hạn đăng nhập → `429 TOO_MANY_ATTEMPTS`; lỗi mạng → thông báo kiểm tra kết nối; tài khoản role không hỗ trợ → `403 ROLE_NOT_SUPPORTED`. |
| **Hậu điều kiện** | Token nằm trong SecureStore; mọi request sau gắn `Authorization: Bearer …`. |
| **Quy tắc** | BR-01, BR-02, BR-10 |

### UC-02 — Khám phá và mua vé

| Thành phần | Nội dung |
|---|---|
| **Tác nhân** | Khách ẩn danh / ATTENDEE |
| **Tiền điều kiện** | Sự kiện ở trạng thái `PUBLISHED`, trong khung bán vé và còn chỗ |
| **Luồng chính** | 1. Xem danh sách sự kiện công khai (`GET /api/public/events`) hoặc danh sách đã đăng nhập (`GET /api/events`). 2. Mở chi tiết sự kiện, chọn hạng vé, số lượng, nhập tên/email người nhận vé (nếu khác). 3. Chọn phương thức thanh toán từ `GET /api/payments/providers`. 4. App tạo `Idempotency-Key` (UUID, giữ nguyên khi thử lại cùng payload), gọi `POST /api/orders`. 5. Nếu có `checkoutUrl` → mở cổng thanh toán và chuyển sang màn chi tiết đơn chờ xác nhận; nếu vé miễn phí/không cần thanh toán → chuyển sang chi tiết đơn. 6. App làm mới danh sách đơn và vé. |
| **Luồng thay thế** | Hết vé → `409 SOLD_OUT`; sự kiện ngừng bán/chưa mở bán/đã bắt đầu → 409 tương ứng; thiếu/khác dữ liệu idempotency → `400/409`; lỗi hạ tầng event-service → đơn `PENDING_RECONCILIATION`, app nhận `202` và hiển thị trạng thái chờ đối soát. |
| **Hậu điều kiện** | Đơn `CONFIRMED` (hoặc `PENDING_PAYMENT`) xuất hiện trong “Đơn hàng”; vé `PAID`/`PENDING_PAYMENT` xuất hiện trong “Vé của tôi”. |
| **Quy tắc** | BR-03, BR-04, BR-05, BR-06 |

### UC-03 — Xem vé và QR động 30 giây

| Thành phần | Nội dung |
|---|---|
| **Tác nhân** | ATTENDEE (chủ sở hữu vé) |
| **Tiền điều kiện** | Vé thuộc tài khoản, đơn `CONFIRMED`, vé chưa check-in và chưa huỷ |
| **Luồng chính** | 1. Mở chi tiết vé từ tab “Vé”. 2. App gọi `GET /api/tickets/{id}/qr-token` (lấy token mới, không cache). 3. Server ký payload `{tid, eid, code, iat}` bằng RSA-SHA256; `code` là TOTP 6 số bước 30 giây từ `qrSecret`. 4. App vẽ QR, hiển thị vòng đếm ngược dựa trên **đồng hồ máy chủ** (bù lệch `Date` header), tự gọi lại trước khi hết hạn. 5. `QrGuard` bật chặn chụp màn hình và giữ màn hình sáng khi QR đang hiển thị. |
| **Luồng thay thế** | Vé đã check-in → hiển thị trạng thái “Vé đã check-in”, không gọi QR; vé huỷ/chưa thanh toán → thẻ thông báo lý do; vé đã check-in hoặc huỷ; mất mạng khi đang hiển thị → giữ mã cũ đến hết hạn, hiện cảnh báo “cần mạng để lấy mã mới”; hết hạn không tải được mã mới → nút “Lấy mã mới”. |
| **Hậu điều kiện** | QR cũ hết giá trị sau tối đa 30 giây kể từ lúc phát hành. |
| **Quy tắc** | BR-05, BR-07 |

### UC-04 — Soát vé tại cổng (online + offline)

| Thành phần | Nội dung |
|---|---|
| **Tác nhân** | STAFF / ORGANIZER |
| **Tiền điều kiện** | Đã chọn sự kiện + cổng; đã tải cache vé và public key (cho offline) |
| **Luồng chính (online)** | 1. Nhân viên quét QR (camera) hoặc dán mã thủ công. 2. App gọi `POST /api/checkins` với timeout 4 giây. 3. Server xác thực chữ ký RSA, hạn 30s, TOTP, đơn `CONFIRMED`, trạng thái vé `PAID`; cập nhật điều kiện `PAID → CHECKED_IN` trong transaction và ghi `CheckinLog`. 4. App phát đèn xanh + 1 bíp + rung thành công, lưu lịch sử 10 lượt gần nhất. |
| **Luồng offline** | Nếu lỗi mạng/timeout/5xx: app xác thực chữ ký bằng public key đã cache, kiểm tra hạn QR, vé có trong cache, đúng sự kiện, đơn `CONFIRMED`, trạng thái `PAID`, chưa có trong hàng đợi. Nếu đủ điều kiện → xếp hàng SQLite (mã hoá `qrToken` bằng AES với khoá trong SecureStore), hiển thị vàng “đã xếp hàng”. Nếu không chứng minh được → cũng xếp hàng vàng để server quyết định, **không bao giờ báo xanh giả**. |
| **Lỗi nghiệp vụ** | QR sai/hết hạn → đỏ “Không soát được vé”; vé đã soát → vàng “Vé đã được soát” (hiển thị tên + giờ soát trước); đơn chưa xác nhận → đỏ; không có quyền → đỏ; 5xx/network → trung tính “Chưa kết luận”. |
| **Hậu điều kiện** | Vé `CHECKED_IN`; bản ghi check-in có `isOffline=false` (online) hoặc chờ đồng bộ (offline). |
| **Quy tắc** | BR-05, BR-07, BR-08, BR-09 |

### UC-05 — Đồng bộ hàng đợi quét offline

| Thành phần | Nội dung |
|---|---|
| **Tác nhân** | STAFF / ORGANIZER |
| **Tiền điều kiện** | Có hàng đợi `scan_queue` trên thiết bị; có mạng |
| **Luồng chính** | 1. Mở tab “Đồng bộ” hoặc app tự động thử một lần khi hàng đợi thay đổi và đang online. 2. Gọi `POST /api/checkins/sync-offline` theo lô tối đa 500 bản ghi, mỗi bản ghi gồm `ticketId`, `scannedAt`, `deviceId` (cổng), `qrToken` (giải mã từ hàng đợi). 3. Server kiểm tra lại chữ ký/TOTP/quyền, xử lý theo `scannedAt` sớm nhất thắng; trả `SYNCED / CONFLICT / DUPLICATE / ERROR`. 4. App xoá khỏi hàng đợi các bản ghi `SYNCED/CONFLICT/DUPLICATE`, cập nhật cache vé thành `CHECKED_IN`, tăng `attempts` cho `ERROR` (tối đa 3). 5. Hiển thị bảng tổng hợp: Đã đồng bộ / Xung đột / Quét trùng / Lỗi / Chưa gửi. |
| **Luồng thay thế** | Mất mạng → giữ nguyên hàng đợi, báo “Không có mạng”; lỗi mạng/5xx khi gửi → tính `transient`, **không** trừ số lần thử; timeout 15 giây → báo đồng bộ quá lâu và đọc lại hàng đợi. |
| **Hậu điều kiện** | Hàng đợi phản ánh đúng trạng thái server; các bản ghi lỗi vĩnh viễn vẫn hiển thị để nhân viên xử lý. |
| **Quy tắc** | BR-08, BR-09, BR-11 |

### UC-06 — Tham gia tương tác phiên live

| Thành phần | Nội dung |
|---|---|
| **Tác nhân** | ATTENDEE đã check-in |
| **Tiền điều kiện** | Có vé `CHECKED_IN` thuộc sự kiện đang có phiên `isLive=true` |
| **Luồng chính** | 1. Tab “Live” gom các phiên live từ các sự kiện đã check-in. 2. Chọn Hỏi đáp / Bình chọn / Quiz. 3. App gọi REST lấy dữ liệu ban đầu, đồng thời mở WebSocket `/ws/qa` (hoặc `/ws/game`) gắn token; gửi `JOIN_SESSION`/`JOIN_GAME`. 4. Khi có sự kiện realtime, app làm mới query; kết nối đứt thì reconnect theo backoff 1–30 giây, heartbeat 25 giây, sau 30 giây chuyển sang polling 5 giây. 5. Hỏi đáp: gửi câu hỏi (tối đa 500 ký tự), upvote/bỏ upvote (optimistic update, rollback khi lỗi). Bình chọn: chọn lại để bỏ phiếu; đóng thì không nhận thêm. Quiz: chọn đáp án, gửi qua REST (không gửi qua WS), xem kết quả đúng và bảng xếp hạng khi công bố. |
| **Luồng thay thế** | Chưa check-in → API trả `403 NOT_CHECKED_IN`; phiên chưa live → `409/4xx SESSION_NOT_LIVE`; câu hỏi/poll đóng → thông báo lỗi tương ứng; lỗi hạ tầng engagement → `503/504`, app hiển thị thông báo và có nút thử lại, banner chuyển “polling”. |
| **Hậu điều kiện** | Câu hỏi/phiếu bầu/đáp án được ghi nhận; số lượt thích, tỉ lệ phiếu, bảng xếp hạng cập nhật. |
| **Quy tắc** | BR-12, BR-13 |

### UC-07 — Ban tổ chức quản lý sự kiện và đội ngũ

| Thành phần | Nội dung |
|---|---|
| **Tác nhân** | ORGANIZER |
| **Luồng chính** | 1. Tổng quan hiển thị số liệu check-in của sự kiện đang chọn (`GET /api/checkins/stats?eventId=…`): vé đã bán, đã soát, còn lại, lượt soát gần nhất, theo cổng. 2. Quản lý sự kiện: tạo/sửa/xoá; quản lý phòng, phiên, loại vé; đổi trạng thái `DRAFT → PUBLISHED → SALES_CLOSED`; đặt khung bán vé. 3. Tạo tài khoản HOST/STAFF (mật khẩu ban đầu, không gửi email), gán vào sự kiện. 4. Tạo lời mời (mã thô chỉ trả một lần, lưu hash), xem danh sách, thu hồi, chia sẻ link/mã. 5. Quản lý đơn (lọc trạng thái, chi tiết, duyệt hoàn tiền có mã tham chiếu), vé (lọc, xem QR), check-in (lọc theo cổng). |
| **Luồng thay thế** | Xoá sự kiện đã có vé bán/ghế giữ → `409 EVENT_HAS_SALES`; xoá tài khoản đã có hoạt động → `409 USER_HAS_ACTIVITY`; sửa trạng thái/khung bán không hợp lệ → `400/409 INVALID_*`; không đủ quyền → `403`. |
| **Quy tắc** | BR-14, BR-15, BR-16, BR-17 |

### UC-08 — Host điều khiển tương tác phiên được phân công

| Thành phần | Nội dung |
|---|---|
| **Tác nhân** | HOST (hoặc ORGANIZER) |
| **Tiền điều kiện** | HOST được gán vào sự kiện qua `EventHost`; phiên thuộc sự kiện đó |
| **Luồng chính** | 1. Host xem danh sách sự kiện được phân công, các phiên và trạng thái live. 2. Mở “Tương tác”: Hỏi & Đáp (duyệt/ẩn, sửa, xoá, khôi phục, đánh dấu đang trả lời), Bình chọn (tạo, sửa, mở/đóng, xoá/khôi phục), Quiz (tạo game, thêm/sửa/xoá câu hỏi, start/reveal/next/end/restart, xem BXH). 3. Dữ liệu tự làm mới mỗi 5 giây và qua WebSocket; có nút mở bản trình chiếu web cho máy chiếu. |
| **Luồng thay thế** | HOST mở sự kiện không được phân công → `403` (server chặn theo `EventHost`); chưa có quiz → trạng thái rỗng `GAME_NOT_FOUND` được xử lý thành màn hình “chưa có quiz”, không phải lỗi. |
| **Quy tắc** | BR-12, BR-14, BR-18 |

# 4. Quy tắc nghiệp vụ bắt buộc

| Mã | Quy tắc | Diễn giải | Nơi thực thi / bằng chứng |
|---|---|---|---|
| **BR-01** | Đăng ký công khai luôn tạo ATTENDEE | Client không được tự chọn role khi đăng ký; STAFF/HOST/ORGANIZER chỉ do seed hoặc ORGANIZER tạo | admission-service `auth.routes`; `parity-matrix.md` |
| **BR-02** | JWT là nguồn tin cậy duy nhất ở biên | Gateway xoá `x-user-id`/`x-user-role` client gửi, xác thực JWT rồi tiêm lại | `gateway/src/index.ts` |
| **BR-03** | Đặt vé idempotent | Mọi `POST /api/orders` phải có `Idempotency-Key`; trùng key + cùng payload → phát lại kết quả cũ; khác payload → `409 IDEMPOTENCY_CONFLICT` | admission-service `order.service.ts`; app `usePlaceOrder` giữ key khi retry |
| **BR-04** | Không oversell | Giữ chỗ nguyên tử bằng hai cập nhật điều kiện (`reservedCount + qty <= maxCapacity`, `soldCount + qty <= quota`) trong một transaction; hết chỗ → `409 SOLD_OUT` | event-service `reservation.service.ts` |
| **BR-05** | Vé hợp lệ để soát | Chỉ soát vé thuộc đơn `CONFIRMED` và trạng thái `PAID`; check-in đổi trạng thái có điều kiện `PAID → CHECKED_IN` | admission-service `checkin.service.ts` |
| **BR-06** | Idempotency & bù trừ khi lỗi hạ tầng | Nếu event-service không phản hồi khi đặt vé, đơn chuyển `PENDING_RECONCILIATION` (không báo thành công/thất bại giả); reconciler tự hoàn tất hoặc bù trừ | admission-service saga + reconciler; mobile hiển thị trạng thái “Đang đối soát” |
| **BR-07** | QR động chống chụp màn hình | Token ký RSA-SHA256, TOTP 6 số bước 30 giây; chấp nhận bước hiện tại và trước; tuổi token tối đa 30 giây, cho phép lệch tương lai 5 giây; không lộ `qrSecret`/private key | admission-service `qr.ts`; mobile `verify.ts`, `QrCountdown`, `QrGuard` |
| **BR-08** | Chống soát trùng | Hai cổng quét cùng lúc chỉ một lượt thắng nhờ `UPDATE … WHERE status='PAID'` trong transaction; lượt thua nhận `409 ALREADY_CHECKED_IN` | admission-service `checkin.service.ts`; mobile hiển thị vàng “Vé đã được soát” |
| **BR-09** | Offline không đoán xanh | Không xác thực được chữ ký/TOTP/cache → luôn xếp hàng vàng “đã xếp hàng”, không bao giờ báo hợp lệ giả | `mobile/src/lib/offline/verify.ts` + `scan-service.ts` |
| **BR-10** | Lưu bí mật trên thiết bị | JWT và user lưu trong `expo-secure-store`; QR token trong hàng đợi được mã hoá AES với khoá lưu SecureStore; không lưu token trong AsyncStorage/SQLite dạng rõ/log | `token-store.ts`, `token-cipher.ts`, `queue.ts` |
| **BR-11** | Xung đột offline theo `scannedAt` sớm nhất | Nhiều lượt quét cùng vé (kể cả khác thiết bị/batch) → lần quét sớm nhất thắng; bản ghi quá 3 lần thử lỗi dừng tự động để không chặn hàng đợi | server `sync-offline`; mobile `sync.ts` (`MAX_ATTEMPTS=3`, `transient` không trừ attempt) |
| **BR-12** | Tương tác chỉ cho người đã check-in | Engagement-service gọi admission `GET /internal/tickets/verify-access?userId&eventId`; lỗi hạ tầng trả `503`, không biến thành `403 NOT_CHECKED_IN`; chỉ cache kết quả dương 60 giây | engagement-service `HttpAdmissionClient`; `ARCHITECTURE.md` §3.7 |
| **BR-13** | Một phiếu bầu / một câu trả lời | Mỗi người dùng một phiếu cho mỗi poll (bỏ phiếu = chọn lại); mỗi người một đáp án cho mỗi câu quiz; câu hỏi đóng không nhận phiếu | engagement-service; mobile Polls/Quiz |
| **BR-14** | Phân quyền theo vai trò và sự kiện | ORGANIZER quản lý toàn bộ; HOST chỉ sự kiện được phân công; STAFF chỉ soát vé và hỗ trợ tương tác theo phân công | event-service `EventHost`/`EventStaff`; `RoleGate`; API guards |
| **BR-15** | Lời mời an toàn | Mã mời lưu dạng hash, chỉ trả thô một lần, có hạn, số lượt, thu hồi được, rate-limit; mỗi tài khoản nhận một vé | admission-service invite; mobile `join/[code]` |
| **BR-16** | Trạng thái sự kiện & khung bán | `DRAFT` không hiện công khai; `PUBLISHED` mới bán; `SALES_CLOSED` ngừng bán; khung bán phải `start < end < eventStart` | event-service; mobile organizer form |
| **BR-17** | Xoá an toàn | Không xoá sự kiện đã có bán/giữ chỗ; không xoá tài khoản đã có đơn/vé/hoạt động; hoàn tiền thủ công phải có mã tham chiếu và audit | event/admission-service; mobile organizer |
| **BR-18** | Realtime có fallback | WebSocket không kết nối được sau 30 giây → polling 5 giây; reconnect backoff 1/2/4/8/16/30 giây + jitter; dừng hẳn khi `4401` | `mobile/src/lib/realtime/use-realtime.ts`; engagement-service WS |

# 5. Thiết kế luồng nghiệp vụ chính

## 5.1. Luồng QR động và soát vé

![Hình 5.1 — Trình tự cấp QR động, xác thực và soát vé; nhánh offline được xử lý cục bộ và đồng bộ sau.](assets/qr-flow.svg){width=92%}

**Giải thích quyết định thiết kế:**

- QR được ký ở server, app không giữ `TOTP secret` hay private key → chụp màn hình chỉ lấy được token sống tối đa 30 giây.
- Soát online ưu tiên phản hồi nhanh: timeout 4 giây ở client để cổng không “treo” khi mạng suy giảm; nếu timeout sẽ rơi xuống nhánh offline.
- Nhánh offline chỉ báo xanh khi chữ ký RSA hợp lệ **và** vé có trong cache, đúng sự kiện, đơn xác nhận, trạng thái `PAID`; mọi trường hợp chưa chắc chắn đều xếp hàng vàng để server quyết định.
- Hàng đợi SQLite lưu `ticket_id` làm khoá chính (một vé một dòng) để quét lặp trên cùng thiết bị không tạo bản ghi trùng; `qrToken` mã hoá AES-CBC với IV ngẫu nhiên, khoá 32 byte lưu SecureStore.

## 5.2. Luồng offline-first và đồng bộ hàng đợi

![Hình 5.2 — Quyết định online/offline, xếp hàng và quy tắc xung đột khi đồng bộ.](assets/offline-sync.svg){width=92%}

**Trạng thái một bản ghi hàng đợi:**

```
[Chờ gửi] --gửi thành công--> [Đã đồng bộ / Xung đột / Quét trùng] --> xoá khỏi queue
    |-- lỗi nghiệp vụ (ERROR) --> attempts++ (tối đa 3) --> [Lỗi / dừng tự động]
    |-- lỗi mạng / 5xx (transient) --> giữ nguyên, không tăng attempts
```

**Vì sao `scannedAt` sớm nhất thắng:** khi hai thiết bị cùng quét một vé lúc mất mạng, thứ tự batch đến server không phản ánh thời điểm quét thực tế. Server so sánh `scannedAt` của các log trong cùng request và với bản ghi đã có; lượt sớm nhất được ghi nhận `CHECKED_IN`, các lượt còn lại trả `DUPLICATE`/`CONFLICT` kèm giờ soát trước để nhân viên giải thích cho khách.

## 5.3. Luồng mua vé và thanh toán

1. Người dùng chọn sự kiện → hạng vé → số lượng (1–10, không vượt số còn lại) → nhập người nhận vé (mặc định chính chủ) → chọn phương thức thanh toán khả dụng.
2. App tạo `Idempotency-Key`; nếu người dùng bấm lại do lỗi mạng, cùng payload dùng lại đúng key cũ; đổi payload mới tạo key mới. Lỗi 4xx xoá key để lần thử sau là đơn mới.
3. Vòng đời đơn:

```
PENDING_PAYMENT --thanh toán/không cần thanh toán--> CONFIRMED --> (huỷ/hoàn) REFUND_PENDING --> REFUNDED
PENDING_PAYMENT --hết hạn/huỷ--> CANCELLED
PENDING --> CONFIRMED (saga thành công) | FAILED (4xx) | PENDING_RECONCILIATION (lỗi hạ tầng)
PENDING_RECONCILIATION --reconciler--> CONFIRMED | COMPENSATING --> FAILED
```

4. Trên điện thoại, màn chi tiết đơn hiển thị đếm ngược giữ chỗ khi `PENDING_PAYMENT` và tự kiểm tra mỗi 5 giây; khi người dùng quay lại từ cổng thanh toán (`payment=return`), app làm mới vé và đơn để phản ánh trạng thái mới.

## 5.4. Luồng lời mời

- ORGANIZER tạo lời mời gắn sự kiện + hạng vé + số lượt + hạn dùng; server trả mã thô một lần, lưu hash.
- Attendee mở link/mã trên app (`qevent://join/<code>` hoặc nhập mã ở tab Vé) → xem trước sự kiện, hạng vé, số lượt còn lại.
- Nếu chưa đăng nhập: tạo tài khoản hoặc đăng nhập với tham số `returnTo`; sau khi xác thực quay lại màn lời mời.
- Nhận vé gọi `POST /api/invites/{code}/redeem`; lỗi `INVITE_EXPIRED`, `INVITE_REVOKED`, `INVITE_EXHAUSTED`, `EMAIL_TAKEN` được dịch sang thông báo tiếng Việt rõ ràng.

## 5.5. Luồng realtime trong phiên

- Kết nối `wss://qevent.io.vn/ws/qa?token=<JWT>` hoặc `/ws/game?token=…`; gateway xác thực token trước khi chuyển tiếp tới engagement-service.
- Sau khi mở, client gửi `JOIN_SESSION { sessionId }` hoặc `JOIN_GAME { gameId }`; nhận các sự kiện như `NEW_QUESTION`, `QUESTION_VOTED`, `POLL_CREATED`, `POLL_VOTED`, `QUESTION_ACTIVE`, `ROUND_REVEALED`, `GAME_FINISHED`…; message lạ bị bỏ qua an toàn.
- Nếu socket không mở trong 30 giây → banner “Mất kết nối trực tiếp — làm mới mỗi 5 giây” và polling; khi socket mở lại → refetch một lần để bù dữ liệu bỏ lỡ.
- Đáp án quiz **không** gửi qua WebSocket mà luôn `POST /api/game/{gameId}/answer` để đi qua xác thực và kiểm tra thời hạn phía REST.

# 6. Thiết kế dữ liệu: máy chủ và SQLite offline trên thiết bị

## 6.1. Dữ liệu máy chủ (tóm tắt theo service)

| Service | Cơ sở dữ liệu | Thực thể chính | Ghi chú thiết kế |
|---|---|---|---|
| event-service | `qevent_event` | `Event`, `Room`, `Session`, `TicketType`, `Reservation`, `EventHost`, `EventStaff` | Sức chứa & quota trên từng bản ghi; `Reservation` có `operationId` unique để idempotent; `EventHost`/`EventStaff` phân công theo sự kiện |
| admission-service | `qevent_admission` | `User`, `Order`, `IdempotencyLog`, `Ticket`, `CheckinLog`, `PaymentTransaction`, `EventInvite`, `Refund…` | `Order` + `IdempotencyLog` cùng transaction; `Ticket.qrSecret` bí mật; `CheckinLog` lưu `scannedAt`, `isOffline`, `syncStatus`, thiết bị/cổng; khoá RSA trong volume `admission_keys` |
| engagement-service | `qevent_engagement` | `QAQuestion`, `QAVote`, `Poll`, `PollOption`, `PollVote`, `QuizGame`, `QuizQuestion`, `QuizAnswer` | Unique `(questionId, userId)` / `(pollId, userId)` / `(questionId, userId)` bảo đảm một phiếu/đáp án; trạng thái game `DRAFT/QUESTION_ACTIVE/ROUND_REVEALED/FINISHED` |

## 6.2. SQLite offline trên thiết bị

Cơ sở dữ liệu `qevent.db` (WAL) trong `mobile/src/lib/offline/db.ts` gồm 3 bảng và có migration tự động cho bản cài cũ:

| Bảng | Cột chính | Mục đích |
|---|---|---|
| `cached_tickets` | `ticket_id` (PK), `event_id`, `event_name`, `ticket_type_name`, `status`, `order_status`, `attendee_name`, `checked_in_at`, `updated_at` | Cache toàn bộ vé của sự kiện (phân trang theo `nextCursor`, 100 vé/trang) phục vụ xác thực offline và cập nhật sau đồng bộ |
| `scan_queue` | `ticket_id` (PK), `event_id`, `user_id`, `scanned_at`, `device_id`, `gate`, `qr_token` (mã hoá `v1:iv:cipher`), `attempts`, `last_error`, `created_at` | Hàng đợi lượt quét chưa đồng bộ; một dòng cho mỗi vé; sắp xếp theo `scanned_at` tăng dần |
| `app_meta` | `key` (PK), `value` | Lưu public key QR, id key, thời điểm tải key/cache, sự kiện cache gần nhất |

**Quyết định thiết kế đáng chú ý:**

- `scan_queue.ticket_id` là khoá chính → quét lặp cùng một vé trên một máy không sinh thêm dòng; kết quả trả `ALREADY_QUEUED`.
- `qr_token` không bao giờ lưu dạng rõ; mã hoá AES-CBC với khoá ngẫu nhiên 32 byte trong SecureStore; nếu mã hoá lỗi, vẫn giữ lượt quét nhưng chỉ đồng bộ `ticketId` (server vẫn đối chiếu được theo vé).
- Không lưu JWT/QR token trong log, analytics hay ảnh chụp.
- Cache vé dùng upsert; sau khi đồng bộ thành công cập nhật `status='CHECKED_IN'`, `checked_in_at` để lần quét offline sau thấy ngay vé đã dùng.

## 6.3. Lưu trữ bí mật trên thiết bị

| Dữ liệu | Nơi lưu | Ghi chú |
|---|---|---|
| JWT phiên | `expo-secure-store` (`qevent.auth.token`) | Không lưu AsyncStorage; đăng xuất xoá token + user |
| Thông tin user | SecureStore (`qevent.auth.user`) | Cho phép khôi phục phiên khi mạng lỗi tạm thời |
| Khoá mã hoá QR hàng đợi | SecureStore (`qevent.offline.tokenKey`) | Sinh ngẫu nhiên 32 byte lần đầu |
| Device ID | SecureStore (`qevent.device.id`) | UUID ổn định theo bản cài |
| Public key RSA | SQLite `app_meta` | Cache để xác thực offline; làm mới từ `/api/qr/public-key` |

# 7. Thiết kế điều hướng, màn hình và ánh xạ API

## 7.1. Cây route Expo Router

```
mobile/app/
├── _layout.tsx                  # Providers + RoleGate + Stack + OfflineBanner
├── index.tsx                    # Chuyển hướng theo role sau khi khôi phục phiên
├── discover.tsx                 # Khám phá sự kiện (ẩn danh)
├── join/[code].tsx              # Xem trước & nhận lời mời
├── (auth)/                      # login, register
├── (attendee)/
│   ├── (tabs)/                  # Sự kiện · Vé · Đơn hàng · Live · Tài khoản
│   ├── events/[eventId].tsx     # Chi tiết sự kiện + mua vé
│   ├── orders/[orderId].tsx     # Chi tiết đơn, thanh toán, huỷ, hoàn tiền
│   ├── tickets/[ticketId].tsx   # QR động + đếm ngược + trạng thái
│   └── live/[sessionId]/        # qa.tsx · polls.tsx · quiz.tsx
├── (staff)/                     # events (Quét) · scanner · sync · engagement · profile
├── (organizer)/                 # dashboard · events/** · tickets/** · orders/** · checkins · profile
└── (host)/                      # events · engagement · profile
```

- **Tab bar theo vai trò:** Attendee 5 tab (Sự kiện, Vé, Đơn hàng, Live, Tài khoản); Staff 3 tab (Quét, Đồng bộ, Tài khoản); Organizer 5 tab (Tổng quan, Sự kiện, Vé, Check-in, Tài khoản); Host 3 tab (Sự kiện, Tương tác, Tài khoản).
- **Route ẩn (`href: null`)** cho màn chi tiết/form trong organizer để giữ mô hình tab trên mobile.
- **Deep link:** scheme `qevent://` (app.json), hỗ trợ mở thẳng lời mời `qevent://join/<code>`, vé, phiên.

## 7.2. Danh sách màn hình và API chính

| Màn hình | Route | API chính (qua gateway) | Trạng thái/giao diện đáng chú ý |
|---|---|---|---|
| Đăng nhập | `/(auth)/login` | `POST /api/auth/login` | Validate Zod; lỗi 401/429/network; liên kết đăng ký & khám phá |
| Đăng ký | `/(auth)/register` | `POST /api/auth/register` | Validate họ tên, email, mật khẩu ≥ 8, nhập lại; `EMAIL_TAKEN` |
| Khám phá | `/discover` | `GET /api/public/events` | Ẩn danh; “Mua vé” chuyển tới đăng nhập kèm `eventId` |
| Sự kiện (attendee) | `/(attendee)/(tabs)/events` | `GET /api/events` | Danh sách sự kiện, giá thấp nhất, hết vé |
| Chi tiết & mua vé | `/(attendee)/events/[eventId]` | `GET /api/events/{id}`, `GET /api/payments/providers`, `POST /api/orders` | Chọn hạng vé, số lượng, người nhận, phương thức; giữ Idempotency-Key |
| Đơn hàng | `/(attendee)/(tabs)/orders`, `.../orders/[orderId]` | `GET /api/orders/my`, `GET /api/orders/{id}`, `GET /api/orders/{id}/refund-quote`, `POST /api/orders/{id}/cancel` | Đếm ngược `PENDING_PAYMENT`; poll 5s đến khi xác nhận; hiển thị lỗi/hoàn tiền |
| Vé của tôi | `/(attendee)/(tabs)/tickets` | `GET /api/tickets/my`, `GET /api/events/{id}` cho từng sự kiện | Ghép tên sự kiện từ event-service; nút nhập mã mời |
| Chi tiết vé | `/(attendee)/tickets/[ticketId]` | `GET /api/tickets/{id}/qr-token`, `GET /api/tickets/my` | QR 232px; đếm ngược 30s; chặn chụp màn hình; trạng thái checked-in/huỷ/chờ thanh toán |
| Lời mời | `/join/[code]` | `GET /api/invites/{code}`, `POST /api/invites/{code}/redeem` | Xử lý 404/410/expired/revoked/exhausted; đăng nhập/đăng ký với `returnTo` |
| Live | `/(attendee)/(tabs)/live` | `GET /api/tickets/my` + event sessions | Chỉ phiên `isLive` của sự kiện đã check-in; 3 nút Hỏi đáp/Bình chọn/Quiz |
| Hỏi đáp | `/(attendee)/live/[sessionId]/qa` | `GET/POST /api/sessions/{id}/questions`, `PUT /api/questions/{id}/votes`, WS `/ws/qa` | Optimistic vote; banner realtime/polling; trạng thái rỗng & lỗi; input 500 ký tự |
| Bình chọn | `/(attendee)/live/[sessionId]/polls` | `GET /api/sessions/{id}/polls`, `POST /api/polls/{id}/vote`, WS `/ws/qa` | Thanh phần trăm; poll đóng; chọn lại để bỏ phiếu |
| Quiz | `/(attendee)/live/[sessionId]/quiz` | `GET /api/sessions/{id}/game`, `GET /api/game/{id}`, `POST /api/game/{id}/answer`, `GET /api/game/{id}/leaderboard`, WS `/ws/game` | Đồng hồ theo giờ máy chủ; khoá đáp án; công bố đúng/sai; BXH khi kết thúc |
| Cổng soát vé (Staff) | `/(staff)/events` | `GET /api/events`, `GET /api/tickets?eventId&cursor&limit` | Chọn sự kiện/cổng 1–4; tải cache nhiều trang; hiển thị lệch giờ máy chủ |
| Máy quét | `/(staff)/scanner` | `POST /api/checkins`, `GET /api/qr/public-key` | Camera + nhập tay; chống lặp 3s; đèn/bíp/rung; lịch sử 10 lượt; chống tắt màn hình |
| Đồng bộ | `/(staff)/sync` | `POST /api/checkins/sync-offline` | Hàng đợi, phân loại kết quả, tự đồng bộ khi online, nút đồng bộ ngay, xoá bản ghi |
| Tổng quan (Organizer) | `/(organizer)/dashboard` | `GET /api/events`, `GET /api/checkins/stats?eventId`, session stats | 4 ô số liệu, theo cổng, lối tắt vận hành |
| Sự kiện (Organizer) | `/(organizer)/events/**` | CRUD `/api/events/**`, rooms, sessions, ticket-types, hosts, staff, invites | Form validate; trạng thái DRAFT/PUBLISHED/SALES_CLOSED; đội ngũ & lời mời |
| Vé / Đơn / Check-in | `/(organizer)/tickets/**`, `orders/**`, `checkins` | Staff APIs: `/api/tickets`, `/api/orders`, `/api/checkins`, refund approve | Lọc trạng thái, tìm kiếm, phân trang cursor, chi tiết + QR |
| Host | `/(host)/events`, `/(host)/engagement` | `GET /api/events`, questions/polls/game APIs | Chỉ sự kiện được phân công; điều khiển Q&A/poll/quiz; link trình chiếu web |

## 7.3. Hợp đồng API và sinh kiểu tự động

- Mỗi service có `openapi.yaml`/`openapi.json` (event-service 26 operation, admission-service 34 operation, engagement-service 29 operation — bao gồm endpoint nội bộ `/internal/*`).
- `mobile/scripts/generate-api-types.ts` sinh `mobile/src/api/generated/{event,admission,engagement}.ts` bằng `openapi-typescript`; `mobile/src/api/types.ts` gộp `ApiPaths` để một client `openapi-fetch` gọi cả 3 service qua gateway.
- `mobile/src/api/client.ts` thêm middleware gắn Bearer token, xử lý 401 tập trung (đăng xuất), timeout 30 giây và ghi lệch giờ máy chủ từ header `Date`.

# 8. Xử lý trạng thái, lỗi và độ tin cậy

## 8.1. Ma trận trạng thái giao diện

Mỗi màn hình dữ liệu bắt buộc hỗ trợ đủ các trạng thái:

| Trạng thái | Cách thể hiện | Ví dụ |
|---|---|---|
| **Đang tải** | Skeleton giữ chỗ đúng kích thước thẻ, không nhấp nháy | Danh sách vé, sự kiện, chi tiết đơn, Q&A |
| **Rỗng** | Thẻ minh hoạ + tiêu đề + mô tả + hành động gợi ý | “Chưa có vé nào”, “Chưa có câu hỏi”, “Chưa check-in sự kiện nào”, “Hàng đợi trống” |
| **Lỗi API** | `ErrorState`/`ErrorNotice` kèm mã lỗi và nút “Thử lại”; lỗi 403 có thông điệp riêng | Không tải được vé, không mở được đơn, không có quyền |
| **Lỗi nghiệp vụ** | Alert/thông báo tiếng Việt theo mã lỗi (`messageFor`) | `SOLD_OUT`, `ALREADY_CHECKED_IN`, `NOT_CHECKED_IN`, `GAME_NOT_FOUND` |
| **Mất mạng** | `OfflineBanner` toàn cục; banner cảnh báo trong Q&A/Poll; scanner chuyển offline | Mất Wi-Fi khi đang xem QR → mã cũ dùng đến hết hạn |
| **401** | Middleware đăng xuất và đưa về màn đăng nhập | Token hết hạn khi đang mở màn hình |
| **Thành công** | Cập nhật lạc quan + làm mới query; thông báo ngắn; phản hồi đa giác quan ở scanner | Upvote Q&A, vote poll, soát vé hợp lệ |

## 8.2. Chiến lược retry và timeout

| Lớp | Timeout | Retry | Ghi chú |
|---|---|---|---|
| `api` client (mobile) | 30 giây | React Query mặc định; nút “Thử lại” thủ công | Chặn màn hình quay vô hạn khi gateway chết |
| Soát vé online | 4 giây | Không retry tự động; fallback offline/xếp hàng | Cổng không được treo |
| Đồng bộ hàng đợi | 15 giây (`withTimeout`) | Người dùng bấm lại; tự động 1 lần theo (event, queue size) | Đọc lại hàng đợi kể cả khi timeout |
| Đơn hàng | `useMyOrder` poll 5 giây khi `PENDING_PAYMENT` | — | Tự cập nhật khi thanh toán xong |
| Gateway → service | 2 giây breaker, 1 giây nội bộ | `resilientFetch` theo cấu hình service | Lỗi 503/504 phân biệt với 4xx |
| WebSocket | 25 giây heartbeat; 30 giây fallback polling | Backoff 1/2/4/8/16/30s + jitter | Dừng khi `4401` |

## 8.3. Phân loại lỗi soát vé và phản hồi

| Tình huống | Mã HTTP/mã lỗi | Màu | Tiêu đề | Hành vi |
|---|---|---|---|---|
| Hợp lệ | 200 | Xanh `#10B981` | HỢP LỆ | 1 bíp, rung thành công, ghi lịch sử |
| Đã check-in | 409 `ALREADY_CHECKED_IN` | Vàng `#F59E0B` | Vé đã được soát | 2 bíp, rung đôi; hiện tên + giờ soát trước |
| Đơn chưa xác nhận | 409 `ORDER_NOT_CONFIRMED` | Đỏ `#EF4444` | Đơn chưa xác nhận | 1 bíp, rung lỗi |
| QR sai/hết hạn | 400 `INVALID_QR_TOKEN` | Đỏ | Không soát được vé | 1 bíp, rung lỗi |
| Chưa đăng nhập / hết phiên | 401 | Đỏ | Phiên đã hết hạn | Không bíp (tránh gây nhiễu), giữ hàng đợi |
| Không có quyền | 403 | Đỏ | Không có quyền | Không bíp |
| Dữ liệu không hợp lệ | 422 | Đỏ | Dữ liệu không hợp lệ | 1 bíp, rung nhẹ |
| Service lỗi/mất mạng | 5xx / timeout / network | Trung tính | Dịch vụ không phản hồi / Cần mạng | Không kết luận; thử lại hoặc xếp hàng offline |

## 8.4. Bảo mật

- **JWT & phiên:** token lưu SecureStore; tự động đăng xuất khi 401; đăng xuất xoá token + user + React Query cache.
- **QR:** không lộ secret; `QrGuard` bật `usePreventScreenCapture` và `useKeepAwake` chỉ khi QR đang hiển thị; màn hình vé không nằm trong ảnh chụp gần đây.
- **Deep link:** `RoleGate` chặn mở nhầm console; route `/join` cho phép cả khách chưa đăng nhập nhưng khi nhận vé phải xác thực đúng vai trò ATTENDEE.
- **Input validation:** React Hook Form + Zod ở form đăng nhập/đăng ký/forms organizer; server vẫn validate lại (không tin client).
- **Không đưa secret vào `EXPO_PUBLIC_*`:** `.env.local` chỉ chứa URL công khai; `.env.example` ghi rõ quy tắc.

# 9. Yêu cầu phi chức năng

| Mã | Yêu cầu | Tiêu chí đo / đối chiếu |
|---|---|---|
| NFR-01 | **Hiệu năng cổng** | Phản hồi quét mục tiêu < 1 giây khi online; timeout cứng 4 giây trước khi fallback offline; phản hồi đèn/bíp/rung ngay khi có kết quả |
| NFR-02 | **Hoạt động offline** | Quét, kiểm tra chữ ký, xếp hàng, xem hàng đợi hoạt động không cần mạng; tự đồng bộ khi có mạng |
| NFR-03 | **Chống gian lận** | QR hết hạn sau 30 giây; chặn chụp màn hình trên Android (đã kiểm chứng: ảnh chụp màn hình QR đen hoàn toàn) |
| NFR-04 | **Tính nhất quán dữ liệu** | Không oversell; không check-in trùng; đặt vé idempotent; đồng bộ offline phân loại xung đột rõ ràng |
| NFR-05 | **Khả dụng & accessibility** | Light theme, tương phản AA ≥ 4.5:1, touch target ≥ 48dp, `accessibilityLabel` cho nút/biểu mẫu, `accessibilityLiveRegion` cho đếm ngược QR, thông báo trạng thái quét cho trình đọc màn hình |
| NFR-06 | **Đa nền tảng** | Một mã nguồn TypeScript strict cho Android/iOS; cấu hình quyền camera/iOS Info.plist; safe-area cho tai thỏ/thanh điều hướng |
| NFR-07 | **Khả bảo trì** | Chia feature module (`features/attendee`, `features/tickets`, `features/scanner`, `features/sync`, `features/organizer`, `features/host`); không import chéo tầng; helper thuần có unit test |
| NFR-08 | **Khả kiểm thử** | 19 test suite / 106 test Jest; typecheck strict; ESLint; Maestro E2E flows cho attendee/staff; kiểm chứng API thật |
| NFR-09 | **Thời gian & đồng hồ** | Mọi tính toán hạn QR/đếm ngược dùng `serverNow()` bù lệch giờ từ header `Date` của server |
| NFR-10 | **Bảo mật thiết bị** | Bí mật trong SecureStore; QR trong queue mã hoá AES; không log token |

# 10. Kế hoạch kiểm thử và đối chiếu kết quả thực tế

## 10.1. Ma trận kiểm thử chức năng

| Mã | Kịch bản | Dữ liệu / điều kiện | Kết quả mong đợi | Trạng thái |
|---|---|---|---|---|
| TC-01 | Đăng nhập 4 vai trò | Tài khoản demo, mật khẩu `password123` | Vào đúng màn hình theo vai trò | ✓ Đã kiểm trên app + API thật |
| TC-02 | Đăng ký trùng email | Email đã tồn tại | Hiện lỗi `EMAIL_TAKEN` tiếng Việt | ✓ Có unit test + logic |
| TC-03 | Sai mật khẩu / quá giới hạn | Sai mật khẩu nhiều lần | 401/429 → thông báo tương ứng | ✓ Có xử lý `messageFor` |
| TC-04 | Ẩn danh xem sự kiện → mua vé | Chưa đăng nhập | Chuyển tới đăng nhập, giữ `eventId`, quay lại checkout | ✓ Có luồng `postAuthTarget` + test `home.test` |
| TC-05 | Đặt vé idempotent | Gửi lại cùng key/payload | Phát lại kết quả cũ, không tạo đơn mới | ✓ admission-service tests |
| TC-06 | Hạng vé hết chỗ | Quota = sold | `409 SOLD_OUT`, app hiển thị thông báo | ✓ service + UI lỗi |
| TC-07 | QR vé hợp lệ | Vé `PAID`, đơn `CONFIRMED` | Trả token, app hiện QR + đếm ngược | ✓ Kiểm API thật (attendee2/attendee3 200) |
| TC-08 | QR vé chưa thanh toán/đơn chưa xác nhận | Vé `PAID` nhưng đơn `PENDING_RECONCILIATION` | `409 ORDER_NOT_CONFIRMED`, không hiện QR | ✓ Kiểm API thật (attendee5) |
| TC-09 | Chặn chụp màn hình QR | Đang mở màn chi tiết vé | `adb screencap` trả ảnh đen hoàn toàn | ✓ Kiểm trên emulator thật |
| TC-10 | Soát vé hợp lệ online | STAFF quét QR hợp lệ | 200, xanh, bíp, rung, log `SYNCED` | ✓ service tests + UI scanner |
| TC-11 | Soát trùng đồng thời | Hai request cùng vé | Một 200, một 409 `ALREADY_CHECKED_IN` | ✓ service tests |
| TC-12 | Xác thực offline | Token hợp lệ + public key cache + vé cache `PAID` | Kết quả xanh hoặc xếp hàng đúng luật, không xanh giả | ✓ 6 test offline/verify/cache |
| TC-13 | Đồng bộ offline | Hàng đợi nhiều bản ghi, có conflict/duplicate/transient | Phân loại đúng, xoá SYNCED/CONFLICT/DUPLICATE, retry tối đa 3 | ✓ `sync.test.ts`, `queue-view.test.ts` |
| TC-14 | Hỏi đáp có câu hỏi | Phiên Opening Keynote | Hiện câu hỏi, upvote, realtime banner xanh | ✓ Kiểm trên app + API thật |
| TC-15 | Hỏi đáp rỗng | Phiên Giới thiệu (0 câu hỏi) | Hiện empty state + ô nhập, không crash | ✓ Đã phát hiện lỗi, sửa và kiểm lại |
| TC-16 | Bình chọn | Phiên Giới thiệu có poll mở | Hiện phương án, tỉ lệ %, chọn/bỏ phiếu | ✓ Kiểm trên app + API thật |
| TC-17 | Quiz | Game FINISHED/QUESTION_ACTIVE | Hiện câu hỏi/đáp án/BXH hoặc trạng thái chờ | ✓ UI + hooks + API thật |
| TC-18 | Duyệt/ẩn câu hỏi, mở/đóng poll, điều khiển quiz | Host được phân công | Thao tác thành công, dữ liệu làm mới | ✓ Host API + UI screens |
| TC-19 | Phân quyền HOST | HOST mở sự kiện không được giao | 403 | ✓ service guard + test |
| TC-20 | Tổng quan organizer | Sự kiện Đêm nhạc Indie Sài Gòn 2026 | 9 vé bán, 7 đã soát (78%), 2 còn lại, 08:27 22/12/2026 | ✓ Kiểm app + API thật |

## 10.2. Kiểm thử tự động đã chạy

| Hạng mục | Lệnh | Kết quả |
|---|---|---|
| TypeScript strict | `cd mobile && bun run typecheck` | ✓ Không lỗi |
| ESLint (Expo) | `cd mobile && bun run lint` | ✓ Không lỗi |
| Jest (19 suite) | `cd mobile && bun run test -- --runInBand` | ✓ 19/19 suite, 106/106 test pass (11.2s) |
| API thật | `curl` / script Python tới `https://qevent.io.vn` | ✓ Xem Mục 10.3 |
| Emulator Android | Expo Go, AVD `pixel_dev` (Android 37) | ✓ Đăng nhập và thao tác 4 vai trò với dữ liệu thật |

Các nhóm test tiêu biểu: xác thực/khôi phục phiên (`auth-register`, `auth-restore`, `home`, `client-auth`, `client-timeout`), mã hoá/xác thực QR offline (`token-cipher`, `verify`), cache/queue (`cache-queue`, `staff-cache`), đồng bộ (`sync`, `queue-view`, `sync-timeout`), scanner (`scan-service`), đếm ngược QR (`qr-countdown`), helper vé/attendee/engagement.

## 10.3. Kiểm chứng kết nối server thật và dữ liệu thật

Tóm tắt kết quả kiểm chứng:

- `.env.local` của app trỏ `EXPO_PUBLIC_API_BASE_URL=https://qevent.io.vn`, `EXPO_PUBLIC_WS_BASE_URL=wss://qevent.io.vn`, `EXPO_PUBLIC_WEB_BASE_URL=https://qevent.io.vn`; log Expo xác nhận đã nạp `.env.local`.
- `GET https://qevent.io.vn/health` → `200`, `{"status":"ok","service":"api-gateway","circuitBreakers":{"event":"CLOSED","admission":"CLOSED","engagement":"CLOSED"},"downstream":{"event":"ok","admission":"ok","engagement":"ok"}}`.
- Đăng nhập thành công trên app Android cho 4 vai trò và quan sát dữ liệu thật: attendee thấy 5 vé (gồm vé huỷ/đã check-in/đã thanh toán) và 2 sự kiện đang mở bán; live có 2 phiên đang diễn ra; Q&A nhận trạng thái “Đang cập nhật trực tiếp” (WebSocket thật); organizer thấy 8 sự kiện, số liệu 9 vé bán / 7 đã soát / 78% / 2 còn lại; staff thấy 4 sự kiện; host thấy 3 sự kiện được phân công.
- API kiểm chứng bổ sung: `/api/auth/me`, `/api/tickets/my`, `/api/orders/my`, `/api/payments/providers`, `/api/tickets/{id}/qr-token` (200 cho vé `PAID`; 409 `ORDER_NOT_CONFIRMED` cho đơn chưa xác nhận), `/api/sessions/{id}/questions|polls|game`, `/api/checkins/stats?eventId=…`.

## 10.4. Lỗi phát hiện khi kiểm thử thật và kết quả khắc phục

![Hình 10.1 — Màn hình Hỏi đáp khi phiên chưa có câu hỏi: trước khi sửa crash “Couldn't find a navigation context”; sau khi sửa hiển thị empty state đúng thiết kế và giữ nguyên hoạt động với phiên có câu hỏi.](assets/app-qa-fix.png){width=74%}

- **Hiện tượng:** trên app thật, mở Hỏi đáp của phiên “Giới thiệu” (0 câu hỏi) làm app rơi vào màn hình lỗi `Couldn't find a navigation context…` (componentStack đi qua `FlatList`/`NavigationStateContext`). Cùng màn hình với phiên có câu hỏi (“Opening Keynote”) hoạt động bình thường.
- **Nguyên nhân:** `FlatList` nhận `ListEmptyComponent` là một biểu thức điều kiện đổi cây phần tử từ skeleton (đang tải) sang thẻ rỗng; trong phiên bản React Native/Expo Router hiện tại, việc thay thế phần tử rỗng trong lúc danh sách chuyển trạng thái gây lỗi ngữ cảnh điều hướng.
- **Cách sửa:** tách `listHeader` ra biến dùng chung; render riêng ba nhánh `isError` → `ErrorState`, `isLoading` → skeleton, `questionsData.length === 0` → thẻ rỗng, còn lại mới dựng `FlatList` (không còn `ListEmptyComponent` động). Giữ nguyên cấu trúc giao diện, bổ sung `flex-1` để thanh nhập câu hỏi luôn ở đáy màn hình.
- **Kiểm chứng:** chạy lại trên emulator: phiên “Giới thiệu” hiển thị “Chưa có câu hỏi” + ô nhập; phiên “Opening Keynote” hiển thị 4 câu hỏi và banner realtime; `typecheck`, `lint`, 106 test đều pass. Tệp sửa: `mobile/app/(attendee)/live/[sessionId]/qa.tsx`.

# 11. Hạn chế, rủi ro và hướng phát triển

| Hạn chế hiện tại | Ảnh hưởng | Hướng khắc phục |
|---|---|---|
| Chưa có push notification/email giao vé, nhắc phiên live | Người dùng phải mở app để biết thay đổi | Tích hợp Expo Notifications + dịch vụ gửi mail |
| Một số màn hình chưa có test hồi quy UI tự động (chỉ Jest logic + Maestro flow kịch bản) | Rủi ro regression giao diện khi refactor | Bổ sung test RNTL cho các màn hình chính, chạy Maestro trên CI |
| Mẫu `ListEmptyComponent` động còn xuất hiện ở màn Bình chọn/Live (chưa gặp crash trong dữ liệu hiện tại nhưng cùng mẫu rủi ro) | Có thể crash khi phiên không có bình chọn | Rà soát, áp dụng cùng cách tách nhánh render và bổ sung test |
| Ảnh chụp QR bị đen trên Android là đúng thiết kế nên khó chụp ảnh nghiệm thu QR từ thiết bị | Cần dùng ảnh thiết kế/flow thay thế khi làm báo cáo | Giữ ảnh minh hoạ thiết kế + log UI dump để chứng minh màn hình |
| Figma mới dựng 6 màn hình attendee + bộ component/token do giới hạn 20 lượt gọi MCP/tháng của gói Starter | Các màn staff/organizer/host chưa có frame Figma tương ứng | Nâng gói hoặc dùng chung bộ token/component đã có để bổ sung frame |
| Demo trên emulator Android (Expo Go), chưa có thiết bị iOS thật | Chưa kiểm chứng camera/haptics/secure-store trên iOS | Build EAS development/preview, test trên iPhone thật |
| Chưa có offline cache cho attendee xem sự kiện/QR ngoài 30s | QR cần mạng để lấy mã mới (đúng thiết kế chống gian lận) | Giữ nguyên chính sách; có thể thêm cache thông tin vé đã check-in |

**Hướng phát triển:** bổ sung giao diện chế độ tối (nếu thay đổi yêu cầu thiết kế), ví điện tử/Apple Wallet, bản đồ ghế, push notification, phân tích hành vi ẩn danh, và bộ test E2E đầy đủ 4 vai trò trên CI.

::: {.end-note}
**Kết luận.** Tài liệu đã xác định rõ bài toán, 4 vai trò, 14 nhóm chức năng, 8 use case trọng tâm, 18 quy tắc nghiệp vụ, mô hình dữ liệu máy chủ + SQLite offline và ma trận kiểm thử. Toàn bộ chức năng được triển khai trong app Expo và đã được kiểm chứng trên server thật `https://qevent.io.vn` với dữ liệu thật; lỗi phát hiện trong quá trình kiểm thử đã được sửa và kiểm chứng lại.
:::
