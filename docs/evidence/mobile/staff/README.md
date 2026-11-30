# Staff gate — evidence & device checklist

Owner: Vũ (`app/(staff)/**`, `src/features/scanner/**`, `src/features/sync/**`).

## Automated verification — 2026-11-30

| Check | Result |
|---|---|
| `bun run typecheck` | ✅ pass |
| `bun run lint` | ✅ pass |
| `bun run test -- --runInBand` | ✅ 92/92 tests, 16 suites |
| Android Hermes bundle (Metro, Expo Go 56.0.4 / SDK 56) | ✅ app renders and runs all four staff screens |
| Cross-event guard discriminating test | ✅ 2 tests fail when the guard is temporarily removed |

Suites: scanner (online success/duplicate/network fallback/5xx fallback, offline
verified/expired/malformed/no-key/uncached, unusable statuses, cross-event guard online+offline,
seven-row mapping table, parser, queue shape), sync engine (including gate identity), verify
engine, cache/queue, staff selection, `partitionQueue`, `withTimeout`, auth restore and attendee
helpers.

## Backend + docker smoke — 2026-11-29

`docker compose up -d` brought up gateway + 3 services + 3 Postgres + web. `GET /health`:
`{"status":"ok","circuitBreakers":{"event":"CLOSED","admission":"CLOSED","engagement":"CLOSED"},"downstream":{"event":"ok","admission":"ok","engagement":"ok"}}`.
`bun run seed` + `bun run demo:seed` ran, then every staff-gate contract was exercised on `:8000`:

| Call | Result |
|---|---|
| `POST /api/auth/login` staff / organizer / attendee | 200, roles correct |
| `GET /api/tickets?eventId=&limit=100` as attendee | 403 `FORBIDDEN` (role gate holds) |
| `GET /api/qr/public-key` | 200, PEM + `kid`, no private key |
| `GET /api/tickets?eventId=&limit=100` as staff | 200, 14 tickets, `nextCursor` null on the last page |
| `GET /api/tickets/:id/qr-token` | 200 with `qrToken` + `expiresIn`; foreign ticket 403 |
| `POST /api/checkins` first scan | 201 `CHECKIN_SUCCESS` |
| `POST /api/checkins` re-scan | 409 `ALREADY_CHECKED_IN` |
| `POST /api/checkins` tampered token | 400 `INVALID_QR_TOKEN` |
| `POST /api/checkins` as attendee | 403 `FORBIDDEN` |
| `POST /api/checkins/sync-offline` valid | `SYNCED` |
| `POST /api/checkins/sync-offline` replay | `DUPLICATE` |
| `POST /api/checkins/sync-offline` tampered | `ERROR` / `INVALID_QR_TOKEN` |
| `GET /api/checkins/stats?eventId=` | totals + `byGate` |

## Emulator run — 2026-11-29

Android 16 emulator (`Medium_Phone`, 1080×2400), Expo Go 56.0.4, Metro on `:8081` with
`adb reverse`, API at `http://10.0.2.2:8000`. Tickets were minted through the public API so
the QR was real, then scanned through the manual-entry path (the emulator camera has no
real QR to frame).

| Shot | What it proves |
|---|---|
| `events-android.png` | Event + gate selected, `Đã lưu 12 vé (1 trang)`, public-key badge, clock line |
| `scanner-green-android.png` | Online `201`: green flash + “HỢP LỆ / Vé hợp lệ / … đã soát lúc 22:07” |
| `scanner-yellow-android.png` | Re-scan of the same ticket: yellow “CẦN KIỂM TRA / Vé đã được soát” |
| `scanner-red-android.png` | Malformed QR: red “TỪ CHỐI / Mã QR không hợp lệ” |
| `scanner-queued-android.png` | Gateway down + valid cached ticket: yellow “Đã xếp hàng”, header `1 lượt chờ` |
| `sync-summary-android.png` | After reconnect + app kill/restart: `Đã đồng bộ 1 / 0 / 0 / 0`, `Hàng đợi trống` |
| `screens/` | Extra captures from the same run (offline sync screen, profile, duplicate, offline-yellow) |

Additional checks done on the emulator:

- 3s debounce: re-scanning the same token inside 3s is ignored; a fresh token is processed.
- History keeps the last 10 scans with tone dot + time.
- Camera permission: prompt → grant → preview; denial copy + “Mở Cài đặt” path exists.
- Queue survives `force-stop` + relaunch and syncs to `SYNCED` afterwards.
- Offline banner (“Không có kết nối — thao tác sẽ được xếp hàng”) and the `Ngoại tuyến` badge.

## Findings for other owners

1. **`src/auth/role-gate.tsx` (Tuấn)** — fixed 2026-11-30. The cold-start
   `/api/auth/me` call is now bounded at 8s and falls back to the cached user (or
   the login screen), so stopping the gateway no longer leaves the app on
   “Đang kiểm tra phiên đăng nhập…”. Regression test:
   `src/auth/__tests__/auth-restore.test.tsx`.
2. **`src/lib/offline/sync.ts` + API client (Tuấn)** — fixed 2026-11-30. The
   shared client now aborts every request after 30s, while the sync screen keeps
   its 20s bound, the scanner aborts `POST /api/checkins` after 4s, and auth
   restore has an 8s bound. API timeouts surface as the Vietnamese `TIMEOUT`
   message instead of an endless spinner.
3. The Expo Go dev “gear” overlay sits on top of the scanner’s “Đổi” header button, so it is
   hard to press on a dev build; a normal build does not show it.

## Post-merge integration — 2026-11-30

Full emulator run, screenshots and the bugs it found:
`docs/evidence/mobile/integration-2026-11-30/README.md`.

- A 401 from any API call now signs the session out globally (except a wrong
  password at `/api/auth/login`), so an expired JWT returns the user to login
  instead of leaving every scan/action failing in place.
- The mobile gate now sends the chosen gate as the backend `deviceId`, matching
  the web console. Before this, staff scans were grouped under a random install id
  and the web `byGate` filter/counts never showed `gate-1…4`.
- Offline sync sends the queued gate as each log's `deviceId`; pre-gate rows fall
  back to the install id.
- The attendee tab targets use the canonical `(attendee)/(tabs)` routes and no
  longer rely on `as Href` casts.
- An expired attendee QR is hidden instead of shown as if still valid; refresh
  retries back off to 5s while offline and stop polling on terminal 4xx errors.

## Still blocked: physical device

The emulator camera renders a virtual scene, so a real QR cannot be framed. These §10 checks
**must** be done on hardware before the staff-gate PR is merged and are **not** claimed as done:

- Camera sau, ánh sáng mạnh/tối, QR trên màn hình cong/kính.
- Beep + rung thật: iOS silent mode, Android DND.
- Airplane mode 20 vé → kill app → mở lại → queue còn → bật mạng → auto-sync.
- Hai thiết bị quét cùng vé offline → 1 `SYNCED`, 1 `CONFLICT`.
- Đồng hồ thiết bị lệch 3 phút → cảnh báo.
- Font scale 200%; dark mode hệ thống không đổi theme; VoiceOver/TalkBack.
- iOS build + iOS screenshots (chưa có macOS/EAS credential trong môi trường này).

Maestro is not installed here; `mobile/e2e/staff-scan.yaml` and `mobile/e2e/staff-sync.yaml`
are the flows to run once it is.

## Offline colour decision

Offline scans are always **yellow “Đã xếp hàng”**, even when the RSA signature and cache
match, because the server has not recorded the check-in yet. Green is reserved for an
online `201 CHECKIN_SUCCESS`. This matches the demo script (§10.1 step 4) and the rule
“offline không được đoán xanh”.
