# BÁO CÁO BÀI TẬP LỚN MÔN LẬP TRÌNH WEB NÂNG CAO

**HỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG (PTIT)**

**Đề tài:** qEvent, hệ thống quản trị sự kiện và soát vé trên web

| Thông tin | Nội dung |
|---|---|
| Nhóm | …… |
| Mã nhóm | …… |
| Lớp | …… |
| Giảng viên hướng dẫn | …… |
| Thành viên | Phùng Anh Tuấn (nhóm trưởng), Lê Chí Thành, Nguyễn Tài Vũ, Nguyễn Phương Trọng |
| Ngày hoàn thành | 12/2026 |

> Các ô `……` cần điền trước khi nộp: nhóm, mã nhóm, lớp, MSSV và giảng viên.

---

# MỤC LỤC

1. [Giới thiệu đề tài](#1-giới-thiệu-đề-tài)
2. [Kiến trúc hệ thống](#2-kiến-trúc-hệ-thống)
3. [Phân quyền và các lớp bảo vệ](#3-phân-quyền-và-các-lớp-bảo-vệ)
4. [Các lựa chọn kỹ thuật](#4-các-lựa-chọn-kỹ-thuật)
5. [Hiệu năng và kiểm thử](#5-hiệu-năng-và-kiểm-thử)
6. [Giao diện các màn hình chính](#6-giao-diện-các-màn-hình-chính)
7. [Kết luận](#7-kết-luận)
8. [Tài liệu tham khảo](#8-tài-liệu-tham-khảo)
9. [Phụ lục. Khai báo sử dụng công cụ AI](#phụ-lục-khai-báo-sử-dụng-công-cụ-ai)

---

# BẢNG PHÂN CÔNG CÔNG VIỆC

| STT | Họ và tên | MSSV | Công việc cụ thể | Đóng góp |
|---:|---|---|---|---:|
| 1 | **Phùng Anh Tuấn** | ……… | Nền tảng web: khung Vite/React, router, gọi API, cache dữ liệu, giao diện chung, đăng nhập, dashboard, cấu hình, Docker, E2E, tích hợp | **25%** |
| 2 | **Lê Chí Thành** | ……… | Sự kiện: danh sách, tạo/sửa, phòng, phiên, loại vé, phân công host/staff, lời mời, form và kiểm tra dữ liệu | **25%** |
| 3 | **Nguyễn Tài Vũ** | ……… | Vé và soát vé: đơn hàng, danh sách vé, chi tiết vé, QR, quét mã, lịch sử check-in, trang đồng bộ | **25%** |
| 4 | **Nguyễn Phương Trọng** | ……… | Tương tác: hỏi đáp, bình chọn, quiz, bảng xếp hạng, kết nối thời gian thực, màn trình chiếu | **25%** |

*Bảng phân công công việc của các thành viên.*

---

# 1. Giới thiệu đề tài

## 1.1. Bối cảnh và mục tiêu

Một sự kiện vài trăm đến vài nghìn người vận hành quanh bốn việc lặp lại mỗi mùa: bán hoặc phát vé, kiểm soát người vào cổng, giữ liên lạc với người đã vào, và chạy các hoạt động trên sân khấu. Khi bốn việc này nằm ở bốn công cụ khác nhau, ban tổ chức phải đối chiếu tay giữa danh sách vé, danh sách khách và danh sách câu hỏi. Cổng soát vé chậm vào giờ cao điểm, vé QR tĩnh bị chụp màn hình gửi cho người khác, mạng tại hội trường chập chờn, còn câu hỏi và bình chọn thì nằm rải rác ở vài liên kết rời.

qEvent gom bốn việc đó vào một hệ thống web. Ban tổ chức tạo sự kiện, phòng, phiên và loại vé với sức chứa xác định. Người tham dự đăng ký tài khoản, nhận vé điện tử và mở QR ngay trên điện thoại. Nhân viên soát vé quét mã tại cổng; hệ thống kiểm tra chữ ký, thời hạn và mã đổi theo chu kỳ 30 giây trước khi đánh dấu vé đã vào. Trong phiên đang diễn ra, người đã check-in có thể gửi câu hỏi, bình chọn và chơi quiz; người dẫn phiên điều khiển các nội dung đó trên màn hình lớn.

Báo cáo tập trung vào phần web: console cho ban tổ chức và nhân viên, cổng riêng cho người tham dự, màn trình chiếu, cùng API Gateway và ba service phía sau. Ứng dụng mobile Expo dùng chung hợp đồng API nhưng không nằm trong phạm vi mô tả.

## 1.2. Vai trò người dùng

Hệ thống có bốn vai trò toàn cục. Mỗi tài khoản giữ đúng một vai trò, và vai trò không do người dùng tự chọn khi đăng ký: biểu mẫu đăng ký công khai luôn tạo `ATTENDEE`, còn tài khoản `HOST` và `STAFF` do ban tổ chức tạo trong mục Đội ngũ.

| Vai trò | Việc chính trên web | Phạm vi |
|:----------|:---------------------------|:--------------------|
| **Attendee** (khách tham dự) | Xem vé của mình, mở QR, nhận lời mời, vào phiên live để hỏi đáp, bình chọn và chơi quiz | Chỉ dữ liệu của chính tài khoản; phần tương tác yêu cầu vé đã check-in |
| **Staff** (nhân viên soát vé) | Quét QR, xem lượt soát, theo dõi thống kê theo cổng, kiểm duyệt nội dung phiên | Chỉ sự kiện có bản ghi trong `EventStaff` |
| **Host** (người dẫn phiên) | Điều khiển hỏi đáp, bình chọn, quiz và mở màn trình chiếu của phiên | Chỉ sự kiện có bản ghi trong `EventHost` |
| **Organizer** (ban tổ chức) | Tạo sự kiện, phòng, phiên, loại vé; tạo tài khoản đội ngũ; phân công host/staff; quản lý lời mời, đơn, vé và xem số liệu | Toàn bộ hệ thống |

: Các vai trò trong hệ thống

Khác biệt nằm ở `HOST`. Người dẫn phiên không được đọc đơn hàng, sửa sức chứa hay quản lý tài khoản. Khi mở một sự kiện không được phân công, service trả `403 EVENT_FORBIDDEN`; giao diện cũng ẩn sự kiện đó khỏi danh sách. `STAFF` chỉ thấy sự kiện được phân công, `ORGANIZER` thao tác toàn bộ, còn `ATTENDEE` bị chặn khỏi console bằng một shell riêng.

## 1.3. Danh sách chức năng

Bảng dưới đây liệt kê các nhóm chức năng đã hoàn thành và có kiểm thử. Cột trạng thái chỉ ghi “Có” khi luồng chạy được trên bản dựng Docker Compose với dữ liệu seed.

| Nhóm | Chức năng | Vai trò | Trạng thái |
|:-------|:----------------------------|:------------|:---------|
| Tài khoản | Đăng ký, đăng nhập, đăng xuất; JWT 24 giờ; điều hướng theo vai trò | Khách, cả bốn vai trò | Có |
| Sự kiện | Danh sách, tạo, sửa; phòng, phiên, loại vé; bật/tắt phiên đang live; chặn giảm sức chứa dưới mức đã giữ | Organizer, Staff (đọc) | Có |
| Đội ngũ | Tạo tài khoản `HOST`/`STAFF`; gán và bỏ gán theo sự kiện | Organizer | Có |
| Lời mời | Tạo, xem, thu hồi link mời; giới hạn lượt dùng và ngày hết hạn; xem trước và nhận vé | Organizer tạo; khách nhận | Có |
| Đơn và vé | Danh sách đơn theo sự kiện, lọc trạng thái, phân trang cursor; chi tiết đơn; danh sách và chi tiết vé | Staff, Organizer | Có |
| QR động | Mở QR theo yêu cầu, hiển thị đếm ngược, mã đổi mỗi 30 giây | Attendee, Staff, Organizer | Có |
| Soát vé | Quét camera hoặc dán mã; chống quét trùng; tiếng bíp và rung; lịch sử 10 lượt; thống kê theo cổng | Staff, Organizer | Có |
| Tương tác | Hỏi đáp có upvote và kiểm duyệt; bình chọn mở/đóng; quiz theo trạng thái; bảng xếp hạng | Attendee đã check-in; Host, Staff, Organizer | Có |
| Trình chiếu | Năm loại slide; phím tắt; đổi nền, cỡ chữ, màu nhấn; bật/tắt logo; toàn màn hình | Host, Organizer | Có |
| Cổng attendee | Vé của tôi, QR, nhập mã mời, phiên đang live, hỏi đáp, bình chọn, quiz | Attendee | Có |
| Tổng quan | Số vé, lượt soát, tỷ lệ vào cổng, thống kê phiên, biểu đồ theo thời gian | Staff, Organizer | Có |
| Chưa làm | Hàng đợi soát vé ngoại tuyến trên web, thanh toán thật, email và thông báo đẩy, nhiều ban tổ chức trên một lần triển khai | Không áp dụng | Không |

: Các nhóm chức năng đã hoàn thành

## 1.4. Các luồng nghiệp vụ chính

**Chuẩn bị sự kiện.** Organizer đăng nhập, mở `Sự kiện` rồi tạo sự kiện mới với tên, địa điểm, thời gian bắt đầu, thời gian kết thúc và sức chứa. Form kiểm tra ngay tại chỗ: giờ kết thúc phải sau giờ bắt đầu, sức chứa không được nhỏ hơn số chỗ đã giữ. Sau khi lưu, trang chi tiết sự kiện chia thành các tab Phòng, Phiên, Loại vé, Người dẫn và Lời mời. Mỗi phòng có tên và sức chứa riêng; mỗi phiên có diễn giả, khung giờ và công tắc “đang diễn ra”; mỗi loại vé có giá và hạn mức. Organizer tạo tài khoản cho nhân viên ở trang Đội ngũ, rồi quay lại tab Người dẫn để gán từng người vào sự kiện. Cuối cùng, tab Lời mời phát ra một liên kết có mã ngẫu nhiên; mã chỉ hiện một lần, được lưu dưới dạng băm và có thể thu hồi.

**Cấp vé.** Khách mở liên kết mời, xem trước tên sự kiện, địa điểm, loại vé và số lượt còn lại. Nếu chưa đăng nhập, trang mời yêu cầu đăng nhập rồi quay lại đúng mã đó. Sau khi nhận, Admission kiểm tra mã còn hiệu lực, còn lượt, chưa bị thu hồi và tài khoản chưa nhận lần nào, rồi tạo một vé `PAID` gắn với người dùng. Với luồng đặt vé qua API, client gửi `POST /api/orders` kèm `Idempotency-Key`; Admission tạo đơn `PENDING`, gọi Event giữ chỗ, và chỉ cấp vé khi Event xác nhận còn đủ chỗ. Đơn có thể dừng ở `CONFIRMED`, `FAILED` hoặc `PENDING_RECONCILIATION`; trạng thái cuối cùng hiện trên trang chi tiết đơn.

**Soát vé tại cổng.** Attendee mở chi tiết vé và bấm “Hiện mã QR”. Mã chỉ được tạo khi bấm, và hộp thoại tự đóng khi đồng hồ về 0. Nhân viên chọn cổng, bật camera hoặc dán nội dung mã, rồi gửi lên `POST /api/checkins`. Admission kiểm tra chữ ký RSA, tuổi token, mã TOTP và trạng thái đơn, sau đó chuyển vé từ `PAID` sang `CHECKED_IN` bằng một câu `UPDATE` có điều kiện. Lượt quét thắng ghi thêm một dòng `CheckinLog`; lượt đến sau nhận `409 ALREADY_CHECKED_IN` kèm tên khách và giờ soát trước đó. Màn hình kết quả chiếm toàn bộ cửa sổ, đổi màu theo kết quả và phát tiếng bíp để nhân viên không phải đọc chữ.

**Tương tác trong phiên.** Người đã check-in mở “Đang diễn ra”, chọn phiên có nhãn live rồi vào một trong ba tab Hỏi đáp, Bình chọn, Quiz. Mỗi thao tác gửi lên Engagement; service này không đọc database của Admission mà gọi endpoint nội bộ để xác nhận vé đã vào cổng, đồng thời hỏi Event xem phiên còn live không. Đúng cả hai điều kiện thì câu hỏi, phiếu bầu hoặc câu trả lời mới được ghi. Host và Organizer điều khiển cùng dữ liệu đó trên `/present/:sessionId`: chuyển slide, mở/đóng bình chọn, bắt đầu câu hỏi, công bố đáp án và xem bảng xếp hạng. Khi WebSocket mất kết nối quá 30 giây, các màn hình tự chuyển sang hỏi lại dữ liệu mỗi 5 giây thay vì đứng im.

---

# 2. Kiến trúc hệ thống

## 2.1. Mô hình tổng thể

Hệ thống tách thành ba lớp. Lớp giao diện là ứng dụng React 19 dựng bằng Vite 6, chạy sau Nginx. Nginx trả file tĩnh, đưa mọi đường dẫn con về `index.html`, và chuyển `/api`, `/ws` xuống gateway. Lớp xử lý gồm một API Gateway và ba service nghiệp vụ chạy trên Bun với ElysiaJS. Lớp dữ liệu gồm ba database PostgreSQL riêng, mỗi service sở hữu một database, cộng thêm volume chứa cặp khóa RSA của Admission.

![Kiến trúc tổng thể qEvent](evidence/diagrams/plantuml/qevent-architecture.png)

Trình duyệt chỉ biết một địa chỉ công khai. Gateway định tuyến theo tiền tố đường dẫn, xác thực JWT và chuyển tiếp request; các service không publish cổng ra host. Mỗi service chỉ đọc ghi database của mình. Các cột như `eventId`, `userId`, `sessionId`, `ticketId` ở service khác là mã tham chiếu dạng chuỗi, không phải khóa ngoại. Khi cần dữ liệu của service khác, service gọi HTTP nội bộ kèm `x-service-token`, với thời gian chờ ngắn hơn ngân sách 2 giây của gateway.

Cách chia này đi theo ranh giới nghiệp vụ. Sức chứa và giữ chỗ nằm cạnh nhau trong Event, nên một giao dịch có thể kiểm tra `maxCapacity`, `reservedCount` và `quota` của loại vé trước khi ghi. Vé và lượt soát nằm cạnh nhau trong Admission, nên chống soát trùng chỉ cần một cập nhật có điều kiện trong cùng database. Engagement tách riêng để một phiên hỏi đáp đông người không làm chậm cổng soát vé; khi Engagement chết, luồng vé và check-in vẫn chạy bình thường.

Toàn hệ thống chạy bằng `docker compose up -d --build`. Web ở cổng 8080, gateway ở 8000, ba service ở 3001, 3002 và 3003; ba database chỉ mở trên `127.0.0.1` ở cổng 5433, 5434 và 5435. Mỗi service có `GET /health`; gateway có `/health` tổng hợp trạng thái downstream và circuit breaker. Dữ liệu và khóa RSA nằm trong volume riêng, nên khởi động lại container không làm mất vé đã cấp.

## 2.2. Kiến trúc backend

Mỗi service giữ một cấu trúc giống nhau. `app.ts` lắp các nhóm route và plugin xác thực; `modules/*.routes.ts` khai báo đường dẫn, kiểu dữ liệu đầu vào bằng TypeBox và mã trạng thái; `services/*.service.ts` xử lý nghiệp vụ và giao dịch; `lib/*-client.ts` bọc các lời gọi sang service khác; `prisma/schema.prisma` mô tả dữ liệu. Kết quả nghiệp vụ trả về object `{ status, body }`, còn lỗi hạ tầng được ném thành `InfraError` để tầng route phân biệt `503`/`504` với lỗi nghiệp vụ `4xx`. Cách tách này giữ cho route mỏng và cho phép test service bằng Prisma thật hoặc Prisma giả.

Gateway là chốt duy nhất ở biên. Nó xóa `x-user-id` và `x-user-role` do client tự gửi, xác thực Bearer token rồi gắn lại hai header từ claims. Request được gắn `x-request-id` để đối chiếu log. Bảng định tuyến như sau:

| Tiền tố | Service | Ví dụ |
|:----------------------|:---------|:---------------------------|
| `/api/events*` | Event | danh sách, tạo sửa, phòng, phiên, loại vé, host |
| `/api/auth*`, `/api/users*` | Admission | đăng ký, đăng nhập, tài khoản |
| `/api/orders*`, `/api/tickets*`, `/api/checkins*`, `/api/invites*` | Admission | đơn, vé, QR, soát vé, lời mời |
| `/api/sessions*`, `/api/polls*`, `/api/questions*`, `/api/game*` | Engagement | hỏi đáp, bình chọn, quiz, thống kê phiên |
| `/ws/qa`, `/ws/game` | Engagement | kênh thời gian thực |

: Bảng định tuyến của API Gateway

Mỗi service có một OpenAPI 3 mô tả hợp đồng. Web sinh client TypeScript từ các file này bằng `openapi-typescript`; đổi tên trường ở service sẽ làm `tsc` báo lỗi ngay ở trang sử dụng. Lệnh `bun run contracts` sinh lại client cho cả web và mobile; `bun run contracts:check` chạy lại rồi kiểm tra `git diff` để phát hiện hợp đồng bị lệch mà không ai cập nhật.

Đăng nhập sai bị giới hạn 10 lần trong 5 phút cho mỗi IP, đăng ký bị giới hạn 20 lượt trong một phút. Mỗi service có một circuit breaker riêng: timeout 2 giây, mở khi 50% lỗi trong cửa sổ 30 giây và có ít nhất 5 request, chờ 10 giây trước khi thử lại. Lời gọi nội bộ có timeout 1 giây và không thử lại, để lỗi được trả về dưới dạng `503` hoặc `504` trước khi gateway hết kiên nhẫn.

## 2.3. Cấu trúc thư mục

| Thư mục | Nội dung |
|:-----------------|:-----------------------------------------|
| `gateway/` | ElysiaJS gateway: JWT, CORS, giới hạn tần suất, circuit breaker, proxy HTTP và WebSocket |
| `services/event-service/` | Sự kiện, phòng, phiên, loại vé, giữ chỗ, phân công host/staff |
| `services/admission-service/` | Tài khoản, đơn, vé, QR động, soát vé, lời mời |
| `services/engagement-service/` | Hỏi đáp, bình chọn, quiz, thống kê phiên, WebSocket |
| `web/src/app/` | Router, AppShell, AttendeeShell, provider, guard theo vai trò |
| `web/src/features/` | 12 nhóm màn hình: auth, attendee, checkin, dashboard, engagement, events, invites, orders, present, settings, team, tickets |
| `web/src/lib/` | Client API, cache key, định dạng ngày và tiền, đường dẫn, realtime |
| `web/src/components/ui/` | Thành phần shadcn/Radix dùng chung |
| `web/e2e/`, `web/test/` | 15 file Playwright; MSW fixture cho unit test |
| `docs/` | Sơ đồ PlantUML, ảnh chụp, số liệu đo và kịch bản lỗi |

: Cấu trúc thư mục chính

Mỗi nhóm màn hình có cùng cấu trúc: `routes.tsx` khai báo đường dẫn và mục menu, `pages/` chứa màn hình, `api.ts` chứa hook TanStack Query, `types.ts` mô tả dữ liệu, `__tests__/` chứa test component. `web/src/app/router.tsx` dùng `import.meta.glob("../features/*/routes.tsx")` để gom toàn bộ route; thêm màn hình mới chỉ cần thêm file trong thư mục feature, không sửa AppShell hay router. Cấu trúc đó giữ cho bốn thành viên làm việc song song mà ít chạm vào cùng một file.

## 2.4. Cơ sở dữ liệu

Ba database chứa 22 bảng. `qevent_event` có 7 bảng: `Event`, `Room`, `Session`, `TicketType`, `Reservation`, `EventHost`, `EventStaff`. `qevent_admission` có 7 bảng: `User`, `Order`, `IdempotencyLog`, `Ticket`, `CheckinLog`, `EventInvite`, `InviteRedemption`. `qevent_engagement` có 8 bảng: `QAQuestion`, `QAVote`, `Poll`, `PollOption`, `PollVote`, `QuizGame`, `QuizQuestion`, `QuizAnswer`.

![Sơ đồ cơ sở dữ liệu ba database](evidence/diagrams/plantuml/qevent-database.png)

Mô hình dữ liệu xoay quanh ba cặp quan hệ. Ở Event, `Event` có nhiều `Room`, `Session`, `TicketType`; mỗi `TicketType` có `quota` và `soldCount`, còn `Event` có `maxCapacity` và `reservedCount`. Ở Admission, `Order` sinh ra một hoặc nhiều `Ticket`, mỗi `Ticket` có `qrSecret` riêng và nhiều `CheckinLog`. Ở Engagement, `Poll` có nhiều `PollOption`, mỗi lựa chọn có nhiều `PollVote`; `QuizGame` có nhiều `QuizQuestion`, mỗi câu có nhiều `QuizAnswer`. Các bảng nối như `QAVote`, `PollVote`, `QuizAnswer` đều có ràng buộc duy nhất theo cặp người dùng và đối tượng, nên một người không thể bầu hai lần cho cùng một lựa chọn hoặc trả lời hai lần cho cùng một câu.

Mô hình dữ liệu dựa vào cập nhật có điều kiện và ràng buộc duy nhất:

- **Sức chứa được giữ bằng cập nhật có điều kiện.** Câu lệnh tăng `reservedCount` chỉ chạy khi `reservedCount + quantity <= maxCapacity`; nếu cập nhật 0 dòng, giao dịch dừng và trả `409 SOLD_OUT`. Cập nhật có điều kiện tránh việc đọc rồi ghi kiểu “kiểm tra còn chỗ” ở tầng ứng dụng, vốn có thể oversell khi hai người đặt cùng lúc.
- **Vé chuyển trạng thái bằng cập nhật có điều kiện.** `UPDATE Ticket SET status = 'CHECKED_IN' WHERE id = ? AND status = 'PAID'` là cổng chống soát trùng. Hai cổng cùng quét một vé thì chỉ một câu lệnh trả về một dòng; cổng còn lại đọc trạng thái hiện tại và trả `409`.
- **Khóa nghiệp vụ nằm ở database.** `IdempotencyLog` có khóa duy nhất `(userId, key)`, `Reservation.operationId` là duy nhất, `CheckinLog.scanKey` là duy nhất. Những ràng buộc này vẫn đúng khi có hai request đến cùng lúc, kể cả khi tầng ứng dụng đọc trước đó chưa thấy bản ghi.

Mã mời không lưu dạng thô. `EventInvite.codeHash` giữ băm của mã, còn mã gốc chỉ trả về một lần lúc tạo. Link mời có `maxUses`, `expiresAt` và `revokedAt`; mỗi tài khoản chỉ nhận được một vé từ một lời mời nhờ ràng buộc `(inviteId, userId)`. Vì thế, lộ link trong một nhóm chat không đồng nghĩa với việc người ngoài nhận được vé nếu ban tổ chức đã giới hạn lượt hoặc thu hồi.

## 2.5. Luồng xử lý yêu cầu và quy ước API

Một request từ trình duyệt đi qua Nginx, tới gateway, rồi tới service đích. Gateway kiểm tra giới hạn tần suất cho đăng nhập và đăng ký, xác thực JWT, gắn danh tính rồi chuyển tiếp. Service kiểm tra quyền ở từng route, xác thực dữ liệu vào bằng TypeBox, gọi service nghiệp vụ, đọc ghi PostgreSQL và trả JSON. Nếu service không phản hồi trong 2 giây, gateway trả `504 GATEWAY_TIMEOUT`; nếu breaker đang mở, gateway trả `503 SERVICE_UNAVAILABLE` kèm `circuitState`. Giao diện dùng mã lỗi để chọn câu tiếng Việt trong `web/src/lib/api/errors.ts`, không hiển thị chuỗi kỹ thuật của server.

Các quy ước chính:

- Danh sách trả mảng theo tên tài nguyên (`{ orders, nextCursor }`, `{ tickets, nextCursor }`, `{ checkins, nextCursor }`) và phân trang theo cursor. Trang Đơn hàng giữ bộ lọc trong URL, nên tải lại hoặc gửi link vẫn mở đúng danh sách.
- Thời gian trả theo ISO 8601; giao diện định dạng theo múi giờ trình duyệt.
- `PATCH` chỉ cập nhật trường được gửi; trường vắng mặt giữ nguyên.
- Lỗi có dạng `{ code, message }`. Mã `SOLD_OUT`, `IDEMPOTENCY_CONFLICT`, `ALREADY_CHECKED_IN`, `ORDER_NOT_CONFIRMED`, `INVALID_QR_TOKEN`, `NOT_CHECKED_IN`, `SESSION_NOT_LIVE` là lỗi nghiệp vụ; `SERVICE_UNAVAILABLE` và `GATEWAY_TIMEOUT` là lỗi hạ tầng.
- Với đơn hàng, `201` là đã cấp vé, `202` kèm `Location` là đơn đã nhận nhưng chưa xác định kết quả, `409` là xung đột nghiệp vụ. Giao diện không coi `202` là thất bại và không coi danh sách rỗng là “chưa có dữ liệu” khi request lỗi.
- WebSocket chỉ dùng để đẩy trạng thái. Đáp án quiz bắt buộc đi qua `POST /api/game/:gameId/answer` để service xác thực danh tính và tính điểm; không nhận đáp án qua socket.

Kênh WebSocket mở tại `/ws/qa` và `/ws/game`. Token nằm trong query string, không được ghi log. Gateway xác thực token trước khi mở kết nối tới Engagement; nếu sai, socket đóng với mã `4401`. Client gửi `JOIN_SESSION` hoặc `JOIN_GAME`, sau đó giữ nhịp bằng `PING` mỗi 25 giây. Khi socket đóng, client thử lại theo cấp số nhân 1, 2, 4, 8, 16 rồi 30 giây, có thêm nhiễu ngẫu nhiên; sau 30 giây không kết nối được, màn hình chuyển sang polling 5 giây. Đây là lý do trang hỏi đáp vẫn cập nhật khi mạng hội trường yếu, dù chậm hơn.

---

# 3. Phân quyền và các lớp bảo vệ

## 3.1. Ma trận phân quyền

Ký hiệu “Của mình” nghĩa là service lấy danh tính từ JWT và thêm điều kiện chủ sở hữu vào truy vấn; client không gửi mã người dùng để chọn dữ liệu. “Theo sự kiện” nghĩa là chỉ áp dụng cho sự kiện có bản ghi phân công.

| Chức năng | Attendee | Staff | Host | Organizer |
|:----------------------------|:--------------|:--------------------|:--------------------|:------------------|
| Đăng nhập, xem tài khoản | Có | Có | Có | Có |
| Đăng ký tài khoản | Có | Không | Không | Không |
| Xem sự kiện, phòng, phiên | Có | Theo sự kiện | Theo sự kiện | Có |
| Tạo, sửa sự kiện, phòng, phiên, loại vé | Không | Không | Không | Có |
| Tạo tài khoản Host/Staff, phân công | Không | Không | Không | Có |
| Xem đơn, vé toàn bộ | Không | Có | Không | Có |
| Xem vé của mình và QR | Có | Có | Có | Có |
| Soát vé | Không | Theo sự kiện | Không | Có |
| Xem lịch sử và thống kê soát vé | Không | Theo sự kiện | Không | Có |
| Hỏi đáp, bình chọn, quiz | Có, đã check-in | Có | Có | Có |
| Kiểm duyệt hỏi đáp, điều khiển phiên | Không | Có | Theo sự kiện | Có |
| Màn trình chiếu | Không | Có | Theo sự kiện | Có |
| Tổng quan vận hành | Không | Có | Không | Có |
| Cổng attendee | Có | Không | Không | Không |

: Ma trận phân quyền theo vai trò

Giao diện chỉ ẩn nút và chặn route; quyền thật nằm ở service. Một `STAFF` gọi thẳng `POST /api/events` vẫn nhận `403`, và một `HOST` gọi sang sự kiện không được phân công cũng nhận `403`. Với vé của người khác, service trả `403 FORBIDDEN`; danh sách “vé của tôi” lấy `userId` từ JWT nên không cần client gửi mã người dùng.

## 3.2. Các lớp bảo vệ đã cài đặt

| Lớp | Biện pháp | Vị trí |
|:-------|:-----------------------------------|:---------------|
| Hạ tầng | Chỉ web và gateway publish cổng; service và database nằm trong mạng Docker; Nginx đặt CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` | `docker-compose.yml`, `web/nginx.conf` |
| Gateway | Xác thực JWT; xóa header danh tính do client gửi; giới hạn đăng nhập sai; circuit breaker theo service; kiểm tra token trước khi mở WebSocket | `gateway/src/` |
| Phiên | JWT 24 giờ, đủ một ca sự kiện; token giữ trong bộ nhớ và `sessionStorage`; đóng tab là hết phiên; không đặt bí mật trong biến `VITE_*` | `api/token.ts` |
| Phân quyền | Kiểm tra vai trò ở từng route; Host giới hạn theo `EventHost`; Staff được kiểm tra phân công khi soát vé | `lib/auth.ts`, `host-access.ts` |
| Nội bộ | Gọi service khác phải có `x-service-token`; endpoint nội bộ không đi qua gateway | `lib/*-client.ts` |
| Dữ liệu | Mỗi service một database; mật khẩu băm bcrypt; không trả `passwordHash`; mã mời lưu dạng băm | `prisma/schema.prisma` |
| Vé | QR ký RSA-SHA256; mã TOTP 6 số đổi mỗi 30 giây; chấp nhận bước hiện tại và bước trước; token quá 30 giây bị từ chối | `lib/qr.ts` |
| Chống trùng | Cập nhật `PAID -> CHECKED_IN` có điều kiện trong giao dịch; `scanKey` duy nhất cho mỗi lượt | `checkin.service.ts` |
| Giao diện | `RequireRole` và `RequireAttendee` chặn sai vai trò; gặp 401 xóa phiên, gặp 403 giữ phiên; token hết hạn hiện thông báo một lần | `app/RequireRole.tsx` |
| Đầu vào | TypeBox kiểm tra tham số và body ở service; Zod và react-hook-form kiểm tra form; lỗi 422 hiện đúng ô | `*.routes.ts`, `pages/` |

: Các lớp bảo vệ từ hạ tầng đến giao diện

Ẩn nút không phải là phân quyền: `GET /api/tickets/my` lấy `userId` từ JWT, nên sửa request không mở được vé của người khác. Lỗi hạ tầng cũng không được biến thành lỗi nghiệp vụ. Khi Event không trả lời, thao tác soát vé trả `503 EVENT_ACCESS_UNAVAILABLE` chứ không trả `403`; nhân viên biết là “chưa kiểm tra được”, không phải “vé sai”. Quy tắc này lặp lại ở Engagement: nếu Admission chết, người dùng nhận `503`/`504` chứ không bị báo nhầm là chưa check-in.

## 3.3. Xử lý truy cập đồng thời

Sự kiện thật luôn có nhiều người bấm cùng lúc. Hai cổng có thể quét cùng một vé, một người bấm “Đặt vé” hai lần vì mạng chậm, hai tab cùng làm mới token, hoặc host bấm “Bắt đầu” trong khi người khác cũng đang mở màn trình chiếu. Hệ thống đặt biện pháp tại đúng điểm có thể sinh ra dữ liệu sai, thay vì khóa toàn bộ ứng dụng.

| Tình huống | Biện pháp | Kết quả |
|:----------------|:---------------------------|:--------------|
| Hai cổng quét cùng một vé | `UPDATE ... WHERE status = 'PAID'` trong transaction; `scanKey` duy nhất | Một lượt `201`, lượt còn lại `409 ALREADY_CHECKED_IN` kèm giờ soát trước |
| Bấm đặt vé hai lần | `Idempotency-Key` + fingerprint SHA-256 của payload; khóa duy nhất `(userId, key)` | Cùng payload trả lại kết quả cũ; payload khác trả `409 IDEMPOTENCY_CONFLICT` |
| Retry sau timeout giữ chỗ | Đơn sang `PENDING_RECONCILIATION`; reconciler chạy mỗi 5 giây, giành lease 30 giây bằng `updateMany` | Đơn được xử lý đúng một lần, không giữ chỗ hai lần |
| Hai worker cùng đối soát | Lease `leaseUntil` + `attempts` là khóa tương hỗ ở database | Chỉ một worker nhận được dòng; worker kia bỏ qua |
| Host bấm bắt đầu quiz hai lần | Cập nhật trạng thái game có điều kiện `WAITING -> QUESTION_ACTIVE` | Request thứ hai nhận `409 INVALID_GAME_STATE` |
| Một người upvote hai lần | Ràng buộc `(questionId, userId)`; thao tác là toggle | Lần hai bỏ phiếu, không tăng điểm |
| Một người trả lời quiz hai lần | Ràng buộc `(questionId, userId)`; server tự tính thời gian từ `questionStartedAt` | Chỉ câu trả lời đầu được ghi; điểm do server tính |
| WebSocket rớt khi đang xem | Backoff từ 1 đến 30 giây, heartbeat 25 giây, fallback polling sau 30 giây | Màn hình không đứng im; dữ liệu tải lại một lần khi nối lại |
| Token hết hạn giữa ca | Client nhận 401, xóa token và chuyển về đăng nhập; màn quét không kết luận xanh | Không có kết quả soát giả khi chưa xác thực |
| Đổi sự kiện khi đang xem | `eventId` nằm trên URL; query key gắn với sự kiện; chuyển sự kiện làm mới đúng nhóm dữ liệu | Không trộn số liệu của hai sự kiện |

: Các tình huống truy cập đồng thời và cách xử lý

Reconciler không giữ khóa trong bộ nhớ, vì một lần khởi động lại sẽ mất khóa. Thay vào đó, nó chạy `UPDATE Order SET leaseUntil = now + 30s, attempts = attempts + 1 WHERE id = ? AND (leaseUntil IS NULL OR leaseUntil < now)`. Nếu câu lệnh trả về 0 dòng, worker khác đang giữ đơn; nếu trả về một dòng, worker này có quyền xử lý trong 30 giây. Khi xử lý xong hoặc gặp lỗi, lease được xóa ngay để lượt sau nhặt lại sớm.

---

# 4. Các lựa chọn kỹ thuật

## 4.1. Giải pháp quản lý state

Phần lớn dữ liệu của qEvent là dữ liệu server: danh sách sự kiện, đơn, vé, câu hỏi, phiếu bầu, trạng thái quiz. Chỉ một phần nhỏ là state dùng chung ở client: phiên đăng nhập, sự kiện đang chọn và vài tùy chọn trình chiếu. Vì vậy nhóm không dùng Redux hay Zustand; mỗi loại state được đặt ở nơi phù hợp.

| Loại state | Giải pháp | Lý do |
|:------------|:-----------------|:----------------------------|
| Dữ liệu API | TanStack Query, query key theo `eventId`/`sessionId`/`ticketId` | Có sẵn cache, trạng thái tải và lỗi, làm mới sau khi ghi |
| Phiên đăng nhập | React Context + token trong bộ nhớ và `sessionStorage` | Nhiều component cần đọc, ít khi thay đổi; đóng tab là hết phiên |
| Sự kiện đang chọn, bộ lọc, tab | Search params của React Router (`?eventId=`, `?status=`, `?gate=`) | Tải lại, back và gửi link vẫn giữ đúng màn hình |
| Form | react-hook-form + Zod | Kiểm tra ngay khi nhập, ít render lại |
| Tùy chọn trình chiếu | `localStorage` | Giữ nền, cỡ chữ, màu nhấn và logo qua lần tải lại |
| Camera, kết quả quét, hộp thoại | State trong component | Chỉ sống trong một màn hình |

: Phân loại state và nơi lưu

`eventId` không nằm trong một store riêng. `useEventContext` đọc từ URL, ghi lại lựa chọn gần nhất vào `localStorage`, và mọi màn hình dùng cùng một giá trị. Mọi màn hình đọc cùng một giá trị, nên không trang nào giữ bản sao riêng. Khi người dùng mở link được chia sẻ, URL thắng; khi họ chuyển tab trong console, lựa chọn được giữ lại.

Query client đặt `staleTime` 30 giây, không thử lại lỗi 4xx vì đó là lỗi người dùng, và thử lại tối đa 2 lần với lỗi 5xx. Sau khi quét vé thành công, màn hình gọi `invalidateQueries` cho `checkins` và `tickets`, nhưng không nạp lại hàng đợi câu hỏi đang mở. Dữ liệu liên quan được làm mới, còn hàng đợi câu hỏi đang mở không bị nạp lại giữa phiên.

```ts
// web/src/lib/query/client.ts (rút gọn)
retry: (failureCount, error) => {
  if (isApiError(error) && error.status >= 400 && error.status < 500) return false;
  return failureCount < 2;
},
mutations: { retry: false },
```

## 4.2. Các pattern React sử dụng

- **Feature module tự chứa.** Mỗi nhóm màn hình có `routes.tsx`, `pages/`, `api.ts`, `types.ts` và test riêng. Router gom file bằng `import.meta.glob`, nên thêm màn hình không phải sửa `AppShell`.
- **Hai shell theo vai trò.** `AppShell` dành cho Staff, Host và Organizer với sidebar và bộ chọn sự kiện; `AttendeeShell` chỉ có vé và phiên live. `RequireRole` và `RequireAttendee` quyết định shell nào được dựng.
- **Hook dữ liệu, trang hiển thị.** Trang không gọi `fetch` trực tiếp. Mỗi feature có hook như `useCheckIn`, `useQrToken`, `useQuestions`, `useSessionGame`; trang chỉ đọc `data`, `isLoading`, `error` và gọi mutation.
- **URL là nguồn sự thật cho lựa chọn.** Bộ lọc đơn hàng, cổng soát vé và tab phiên đều nằm trong search params. Nhờ vậy, nhân viên có thể gửi link “đơn đang đối soát của sự kiện X” cho đồng nghiệp.
- **Khóa thao tác bằng `useRef`.** Nút quét vé dùng `busyRef` và `lastScanRef` để bỏ qua cùng một mã trong 3 giây; nút tạo lời mời và nút bắt đầu quiz cũng khóa trong lúc mutation đang chạy. `isPending` của React Query chỉ đổi ở lần render sau, nên không đủ để chặn cú bấm thứ hai.
- **Tải thư viện nặng khi cần.** `@zxing/browser` được `import()` bên trong `startCamera`, nên trang đăng nhập và dashboard không phải tải thư viện đọc QR. Trang trình chiếu dùng Fullscreen API và phím tắt thay vì một cửa sổ riêng.
- **Thành phần giao diện có sẵn.** shadcn/Radix cung cấp Button, Dialog, Select, Table, Tabs với hành vi bàn phím và thuộc tính ARIA. Nhóm chỉ viết thêm phần trình bày, không tự dựng lại điều khiển cơ bản.
- **Xử lý lỗi theo route.** `ErrorBoundary` bắt lỗi render; mỗi trang hiển thị lỗi API bằng `Alert` kèm mã lỗi và nút thử lại. Lỗi của một vùng không làm trắng toàn bộ console.

## 4.3. Chiến lược render

Web là ứng dụng một trang dựng bằng Vite, render hoàn toàn ở trình duyệt. Nginx trả `index.html` cho mọi đường dẫn con và chuyển `/api`, `/ws` xuống gateway. Trang quản trị nằm sau đăng nhập nên không cần SEO; một địa chỉ gốc giúp tránh CORS và chỉ cần một bản dựng tĩnh. Lựa chọn này phù hợp với dữ liệu cá nhân và với yêu cầu quét QR bằng camera, vốn chỉ chạy được trong trình duyệt.

| Nhóm trang | Cách render | Dữ liệu |
|:------------|:-------------------------|:--------------------|
| Đăng nhập, đăng ký | Tải trang, form kiểm tra tại chỗ | `POST /api/auth/login` hoặc `/register` |
| Lời mời `/join/:code` | Trang công khai, xem trước trước khi đăng nhập | `GET /api/invites/:code`, sau đó `POST .../redeem` |
| Dashboard, sự kiện, đơn, vé, check-in | Trong `AppShell`, query theo `eventId` | REST + cache TanStack Query |
| Quét vé | Camera bật khi bấm, thư viện QR tải lười | `POST /api/checkins` |
| Hỏi đáp, bình chọn, quiz | WebSocket, fallback polling khi mất kết nối | REST + WebSocket |
| Trình chiếu | Toàn màn hình, không sidebar, phím tắt | REST + WebSocket |
| Cổng attendee | Trong `AttendeeShell`, ba tab của phiên live | REST + polling 5 giây |

: Chiến lược render theo nhóm trang

Bản dựng tách vendor theo thư viện: `recharts` vào chunk biểu đồ, `@tanstack/react-query` vào chunk query, React và React Router vào chunk react, Radix và icon vào chunk ui. Thư viện đọc QR chỉ tải khi mở camera. Kết quả là file chính giảm từ 1.076,82 KB xuống 664,85 KB, còn file QR 416,03 KB không nằm trên đường tải của người chỉ xem dashboard.

---

# 5. Hiệu năng và kiểm thử

## 5.1. Minh chứng hiệu năng

Hiệu năng frontend được đo bằng Lighthouse 12 trên trang đăng nhập, chế độ desktop 1440 x 900, chạy ba lần và lấy trung vị. Bản “trước” nhập thư viện QR thẳng vào file chính; bản “sau” chỉ tải thư viện này khi nhân viên bấm “Bật camera”. Cả hai lần đo dùng cùng máy, cùng profile trình duyệt và cùng dữ liệu seed.

| Chỉ số | Trước | Sau | Thay đổi |
|:-----------------------|:----------|:----------|:-------------|
| Điểm hiệu năng | 82 | **88** | +6 |
| First Contentful Paint | 1.840 ms | **1.520 ms** | -320 ms |
| Largest Contentful Paint | 1.920 ms | **1.600 ms** | -320 ms |
| Total Blocking Time | 0 ms | 0 ms | 0 |
| Cumulative Layout Shift | 0 | 0 | 0 |
| Speed Index | 1.840 ms | **1.520 ms** | -320 ms |
| Accessibility | 100 | 100 | 0 |
| Best Practices | 100 | 100 | 0 |
| SEO | 83 | 83 | 0 |

: Kết quả Lighthouse trước và sau khi tách thư viện QR

![Lighthouse trước tối ưu](evidence/perf/lighthouse-before.png)

![Lighthouse sau tối ưu](evidence/perf/lighthouse-after.png)

| File | Trước (KB) | Sau (KB) | Ghi chú |
|:-------------------|:----------|:----------|:-----------------|
| File chính | 1.076,82 | **664,85** | Giảm 411,97 KB |
| File chính sau nén | 298,45 | **188,92** | Giảm 109,53 KB |
| File QR (ZXing) | 0, nằm trong file chính | **416,03** | Chỉ tải khi mở camera |
| File biểu đồ | 361,88 | 361,88 | Tách riêng cho dashboard |

: Kích thước JavaScript trước và sau

Thời gian tải trang đăng nhập giảm khoảng 0,3 giây. TBT và CLS bằng 0 nghĩa là trang không bị khựng khi bấm và không nhảy layout. Điểm SEO giữ nguyên 83 vì trang đăng nhập không phải trang công khai cần lập chỉ mục; con số này không phản ánh trang sự kiện.

Phía backend, nhóm đo cô lập lỗi bằng `scripts/fault-injection.ts` trên Docker Compose thật, ngày 13/11/2026. Mỗi kịch bản gọi 20 lần `GET /api/tickets/my` và 6 lần `POST /api/checkins` qua gateway, dùng JWT Staff ký cục bộ để vẫn đo được khi Admission đã tắt.

| Kịch bản | `GET /api/tickets/my` | `POST /api/checkins` | Health |
|:------------|:---------------------|:-----------------|:------|
| Bình thường | 20/20 `200`, p50 4,4 ms, p95 9,5 ms | 6/6 `400` (QR sai), p50 2,8 ms, p95 4,4 ms | Cả ba service `ok` |
| Tắt Engagement | 20/20 `200`, p50 3,4 ms, p95 10,2 ms | 6/6 `400`, p50 2,1 ms, p95 3,4 ms | `engagement: unreachable` |
| Tắt Admission | 20/20 `504`/`503`, p50 1.054 ms, p95 2.007,5 ms | 6/6 `503`, p95 0,6 ms | `admission: OPEN` |

: Kết quả đo cô lập lỗi khi tắt từng service

Khi Engagement chết, luồng vé và soát vé không đổi: p95 vẫn khoảng 10 ms và mọi request trả đúng nghiệp vụ. Khi Admission chết, năm request đầu đi hết timeout 2 giây và trả `504`; breaker mở sau ngưỡng 5 request, các request sau trả `503` trong dưới 1 ms. Đây là hành vi mong muốn: cổng soát vé báo “dịch vụ không phản hồi” thay vì treo vô hạn hoặc kết luận sai về vé.

Hai thí nghiệm đặt vé đo được kết quả tương tự. Khi Event sập giữa lúc đặt 5 đơn, cả 5 nhận `202 PENDING_RECONCILIATION`, sau khi Event trở lại thì cả 5 được xác nhận, `reservedCount` và `soldCount` tăng đúng 5, không có vé trùng. Khi Event giữ chỗ nhưng response bị mất (8 đơn), reconciler replay cùng `operationId`; cả 8 đơn được xác nhận, không giữ chỗ lần hai. Chi tiết nằm trong `docs/evidence/order-fault.json` và `docs/evidence/lost-response.json`.

## 5.2. Kết quả kiểm thử và coverage

| Phần | Loại kiểm thử, công cụ | Số lượng | Kết quả |
|:---------|:---------------------------|:------------|:---------|
| Web | Unit và component: Vitest, React Testing Library (jsdom) | 16 file, 64 test | **64/64 đạt**, 8,21 giây |
| Web | Coverage trên `src/lib`, `src/features` | Dòng 34,84%; nhánh 68,90%; hàm 53,88% | Vượt ngưỡng dự án |
| Web | Coverage phần lõi (định dạng, lỗi API, cache key, kết quả quét) | **92,46% dòng, 72,44% nhánh** | Đạt |
| Web | E2E: Playwright + axe, chạy trên stack Docker thật | 15 file, 56 test | **56/56 đạt**, 21,0 giây |
| Web | Quét axe toàn bộ 13 màn hình console | 13 màn hình | 0 lỗi nghiêm trọng, 0 lỗi console |
| Backend | `bun test` cho gateway và ba service | Theo từng service | Đạt trên CI |

: Tổng hợp kiểm thử tự động

![Vitest: 16 test file, 64 test đạt](evidence/perf/vitest-terminal.png)

![Báo cáo coverage của Vitest](evidence/perf/coverage.png)

Test component kiểm hành vi thật thay vì kiểm hàm giả. Ví dụ, test của trang quét dựng `ScanPage` thật, chỉ giả API, rồi dán một mã QR và kiểm ba việc: request gửi đúng `gate` và `deviceId`, kết quả hiện khối xanh, lịch sử giữ một dòng. Một test khác dán vé đã soát và kiểm khối vàng; test thứ ba giả lập dịch vụ lỗi và kiểm khối xám, tức là giao diện không kết luận vé hợp lệ khi chưa có câu trả lời từ server. Cách viết này bắt được lỗi thay đổi màu trạng thái hoặc mất lịch sử, những lỗi mà test hàm thuần không thấy.

Playwright chạy trên console thật, gọi API thật qua gateway, không mock. Bộ `a11y.spec.ts` duyệt 13 màn hình, kiểm tra không có lỗi console và không có vi phạm axe mức serious hoặc critical. Các file còn lại phủ đăng nhập, đăng ký, dashboard, sự kiện, phòng/phiên/loại vé, đơn, vé, check-in, quét, tương tác, trình chiếu, lời mời và cài đặt.

Kiểm tra tĩnh chạy trong CI gồm `tsc --noEmit`, `vite build`, Biome trên 147 file, `lint:design`, `lint:routes` với 33 route và `lint:encoding`. Workflow web chạy các bước này trước, sau đó dựng Docker Compose, seed dữ liệu và chạy Playwright; báo cáo được lưu làm artifact. Workflow service chạy typecheck và `bun test` cho gateway, Event, Admission, Engagement.

---

# 6. Giao diện các màn hình chính

Giao diện dùng nền sáng, chữ Geist, một màu xanh dương cho hành động chính và các sắc thái xanh lá, hổ phách, đỏ cho trạng thái. Bảng và form giữ kích thước nhỏ để nhân viên đọc nhanh trong điều kiện ánh sáng yếu. Màn hình quét vé là ngoại lệ: kết quả chiếm toàn bộ cửa sổ, chữ lớn, nút “Quét tiếp” cao 56 px và có thể đóng bằng Esc.

Trang đăng nhập và đăng ký dùng cùng một khung. Lỗi sai thông tin hiện ngay dưới form; đăng nhập xong, ứng dụng quay lại đúng trang đang mở dở hoặc đưa về dashboard.

![Đăng nhập](evidence/ui/report/login.png)

Danh sách sự kiện là màn hình mở đầu của console. Bảng hiển thị tên, địa điểm, thời gian, sức chứa và số vé đã bán; bộ chọn sự kiện ở đầu trang giữ lựa chọn trên URL để link gửi cho đồng nghiệp mở đúng sự kiện. Nút tạo sự kiện chỉ hiện với Organizer.

![Danh sách sự kiện](evidence/ui/report/events.png)

Trang chi tiết sự kiện chia tab theo đúng thứ tự chuẩn bị: tổng quan, phòng, phiên, loại vé, người dẫn, lời mời. Mỗi tab là một bảng có nút thêm và sửa tại chỗ; lỗi 422 hiện ngay dưới ô nhập tương ứng.

![Chi tiết sự kiện và các tab cấu hình](evidence/ui/report/event-detail.png)

Dashboard gom số vé đã bán, số lượt soát, tỷ lệ vào cổng và hoạt động của phiên đang live. Biểu đồ cột theo thời gian giúp nhận ra cổng nào đang chậm mà không phải mở bảng chi tiết. Khi một API lỗi, banner nêu mã lỗi và nút thử lại; các phần còn lại vẫn hiển thị.

![Tổng quan vận hành](evidence/ui/report/dashboard.png)

Danh sách vé và trang chi tiết vé đặt nút “Hiện mã QR” ở góc phải. QR chỉ hiện sau khi bấm, kèm đồng hồ đếm ngược; hộp thoại tự đóng khi mã hết hạn để tránh việc nhân viên quét một mã đã cũ. Trang đơn hàng dùng cùng bố cục bảng, có bộ lọc trạng thái và phân trang cursor.

![Danh sách vé](evidence/ui/report/tickets.png)

Màn hình quét vé giữ camera và ô dán mã trên cùng một trang. Kết quả chiếm toàn bộ cửa sổ và đổi màu theo bốn mức: xanh cho vé hợp lệ, vàng cho vé đã soát, đỏ cho mã sai hoặc đơn chưa xác nhận, xám cho lỗi mạng hoặc dịch vụ. Âm thanh và rung giúp nhân viên nhận kết quả mà không phải đọc chữ.

![Quét vé](evidence/ui/report/scan.png)

Màn hình check-in tự cập nhật mỗi 3 giây, có nút tạm dừng và bộ lọc cổng. Bốn thẻ số liệu cho biết đã soát bao nhiêu trên tổng vé, còn bảng phía dưới giữ 10 lượt gần nhất trong phiên trình duyệt.

![Theo dõi check-in và thống kê theo cổng](evidence/ui/report/checkins.png)

Trang hỏi đáp sắp xếp câu hỏi theo upvote rồi theo thời gian, cho phép Staff và Host ẩn hoặc khôi phục câu hỏi. Bình chọn hiển thị tỷ lệ phần trăm sau mỗi lần bầu; quiz có trạng thái rõ ràng và bảng xếp hạng sau khi công bố đáp án.

![Hỏi đáp và kiểm duyệt câu hỏi](evidence/ui/report/qa.png)

Màn trình chiếu là một trang toàn màn hình, không sidebar. Host chuyển slide bằng phím mũi tên hoặc PageUp/PageDown, bật/tắt logo bằng `L`, đổi nền bằng `T`, vào toàn màn hình bằng `F`. Ba cỡ chữ và ba màu nhấn đủ để đọc trên máy chiếu ở cuối hội trường.

![Màn trình chiếu phiên](evidence/ui/report/present.png)

Trên điện thoại, console thu về thanh điều hướng dưới và các thẻ xếp một cột. Cổng attendee dùng cùng bố cục này nhưng chỉ hiện vé và phiên đang live, không có menu quản trị.

![Giao diện điện thoại](evidence/ui/report/dashboard-390.png)

---

# 7. Kết luận

## 7.1. Kết quả đạt được

- Hoàn thành web console cho bốn vai trò với 33 route và 12 nhóm màn hình, cùng cổng attendee riêng và màn trình chiếu toàn màn hình.
- Ba service nghiệp vụ có database riêng, giao tiếp qua HTTP nội bộ; trình duyệt chỉ đi qua gateway. Toàn hệ thống chạy bằng `docker compose up -d --build`, có seed và dữ liệu mẫu cho cả bốn sự kiện.
- QR động ký RSA-SHA256, mã TOTP đổi mỗi 30 giây; soát vé chống trùng bằng cập nhật có điều kiện; đơn hàng idempotent, có saga và reconciler.
- Quyền được kiểm ở cả giao diện và service; JWT, giới hạn đăng nhập, CSP, token nội bộ, mã mời băm và phân công Host theo sự kiện đều đã có.
- Luồng tương tác chạy trên WebSocket, có backoff, heartbeat và fallback polling; đáp án quiz bắt buộc đi qua REST.
- Hiệu năng trang đăng nhập tăng từ 82 lên 88 điểm; LCP từ 1,92 giây xuống 1,60 giây; file chính giảm 411,97 KB.
- Có 64 test nhỏ, 56 test giao diện, 0 lỗi axe nghiêm trọng; số liệu cô lập lỗi cho thấy tắt Engagement không ảnh hưởng luồng soát vé.

## 7.2. Hạn chế

- Web không giữ hàng đợi khi mất mạng. Màn hình quét báo “cần mạng” thay vì đoán kết quả; hàng đợi ngoại tuyến nằm trong ứng dụng mobile.
- Chưa có thanh toán thật, email, thông báo đẩy hay hoàn tiền. Đơn hàng được mô phỏng ở trạng thái `CONFIRMED`.
- File JavaScript chính còn 664,85 KB; các trang lớn như trình chiếu và cổng attendee chưa tách mã theo route.
- Độ phủ test toàn bộ còn thấp vì các trang Present và Attendee chủ yếu kiểm bằng test giao diện, không phải unit test.
- Giới hạn tần suất và phòng WebSocket lưu trong bộ nhớ, nên gateway và Engagement phải chạy một instance.
- JWT sống 24 giờ và chưa có refresh token hay thu hồi phía server; đăng xuất mới xóa token ở client.
- Web không chặn được chụp màn hình. Hệ thống giảm rủi ro bằng mã đổi 30 giây và đếm ngược, nhưng không thể ngăn ảnh chụp trong khoảng thời gian đó.
- Chưa hỗ trợ nhiều ban tổ chức trên cùng một lần triển khai, chưa có đa ngôn ngữ và chưa xử lý bảng rất lớn.

## 7.3. Hướng phát triển

1. Tách mã theo từng route để lần đầu tải ít JavaScript hơn, bắt đầu từ trang trình chiếu và cổng attendee.
2. Thêm service worker để web giữ được khung khi mất mạng; nếu muốn thay mobile ở cổng thì làm thêm hàng đợi soát vé ngoại tuyến và màn hình xử lý xung đột.
3. Bổ sung refresh token, thu hồi phiên phía server, xác thực email và khôi phục mật khẩu.
4. Tích hợp cổng thanh toán, hóa đơn và hoàn tiền có ghi log; thêm email xác nhận vé.
5. Thêm phân trang, lọc phía server và xuất CSV cho bảng lớn; đưa kiểm tra OpenAPI vào CI.
6. Chuyển giới hạn tần suất và phòng WebSocket sang Redis nếu cần chạy nhiều instance; thêm OpenTelemetry để lần theo request qua ba service.
7. Thêm `organizationId` vào token và dữ liệu nếu triển khai cho nhiều ban tổ chức.

---

# 8. Tài liệu tham khảo

1. React 19 Documentation, https://react.dev
2. TanStack Query v5 Documentation, https://tanstack.com/query
3. React Router v7 Documentation, https://reactrouter.com
4. Vite 6 Documentation, https://vite.dev
5. ElysiaJS Documentation, https://elysiajs.com
6. Prisma Documentation, https://www.prisma.io/docs
7. PostgreSQL 16 Documentation, https://www.postgresql.org/docs/16/
8. RFC 6238, TOTP: Time-Based One-Time Password Algorithm, https://www.rfc-editor.org/rfc/rfc6238
9. RFC 7519, JSON Web Token, https://www.rfc-editor.org/rfc/rfc7519
10. OWASP Cheat Sheet Series: Authentication và Session Management, https://cheatsheetseries.owasp.org
11. Lighthouse Documentation, https://developer.chrome.com/docs/lighthouse
12. WCAG 2.2, https://www.w3.org/TR/WCAG22/
13. Playwright Documentation, https://playwright.dev
14. axe-core Documentation, https://github.com/dequelabs/axe-core
15. ZXing Browser Documentation, https://github.com/zxing-js/browser
16. Mã nguồn qEvent: `README.md`, `ARCHITECTURE.md`, `docs/`.
17. Sơ đồ PlantUML: `docs/diagrams/architecture.puml`, `docs/diagrams/database.puml`.
18. Ảnh và số liệu: `docs/evidence/`.

---

# Phụ lục. Khai báo sử dụng công cụ AI

Nhóm dùng AI để gợi ý cấu trúc báo cáo, viết một phần test và rà lỗi giao diện. Các thành viên đã chạy lại và kiểm tra mọi đoạn mã, số liệu và kết luận. Số liệu trong báo cáo lấy từ lần chạy thật trên máy nhóm.
