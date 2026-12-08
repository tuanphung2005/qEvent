# qEvent (QUICKEVENT) - Hệ Thống Quản Trị & Soát Vé Sự Kiện Tức Thời

Hệ thống giải quyết bài toán nghẽn soát vé, gian lận chụp màn hình và mất kết nối internet tại cổng sự kiện bằng Dynamic QR (RSA-256 + TOTP 30s) và kiến trúc kiểm tra Online/Offline.

Repo chạy theo **microservices**: 3 service nghiệp vụ độc lập + 1 API Gateway. Monolith cũ đã được xoá khỏi working tree; vẫn xem/khôi phục được từ git history nếu cần đối chiếu.

---

## 🏗️ Kiến Trúc & Cấu Trúc Dự Án

```text
Browser / Mobile
      │  HTTP + WebSocket (chỉ một cổng công khai)
      ▼
api-gateway :8000          JWT, CORS, circuit breaker, reverse proxy
      ├── event-service :3001        Event, Room, Session, TicketType, Reservation
      ├── admission-service :3002    Auth, Order, Ticket, Check-in, QR
      └── engagement-service :3003   Q&A, Poll, Quiz, WebSocket

PostgreSQL riêng cho từng service:
qevent_event · qevent_admission · qevent_engagement
```

```text
qEvent/
├── gateway/                     # ElysiaJS API Gateway (Bun)
├── services/
│   ├── event-service/           # Event + reservation; prisma/migrations
│   ├── admission-service/       # Auth/order/ticket/check-in; RSA keys
│   └── engagement-service/      # Q&A/poll/quiz; WebSocket; prisma/migrations
├── web/                         # React staff/attendee console (Vite)
├── mobile/                      # Expo app cho staff/attendee (offline queue)
├── docs/
│   ├── STAFF_WEB_CONSOLE_PLAN.md
│   ├── STAFF_WEB_STARTER.md     # Hợp đồng API + hướng dẫn frontend
│   ├── MOBILE_APP_TEAM_SPLIT_3.md   # Kế hoạch app mobile Expo (3 người)
│   ├── MOBILE_AGENT_PROMPTS_3.md    # Prompt cho agent làm mobile
│   ├── evidence/                # Raw JSON fault injection
│   └── TRONG_ENGAGEMENT_SERVICE_DEFENSE_GUIDE.md
├── plans/                       # Đặc tả & kế hoạch microservices
├── postman/                     # Collection + environment chạy qua gateway
├── scripts/                     # e2e, seed demo, fault injection
├── docker-compose.yml           # Chạy toàn hệ thống bằng 1 lệnh
├── DESIGN.md · PRODUCT.md · MVP.md
```

Nguyên tắc:

- Service chỉ nói chuyện với nhau qua HTTP nội bộ, không join database của nhau.
- Gateway xóa `x-user-id`/`x-user-role` do client gửi và chỉ tin JWT đã xác thực.
- Service không publish port ra host; mọi request đi qua `http://localhost:8000`.
- Mỗi service sở hữu migration riêng; container tự chạy `prisma migrate deploy` khi khởi động.

---

## 🚀 Chạy Nhanh Bằng Docker Compose

### 1. Yêu cầu

- [Docker Desktop](https://www.docker.com/) (Docker Compose v2)
- [Bun](https://bun.sh/) v1.2+ nếu muốn chạy test/dev ngoài container
- [Node.js](https://nodejs.org/) v18+ (GitNexus analyzer)

### 2. Khởi chạy

```bash
# Tạo file bí mật local (bắt buộc — docker compose đọc file này)
cp .env.example .env

# Build và chạy 3 database + 3 service + gateway + web
docker compose up -d --build

# Kiểm tra
docker compose ps
curl http://localhost:8000/health
```

`/health` trả `downstream` của cả 3 service và trạng thái circuit breaker. Web console
chạy tại `http://localhost:8080`; bản dev chạy `cd web && bun run dev` tại
`http://localhost:5173` (proxy `/api` + `/ws` sang gateway).

> `.env` là bí mật local, đã nằm trong `.gitignore`. Không commit file này.

### 3. Nạp dữ liệu demo (idempotent)

```bash
bun run seed        # event, admission, engagement
bun run demo:seed   # order/ticket/check-in qua API, đánh dấu session live
```

Seed tạo sẵn:

- 4 event (Tech Summit, Indie Sài Gòn đang diễn ra, DevOps Đà Nẵng, AI & Vé thông minh) với 12 session, 9 phòng và 9 hạng vé giá VND.
- 14 tài khoản (1 organizer / 1 host / 2 staff / 10 attendee), mật khẩu chung `password123`.
- Q&A, poll (mở/đóng) và quiz đủ 4 trạng thái cho 4 session.
- 6 order đủ trạng thái (confirmed / pending / failed / pending reconciliation) + 9 vé (paid / pending / checked-in / cancelled) và 4 check-in, có 1 log lỗi đồng bộ.
- `demo:seed`: ~10 order + 15 vé trải trên cả 4 event, soát vé qua 3 cổng `gate-1..3`.

`demo:seed` dùng `Idempotency-Key` cố định nên chạy lại không nhân đôi dữ liệu. Muốn
reset sạch về dữ liệu gốc: `docker compose down -v && docker compose up -d --build`
rồi chạy lại hai lệnh seed (xoá volume sẽ xoá toàn bộ database local).

Seed dùng chung với web E2E: chạy `bun run seed && bun run demo:seed` trước khi
`bun --cwd web e2e`.

### 4. Chạy từng service khi phát triển

```bash
# Gateway
cd gateway && bun install && bun run dev

# Mỗi service (mở terminal riêng)
cd services/event-service && bun install && bun run dev
cd services/admission-service && bun install && bun run dev
cd services/engagement-service && bun install && bun run dev
```

Copy `.env.example` trong từng thư mục thành `.env` và trỏ `DATABASE_URL` về cổng tương ứng (`5433`, `5434`, `5435`).

---

## 🔐 Biến Môi Trường & Bí Mật

- Mỗi service có `.env.example`; không commit `.env` thật hay khóa RSA.
- Khóa RSA của Admission được sinh tự động lần đầu và lưu trong volume `admission_keys`.
- `JWT_SECRET` và `INTERNAL_SERVICE_TOKEN` phải giống nhau giữa gateway và các service.
- Không đặt secret trong biến `VITE_*` khi làm web.

---

## 🧪 Kiểm Thử

| Phạm vi | Lệnh | Ghi chú |
|---|---|---|
| Gateway | `cd gateway && bun test` | Mock 3 service, JWT, circuit breaker, WS auth |
| Event | `cd services/event-service && bun test` | Cần Postgres `localhost:5433` |
| Admission | `cd services/admission-service && bun test` | Cần Postgres `localhost:5434` |
| Engagement | `cd services/engagement-service && bun test` | Dùng in-memory Prisma, không cần DB |

Chạy tất cả từ root:

```bash
bun run test       # gateway + 3 service
bun run typecheck  # gateway + 3 service
```

### Postman

1. Import `postman/qEvent_Microservices.postman_collection.json`.
2. Import `postman/qEvent_Local.postman_environment.json` và chọn environment này.
3. Chạy folder **1. Auth** trước (token và id được lưu tự động), sau đó chạy các folder còn lại.

Collection gồm 36 request phủ 3 service qua gateway, dùng `Authorization: Bearer <JWT>`.

### E2E smoke qua Gateway

```bash
bun run e2e
```

Script đăng ký một attendee mới, chạy order → QR → check-in → staff lists/stats → Q&A/poll/quiz → WebSocket auth, và fail nếu một bước bắt buộc sai. Cần `bun run seed` và `bun run demo:seed` trước.

### E2E giao diện (Playwright)

Playwright chạy trên console thật, gọi API thật qua gateway — không mock.

```bash
bun --cwd web e2e                  # toàn bộ spec
bun --cwd web e2e:smoke            # chỉ luồng đăng nhập
```

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `E2E_WEB_BASE` | `http://localhost:5173` | Vite dev server (mặc định) hoặc `http://localhost:8080` cho bản Docker |
| `E2E_API_BASE` | `http://localhost:8000` | Gateway |

Phạm vi hiện tại: `auth`, `dashboard`, `events` (tạo sự kiện + phòng/phiên/loại vé), `orders`, `tickets` (danh sách, chi tiết, mã QR), `checkins`, `scan`, `engagement` (Q&A/poll/quiz), `settings`, cộng thêm `a11y.spec.ts` quét axe + lỗi console trên **mọi** màn hình console.

Chạy trước khi commit: `bun --cwd web typecheck && bun --cwd web lint && bun --cwd web test && bun --cwd web e2e`.

### Đo cô lập lỗi (dùng cho báo cáo)

```bash
bun scripts/fault-injection.ts baseline
docker compose stop engagement-service
bun scripts/fault-injection.ts engagement-down
docker compose start engagement-service
docker compose stop admission-service
bun scripts/fault-injection.ts admission-down
docker compose start admission-service
```

Số liệu thực đo và cách đọc nằm trong `docs/TRONG_ENGAGEMENT_SERVICE_DEFENSE_GUIDE.md`.

Hai thử nghiệm lỗi bắt buộc của luồng đặt vé (Event sập / mất response) có raw JSON trong `docs/evidence/`:

```bash
bun scripts/order-fault-experiment.ts > docs/evidence/order-fault.json
bun scripts/lost-response-experiment.ts > docs/evidence/lost-response.json
```

---

## 🔑 Tài Khoản Demo

Mật khẩu chung: `password123`.

| Vai trò | Email | Chức năng chính |
| :--- | :--- | :--- |
| **Attendee** | `attendee@qevent.com` | Xem vé, Dynamic QR 30s, hỏi đáp, vote, quiz |
| **Attendee 2** | `attendee2@qevent.com` | Tài khoản attendee thứ hai để test nhiều người |
| **Staff** | `staff1@qevent.com`, `staff2@qevent.com` | Quét/soát vé, xem check-in, hỗ trợ Q&A (hàng đợi offline nằm ở app mobile) |
| **Host** | `host@qevent.com` | Mở màn trình chiếu, sửa Q&A/poll/quiz của sự kiện được phân công |
| **Organizer** | `organizer@qevent.com` | Quản lý event, vé, check-in; tạo tài khoản và phân công host/staff trong tab **Đội ngũ** |

Đăng ký attendee mới: `POST /api/auth/register` (role luôn là `ATTENDEE`; STAFF/HOST/ORGANIZER do seed hoặc admin tạo).

Màn trình chiếu: đăng nhập bằng tài khoản Host rồi mở `/present`, hoặc bấm **Trình chiếu** trong console. Host chỉ thấy sự kiện được organizer gán trong tab **Sự kiện → Đội ngũ**. Organizer tạo tài khoản HOST/STAFF tại trang **Đội ngũ** trên sidebar, sau đó gán vào từng sự kiện. Ở góc trái màn trình chiếu, bấm vào tên phiên để đổi sang sự kiện/phiên khác được phân công. Màn hình hỗ trợ đổi slide bằng phím ← →, `F` toàn màn hình, `L` bật/tắt logo, `T` đổi nền sáng/tối; trên slide quiz có nút chọn điện thoại khán giả hiện đầy đủ câu hỏi hoặc chỉ A/B/C/D.

---

## 🛡️ Tiêu Chuẩn Kỹ Thuật

1. **Dynamic QR bảo mật**: JWT ký RS256 + TOTP 30s; token hết hạn bị từ chối.
2. **Chống check-in trùng**: cập nhật có điều kiện trong transaction; hai lần quét đồng thời chỉ một lần thành công.
3. **BR-6**: chỉ người đã check-in vào đúng event của session mới được Q&A/poll/quiz; `eventId` lấy từ Event Service và session phải `isLive`.
4. **Lỗi hạ tầng đúng mã**: dependency không kết nối được trả `503`, quá hạn trả `504`; không bị biến thành `403 NOT_CHECKED_IN`.
5. **Offline sync (mobile)**: xử lý theo `scannedAt`, lần quét sớm nhất thắng kể cả khi đến muộn ở batch sau. Bản web cố ý chỉ soát online để hai cổng không soát trùng; trang **Đồng bộ** giải thích quyết định này.
6. **UI/UX**: light theme, không blur; web console compact kiểu Ant Design (viền 1px trong primitive, control 32px, AA contrast), mobile zero-border + bottom drop shadow (xem `DESIGN.md`).

---

## 🎬 Video Demo & Triển Khai

| Hạng mục | Nội dung |
|---|---|
| Kịch bản video 5–10 phút | `docs/DEMO_VIDEO_SCRIPT.md` — chuẩn bị, lời thoại, timeline từng cảnh |
| Deploy VPS bằng GitHub Actions | `docs/DEPLOY_VPS.md` — build image trên CI, đẩy GHCR, SSH pull về VPS |
| Compose production | `docker-compose.prod.yml` — chỉ pull image, không build trên VPS |
| Workflow | `.github/workflows/deploy.yml` — chạy **thủ công** (`workflow_dispatch`) |
| **Bản chạy thật** | **https://qevent.io.vn** — Ubuntu 24.04, HTTPS proxy + Let's Encrypt, image kéo từ GHCR, deploy bằng workflow `deploy-vps` |


---

## 🌿 Quy Trình Git

1. `git checkout main && git pull origin main`
2. `git checkout -b feat/<tên-tính-năng>` hoặc `fix/<tên-lỗi>`
3. Trước khi sửa symbol: chạy `impact` (GitNexus) để xem blast radius.
4. Trước khi commit: `detect_changes` (GitNexus) và chạy test/typecheck.
5. Commit theo Conventional Commits, mở PR vào `main`, cần 1 người review.

### GitNexus & Agent workflow

- **Bắt buộc** `impact({ target: "symbolName", direction: "upstream" })` trước khi sửa hàm/class.
- **Bắt buộc** `detect_changes()` trước khi commit.
- Dùng `query`/`context` thay cho grep chuỗi thô khi cần hiểu luồng.
- Cập nhật index: `node .gitnexus/run.cjs analyze`.

### Ponytail (kỷ luật code tối thiểu)

- Code ít nhất mà giải quyết trọn vẹn bài toán.
- Ưu tiên thư viện có sẵn (Bun, Prisma, Elysia); không thêm wrapper/abstraction thừa.

### Impeccable (UI/UX)

- Nạp ngữ cảnh: đọc `PRODUCT.md` và `DESIGN.md` trước khi làm UI.
- Bất biến: light theme, không border, bottom drop shadow, không blur, tương phản ≥ 4.5:1.
- Lệnh: `/impeccable shape`, `/impeccable polish`, `/impeccable audit`.

Xem thêm `PROMPTING.md`, `docs/STAFF_WEB_CONSOLE_PLAN.md` và `docs/STAFF_WEB_STARTER.md` (hợp đồng API + cách chạy cho team frontend). App mobile: `docs/MOBILE_APP_TEAM_SPLIT_3.md` + `docs/MOBILE_AGENT_PROMPTS_3.md`.
