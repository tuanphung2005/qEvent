# Mobile integration run — 2026-11-30

Real emulator run against the full Docker stack (`gateway + 3 services + 3 Postgres`)
with `bun run seed` and `bun run demo:seed`.

## Environment

- Android 17 emulator `pixel_dev`, 1080×2400, Expo Go 56.0.0 / SDK 56.
- API via `http://10.0.2.2:8000`; Metro via `adb reverse tcp:8081`.
- `EXPO_PUBLIC_E2E=1` for the scanner deep-link seam; no fixture JWT was used.
- Maestro 2.13.0.

## Automated checks

| Check | Result |
|---|---|
| `bun run typecheck` (mobile) | pass |
| `bun run lint` (mobile) | pass |
| `bun run test` (mobile) | 92/92 tests, 16 suites |
| `bun run test` (repo) | 185/185 tests across gateway + 3 services |
| `expo export --platform android` | pass |
| Android screen capture on QR | blocked (black frame) while QR is mounted |

## Keyboard and branding pass

- `react-native-keyboard-controller` (Expo Go-supported) is now the keyboard
  layer: `KeyboardProvider` at the root, `KeyboardAwareScrollView` for the
  shared Screen/form screens, and the scanner collapses its camera while the
  manual input is focused. Login and manual scan submit work with the keyboard
  open, no `hideKeyboard` needed.
- The login copy was reduced to logo, title, fields and action. The
  “Dùng tài khoản…” subtitle, the “Host dùng web console…” footers and other
  filler labels were removed. The host rejection still appears only after a
  host actually tries to log in.
- The placeholder gradient Q icon was replaced with a flat brand-token ticket
  + QR mark. `icon.png`, `adaptive-icon.png` (blue `#2563EB` background) and
  `splash.png` are regenerated; Expo Go cannot show the installed launcher
  icon, so this must be checked in a dev/release build.

## Attendee flows

- `attendee3@qevent.com`: ticket list; paid QR; pending-payment ticket hides QR;
  profile/logout.
- QR expires after 30s; gateway stop + 36s shows **“Mã QR đã hết hạn”** and a
  retry card. Restarting the gateway auto-refreshes the QR; screen capture is
  blocked again (`attendee-qr-refreshed-capture-blocked-android.png` is black).
- `attendee@qevent.com`: checked-in Tech Summit + Indie events; live list.
  Q&A question created and upvoted; poll voted (server count 63 → 64); quiz
  WAITING and ROUND_REVEALED screens.
- Airplane mode: offline banner shown; a question created from the host appears
  after reconnect, and the “Đang cập nhật trực tiếp” banner returns.

## Staff flows

- `staff1@qevent.com`: Tech Summit, gate-2, cache `8 vé`, public key cached.
- Scanner: camera permission, manual invalid QR (red), valid online QR (green),
  duplicate (yellow).
- Offline: gateway stopped, fresh QR queued yellow; gateway restarted, sync
  `SYNCED`; feed shows `offline=true`, `deviceId=gate-2`.
- Auto-sync re-arms after a drained queue and processes the next scan without a
  manual tap.
- Queue ownership: staff1 scan queued offline; staff2 login sees the foreign-row
  warning and cannot sync it; staff1 login syncs it successfully.
- Queue token is AES-CBC encrypted at rest (`v1:iv:cipher`) with the key in
  SecureStore; unit tests cover round-trip, legacy plaintext and damaged values.

## Bugs found by the real run (fixed)

1. The new global 401 middleware returned the original `Response`, which
   openapi-fetch rejects; it broke login while the gateway still returned 200.
2. The scanner QR hint rendered on top of the camera-permission prompt.
3. Auto-sync did not re-arm after the queue drained, so the next scan with the
   same count was skipped.
4. The icon-only Q&A send button had no test ID; the committed Maestro flow now
   uses `qa-input` / `qa-send`.
5. A React Native `Error: Network request failed` mapped to the generic
   “Đã có lỗi xảy ra”; it now maps to the offline copy.

## Evidence files

| File | Proves |
|---|---|
| `attendee-qr-capture-blocked-android.png` | QR active while Android capture is black |
| `attendee-qr-expired-android.png` | 30s expiry state + retry copy |
| `attendee-polls-voted-android.png` | Poll vote and updated total |
| `attendee-qa-created-android.png` | New question rendered in realtime |
| `attendee-qa-voted-android.png` | Upvote state |
| `attendee-qa-offline-android.png` | Airplane-mode banner |
| `attendee-qa-reconnected-android.png` | Reconnect refetch picks up host-created question |
| `attendee-quiz-reveal-android.png` | Reveal-safe quiz |
| `attendee-profile-android.png` | Account screen |
| `staff-cache-gate2-android.png` | Event + gate + cached tickets + key |
| `staff-scanner-camera-android.png` | Camera permission/preview without overlapping hint |
| `staff-scanner-green-android.png` | Online `201` green |
| `staff-scanner-duplicate-android.png` | Re-scan yellow |
| `staff-scanner-offline-queued-android.png` | Offline queued yellow |
| `staff-scanner-uncached-queued-android.png` | Uncached ticket still queues, never green |
| `staff-sync-empty-android.png` | Sync summary + empty queue |
| `staff-sync-foreign-owner-android.png` | Cross-account queue warning |
| `staff-sync-owner-resynced-android.png` | Owner account syncs the row |
| `keyboard-login-android.png` | Login button + fields above the keyboard |
| `keyboard-scanner-android.png` | Camera collapses and submit is reachable with keyboard open |
| `keyboard-scanner-submitted-android.png` | Submit works without hiding the keyboard |
| `login-clean-android.png` | Simplified login screen (no filler copy) |
| `login-host-rejected-android.png` | Clean login copy + host-only rejection |
| `organizer-scanner-green-android.png` | ORGANIZER real check-in |
| `app-icon.png` | New flat ticket + QR brand icon |

## Limits

- The emulator camera renders a virtual scene, so a real QR cannot be framed.
  Invalid manual entry and the E2E deep-link token path were used instead;
  physical-device camera/silent-mode/airplane-mode checks remain on the hardware
  checklist.
- No iOS device/simulator was available.
- The Expo Go dev gear overlays the top-right `Đổi` button in screenshots; a
  production build does not show it.
