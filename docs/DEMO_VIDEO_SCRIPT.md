# Kịch bản video demo — qEvent (5–10 phút)

Mục tiêu: một người xem chưa biết dự án thấy được **đủ luồng chính** trong 8 phút:
organizer tạo sự kiện → phân công host/staff → lời mời → attendee nhận vé QR →
staff soát vé online → host trình chiếu Q&A/poll/quiz realtime (app mobile có thêm hàng đợi offline).

- Độ dài mục tiêu: **8:30** (tối thiểu 5:00, tối đa 10:00).
- Quay màn hình 1920×1080, thu tiếng. Dùng **hai cửa sổ trình duyệt cạnh nhau** cho các
  cảnh realtime (host bên trái, attendee bên phải).
- Không cắt cảnh khi đang chờ mạng; nếu chờ lâu, cắt và ghi chú "đã rút gọn".

## 0. Chuẩn bị trước khi quay (không đưa vào video)

```bash
# 1. Xoá dữ liệu cũ để demo sạch, rồi dựng lại
docker compose down -v
cp .env.example .env          # nếu chưa có .env
docker compose up -d --build

# 2. Seed dữ liệu mẫu (idempotent)
bun run seed
bun run demo:seed

# 3. Kiểm tra
curl http://localhost:8000/health
open http://localhost:8080    # bản Docker; hoặc `cd web && bun run dev` → :5173
```

Chuẩn bị 5 phiên đăng nhập (mật khẩu chung `password123`):

| Cửa sổ | Vai trò | Email | Dùng cho |
|---|---|---|---|
| A | Organizer | `organizer@qevent.com` | tạo sự kiện, phân công, lời mời |
| B | Host | `host@qevent.com` | màn trình chiếu, điều khiển poll/quiz trên sự kiện seed |
| C | Attendee seed | `attendee@qevent.com` | vote/quiz realtime (đã check-in sẵn) |
| D | Staff | `staff1@qevent.com` | quét vé, check-in |
| E | Khách mới (ẩn danh) | email mới | nhận vé qua lời mời, đưa QR cho staff quét |

Thiết bị quay cảnh quét: điện thoại đã đăng nhập `staff1@qevent.com` hoặc dùng ô
**"Dán nội dung mã QR"** trên trang Quét vé. Nếu quay bằng camera, để điện thoại quay
màn hình laptop đang mở QR của khách (cửa sổ E).

Mở sẵn các tab (đừng thao tác trước khi quay):

- A: `/login`
- B: `/login`
- C: `/login`
- D: `/scan` (sau khi đăng nhập)
- E: cửa sổ ẩn danh, chưa đăng nhập

## 1. Mở đầu — 0:00 → 0:25

**Hình:** slide tiêu đề hoặc trang chủ; sau đó chuyển nhanh sơ đồ kiến trúc trong
`ARCHITECTURE.md` mục 1.

**Lời thoại gợi ý:**

> "qEvent là hệ thống quản trị và soát vé sự kiện theo kiến trúc microservices.
> Ba service nghiệp vụ — Event, Admission, Engagement — mỗi service một database,
> đi qua một API Gateway. Vé dùng QR động ký RSA + TOTP 30 giây, nên ảnh chụp màn hình
> không dùng lại được. App mobile vẫn soát được khi mất mạng nhờ hàng đợi offline."

**Thao tác:** không bấm gì, chỉ hiện sơ đồ.

## 2. Organizer: tổng quan và danh sách — 0:25 → 1:05

**Cửa sổ A**

1. Đăng nhập `organizer@qevent.com` / `password123`.
2. Trang **Tổng quan** mở ra ở trạng thái chưa chọn sự kiện; bấm ô **Chọn sự kiện**,
   chọn "Tech Summit Vietnam 2026".
3. Chỉ vào 4 số: **Vé đã bán / Đã soát / Còn lại / Tỉ lệ soát**.
4. Bấm **Sự kiện** trên sidebar; chỉ bảng danh sách, ô tìm kiếm, bộ lọc trạng thái.
5. Đổi **Sự kiện đang chọn** trên header sang "Đêm nhạc Indie Sài Gòn 2026"; quay lại
   **Tổng quan**, số liệu đổi theo.

**Lời thoại:**

> "Console tách vai trò. Organizer thấy toàn bộ sự kiện; staff chỉ thấy sự kiện được
> phân công. Mọi danh sách đều có tìm kiếm, lọc và phân trang."

## 3. Tạo sự kiện + phòng + phiên + loại vé — 1:05 → 2:20

**Cửa sổ A**

1. **Sự kiện → Tạo sự kiện**.
2. Nhập:
   - Tên: `Demo Cuối Kỳ 2026`
   - Địa điểm: `Hội trường A — PTIT`
   - Bắt đầu / Kết thúc: ngày mai, 09:00 → 17:00
   - Sức chứa: `200`
3. Bấm **Thêm phòng**: tên `Main Hall`, sức chứa `200`.
4. Bấm **Tạo sự kiện** → trang chi tiết mở ra.
5. Tab **Phiên → Thêm phiên**:
   - Tiêu đề: `Khai mạc`
   - Diễn giả: `Alex Nguyen`
   - Giờ: 09:00 → 10:00
   - Lưu, rồi bấm **Bật live** và xác nhận. Badge đổi thành **Đang diễn ra**.
6. Tab **Loại vé → Thêm loại vé**:
   - `Standard`, giá `150000`, quota `150`
   - `Khách mời`, giá `0`, quota `50` (bắt buộc để tạo lời mời ở cảnh sau)

**Lời thoại:**

> "Một sự kiện gồm phòng, phiên và các hạng vé. Phiên phải được bật live thì Q&A,
> poll và quiz mới mở. Form chặn giờ kết thúc trước giờ bắt đầu và cảnh báo khi quota
> vượt sức chứa."

## 4. Phân công host/staff — 2:20 → 3:05

**Cửa sổ A**

1. Mở tab **Đội ngũ** của sự kiện vừa tạo.
2. Mục **Người dẫn được phân công**: chọn `Alex Nguyen (Host)` → **Phân công**.
3. Mục **Nhân sự soát vé**: chọn `Staff One` (hoặc `staff1@qevent.com`) → **Phân công**.
4. (Tuỳ chọn) Mở **Đội ngũ** trên sidebar để khoe màn tạo tài khoản HOST/STAFF.

**Cửa sổ B (host)**

5. Tải lại trang; mở **Sự kiện** — host chỉ thấy các sự kiện được phân công, gồm
   sự kiện vừa tạo.
6. Bấm **Trình chiếu** để thấy màn hình mở được; cảnh 9 sẽ chọn đúng phiên seed.

**Lời thoại:**

> "Organizer tạo tài khoản host/staff ở trang Đội ngũ, rồi gán từng người vào sự kiện.
> Host chỉ sửa được sự kiện được gán; staff chỉ soát được vé của sự kiện đó."

## 5. Lời mời → attendee nhận vé QR — 3:05 → 4:05

**Cửa sổ A**

1. Tab **Lời mời**.
2. Chọn loại vé `Khách mời`; nhãn `Khách demo`; số lượt `1`.
3. Bấm **Tạo lời mời** → bấm **Copy liên kết**.

**Cửa sổ E (ẩn danh)**

4. Dán link `/join/<code>` vừa copy.
5. Trang xem trước hiện tên sự kiện → bấm đăng ký, nhập họ tên/email mới/mật khẩu.
6. Nhận vé → tự chuyển về **Vé của tôi**.
7. Mở vé → bấm **Hiện mã QR**. Chỉ vào dòng "Mã hết hạn sau 30 giây".

**Lời thoại:**

> "Lời mời cấp một vé miễn phí, có giới hạn lượt và hạn dùng. Khách đăng ký bằng link
> là nhận vé ngay. QR là token động: mỗi 30 giây đổi một lần và ký bằng RSA, nên chụp
> màn hình gửi cho người khác là vô hiệu."

## 6. Đơn hàng và vé — 4:05 → 4:45

**Cửa sổ A**

1. Sidebar **Đơn hàng**: chỉ bộ lọc trạng thái, tìm kiếm, cột tổng tiền.
2. Bấm **Xem** một đơn `CONFIRMED` → trang chi tiết: trạng thái, người mua, danh sách vé.
3. Sidebar **Vé** → mở một vé → **Chi tiết vé**: chủ vé, trạng thái, lịch sử soát.

**Lời thoại:**

> "Đơn hàng đi theo saga: giữ chỗ ở Event service, phát vé ở Admission service.
> Nếu service sập giữa chừng, đơn chuyển sang chờ đối soát và job nền tự hoàn tất
> hoặc huỷ. Không có đơn nửa vời."

## 7. Soát vé online + chống quét trùng — 4:45 → 5:40

**Cửa sổ E:** giữ QR của vé đang mở.

**Cửa sổ D (staff)**

1. **Quét vé**: chọn cổng `gate-1`.
2. Đưa camera vào QR (hoặc dán nội dung QR vào ô dán).
3. Kết quả **xanh**: tên khách, hạng vé, giờ soát.
4. Quét lại cùng vé → kết quả **vàng** "vé đã soát", kèm giờ quét lần đầu.
5. Mở **Check-in**: bảng lượt soát có 2 dòng; bấm **Tạm dừng** rồi **Tiếp tục**.

**Lời thoại:**

> "Check-in là một câu UPDATE có điều kiện trong transaction. Hai cổng quét cùng lúc
> thì chỉ một cổng thắng; cổng còn lại nhận 409 và thấy giờ soát đầu tiên. Đây là
> chống bán vé một chỗ cho hai người."

## 8. QR sai bị từ chối — 5:40 → 6:10

**Cửa sổ D**

1. Vẫn ở **Quét vé**, dán chuỗi rác `khong-phai-qr` vào ô **Dán nội dung mã QR**.
2. Kết quả **đỏ**, ghi rõ mã QR không hợp lệ; không có vé nào bị đánh dấu đã soát.
3. Mở **Đồng bộ** (`/sync`) và chỉ vào dòng: web chỉ soát online, hàng đợi offline thuộc
   ứng dụng mobile. Đây là quyết định của MVP, không phải màn hình lỗi.

**Lời thoại:**

> "QR sai chữ ký hoặc hết hạn bị từ chối tại server, không dựa vào phán đoán của trình
> duyệt. Bản web cố ý chỉ soát online để hai cổng không bao giờ soát trùng; hàng đợi
> offline nằm ở app mobile, nơi có lưu trữ cục bộ và đối soát khi có mạng."

## 9. Realtime: Q&A → poll → quiz — 6:10 → 8:00

Phần này dùng sự kiện seed **Tech Summit Vietnam 2026** vì phiên `Opening Keynote`
đã có sẵn câu hỏi, poll và quiz. Sự kiện tạo ở cảnh 3 vẫn đang mở trong cửa sổ A.

**Cửa sổ B (host)**

1. Mở `/present`. Ở dropdown **Chọn phiên trình chiếu**, chọn `Opening Keynote`
   (Tech Summit Vietnam 2026).
2. Slide **Hỏi đáp**: chỉ câu hỏi từ khán giả đang hiện.

**Cửa sổ C (attendee seed, đã check-in)**

3. Mở **Live** → chọn phiên `Opening Keynote` (Tech Summit) → tab **Hỏi đáp**.
4. Gửi câu hỏi `Demo realtime hoạt động tốt không?`.
5. Bấm upvote một câu hỏi khác.

**Cửa sổ B**

6. Câu hỏi mới xuất hiện **không cần tải lại**.

**Poll**

7. B Host chuyển slide **Bình chọn**; poll đầu tiên đang mở sẵn.
8. C Attendee mở tab **Bình chọn** → chọn một đáp án.
9. B Host thấy thanh % và số phiếu nhảy realtime; bấm **Đóng bình chọn**.
10. C thử vote lại → nút bị chặn vì poll đã đóng.

**Quiz**

11. B Host chuyển slide **Quiz** → bấm **Bắt đầu**.
12. C Attendee mở tab **Quiz** → chọn đáp án trong 30 giây.
13. B Host bấm **Công bố đáp án** → đáp án đúng tô xanh, bảng xếp hạng cập nhật.
14. B Host bấm **Câu tiếp** rồi **Kết thúc**; C thấy bảng xếp hạng cuối.

**Lời thoại:**

> "WebSocket đi qua gateway, xác thực bằng JWT. Chỉ người đã check-in đúng sự kiện
> mới gửi Q&A hoặc vote. Nếu WebSocket mất, client tự nối lại và chuyển sang polling
> sau 30 giây, nên màn hình không chết."

## 10. Kết — 8:00 → 8:30

**Hình:** quay lại trang chủ hoặc terminal.

1. Chạy nhanh:
   ```bash
   curl -s http://localhost:8000/health
   docker compose ps
   ```
2. Chỉ vào 3 service `ok`, circuit breaker `CLOSED`.
3. Hiện link repo + link deploy (điền link thật khi quay).

**Lời thoại:**

> "Toàn bộ hệ thống chạy bằng một lệnh Docker Compose, có seed dữ liệu mẫu, test
> tự động cho cả ba service và 56 kịch bản Playwright. Bản deploy và hướng dẫn nằm
> trong README. Cảm ơn thầy/cô đã xem."

## Phương án dự phòng khi quay

| Sự cố | Cách xử lý |
|---|---|
| Camera không đọc được QR | Dùng ô **Dán nội dung mã QR**; lấy token bằng `GET /api/tickets/:id/qr-token` hoặc quay ở cửa sổ attendee rồi copy từ DevTools. |
| WebSocket không cập nhật | Đợi 2–3 giây (polling fallback 3–5 giây); kiểm tra `docker compose logs -f api-gateway`. |
| Vé đã bị soát từ lần trước | Dùng vé khác hoặc chạy lại `bun run demo:seed`; đừng quay cảnh quét trùng với vé đã soát. |
| Muốn quay lại từ đầu | `docker compose down -v && docker compose up -d --build && bun run seed && bun run demo:seed`. |
| Quay quá 10 phút | Cắt cảnh 6 (đơn hàng/vé) và cảnh 8 (QR sai) — hai cảnh này không phải luồng bắt buộc. |

## Checklist trước khi xuất video

- [ ] Video 5–10 phút, có tiếng, 1080p.
- [ ] Hiện đủ 4 vai trò: organizer, host, staff, attendee.
- [ ] Có tạo sự kiện, phân công host/staff, lời mời, QR, soát vé, realtime.
- [ ] Không lộ mật khẩu thật, token, hay thông tin cá nhân ngoài dữ liệu mẫu.
- [ ] Link repo và link deploy hiện ở cuối video.
