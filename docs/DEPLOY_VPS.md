# Triển khai lên VPS — GitHub Actions (thủ công)

Workflow `.github/workflows/deploy.yml` chỉ chạy khi bấm **Run workflow**, không chạy
khi push. Nó build 5 image Docker trên GitHub Actions, đẩy lên GHCR, rồi SSH vào VPS
để `docker compose pull` và `up -d`. VPS **không** build.

```text
GitHub Actions ──build──▶ ghcr.io/<owner>/qevent-{gateway,event,admission,engagement,web}:<tag>
        │
        └──ssh──▶ VPS: docker compose -f docker-compose.prod.yml pull && up -d
```

## 1. Chuẩn bị repo và VPS

### Repo

Đặt tên repo đúng quy định nộp bài:

```text
<MãNhóm>_RIPT1411-20261-01_LTWNC_CuoiKy
```

Ví dụ: `N01_RIPT1411-20261-01_LTWNC_CuoiKy`. Tên này chỉ ảnh hưởng link nộp, không
ảnh hưởng image (image dùng tên owner, không dùng tên repo).

### VPS

Yêu cầu: Ubuntu 22.04/24.04, 2 GB RAM trở lên, mở cổng 80 (và 443 nếu dùng HTTPS).

### VPS 2 GB RAM có đủ không?

Đủ cho đồ án/demo với lưu lượng thấp, vì **VPS không build image** — GitHub Actions build,
VPS chỉ `docker compose pull` và chạy 3 Postgres + 3 Bun service + gateway + nginx.
Nhưng 2 GB là mức sát; nên thêm swap 2 GB:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-qevent-swap.conf
sudo sysctl --system
free -h
```

- **2 GB + 2 GB swap:** chạy được demo, ít người dùng đồng thời.
- **4 GB:** thoải mái hơn, không phải lo OOM khi seed hoặc nhiều trình duyệt.
- Không chạy `bun run build`, Expo hay Playwright trên VPS.
- Theo dõi bằng `docker stats` và `free -h`; log đã được giới hạn 10 MB × 3 file/container
  trong `docker-compose.prod.yml`.

```bash
# Docker Engine + Compose plugin
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker "$USER"     # logout/login lại nếu không phải root
docker compose version              # phải >= 2.24

sudo mkdir -p /opt/qevent
sudo chown "$USER":"$USER" /opt/qevent
```

Nếu bật UFW:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp             # nếu dùng HTTPS
sudo ufw enable
```

## 2. Tạo `.env` một lần trên VPS

Workflow chỉ ghi `.env.deploy` (chứa tag image). Các biến bí mật nằm trong `.env` và
**không** bị workflow ghi đè, vì đổi `POSTGRES_PASSWORD` sau khi database đã tạo sẽ làm
Postgres từ chối kết nối.

```bash
cd /opt/qevent
umask 077

cat > .env <<EOF
POSTGRES_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 32)
INTERNAL_SERVICE_TOKEN=$(openssl rand -hex 32)
IMAGE_PREFIX=ghcr.io/<github-owner-lowercase>/qevent
WEB_PORT=80
EOF

chmod 600 .env
```

- `<github-owner-lowercase>` là username/tổ chức GitHub, **viết thường**.
- `WEB_PORT` là cổng origin mà lớp HTTPS của domain chuyển tiếp vào (mặc định 80).
- Nếu cổng 80 đã bị service khác chiếm, đổi `WEB_PORT` (ví dụ `8080`) và trỏ proxy về đúng cổng đó.
- Không commit `.env`.

## 3. Cấu hình GitHub Actions secrets

Vào **Settings → Secrets and variables → Actions → New repository secret**.

| Secret | Bắt buộc | Ý nghĩa |
|---|---|---|
| `SSH_HOST` | ✅ | IP hoặc domain VPS. |
| `SSH_USER` | ✅ | User SSH (root hoặc user trong group `docker`). |
| `SSH_PRIVATE_KEY` | ✅ | Nội dung **private key** (toàn bộ file, gồm dòng BEGIN/END). Không đặt passphrase. |
| `SSH_PORT` | ➖ | Mặc định `22`. |
| `DEPLOY_PATH` | ➖ | Mặc định `/opt/qevent`. |
| `GHCR_PULL_TOKEN` | ➖ | PAT classic có quyền `read:packages`. Chỉ cần khi 5 package GHCR để **private**. |
| `GHCR_USER` | ➖ | Username GitHub đi kèm token trên. |

### Tạo SSH key

Trên máy local:

```bash
ssh-keygen -t ed25519 -C "qevent-deploy" -f ~/.ssh/qevent_deploy -N ""
ssh-copy-id -i ~/.ssh/qevent_deploy.pub <SSH_USER>@<SSH_HOST>
```

- Dán **nội dung** `~/.ssh/qevent_deploy` vào secret `SSH_PRIVATE_KEY`.
- Giữ `~/.ssh/qevent_deploy.pub` trong `~/.ssh/authorized_keys` trên VPS.

Kiểm tra:

```bash
ssh -i ~/.ssh/qevent_deploy <SSH_USER>@<SSH_HOST> "docker compose version"
```

### Quyền ghi package

**Settings → Actions → General → Workflow permissions** chọn
**Read and write permissions** (workflow cần `packages: write` để đẩy image).

### Quyền kéo image trên VPS

Chọn một trong hai cách:

**Cách A — package public (đơn giản cho đồ án).** Sau lần build đầu tiên, vào
**profile/repo → Packages**, mở từng package `qevent-*` → **Package settings →
Change visibility → Public**. Không cần `GHCR_PULL_TOKEN`.

**Cách B — package private.** Tạo PAT classic với scope `read:packages`, thêm
`GHCR_PULL_TOKEN` + `GHCR_USER`. Workflow sẽ `docker login ghcr.io` trên VPS.

## 4. Chạy deploy

1. Vào **Actions → deploy-vps → Run workflow**.
2. Chọn:
   - `ref`: `main` (hoặc tag/commit muốn deploy)
   - `image_tag`: để trống → dùng 12 ký tự đầu của commit SHA
   - `deploy`: bật
3. Bấm **Run workflow**.

Workflow làm lần lượt:

1. Build `linux/amd64` cho 5 image, cache bằng GitHub Actions cache.
2. Push `:<tag>` và `:latest` lên GHCR.
3. SSH vào VPS, ghi `.env.deploy`, `pull`, `up -d --remove-orphans`.
4. Chờ tối đa 3 phút: web `/healthz` trả `ok` và gateway báo cả 3 service `ok`.
   Nếu sai, workflow in `docker compose ps` + log gateway/web và fail.

Sau khi xong, mở `https://qevent.io.vn` (HTTPS do lớp proxy của domain đảm nhận).

## 5. Kiểm tra sau deploy

```bash
ssh <SSH_USER>@<SSH_HOST>
cd /opt/qevent

docker compose --env-file .env --env-file .env.deploy -f docker-compose.prod.yml ps
curl -s https://qevent.io.vn/health        # đi qua proxy HTTPS → web → gateway
docker compose --env-file .env --env-file .env.deploy -f docker-compose.prod.yml logs -f api-gateway
```

Seed dữ liệu demo trên VPS (một lần, sau khi stack healthy):

```bash
docker compose --env-file .env --env-file .env.deploy -f docker-compose.prod.yml \
  exec -T event-service bun run db:seed
docker compose --env-file .env --env-file .env.deploy -f docker-compose.prod.yml \
  exec -T admission-service bun run db:seed
docker compose --env-file .env --env-file .env.deploy -f docker-compose.prod.yml \
  exec -T engagement-service bun run db:seed
```

`bun run demo:seed` gọi qua gateway, chạy từ máy có repo:

```bash
GATEWAY_URL=https://qevent.io.vn bun scripts/seed-demo-activity.ts
```

## 6. HTTPS

Bản production dùng HTTPS của lớp proxy gắn với domain: `https://qevent.io.vn` có chứng chỉ
Let's Encrypt `*.qevent.io.vn`, TLS kết thúc ở proxy rồi chuyển tiếp về VPS qua `WEB_PORT` (80).
Nhờ vậy trình duyệt coi trang là secure context — camera quét QR, clipboard và
`crypto.randomUUID` đều hoạt động.

Vì DNS của domain đang trỏ về proxy (không phải thẳng IP VPS), **không** cài Caddy/Let's Encrypt
trên VPS: HTTP-01 sẽ không tới được origin. Nếu sau này trỏ A record thẳng về VPS, có thể tự dựng
Caddy: đặt `WEB_PORT=127.0.0.1:8080`, thêm service Caddy và `reverse_proxy` về `web:80`.

Web app dùng same-origin `/api` + `/ws`, nên **không cần** đổi biến `VITE_*`.

## 7. Rollback và vận hành

- **Rollback code:** chạy lại workflow với `ref` = commit/tag cũ. Image mới được build
  và tag theo commit đó, rồi deploy.
- **Rollback nhanh không build:** sửa `.env.deploy` trên VPS thành `IMAGE_TAG=<tag-cũ>`
  rồi `docker compose ... up -d`. Tag cũ vẫn còn trên GHCR.
- **Xem log:** `docker compose ... logs -f --tail=200`.
- **Dọn image cũ:** mỗi lần deploy, workflow chạy `docker container prune -f` và
  `docker image prune -af --filter "until=168h"` — xoá container đã dừng và mọi image
  không dùng cũ hơn 7 ngày, kể cả image còn tag (mỗi deploy tạo một tag `:<sha>` mới).
  Không bao giờ dùng `--volumes`: volume chứa 3 database.
- **Dọn định kỳ trên VPS:** cài timer dưới đây một lần, mỗi tuần dọn image cũ hơn 14 ngày,
  nên VPS 20 GB cũng không bị đầy đĩa:

  ```bash
  sudo tee /usr/local/bin/qevent-prune >/dev/null <<'EOF'
  #!/bin/sh
  # Never prunes volumes: they hold the event/admission/engagement databases.
  docker container prune -f
  docker image prune -af --filter "until=336h"
  docker builder prune -af --filter "until=336h"
  EOF
  sudo chmod 755 /usr/local/bin/qevent-prune

  sudo tee /etc/systemd/system/qevent-prune.service >/dev/null <<'EOF'
  [Unit]
  Description=Prune old qEvent Docker images

  [Service]
  Type=oneshot
  ExecStart=/usr/local/bin/qevent-prune
  EOF

  sudo tee /etc/systemd/system/qevent-prune.timer >/dev/null <<'EOF'
  [Unit]
  Description=Weekly qEvent Docker prune

  [Timer]
  OnCalendar=weekly
  Persistent=true

  [Install]
  WantedBy=timers.target
  EOF

  sudo systemctl daemon-reload
  sudo systemctl enable --now qevent-prune.timer
  systemctl list-timers qevent-prune.timer
  ```
- **Không chạy `docker compose down -v`** trên production: `-v` xoá cả 3 database và
  khoá RSA của Admission.

## 8. Sự cố thường gặp

| Hiện tượng | Nguyên nhân | Cách sửa |
|---|---|---|
| `permission denied` khi pull GHCR | Package private, chưa có token | Bật public package hoặc thêm `GHCR_PULL_TOKEN` + `GHCR_USER`. |
| `Missing /opt/qevent/.env` | Chưa làm bước 2 | Tạo `.env` trên VPS. |
| `port is already allocated` | Cổng 80 đã có service khác giữ | Đổi `WEB_PORT=8080` và trỏ proxy về cổng đó, hoặc dừng service đang chiếm cổng. |
| Health fail, gateway log `ECONNREFUSED` | Service chưa lên kịp | Đợi 30–60 giây; nếu vẫn lỗi xem log service đó. |
| Prisma `P1000` authentication failed | Đổi `POSTGRES_PASSWORD` sau khi DB đã tạo | Giữ nguyên mật khẩu cũ, hoặc xoá volume (mất dữ liệu) rồi deploy lại. |
| VPS 1 GB RAM bị OOM | Build không chạy trên VPS, nhưng 3 Postgres + 3 Bun + nginx cần ~1.5 GB | Nâng lên 2 GB. |
