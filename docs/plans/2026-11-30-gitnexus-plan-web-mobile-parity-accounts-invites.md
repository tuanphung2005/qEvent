# GitNexus Engineering Plan

> Task: Attendee self-registration, organizer-managed host/staff accounts and event assignments, invite/join badges before QR, login-screen brand mark, and web↔mobile capability parity.
> Evidence verified at commit `59285ca0af952eee17d8e8f7c5cbaf63d951d34c`; GitNexus index refreshed this session (`analyze --index-only --pdg`, 17,315 nodes / 35,611 edges).
> Evidence provenance schema 2; global dirty digest `d0b5b9b8c577ee4b7387bd086c8b97652a81b7ba60de11e0938d52cc6ec22342`; cited-path manifest 59 sorted entries; exact generated plan path excluded.

## 1. Objective

Create the missing admission path and then close the two-surface feature gap:

1. Replace the login-screen QR glyph with the actual qEvent brand mark used by the app icon.
2. Let a person register an **ATTENDEE** account from web and mobile. The API already exists; no UI does.
3. Let an **ORGANIZER** create HOST/STAFF accounts without seed scripts, and assign HOST/STAFF to specific events. STAFF event access becomes scoped; unassigned staff cannot check in.
4. Let ORGANIZER and assigned HOST/STAFF create expiring, revocable invite links/codes. An attendee previews the event, registers or logs in, accepts the invite, and receives one free guest ticket. Only that ticket can produce the 30-second QR used at the gate.
5. Reach **capability parity** between web and mobile: every staff/organizer/host/attendee operation has a usable surface on both platforms, with two deliberate surface differences in §12 (the projected presenter wall stays a web screen; mobile gets a presenter remote; web cannot block OS screenshots and instead relies on the rotating token + countdown).

This is a program of independently shippable vertical slices, not one PR. The plan intentionally does not put all parity work in a single branch.

## 2. Current Behaviour

- Registration API exists at `POST /api/auth/register`; it always creates `ATTENDEE` and returns a JWT. There is no register route or form in either client. `[verified: services/admission-service/src/modules/auth.routes.ts:30-75; web/src/features/auth/routes.tsx:1-8]`
- Web explicitly rejects attendees: `RequireRole` renders `ForbiddenScreen` for `user.role === "ATTENDEE"`, and `LoginPage` logs an attendee out with a message. Web cannot serve an attendee today. `[verified: web/src/app/RequireRole.tsx:60-90; web/src/features/auth/pages/LoginPage.tsx:40-58]`
- Mobile supports only ATTENDEE/STAFF/ORGANIZER; HOST is rejected at login/restore. `[verified: mobile/src/api/types.ts:23-33; mobile/src/auth/auth-context.tsx:51-55]`
- The login screen draws a generic `QrCodeIcon` inside the blue tile, not the app brand mark. `[verified: mobile/app/(auth)/login.tsx:3,60-62]`
- Events have only `EventHost`. There is no `EventStaff` table, no staff assignment routes, and no staff scope in event listing. `[verified: services/event-service/prisma/schema.prisma:10-35; services/event-service/src/services/event.service.ts:110-132; services/event-service/src/modules/event.routes.ts:78-93,201-243]`
- `listEvents` filters only for HOST (`hostUserId`); STAFF currently receives every event. `getEvent` enforces only host assignment. `[verified: services/event-service/src/services/event.service.ts:110-132]`
- Check-in authorizes by JWT role only (`isStaffOrOrganizer`), then verifies QR and updates the ticket. There is no event-staff assignment check. `syncOffline` does the same once per batch. `[verified: services/admission-service/src/services/checkin.service.ts:27-45,144-153]`
- Tickets exist only through the order saga: `POST /api/orders` creates an `Order`, reserves capacity in event-service, then `issueTickets` creates `PAID` tickets. There is no invite/join/RSVP model. `[verified: services/admission-service/src/services/order.service.ts:99-169,235-350]`
- Web has the organizer/host console: events CRUD (rooms, sessions, ticket types, hosts), orders, tickets, check-in feed/scan/sync, engagement controls, present and settings. Mobile has attendee tickets/QR/live engagement and staff events/scanner/sync/profile, but no organizer or host screens. `[verified: web/src/features/events/routes.tsx:1-45; web/src/features/tickets/routes.tsx:1-25; web/src/features/checkin/routes.tsx:1-35; web/src/features/engagement/routes.tsx:1-40; mobile/app/(attendee); mobile/app/(staff)]`
- Web ticket detail is staff-only (`GET /api/tickets/:id` returns 403 for attendees), even though `GET /api/tickets/my` and the QR endpoint are owner-compatible. `[verified: services/admission-service/src/modules/ticket.routes.ts:102-120,156-175; web/src/features/tickets/pages/TicketDetailPage.tsx:39-72]`
- The gateway routes `/api/events*` to event-service and a fixed prefix list to admission/engagement; a new invite API needs explicit routing. `[verified: gateway/src/index.ts:60-80]`

### Parity matrix (current → target)

| Capability | Web now | Mobile now | Target |
|---|---|---|---|
| Register attendee | ✗ (API only) | ✗ (API only) | both |
| Login / role gate | staff/organizer/host; attendee rejected | attendee/staff/organizer; host rejected | attendee/staff/organizer/host |
| My tickets + QR | ✗ attendee shell; staff pages only | ✓ | both |
| Live Q&A / polls / quiz as attendee | ✗ host console only | ✓ | both |
| Dashboard | ✓ | ✗ | both |
| Events CRUD / rooms / sessions / ticket types | ✓ | ✗ | both |
| Host & staff assignment | host-only tab | ✗ | both |
| Account creation for HOST/STAFF | ✗ | ✗ | both |
| Invite link/code management | ✗ | ✗ | both |
| Join event / accept invite | ✗ | ✗ | both |
| Orders / tickets admin | ✓ | ✗ | both |
| Check-in feed + stats | ✓ | scanner/queue only | both |
| Scanner + offline sync | ✓ | ✓ | both; assignment-scoped |
| Host engagement controls | ✓ | ✗ | both |
| Presenter wall | ✓ | ✗ | web wall + mobile remote |
| Settings / account | ✓ | profile only | both |

## 3. Relevant Architecture

The estate is three services and a gateway. Event-service owns events, rooms, sessions, ticket types, reservations, and event hosts. Admission owns users, JWT, orders, tickets, QR, check-in, and is the natural owner of invite-to-ticket redemption because it already owns the order/ticket transaction. Engagement owns Q&A/polls/quiz and calls admission internally for BR-6 access. Services never share a database. `[verified: ARCHITECTURE.md:16-60; services/admission-service/src/deps.ts; services/event-service/src/deps.ts]`

Proposed boundaries:

- **Event-service** owns `EventStaff` and the event access answer. It gains an internal endpoint that answers “may this user act as STAFF/HOST on this event?” Admission calls it; it never reads admission’s database.
- **Admission-service** owns `EventInvite`, `InviteRedemption`, invite code hashing, and the free-order/ticket issuance. It calls event-service to validate event/ticket type and reservation, exactly as the existing order saga already does.
- **Gateway** adds `/api/invites*` routing and an invite-attempt rate limit. There is no `/api/events/:id/invites` path because that prefix belongs to event-service.
- **Web** keeps the existing feature-module router. Add public `/register` and `/join/:code`, a separate attendee shell under `/my/*`, and organizer `Team`/`Invites` tabs.
- **Mobile** keeps Expo Router groups. Add `(auth)/register`, public `(auth)/join/[code]`, `(organizer)/**`, `(host)/**`, and make the staff event list assignment-aware.
- **Branding** uses one ticket+QR mark for launcher, splash, web favicon/login and the mobile login tile. The working-tree flat launcher asset is the geometry source of truth; no gradient and no second logo style. `[verified: mobile/assets/images/icon.png, dirty working tree]`

Capability parity is a product rule, not a demand for identical pixel layouts. The presenter wall is a large-screen surface; mobile hosts get controls and a “open wall on web” path. Web cannot prevent OS screenshots; it shows the same 30s countdown and token masking, and documents the platform limit.

## 4. GitNexus Findings

Primary symbols and blast radius (`impact` with `--include-tests`, depth 3):

| Symbol | File | Upstream risk | Direct dependants |
|---|---|---|---|
| `checkIn` | `services/admission-service/src/services/checkin.service.ts` | LOW (5) | `checkinRoutes` |
| `placeOrder` | `services/admission-service/src/services/order.service.ts` | LOW (5) | `orderRoutes` |
| `listEvents` | `services/event-service/src/services/event.service.ts` | LOW (5) | `eventRoutes` |
| `assignEventHost` | `services/event-service/src/services/event.service.ts` | LOW (5) | `eventRoutes` |
| `RequireRole` | `web/src/app/RequireRole.tsx` | LOW (2) | router trees, tests |
| `RoleGate` | `mobile/src/auth/role-gate.tsx` | LOW (1) | root layout |

`[graph: impact --direction upstream --depth 3 --include-tests]`

- `listEvents` and `getEvent` only know a host filter; STAFF has no filter and therefore sees every event. `[verified: event.service.ts:110-132]`
- `checkIn` is called only by `checkinRoutes`; the role gate is before token verification. `[graph: impact checkIn; verified: checkin.service.ts:27-45]`
- `placeOrder` is called only by `orderRoutes`; `continueOrder` and `issueTickets` are internal to the same file. `[graph: impact placeOrder; verified: order.service.ts:99-169,235-350]`
- `assignEventHost` is called only by `eventRoutes`; the web `HostsTab` is the only UI consumer via `useAssignEventHost`. `[graph: impact assignEventHost; verified: event.routes.ts:201-243; web/src/features/events/pages/HostsTab.tsx:32-50]`
- `RequireRole` has two effective consumers (console tree and fullscreen tree) and one test; `RoleGate` wraps the root layout. `[graph: impact RequireRole; impact RoleGate; verified: web/src/app/router.tsx; mobile/app/_layout.tsx]`
- Relevant tests exist at `services/admission-service/test/auth.test.ts`, `users.test.ts`, `checkin.test.ts`, `orders.test.ts`, `services/event-service/test/events.test.ts`, `reservations.test.ts`, `web/src/app/__tests__/require-role.test.tsx`, `web/src/features/events/__tests__/events.test.tsx`, `web/e2e/hosts.spec.ts`. `[verified: located]`

No graph change was made during planning; the index was refreshed only.

## 5. Statement-Level PDG Findings

PDG layer was missing at plan start and was created with the one allowed `analyze --index-only --pdg`. `[verified: index refresh]`

### 5.1 `placeOrder` + `continueOrder` + `issueTickets`

`pdg_query target=services/admission-service/src/services/order.service.ts mode=controls` reports:

- line 106 (`if (!key)`) guards the entire order path; the `T` branch returns `IDEMPOTENCY_KEY_REQUIRED` before any DB write.
- line 118 (`if (existing)`) controls replay vs create; a replay returns a stored response without reservation or ticket issuance.
- line 123 (create transaction) is the only order/user/key creation; the unique-race branch at 143 can replay or rethrow.
- `continueOrder` line 263 (reservation 2xx) controls `issueTickets`; line 298 (5xx) leaves `PENDING_RECONCILIATION`; line 269 (ticket issue failure) enters `COMPENSATING` and releases the reservation.
- `issueTickets` claims the order (`status PENDING/PENDING_RECONCILIATION`) before creating tickets; `totalAmount` is derived from the reservation unit price. `[verified: order.service.ts:316-350]`

Planning consequences: invite redemption must use this same key/order/saga path, not a second ticket writer. The invite usage counter must be claimed in the same transaction that claims the order and creates the ticket; if the invite is exhausted, throw before creating tickets so the existing release/compensation path runs. A free invite order must force `totalAmount = 0`, not trust a client price. `[inferred]`

### 5.2 `checkIn` / `syncOffline`

`pdg_query target=services/admission-service/src/services/checkin.service.ts mode=controls` reports for the offline batch:

- line 150 (`!isStaffOrOrganizer`) is an early guard before the scan loop.
- line 195 (event mismatch) is checked before token signature/TOTP checks.
- line 223 (replay) is checked before the transaction; the transaction branches on `CHECKED_IN`, non-`PAID`, conditional update, and conflict.
- Online `checkIn` has the same role → QR → ticket/order → TOTP → CAS-update ordering in source, though the file-level PDG query maps the offline function line. `[graph + verified: checkin.service.ts:27-145,144-330]`

Planning consequences: the staff-assignment check must run before the first ticket mutation, once per online request and once per offline batch, not once per scan. A failed event-service access check must return `503`, not `403`: otherwise a temporary event-service outage would look like a revoked staff account and the gate would discard the scan. `[inferred]`

### 5.3 `listEvents` / `getEvent`

The event-service PDG shows the host filter at the query boundary; `getEvent` has an explicit host guard returning `EVENT_FORBIDDEN` only when a host id is supplied. `[graph: pdg_query event.service.ts; verified: 110-132]`

Planning consequence: add a staff scope at the same query/guard seam, not in the web UI. A UI-only filter would still let an unassigned staff call `/api/events/:id` or `/api/checkins`.

## 6. Proposed Changes

### 6.1 Brand mark in the app and login

- **File:** `mobile/assets/images/brand-mark.png` (new, transparent white ticket + blue QR mark; derived from the existing flat icon).
- **File:** `mobile/app/(auth)/login.tsx` — remove the `QrCodeIcon` glyph from the blue tile and render the brand image at 56–64dp; keep the existing blue tile and the clean copy already in the working tree.
- **Files:** `web/public/icon-{16,32,64,192,512}.png`, `web/public/apple-touch-icon.png` — regenerate from the same mark so web login and PWA icon match.
- **Constraint:** no gradient, no second logo style, no generic QR glyph.

### 6.2 Attendee registration on both surfaces

- **Backend:** no new endpoint; `authRoutes` register is already ATTENDEE-only and ignores a client-supplied role. Keep it; add contract tests for the client fields.
- **Web:** new `web/src/features/auth/pages/RegisterPage.tsx`; public route `/register` in `web/src/features/auth/routes.tsx`; add `register` to `web/src/features/auth/auth-context.tsx`; after 201 write token and let the attendee shell take over. Add a login→register link and preserve a safe internal `returnTo` (only `/join/*` and `/my/*`).
- **Mobile:** new `mobile/app/(auth)/register.tsx`; add `register(fullName,email,password)` to `mobile/src/auth/auth-context.tsx` (same SecureStore + query-clear behavior as `login`); add login→register link; role gate sends ATTENDEE to `/tickets`.
- **Validation:** email format, password ≥8, full name, duplicate `EMAIL_TAKEN`, network error copy. Do not auto-login as HOST/STAFF.
- **Constraint:** public registration must never accept a privileged role. Existing `auth.test.ts` already locks this.

### 6.3 Organizer account creation

- **Backend:** extend `userRoutes` (organizer-only) with account creation:
  - `POST /api/users` body `{fullName,email,password,role}`; role restricted to `HOST|STAFF`; no `ORGANIZER` creation from this endpoint.
  - Hash with bcrypt, return user fields only (never `passwordHash`), map duplicate email to `EMAIL_TAKEN`.
  - Keep `GET /api/users` organizer-only and role-filtered.
- **Web:** new account-management page (organizer nav “Đội ngũ”) listing HOST/STAFF, create dialog, and a link to event assignment. Use the existing `ui/dialog`, form, and toast patterns.
- **Mobile:** organizer account page in `(organizer)` phase; same API.
- **Deferred:** role changes, password reset/activation email, disable/revoke. These need a token-version/revocation design; current JWTs live 24h. `[verified: admission-service/src/lib/auth.ts:14-18]`

### 6.4 Event-scoped STAFF and HOST assignment

- **Event schema:** add `EventStaff` (eventId,userId,createdAt, unique eventId+userId) beside the existing `EventHost`; add migration.
- **Event service:** extend `listEvents`/`getEvent` with a viewer scope `{role,userId}` instead of only `hostUserId`:
  - ORGANIZER → all; HOST → host rows; STAFF → staff rows; ATTENDEE → public/own-time view only if needed.
  - Add organizer-only `GET/PUT/DELETE /api/events/:id/staff` mirroring host routes; keep host routes.
- **Internal access:** add `GET /internal/events/:id/access?userId&role` returning `{allowed, role}` for STAFF/HOST. Admission calls it; organizer bypasses.
- **Admission:** add an event-access method to the event client and call it once before online check-in and once before each offline sync batch. Cache positive/negative answers for 60s per `userId:eventId:role` to avoid one HTTP call per scan; a cache miss/event-service failure returns `503`, keeping the offline queue intact.
- **Web:** add `StaffTab`/`TeamTab` or extend `HostsTab` with a STAFF section; add `web/src/lib/routes.ts` entry, `events/api.ts` hooks, and Playwright coverage. Reuse the exact host-assignment UX.
- **Mobile staff:** event list is automatically scoped by the API; show “Chưa được phân công sự kiện” empty state; scanner cannot select an unassigned event.
- **Backfill:** migration/seed assigns existing STAFF accounts to existing demo events (grandfather current behavior), then organizers narrow access. Document that unassigned staff lose access after deployment.
- **Host mobile:** HOST becomes a supported mobile role in the host phase; host assignment already exists.

### 6.5 Invite/join backend

Place invites in **admission-service**, not event-service, so the ticket transaction stays local. Expose `/api/invites*` so gateway prefix routing is unambiguous. `[inferred]`

**Schema (admission):**

- new invite table: `id, eventId, ticketTypeId, createdBy, label?, codeHash (unique), maxUses, usedCount, expiresAt?, revokedAt?, createdAt`
- new redemption table: `id, inviteId, userId, ticketId?, createdAt`; unique `(inviteId,userId)`, unique `ticketId`
- `Order`: add `source` (`PURCHASE|INVITE`, default PURCHASE) and `inviteId?`; no client-settable source.
- No QR/secret is stored for invites; the normal ticket `qrSecret` is generated only by `issueTickets`.

**API:**

- `POST /api/invites` — auth; organizer or assigned HOST/STAFF for the event; body `{eventId,ticketTypeId,label?,maxUses?,expiresAt?}`. Validate through event-service internal event/ticket-type data; require a **zero-price** ticket type for v1 free guest access. Return the raw code and join URL exactly once; store only SHA-256.
- `GET /api/invites?eventId=` — organizer or assigned HOST/STAFF; metadata only, code prefix/label/uses/expiry/status, never raw code.
- `DELETE /api/invites/:id` — organizer or creator; revoke; already-issued tickets remain valid.
- `GET /api/invites/:code` — public preview: event name/venue/start, ticket type name, remaining uses, expiry/validity; no attendee data.
- `POST /api/invites/:code/redeem` — ATTENDEE only; idempotent by `(invite,user)`; returns the existing ticket if already redeemed; creates one free order/ticket.

**Order integration:**

- Refactor the existing `placeOrder`/`continueOrder`/`issueTickets` path to accept an internal order source/invite id; do not add a second ticket writer.
- In `issueTickets`, claim the order, conditionally increment `usedCount` where `usedCount < maxUses` and not revoked, create the redemption, and create the ticket in the same transaction; force `totalAmount = 0` for INVITE.
- If the invite claim fails, throw a typed `INVITE_EXHAUSTED/INVITE_REVOKED` failure; `continueOrder` maps it to 409 and releases the reservation through the existing compensation branch.
- Reuse the existing reservation/order saga and idempotency log. A redeem key is derived from invite id + user id; repeated acceptance returns the same ticket.

**Gateway:**

- map `/api/invites*` to admission; add an invite rate limiter (preview/redeem) and keep codes out of logs.
- Add invite/user/staff schemas to OpenAPI; regenerate web and mobile clients.

### 6.6 Invite and join UI

- **Web organizer:** event detail “Lời mời” tab — list (label, uses/max, expiry, status), create dialog (ticket type, max uses, expiry), one-time code/link, copy, QR, revoke. Put the tab in `web/src/features/events/routes.tsx`; use the existing feature `api.ts`/toast/dialog patterns.
- **Web public:** `/join/:code` route — preview; unauthenticated → register/login with safe returnTo; authenticated ATTENDEE → accept → ticket detail; other roles → “chỉ tài khoản khách tham dự”. Add `/register` link.
- **Mobile:** public `app/(auth)/join/[code].tsx` and deep link `qevent://join/<code>`; preview + register/login + accept; after success replace to ticket detail. Add a code-entry path in the attendee tickets empty state and login screen (link “Tham gia bằng mã mời”).
- **Organizer mobile:** invite tab in event detail; same create/list/revoke/copy/QR behavior.
- **Copy:** no raw code in analytics, logs, screenshots, or accessibility labels. Do not put the code in the page title.

### 6.7 Web attendee surface

- **Router/gate:** add attendee routes under `/my/*` with a separate `RequireAttendee` guard and `AttendeeShell` (tickets · live · account). Keep the existing console `RequireRole` staff-only. Change `LoginPage` landing for ATTENDEE to `/my/tickets`; registration lands there.
- **Tickets:** reuse `GET /api/tickets/my`; add `useMyTickets` and event-name lookup via the public event read. New `/my/tickets` and `/my/tickets/:id` pages. Allow the ticket owner on `GET /api/tickets/:id` (staff still see the full staff response); QR endpoint already permits the owner.
- **QR:** rotating token + countdown; no screen-capture API on web — show the security note and document the platform limitation.
- **Live:** new attendee live list from checked-in tickets + event sessions; Q&A read/create/vote, poll vote/results, quiz answer/leaderboard. Reuse existing engagement API hooks but hide host moderation controls behind role checks; no new backend endpoints.
- **Account:** profile/logout, link to registration/invite join.
- **Tests:** render/guard tests plus Playwright attendee specs.

### 6.8 Mobile organizer and host surfaces

- **Role support:** change `isSupportedMobileRole` and `RoleGate` to allow HOST; route ORGANIZER → `(organizer)`, HOST → `(host)`, STAFF → `(staff)`, ATTENDEE → `(attendee)`.
- **Organizer shell:** tabs `Tổng quan · Sự kiện · Đơn vé · Check-in · Tài khoản`.
  - Events: list, detail, create/edit, rooms, sessions, ticket types, hosts, staff, invites — reuse web APIs and mobile primitives; no second UI kit.
  - Orders/tickets: staff lists, filters, detail, QR reveal where permitted.
  - Check-in: feed + stats + links to scanner/sync (existing scanner stays).
  - Account: profile, logout, account creation for HOST/STAFF.
- **Host shell:** assigned events/sessions; Q&A moderation, poll create/close/results, quiz start/advance/reveal/finish/leaderboard; “Mở bản trình chiếu trên web” with a deep link/QR. No attempt to render the projected wall on a phone.
- **Sequence:** organizer events/team/invites first; organizer orders/tickets/check-in/dashboard second; host engagement/remote third. Each slice compiles and is shippable.
- **Constraint:** reuse `src/api`, `src/auth`, `src/components/ui`, and generated clients; no new UI kit or DB access from the client.

### 6.9 Contract and parity foundation

- Add a root `contracts` script that runs web `gen:api` and mobile `openapi:types`; CI fails on a dirty generated diff. This prevents web/mobile contract drift while parity grows.
- Add `docs/parity-matrix.md` with the §2 matrix, owner, status, and surface-specific exceptions. No runtime parity framework.
- Add role/access matrix tests at service level (organizer/host/staff/attendee × event access) and browser/mobile guards.
- Add an invite-specific security test set: hash-at-rest, entropy, expiry/revoke/maxUses, replay, cross-event, rate limit, no code in logs.

## 7. Implementation Sequence

Each step is independently shippable and leaves the tree coherent.

1. **Brand mark:** add `brand-mark.png`; replace the login glyph; regenerate web icons; screenshot both login surfaces.
2. **Registration UI:** web `/register` + mobile `(auth)/register`; auth context register methods; error/returnTo handling; tests. This unblocks invite join.
3. **Account creation:** organizer-only `POST /api/users`; web Team page; mobile later; tests. Keep existing `GET /api/users`.
4. **Event staff model + enforcement:** event migration, `EventStaff`, routes, viewer-scoped `listEvents`/`getEvent`, internal access endpoint, admission access client/cache, check-in/sync guards, backfill/seed, web Staff tab, tests. This is the highest-risk step; land it alone.
5. **Invite backend:** admission schema, invite service/routes, gateway mapping/rate limit, order/ticket refactor, OpenAPI regeneration, tests. No UI yet.
6. **Invite management/join UI:** web organizer invite tab, web `/join/:code` + register return, mobile join deep link/code entry, organizer invite tab in the mobile phase; E2E.
7. **Web attendee surface:** `/my/*` shell, owner ticket detail, attendee live Q&A/polls/quiz; role-gate and Playwright tests.
8. **Mobile organizer parity A:** shell, events CRUD, team/staff/host assignment, invite management, account creation.
9. **Mobile organizer parity B:** dashboard, orders, tickets, check-in feed/stats, settings.
10. **Mobile host parity:** HOST role/routing, engagement controls, presenter remote; keep the wall on web.
11. **Parity hardening:** contracts CI, parity matrix, full role/E2E matrix, a11y, docs, seed/backfill verification. Regenerate any goldens/fingerprints once here, not per step.

## 8. Test Strategy

### Backend

- `services/admission-service/test/auth.test.ts`: keep public registration always ATTENDEE; add UI-contract checks if request shape changes (it should not).
- `services/admission-service/test/users.test.ts`: organizer creates HOST/STAFF; STAFF/ATTENDEE get 403; organizer cannot create ORGANIZER; duplicate email 409; response has no hash.
- `services/admission-service/test/checkin.test.ts`: assigned STAFF accepted; unassigned STAFF 403; ORGANIZER bypass; event-service access outage → 503; sync batch rejects once before any row mutation; cache behavior; existing duplicate/conflict/QR tests unchanged.
- `services/admission-service/test/orders.test.ts` + new invite tests: invite preview; redeem issues one zero-price PAID ticket; QR works after; second redeem is idempotent; expired/revoked/maxUses/cross-event errors; concurrent maxUses (two redemptions, exactly one ticket); reservation failure releases and does not consume a use; no ticket before redeem.
- `services/event-service/test/events.test.ts`: staff/host filtering; `getEvent` guard; staff assignment CRUD organizer-only; host routes remain.
- Event/gateway tests: `/api/invites` proxy; rate limit; headers stripped; 503 vs 403.
- Contract tests: OpenAPI schema for invite/user/staff; generated clients compile.

### Web

- New `RegisterPage` tests: validation, 201 auto-login, 409 copy, safe returnTo only.
- New `InvitesTab` tests: organizer create/list/revoke; host/staff assigned access; attendee forbidden.
- New `/join/:code` tests: preview public; unauthenticated redirect; register then redeem; duplicate/expired/revoked; attendee lands on ticket.
- `RequireRole` tests: attendee cannot enter console; attendee can enter `/my/*`; staff cannot enter `/my/*`.
- Attendee ticket/QR/live tests: owner detail, countdown, Q&A/poll/quiz.
- Playwright: `register.spec.ts`, `join.spec.ts`, `invites.spec.ts`, `attendee.spec.ts`; update `hosts.spec.ts` for staff tab and existing `a11y.spec.ts` to cover new routes.

### Mobile

- Auth register tests: API 201, SecureStore, role redirect; duplicate/error.
- Join deep link tests: preview, unauthenticated register/login, accept, duplicate/expired/revoked.
- Role gate tests: ORGANIZER/HOST/STAFF/ATTENDEE destinations; staff event list only assigned.
- Organizer tests: event/team/invite create; orders/tickets/check-in screens.
- Host tests: engagement moderation, presenter remote link.
- Maestro: `attendee-register.yaml`, `attendee-join.yaml`, `organizer-team-invite.yaml`, `host-engagement.yaml`; keep existing attendee/staff flows.
- Field test: real device camera scan after invite ticket, airplane-mode queue, staff assignment revocation behavior.

### Verification commands (exist)

```bash
bun run test                     # gateway + 3 services
bun run typecheck
bun --cwd web typecheck
bun --cwd web lint
bun --cwd web test
bun --cwd web e2e
cd mobile && bun run typecheck && bun run lint && bun run test
cd mobile && bunx expo export --platform android
bun run seed && bun run demo:seed
bun run e2e                      # smoke script, needs running gateway
```

Regenerate clients after OpenAPI changes: `bun --cwd web gen:api` and `cd mobile && bun run openapi:types`.

## 9. Risk and Impact Analysis

- **HIGH-risk seams:** `listEvents`/`getEvent` (all event access), `checkIn`/`syncOffline` (gate correctness), `placeOrder`/`issueTickets` (money/ticket issuance), `RequireRole`/`RoleGate` (all routing). Graph callgraph risk is LOW because direct callers are few, but the process span is large; review each with `detect_changes` and source.
- **Staff scope migration:** existing STAFF currently see all events. Backfill assignments before enforcing; otherwise staff lose access at deploy. Seed/demo must assign; document organizer action.
- **Event access at the gate:** per-scan HTTP verification is unacceptable. Cache 60s and fail 503 on event-service outage; never convert outage into 403. Revocation can take up to 60s; document.
- **Invite race:** maxUses must be claimed in the ticket transaction. Precheck alone allows overuse. Reservation failure must release and not consume a use.
- **Order saga:** invite redemption must reuse idempotency, compensation, and `issueTickets`; a second writer risks orphan tickets/reservations.
- **Security:** invite codes are bearer secrets. 128+ bits, SHA-256 at rest, rate limit, expire/revoke, no logs/analytics/accessibility labels, no PII in public preview, `Referrer-Policy` on web join. Do not put codes in page titles.
- **Role/route regression:** web attendees currently rejected; adding a second shell must not loosen the console gate. Mobile HOST addition changes role-gate behavior; test all four roles.
- **Parity scope:** mobile organizer/host is multiple screens; do not ship half a console silently. Each phase gets a parity-matrix row and a release note.
- **Presenter:** wall remains web. Mobile remote is capability parity; confirm in §12.
- **Tenancy:** current system has one global ORGANIZER role and no Organization entity. Multi-organization isolation is out of scope; if required, it needs a tenant model before account/invite work.
- **Contract drift:** web and mobile generated clients come from different scripts; add the root contracts check before parity work expands.

## 10. Files Expected to Change

| File | Symbols | Reason |
|---|---|---|
| `mobile/assets/images/brand-mark.png` | — | New login mark |
| `mobile/app/(auth)/login.tsx` | `LoginScreen` | Replace QR glyph with brand mark |
| `web/public/icon-*.png`, `apple-touch-icon.png` | — | Regenerate brand assets |
| `web/src/features/auth/pages/RegisterPage.tsx` | — | New attendee registration |
| `web/src/features/auth/routes.tsx` | `publicRoutes` | `/register`, `/join` |
| `web/src/features/auth/auth-context.tsx` | `AuthProvider` | register method |
| `web/src/features/auth/pages/LoginPage.tsx` | `LoginPage` | attendee landing, register link |
| `mobile/app/(auth)/register.tsx` | — | Mobile registration |
| `mobile/app/(auth)/join/[code].tsx` | — | Mobile invite deep link |
| `mobile/src/auth/auth-context.tsx` | `AuthProvider` | register method |
| `mobile/src/auth/role-gate.tsx` | `RoleGate` | four-role routing |
| `mobile/src/api/types.ts` | `isSupportedMobileRole` | HOST support |
| `mobile/app/index.tsx` | `Index` | role landing |
| `services/admission-service/src/modules/user.routes.ts` | `userRoutes` | organizer account creation |
| `services/admission-service/src/modules/invite.routes.ts` | — | New invite API |
| `services/admission-service/src/services/invite.service.ts` | — | Invite validation/redeem |
| `services/admission-service/src/services/order.service.ts` | `placeOrder`, `continueOrder`, `issueTickets` | invite source, zero price, redemption transaction |
| `services/admission-service/src/services/checkin.service.ts` | `checkIn`, `syncOffline` | event-staff access enforcement |
| `services/admission-service/src/services/event-client.ts` | `HttpEventClient` | event/ticket-type/access calls |
| `services/admission-service/prisma/schema.prisma` | `User`, `Order`, new invite tables | schema/migration |
| `services/admission-service/src/app.ts` | `createApp` | mount invite routes |
| `services/admission-service/src/openapi.ts` | invite/user/staff schemas | contract |
| `services/event-service/src/modules/event.routes.ts` | `eventRoutes` | staff routes, viewer scope |
| `services/event-service/src/services/event.service.ts` | `listEvents`, `getEvent`, `assignEventHost` pattern | staff filter/guard |
| `services/event-service/src/modules/internal.routes.ts` | `internalRoutes` | event access endpoint |
| `services/event-service/prisma/schema.prisma` | `Event` | `EventStaff` relation |
| `services/event-service/src/openapi.ts` | staff/access schemas | contract |
| `gateway/src/index.ts` | `createGatewayApp` | `/api/invites` route + rate limit |
| `web/src/app/router.tsx` | `router` | attendee/public trees |
| `web/src/app/RequireRole.tsx` | `RequireRole` | attendee guard split |
| `web/src/features/events/pages/HostsTab.tsx` | `HostsTab` | staff/team tab pattern |
| `web/src/features/events/api.ts` | event hooks | staff/invite hooks |
| `web/src/features/events/routes.tsx` | `routes` | team/invites tabs |
| `web/src/features/tickets/api.ts` | `useTickets`, `useTicket`, `useQrToken` | attendee/my + owner detail |
| `web/src/features/tickets/pages/TicketDetailPage.tsx` | `TicketDetailPage` | owner access/QR |
| `web/src/features/tickets/routes.tsx` | `routes` | attendee route exposure |
| `web/src/features/attendee/**` | — | New attendee shell/pages |
| `web/src/lib/routes.ts` | `routes` | `/my/*`, `/join`, `/register`, team/staff |
| `web/src/lib/api/generated.ts` | — | regenerated contract |
| `mobile/app/(organizer)/**` | — | Organizer shell/pages |
| `mobile/app/(host)/**` | — | Host shell/pages |
| `mobile/src/features/organizer/**` | — | Organizer data/UI |
| `mobile/src/features/host/**` | — | Host engagement data/UI |
| `mobile/src/features/scanner/**` | `performScan` | assigned-event scope/error copy |
| `mobile/src/features/sync/**` | queue/sync | assigned event, invitation queue |
| `mobile/src/api/generated/*.ts` | — | regenerated contract |
| `services/admission-service/test/{auth,users,checkin,orders,invite}.test.ts` | test groups | backend coverage |
| `services/event-service/test/events.test.ts` | test groups | assignment/scope |
| `web/src/features/**/__tests__/**` | test groups | UI/role coverage |
| `web/e2e/{register,join,invites,attendee,hosts}.spec.ts` | specs | browser flows |
| `mobile/e2e/*.yaml` | flows | register/join/team/host |
| `docs/parity-matrix.md` | — | parity ledger |

## 11. Reusable Implementation Context

```yaml
implementation_context:
  task_summary: 'Add attendee registration, organizer-created host/staff accounts with event assignments, invite/join ticket issuance before QR, login brand mark, then web/mobile capability parity.'

  acceptance_criteria:
    - 'Attendee can register on web and mobile; public registration always yields ATTENDEE.'
    - 'Organizer can create HOST/STAFF accounts and assign/remove HOST/STAFF per event; staff list and check-in are event-scoped.'
    - 'Organizer or assigned HOST/STAFF can create expiring/revocable invite links/codes; attendee previews, authenticates, accepts, and receives exactly one free ticket.'
    - 'An attendee without a ticket cannot obtain a QR; after invite acceptance the normal 30-second QR works at the gate.'
    - 'Login screen and web/mobile launcher/login marks use the ticket+QR brand mark, not the generic QR glyph.'
    - 'Web attendee has tickets/QR/live Q&A/polls/quiz; mobile organizer/host have all console operations except the web-only projected wall; presenter remote exists on mobile.'
    - 'All service, web and mobile test suites plus E2E pass; generated contracts are in sync.'

  evidence_provenance:
    {
      "schema_version": 2,
      "head_commit": "59285ca0af952eee17d8e8f7c5cbaf63d951d34c",
      "generated_plan_path": "docs/plans/2026-11-30-gitnexus-plan-web-mobile-parity-accounts-invites.md",
      "global_dirty_digest": {
        "algorithm": "sha256",
        "canonicalization": "gitnexus-evidence-provenance-v2 NUL-framed UTF-8 records",
        "value": "d0b5b9b8c577ee4b7387bd086c8b97652a81b7ba60de11e0938d52cc6ec22342"
      },
      "cited_path_manifest": [
        {
          "path": "ARCHITECTURE.md",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:a2947b2dd06f1a22aad1af26a7a7e66b859dfb54d88130a9fcaebf3edce3c367",
          "index_digest": "sha256:a2947b2dd06f1a22aad1af26a7a7e66b859dfb54d88130a9fcaebf3edce3c367",
          "worktree_digest": "sha256:a2947b2dd06f1a22aad1af26a7a7e66b859dfb54d88130a9fcaebf3edce3c367",
          "untracked_digest": "absent"
        },
        {
          "path": "DESIGN.md",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:06102044ea38bee626090f5e2055829755ad313977e0e8273efa63eed184a1cc",
          "index_digest": "sha256:06102044ea38bee626090f5e2055829755ad313977e0e8273efa63eed184a1cc",
          "worktree_digest": "sha256:06102044ea38bee626090f5e2055829755ad313977e0e8273efa63eed184a1cc",
          "untracked_digest": "absent"
        },
        {
          "path": "PRODUCT.md",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:62cac6d42114a7a06299a808b33687e9ab694926ef72e0e28b323291f175e2ea",
          "index_digest": "sha256:62cac6d42114a7a06299a808b33687e9ab694926ef72e0e28b323291f175e2ea",
          "worktree_digest": "sha256:e9af6d8ac72cadaaa3396b91b5962097bc15528a724fa567cd36b673007fa0af",
          "untracked_digest": "absent"
        },
        {
          "path": "docs/MOBILE_APP_TEAM_SPLIT_3.md",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "unstaged",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:90d83c3fd0c7db5ef47f200070c6040209445d0196074323940a63b8a7b2bdc2",
          "index_digest": "sha256:90d83c3fd0c7db5ef47f200070c6040209445d0196074323940a63b8a7b2bdc2",
          "worktree_digest": "sha256:69910f85533146c2ac7a27607ee1af0bf2836b5654c44c06f2da845f10920933",
          "untracked_digest": "absent"
        },
        {
          "path": "gateway/src/index.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:ef632ef39a727c377e0f8aa48f70797e406fdd1af82e3c2bd0fe93c249ab1be9",
          "index_digest": "sha256:ef632ef39a727c377e0f8aa48f70797e406fdd1af82e3c2bd0fe93c249ab1be9",
          "worktree_digest": "sha256:ef632ef39a727c377e0f8aa48f70797e406fdd1af82e3c2bd0fe93c249ab1be9",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/app/(attendee)",
          "object_kind": {
            "head": "directory",
            "index": "absent",
            "worktree": "directory",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:1f59780f372684391b60ec621f77f90cea1b6cefb15d95866ecf751583ea5fc0",
          "index_digest": "absent",
          "worktree_digest": "sha256:7d9a9680284152ff579c811240e790545861b94e090b36d500dc43054bf10e2b",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/app/(attendee)/tickets/[ticketId].tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "unstaged",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:bf18e22362797a9c576285d3ab514336d991d69d9535401741fae01c10da81a0",
          "index_digest": "sha256:bf18e22362797a9c576285d3ab514336d991d69d9535401741fae01c10da81a0",
          "worktree_digest": "sha256:6d35ccc521d1282ec0c4f44a99f71a640e0ec63062f6941de1eeb71f03adb713",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/app/(auth)/login.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "unstaged",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:b7a97e63f8117254b46ed7425e4fb2b7ac6c1a4eb7fd2a2e9881cf55ed05e498",
          "index_digest": "sha256:b7a97e63f8117254b46ed7425e4fb2b7ac6c1a4eb7fd2a2e9881cf55ed05e498",
          "worktree_digest": "sha256:2585f273ec359dac06a96aa3e1dd6ee5126c8d8872396fed3987b3ee3b105985",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/app/(staff)",
          "object_kind": {
            "head": "directory",
            "index": "absent",
            "worktree": "directory",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:6215ca4b9d6532560573329f5ffb2d426c7c783f24817472760c6928c36d376e",
          "index_digest": "absent",
          "worktree_digest": "sha256:da5e3462c6ff2d39544579971bd5c8b1257cb02b0e10875545e7f828537e6d61",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/app/index.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "unstaged",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:ca7e55b673806663e14aa41d13d40ca345040dcf5ec1f8b3fe40b4171f72ee7c",
          "index_digest": "sha256:ca7e55b673806663e14aa41d13d40ca345040dcf5ec1f8b3fe40b4171f72ee7c",
          "worktree_digest": "sha256:066f840413c134c105bcc449dab7d9e1b45a2c3fb680d0bc98f4ddce90a9b8ab",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/assets/images/icon.png",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "unstaged",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:75a46d7b6e51d34e8065b74498d6cd03ae9d1abfcad22383b5633cc171ce252f",
          "index_digest": "sha256:75a46d7b6e51d34e8065b74498d6cd03ae9d1abfcad22383b5633cc171ce252f",
          "worktree_digest": "sha256:11bccc7c2df9c5ed5a9d145b6198b6df114d732731a59ab5eccb9acd8106485d",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/package.json",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "unstaged",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:598121a8ddbf9679265a51aa60d5f5b2026a9faeb718bf02aee601299ca619b9",
          "index_digest": "sha256:598121a8ddbf9679265a51aa60d5f5b2026a9faeb718bf02aee601299ca619b9",
          "worktree_digest": "sha256:411c7cb183b2bd148b73ee29926449cf0e1ce3a02789664ad1fb73ecb7d3e8e7",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/src/api/generated/admission.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:e03b7debf21fc27d4bd1bc15da7f38774ed77753942988750ac9d04943bf9a49",
          "index_digest": "sha256:e03b7debf21fc27d4bd1bc15da7f38774ed77753942988750ac9d04943bf9a49",
          "worktree_digest": "sha256:e03b7debf21fc27d4bd1bc15da7f38774ed77753942988750ac9d04943bf9a49",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/src/api/generated/event.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:c4d816b0d6f636ca3e85b874f373ae5cdeb3522cf2f9655e6fb0c8825f60ddca",
          "index_digest": "sha256:c4d816b0d6f636ca3e85b874f373ae5cdeb3522cf2f9655e6fb0c8825f60ddca",
          "worktree_digest": "sha256:c4d816b0d6f636ca3e85b874f373ae5cdeb3522cf2f9655e6fb0c8825f60ddca",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/src/api/types.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:79f91521b5e6bbc0456f0a7019d5b73c5c857e42b0a9e3ca46db0b4ec6f44f9e",
          "index_digest": "sha256:79f91521b5e6bbc0456f0a7019d5b73c5c857e42b0a9e3ca46db0b4ec6f44f9e",
          "worktree_digest": "sha256:79f91521b5e6bbc0456f0a7019d5b73c5c857e42b0a9e3ca46db0b4ec6f44f9e",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/src/auth/auth-context.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "unstaged",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:fc26a79ab92bfb5bde2fb24dc66d813df81c506fa9f286f570a274f6504bf854",
          "index_digest": "sha256:fc26a79ab92bfb5bde2fb24dc66d813df81c506fa9f286f570a274f6504bf854",
          "worktree_digest": "sha256:f5ebd2f25e5e1a8407b6d179a76f8502e29738f4940211cdcaac82fbb2e1bbc5",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/src/auth/role-gate.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "unstaged",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:b5180a52d121937576003d59a4704eecb8960b2e6a8409f6404a3d650ef02e8a",
          "index_digest": "sha256:b5180a52d121937576003d59a4704eecb8960b2e6a8409f6404a3d650ef02e8a",
          "worktree_digest": "sha256:ba17bbf5cf9dd74415cd2e6ada8387ac16b35a2109538684b9186baf8600c81d",
          "untracked_digest": "absent"
        },
        {
          "path": "mobile/src/features/tickets/data.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "unstaged",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:e53f3ac72b9a89bf1186282d1700ecd2414169623217d70477cbe61b8186772b",
          "index_digest": "sha256:e53f3ac72b9a89bf1186282d1700ecd2414169623217d70477cbe61b8186772b",
          "worktree_digest": "sha256:5d1eb53f763a3f3fa4add9e62e0b51cae2b5f43bb2e386a4b1b8b93cfa8ce250",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/prisma/schema.prisma",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:d9306869bcec4322a62d38419db9559678f7313247f7b4cf33c02c7d3a6fc9c9",
          "index_digest": "sha256:d9306869bcec4322a62d38419db9559678f7313247f7b4cf33c02c7d3a6fc9c9",
          "worktree_digest": "sha256:d9306869bcec4322a62d38419db9559678f7313247f7b4cf33c02c7d3a6fc9c9",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/src/app.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:e2a3a8394d4bee77a2dbe7f583dd7194427332afd3ef20ca73cebfc02318c23e",
          "index_digest": "sha256:e2a3a8394d4bee77a2dbe7f583dd7194427332afd3ef20ca73cebfc02318c23e",
          "worktree_digest": "sha256:e2a3a8394d4bee77a2dbe7f583dd7194427332afd3ef20ca73cebfc02318c23e",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/src/deps.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:787d3e0834c927050ae76ef717376320ecb52184f569936a5637b6df179ae84d",
          "index_digest": "sha256:787d3e0834c927050ae76ef717376320ecb52184f569936a5637b6df179ae84d",
          "worktree_digest": "sha256:06e15d9134862612009f3983e4046940e1707855eddcf71c3fe4352d27839fe2",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/src/lib/auth.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:27c8ff60a687a43a7c584f2aa8ac9a6103723551ff91e6efedd0d4df3abfc629",
          "index_digest": "sha256:27c8ff60a687a43a7c584f2aa8ac9a6103723551ff91e6efedd0d4df3abfc629",
          "worktree_digest": "sha256:2d0b0d999fcc1ac034e0bf823ec4363c9b85dab0b1a32a33b4d95be4fb3a8f9a",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/src/modules/auth.routes.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:47e6c5ba6531fb836d2b1687c9db978372a0d52e324585b0a5402505976a49c7",
          "index_digest": "sha256:47e6c5ba6531fb836d2b1687c9db978372a0d52e324585b0a5402505976a49c7",
          "worktree_digest": "sha256:b7925fea7fcc14ed68f0330a2d3b8cb689048e7e2d9d64e534e7b6029d013dfd",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/src/modules/ticket.routes.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:34e02acced9499e769f864425b9e373bcf99961bfc07079c6f11936a8c0c37ff",
          "index_digest": "sha256:34e02acced9499e769f864425b9e373bcf99961bfc07079c6f11936a8c0c37ff",
          "worktree_digest": "sha256:34e02acced9499e769f864425b9e373bcf99961bfc07079c6f11936a8c0c37ff",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/src/modules/user.routes.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:282d95654bf3d93f8fe11b696f5e5fd05fb7330b3db82eb92326b85e956ab347",
          "index_digest": "sha256:282d95654bf3d93f8fe11b696f5e5fd05fb7330b3db82eb92326b85e956ab347",
          "worktree_digest": "sha256:282d95654bf3d93f8fe11b696f5e5fd05fb7330b3db82eb92326b85e956ab347",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/src/openapi.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:224560ea26fa3ed300138ccae26691d9a1a293670a2bc614054484bf704c2a6a",
          "index_digest": "sha256:224560ea26fa3ed300138ccae26691d9a1a293670a2bc614054484bf704c2a6a",
          "worktree_digest": "sha256:224560ea26fa3ed300138ccae26691d9a1a293670a2bc614054484bf704c2a6a",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/src/services/checkin.service.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:eaeeef29fb4a088ba517bbabe9efc5ad45dee0e98d3bcfa8b0cfa00f2c8f8c72",
          "index_digest": "sha256:eaeeef29fb4a088ba517bbabe9efc5ad45dee0e98d3bcfa8b0cfa00f2c8f8c72",
          "worktree_digest": "sha256:21e4b916b45d758da446e43efe19abb13d2636ada2af9a3d38c4fbda22f5362d",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/src/services/event-client.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:0b24836f3263e5fee6db2ef049c17422e05ff846a08fc36af7bcba1d7be43779",
          "index_digest": "sha256:0b24836f3263e5fee6db2ef049c17422e05ff846a08fc36af7bcba1d7be43779",
          "worktree_digest": "sha256:2f4a2b56537596c7ad9687f80c0cba498de4d9d2f4abc6541635206a6340c11a",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/src/services/order.service.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:3d6f6cf3c5e6d8659b4a1aea53b05732555f0463c00b0769f3c809d6d13a2de7",
          "index_digest": "sha256:3d6f6cf3c5e6d8659b4a1aea53b05732555f0463c00b0769f3c809d6d13a2de7",
          "worktree_digest": "sha256:d9433ad83cf64a482e68b5617a9a9965ea8be7fad2be3801b30e9276902ae274",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/test/auth.test.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:1d57e6d045d30b6b0423f57aab0482d0b5cc43357a29fce2877c9727ae135d03",
          "index_digest": "sha256:1d57e6d045d30b6b0423f57aab0482d0b5cc43357a29fce2877c9727ae135d03",
          "worktree_digest": "sha256:cda71313e6fb919ec536870282b21ddb300a5771df66c77c218eb3e811260362",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/test/checkin.test.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:97ffaf4c6cbcb320d5c5fcd2a43d1f00fa0bd97d3e29ae3c216e6f1b2cd42cb7",
          "index_digest": "sha256:97ffaf4c6cbcb320d5c5fcd2a43d1f00fa0bd97d3e29ae3c216e6f1b2cd42cb7",
          "worktree_digest": "sha256:adadf61caccb04f824d7a9c971df01ba9e60716e6d359eefa812bf4d31918352",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/test/orders.test.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:680bfd5093b85591d7d5a5e7eae3a2a1ec07932a5f6d4c80a71aa84715eef42d",
          "index_digest": "sha256:680bfd5093b85591d7d5a5e7eae3a2a1ec07932a5f6d4c80a71aa84715eef42d",
          "worktree_digest": "sha256:d9a89942122221f180069297cc03e61b5146913fc977f37e478d9601bfe38114",
          "untracked_digest": "absent"
        },
        {
          "path": "services/admission-service/test/users.test.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:74a52ddb278f20935512687b62ea04a007fea71eef7ffc770a5b89b7a8d759e9",
          "index_digest": "sha256:74a52ddb278f20935512687b62ea04a007fea71eef7ffc770a5b89b7a8d759e9",
          "worktree_digest": "sha256:74a52ddb278f20935512687b62ea04a007fea71eef7ffc770a5b89b7a8d759e9",
          "untracked_digest": "absent"
        },
        {
          "path": "services/event-service/prisma/schema.prisma",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:2e87971dcdaedbf1dee4f774c9a28874c776531448985e88284d5f5a646be5e6",
          "index_digest": "sha256:2e87971dcdaedbf1dee4f774c9a28874c776531448985e88284d5f5a646be5e6",
          "worktree_digest": "sha256:2e87971dcdaedbf1dee4f774c9a28874c776531448985e88284d5f5a646be5e6",
          "untracked_digest": "absent"
        },
        {
          "path": "services/event-service/src/deps.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:f4c376fa1f820637112e6d00200fc8f94c1a5416f0369510b7ac22e28d6d4940",
          "index_digest": "sha256:f4c376fa1f820637112e6d00200fc8f94c1a5416f0369510b7ac22e28d6d4940",
          "worktree_digest": "sha256:9135273ed1f5486ac03e8685d35ea5679f31ce088d061091bc4449a2f140c159",
          "untracked_digest": "absent"
        },
        {
          "path": "services/event-service/src/modules/event.routes.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:423c47ebd4e85bdf4151b150ccb49c84ba799c0d0344cac517ddaf4eba4204de",
          "index_digest": "sha256:423c47ebd4e85bdf4151b150ccb49c84ba799c0d0344cac517ddaf4eba4204de",
          "worktree_digest": "sha256:423c47ebd4e85bdf4151b150ccb49c84ba799c0d0344cac517ddaf4eba4204de",
          "untracked_digest": "absent"
        },
        {
          "path": "services/event-service/src/modules/internal.routes.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:85a9b2767f6a7181eb14037bbaa9c7e44599b5b409603fe30e13c13f9ac142e5",
          "index_digest": "sha256:85a9b2767f6a7181eb14037bbaa9c7e44599b5b409603fe30e13c13f9ac142e5",
          "worktree_digest": "sha256:85a9b2767f6a7181eb14037bbaa9c7e44599b5b409603fe30e13c13f9ac142e5",
          "untracked_digest": "absent"
        },
        {
          "path": "services/event-service/src/openapi.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:d4da3ca06563bc8b862e85162f9e2a96e312dddd4c71bcb7b72bc3330a18e637",
          "index_digest": "sha256:d4da3ca06563bc8b862e85162f9e2a96e312dddd4c71bcb7b72bc3330a18e637",
          "worktree_digest": "sha256:d4da3ca06563bc8b862e85162f9e2a96e312dddd4c71bcb7b72bc3330a18e637",
          "untracked_digest": "absent"
        },
        {
          "path": "services/event-service/src/services/event.service.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:29eac4bc8097a5010e9c83c4af687f9eca4fbfd640d09d6d45b92dde9ec78992",
          "index_digest": "sha256:29eac4bc8097a5010e9c83c4af687f9eca4fbfd640d09d6d45b92dde9ec78992",
          "worktree_digest": "sha256:29eac4bc8097a5010e9c83c4af687f9eca4fbfd640d09d6d45b92dde9ec78992",
          "untracked_digest": "absent"
        },
        {
          "path": "services/event-service/test/events.test.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:44b0738d8e2eb852241372a5731dff7bfcbc693375656357c9940abdae249a7f",
          "index_digest": "sha256:44b0738d8e2eb852241372a5731dff7bfcbc693375656357c9940abdae249a7f",
          "worktree_digest": "sha256:44b0738d8e2eb852241372a5731dff7bfcbc693375656357c9940abdae249a7f",
          "untracked_digest": "absent"
        },
        {
          "path": "services/event-service/test/reservations.test.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:16cbe5153826892ca21970b7f27233c66bda5c6e3226e838ce55282956cbd684",
          "index_digest": "sha256:16cbe5153826892ca21970b7f27233c66bda5c6e3226e838ce55282956cbd684",
          "worktree_digest": "sha256:22a7b10ab8c76590d8b33287155dde89d0b63059211299bebf27bb4b77b62736",
          "untracked_digest": "absent"
        },
        {
          "path": "web/e2e/hosts.spec.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:36b2d2661aa3dde07e3ef9e219131e065a6b52a907464f174c916f54f7c6c29f",
          "index_digest": "sha256:36b2d2661aa3dde07e3ef9e219131e065a6b52a907464f174c916f54f7c6c29f",
          "worktree_digest": "sha256:36b2d2661aa3dde07e3ef9e219131e065a6b52a907464f174c916f54f7c6c29f",
          "untracked_digest": "absent"
        },
        {
          "path": "web/package.json",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:16c68242a2970f7f074e4284bcf7e29d1258f1666b33d8e804b740299c10904f",
          "index_digest": "sha256:16c68242a2970f7f074e4284bcf7e29d1258f1666b33d8e804b740299c10904f",
          "worktree_digest": "sha256:16c68242a2970f7f074e4284bcf7e29d1258f1666b33d8e804b740299c10904f",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/app/RequireRole.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:7aaae2ddb3302a6a0927c714fc569755c54453234b47204d0f6656829b512ae8",
          "index_digest": "sha256:7aaae2ddb3302a6a0927c714fc569755c54453234b47204d0f6656829b512ae8",
          "worktree_digest": "sha256:7aaae2ddb3302a6a0927c714fc569755c54453234b47204d0f6656829b512ae8",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/app/__tests__/require-role.test.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:1d4b42e1cb0402569b3fedf5512e9777107d01fc7e857af72841761806ca1f95",
          "index_digest": "sha256:1d4b42e1cb0402569b3fedf5512e9777107d01fc7e857af72841761806ca1f95",
          "worktree_digest": "sha256:1d4b42e1cb0402569b3fedf5512e9777107d01fc7e857af72841761806ca1f95",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/app/router.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:0eb48119b0fa20552d6bc7c801554dbf27a2fd76355a85ac02b3cbab0d9bd9ff",
          "index_digest": "sha256:0eb48119b0fa20552d6bc7c801554dbf27a2fd76355a85ac02b3cbab0d9bd9ff",
          "worktree_digest": "sha256:0eb48119b0fa20552d6bc7c801554dbf27a2fd76355a85ac02b3cbab0d9bd9ff",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/features/auth/pages/LoginPage.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:2201c4a4a9c5b2197fd08f8da7e6158688426f5157524f430772eba0df1c9d3c",
          "index_digest": "sha256:2201c4a4a9c5b2197fd08f8da7e6158688426f5157524f430772eba0df1c9d3c",
          "worktree_digest": "sha256:2201c4a4a9c5b2197fd08f8da7e6158688426f5157524f430772eba0df1c9d3c",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/features/auth/routes.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:79be9c05a9138f31967c782c52b44ad47f84342a66622bc1a67ff969a3fbdfed",
          "index_digest": "sha256:79be9c05a9138f31967c782c52b44ad47f84342a66622bc1a67ff969a3fbdfed",
          "worktree_digest": "sha256:79be9c05a9138f31967c782c52b44ad47f84342a66622bc1a67ff969a3fbdfed",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/features/checkin/routes.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:82dc82e2009b282c785b2815d665ee7e1fa015af66457b05ecc73286cb6fdb8a",
          "index_digest": "sha256:82dc82e2009b282c785b2815d665ee7e1fa015af66457b05ecc73286cb6fdb8a",
          "worktree_digest": "sha256:82dc82e2009b282c785b2815d665ee7e1fa015af66457b05ecc73286cb6fdb8a",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/features/engagement/routes.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:5d4713f6d2e4f79bd07d020a833da240a8b803db4dcd16f0c0694da85e296f0e",
          "index_digest": "sha256:5d4713f6d2e4f79bd07d020a833da240a8b803db4dcd16f0c0694da85e296f0e",
          "worktree_digest": "sha256:5d4713f6d2e4f79bd07d020a833da240a8b803db4dcd16f0c0694da85e296f0e",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/features/events/__tests__/events.test.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:e9c707c8f397c5f0eeb4f7a6c031116d212d3540ab6edb42cb84957e34e155af",
          "index_digest": "sha256:e9c707c8f397c5f0eeb4f7a6c031116d212d3540ab6edb42cb84957e34e155af",
          "worktree_digest": "sha256:e9c707c8f397c5f0eeb4f7a6c031116d212d3540ab6edb42cb84957e34e155af",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/features/events/api.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:a90fe0363b6063df8f39673e90a72b15dfeb2f1dfd0448499d0f4ea48265be65",
          "index_digest": "sha256:a90fe0363b6063df8f39673e90a72b15dfeb2f1dfd0448499d0f4ea48265be65",
          "worktree_digest": "sha256:a90fe0363b6063df8f39673e90a72b15dfeb2f1dfd0448499d0f4ea48265be65",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/features/events/pages/HostsTab.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:3c68da0ebd3a9564bce36929b052c88b0734252b785bbaf495e6e18aca34310c",
          "index_digest": "sha256:3c68da0ebd3a9564bce36929b052c88b0734252b785bbaf495e6e18aca34310c",
          "worktree_digest": "sha256:3c68da0ebd3a9564bce36929b052c88b0734252b785bbaf495e6e18aca34310c",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/features/events/routes.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:3d08c29a4a28cb3da5c91c363b9de417f1ea1205974a8da2892ed1af9e46ae9a",
          "index_digest": "sha256:3d08c29a4a28cb3da5c91c363b9de417f1ea1205974a8da2892ed1af9e46ae9a",
          "worktree_digest": "sha256:3d08c29a4a28cb3da5c91c363b9de417f1ea1205974a8da2892ed1af9e46ae9a",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/features/tickets/api.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:e6e18a5bee6fdf5d89ef026c6d379035956fd38e8e871ccdf8268f23e3468125",
          "index_digest": "sha256:e6e18a5bee6fdf5d89ef026c6d379035956fd38e8e871ccdf8268f23e3468125",
          "worktree_digest": "sha256:e6e18a5bee6fdf5d89ef026c6d379035956fd38e8e871ccdf8268f23e3468125",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/features/tickets/pages/TicketDetailPage.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:c6209ac7726bb1e4828c56620584d4d92ff9ab7211c76faefcb77dbc30d047a6",
          "index_digest": "sha256:c6209ac7726bb1e4828c56620584d4d92ff9ab7211c76faefcb77dbc30d047a6",
          "worktree_digest": "sha256:c6209ac7726bb1e4828c56620584d4d92ff9ab7211c76faefcb77dbc30d047a6",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/features/tickets/routes.tsx",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:c8033ec9782df9d2deba5fb98ca1ec59b7e51b816e1bbf6380b48d6651af5207",
          "index_digest": "sha256:c8033ec9782df9d2deba5fb98ca1ec59b7e51b816e1bbf6380b48d6651af5207",
          "worktree_digest": "sha256:c8033ec9782df9d2deba5fb98ca1ec59b7e51b816e1bbf6380b48d6651af5207",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/lib/api/generated.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:703cac45d083b4bb1c79f2f9973a80ae7eb0e8f70f8852242d533424f6a70a68",
          "index_digest": "sha256:703cac45d083b4bb1c79f2f9973a80ae7eb0e8f70f8852242d533424f6a70a68",
          "worktree_digest": "sha256:703cac45d083b4bb1c79f2f9973a80ae7eb0e8f70f8852242d533424f6a70a68",
          "untracked_digest": "absent"
        },
        {
          "path": "web/src/lib/routes.ts",
          "object_kind": {
            "head": "regular",
            "index": "regular",
            "worktree": "regular",
            "untracked": "absent"
          },
          "state": "clean",
          "rename_from": null,
          "rename_to": null,
          "head_digest": "sha256:9dae0fa55a58d29180d3da7b16e30247bf72079ccf2982f70d14c25faf0d9c2b",
          "index_digest": "sha256:9dae0fa55a58d29180d3da7b16e30247bf72079ccf2982f70d14c25faf0d9c2b",
          "worktree_digest": "sha256:9dae0fa55a58d29180d3da7b16e30247bf72079ccf2982f70d14c25faf0d9c2b",
          "untracked_digest": "absent"
        }
      ]
    }

  primary_symbols:
    - symbol: 'checkIn'
      file: 'services/admission-service/src/services/checkin.service.ts'
      lines: '27-145'
      role: 'Online gate authorization and ticket state mutation'
    - symbol: 'placeOrder'
      file: 'services/admission-service/src/services/order.service.ts'
      lines: '99-169'
      role: 'Only order/idempotency entry; invite redemption must reuse it'
    - symbol: 'listEvents'
      file: 'services/event-service/src/services/event.service.ts'
      lines: '110-117'
      role: 'Event visibility seam for organizer/host/staff scope'
    - symbol: 'assignEventHost'
      file: 'services/event-service/src/services/event.service.ts'
      lines: '409-422'
      role: 'Assignment pattern to mirror for EventStaff'
    - symbol: 'RequireRole'
      file: 'web/src/app/RequireRole.tsx'
      lines: '60-90'
      role: 'Web role gate that currently rejects attendees'
    - symbol: 'LoginScreen'
      file: 'mobile/app/(auth)/login.tsx'
      lines: '60-66'
      role: 'In-app login brand mark replacement'

  related_symbols:
    - symbol: 'continueOrder'
      relationship: 'CALLS'
      relevance: 'Invite order must reuse saga/compensation branches'
    - symbol: 'issueTickets'
      relationship: 'CALLS'
      relevance: 'Ticket writer; invite use count must commit in this transaction'
    - symbol: 'syncOffline'
      relationship: 'CALLS'
      relevance: 'Batch path needing one event-staff access check before loop'
    - symbol: 'getEvent'
      relationship: 'CALLS'
      relevance: 'Host guard seam; add staff guard'
    - symbol: 'HttpEventClient'
      relationship: 'CALLS'
      relevance: 'Add event/ticket-type/access methods'
    - symbol: 'LoginPage'
      relationship: 'UI'
      relevance: 'Web attendee rejection/landing change'
    - symbol: 'HostsTab'
      relationship: 'UI'
      relevance: 'Assignment tab pattern for StaffTab/InvitesTab'
    - symbol: 'RoleGate'
      relationship: 'UI'
      relevance: 'Four-role mobile routing'
    - symbol: 'isSupportedMobileRole'
      relationship: 'CALLS'
      relevance: 'HOST mobile support'
    - symbol: 'TicketDetailPage'
      relationship: 'UI'
      relevance: 'Owner-safe web QR detail'

  execution_path:
    - 'Attendee opens invite link/code -> public preview'
    - 'Unauthenticated: register/login with safe returnTo -> redeem'
    - 'Redeem: validate invite -> create INVITE order -> event reservation -> issue zero-price ticket + redemption in one transaction'
    - 'Attendee ticket list/detail -> GET /tickets/:id/qr-token -> 30s QR -> staff scanner'
    - 'Staff scan: JWT role -> event-staff access (cached/503-safe) -> QR/TOTP -> conditional check-in -> log'
    - 'Offline: queue -> sync -> one access check per batch -> same per-scan ticket rules'

  pdg_constraints:
    - description: 'placeOrder idempotency guard and existing-log check control whether any write/reservation happens; invite redemption must enter through the same path.'
      affected_statements:
        - 'services/admission-service/src/services/order.service.ts:106'
        - 'services/admission-service/src/services/order.service.ts:118'
        - 'services/admission-service/src/services/order.service.ts:123'
      implementation_consequence: 'Do not add a second order/ticket writer; extend the existing source/idempotency context.'
    - description: 'continueOrder branches reservation 2xx, 5xx and ticket-issue failure into issue/compensate; invite maxUses must fail before tickets and ride the compensation path.'
      affected_statements:
        - 'services/admission-service/src/services/order.service.ts:263'
        - 'services/admission-service/src/services/order.service.ts:269'
        - 'services/admission-service/src/services/order.service.ts:298'
      implementation_consequence: 'Claim invite usage in issueTickets transaction; throw typed failure and release reservation.'
    - description: 'checkIn/syncOffline authorize before ticket mutation; staff assignment must be checked before the first mutation and only once per batch.'
      affected_statements:
        - 'services/admission-service/src/services/checkin.service.ts:33'
        - 'services/admission-service/src/services/checkin.service.ts:150'
        - 'services/admission-service/src/services/checkin.service.ts:195'
      implementation_consequence: 'Add cached event access before QR work; return 503 on access-service failure.'
    - description: 'listEvents/getEvent scope events at the query/guard seam; UI filtering is not authorization.'
      affected_statements:
        - 'services/event-service/src/services/event.service.ts:110'
        - 'services/event-service/src/services/event.service.ts:126'
      implementation_consequence: 'Add staff viewer scope and guards in service, not web/mobile only.'

  architectural_patterns:
    - pattern: 'Cross-service service-token internal calls'
      example_location: 'services/admission-service/src/services/event-client.ts'
      usage_guidance: 'Add event/ticket-type/access calls with resilientFetch; never query another DB.'
    - pattern: 'Order saga with idempotency + reservation + compensation'
      example_location: 'services/admission-service/src/services/order.service.ts'
      usage_guidance: 'Reuse for INVITE; no second ticket creation path.'
    - pattern: 'Organizer-only event assignment'
      example_location: 'services/event-service/src/modules/event.routes.ts:201-243'
      usage_guidance: 'Mirror host routes for staff; keep organizer guard.'
    - pattern: 'Feature-module web routes/nav'
      example_location: 'web/src/features/events/routes.tsx'
      usage_guidance: 'Add attendee/team/invite pages inside feature modules; keep AppShell closed.'
    - pattern: 'Expo Router role groups'
      example_location: 'mobile/app/(staff)/_layout.tsx'
      usage_guidance: 'Add organizer/host groups with the same tabs/screen shell.'
    - pattern: 'Generated OpenAPI clients'
      example_location: 'web/src/lib/api/generated.ts; mobile/src/api/generated/*'
      usage_guidance: 'Update contracts first, regenerate both, and never hand-edit generated files.'

  files_to_modify:
    - file: 'mobile/assets/images/brand-mark.png'
      symbols: []
      intended_change: 'New transparent white-ticket/blue-QR login mark matching launcher.'
    - file: 'mobile/app/(auth)/login.tsx'
      symbols: ['LoginScreen']
      intended_change: 'Replace QrCodeIcon with brand mark.'
    - file: 'web/public/icon-*.png'
      symbols: []
      intended_change: 'Regenerate web/PWA icons from the same mark.'
    - file: 'web/src/features/auth/pages/RegisterPage.tsx'
      symbols: []
      intended_change: 'Attendee registration form with safe returnTo.'
    - file: 'web/src/features/auth/routes.tsx'
      symbols: ['publicRoutes']
      intended_change: 'Add /register and /join.'
    - file: 'web/src/features/auth/auth-context.tsx'
      symbols: ['AuthProvider']
      intended_change: 'Add register method.'
    - file: 'mobile/app/(auth)/register.tsx'
      symbols: []
      intended_change: 'Mobile attendee registration.'
    - file: 'mobile/app/(auth)/join/[code].tsx'
      symbols: []
      intended_change: 'Invite preview/accept deep link.'
    - file: 'mobile/src/auth/auth-context.tsx'
      symbols: ['AuthProvider']
      intended_change: 'Add register; HOST support.'
    - file: 'mobile/src/auth/role-gate.tsx'
      symbols: ['RoleGate']
      intended_change: 'Route ATTENDEE/STAFF/ORGANIZER/HOST.'
    - file: 'mobile/src/api/types.ts'
      symbols: ['isSupportedMobileRole']
      intended_change: 'Allow HOST.'
    - file: 'services/admission-service/src/modules/user.routes.ts'
      symbols: ['userRoutes']
      intended_change: 'Organizer creates HOST/STAFF accounts.'
    - file: 'services/admission-service/src/modules/invite.routes.ts'
      symbols: []
      intended_change: 'Create/list/revoke/preview/redeem invite endpoints.'
    - file: 'services/admission-service/src/services/invite.service.ts'
      symbols: []
      intended_change: 'Code hashing, validation, redemption orchestration.'
    - file: 'services/admission-service/src/services/order.service.ts'
      symbols: ['placeOrder','continueOrder','issueTickets']
      intended_change: 'INVITE source, zero price, usage/redemption transaction.'
    - file: 'services/admission-service/src/services/checkin.service.ts'
      symbols: ['checkIn','syncOffline']
      intended_change: 'Event-staff access before mutation; 503 fail-safe.'
    - file: 'services/admission-service/src/services/event-client.ts'
      symbols: ['HttpEventClient']
      intended_change: 'Get event/ticket type and verify event access.'
    - file: 'services/admission-service/prisma/schema.prisma'
      symbols: ['Order','User']
      intended_change: 'Invite/redemption tables; order source/invite; account fields.'
    - file: 'services/event-service/prisma/schema.prisma'
      symbols: ['Event']
      intended_change: 'EventStaff relation.'
    - file: 'services/event-service/src/services/event.service.ts'
      symbols: ['listEvents','getEvent','assignEventHost']
      intended_change: 'Viewer scope and staff assignment pattern.'
    - file: 'services/event-service/src/modules/event.routes.ts'
      symbols: ['eventRoutes']
      intended_change: 'Staff assignment routes and viewer headers.'
    - file: 'services/event-service/src/modules/internal.routes.ts'
      symbols: ['internalRoutes']
      intended_change: 'Internal event access for admission.'
    - file: 'gateway/src/index.ts'
      symbols: ['createGatewayApp']
      intended_change: 'Route /api/invites to admission; rate limit.'
    - file: 'web/src/app/router.tsx'
      symbols: ['router']
      intended_change: 'Attendee/public route trees.'
    - file: 'web/src/app/RequireRole.tsx'
      symbols: ['RequireRole']
      intended_change: 'Keep console staff-only; add attendee guard.'
    - file: 'web/src/features/events/pages/HostsTab.tsx'
      symbols: ['HostsTab']
      intended_change: 'Staff/team assignment pattern.'
    - file: 'web/src/features/events/api.ts'
      symbols: []
      intended_change: 'Staff/invite hooks.'
    - file: 'web/src/features/events/routes.tsx'
      symbols: ['routes']
      intended_change: 'Team/invite tabs.'
    - file: 'web/src/features/tickets/api.ts'
      symbols: ['useTickets','useTicket','useQrToken']
      intended_change: 'My tickets/owner detail.'
    - file: 'web/src/features/tickets/pages/TicketDetailPage.tsx'
      symbols: ['TicketDetailPage']
      intended_change: 'Owner-safe QR detail.'
    - file: 'web/src/lib/routes.ts'
      symbols: ['routes']
      intended_change: '/my, /join, /register, team/staff routes.'
    - file: 'mobile/app/(organizer)/**'
      symbols: []
      intended_change: 'Organizer console screens.'
    - file: 'mobile/app/(host)/**'
      symbols: []
      intended_change: 'Host engagement/remote screens.'
    - file: 'mobile/src/features/organizer/**'
      symbols: []
      intended_change: 'Organizer data/UI.'
    - file: 'mobile/src/features/host/**'
      symbols: []
      intended_change: 'Host data/UI.'
    - file: 'web/src/lib/api/generated.ts; mobile/src/api/generated/*.ts'
      symbols: []
      intended_change: 'Regenerate after OpenAPI changes.'
    - file: 'docs/parity-matrix.md'
      symbols: []
      intended_change: 'Track capability parity and exceptions.'

  tests:
    - file: 'services/admission-service/test/users.test.ts'
      scenarios:
        - 'organizer POST /api/users role=STAFF -> 201 user, no passwordHash'
        - 'STAFF/ATTENDEE POST /api/users -> 403'
        - 'role=ORGANIZER -> rejected/forced invalid'
        - 'duplicate email -> 409 EMAIL_TAKEN'
    - file: 'services/admission-service/test/checkin.test.ts'
      scenarios:
        - 'assigned STAFF scan -> 201; unassigned STAFF -> 403; ORGANIZER bypass'
        - 'event access service 503 -> 503, no ticket mutation'
        - 'offline batch unassigned -> 403/503 before any row; assigned batch -> existing results'
    - file: 'services/admission-service/test/invite.test.ts'
      scenarios:
        - 'preview valid/expired/revoked -> 200/410/404'
        - 'redeem -> 201 zero-price PAID ticket + redemption; QR endpoint 200'
        - 'second redeem same user -> same ticket; maxUses=1 concurrent -> exactly one 201'
        - 'reservation failure -> no ticket, no usedCount, reservation released'
        - 'cross-event ticket type/role -> 400/403'
    - file: 'services/event-service/test/events.test.ts'
      scenarios:
        - 'ORGANIZER sees all; HOST sees assigned; STAFF sees assigned; unassigned detail 403'
        - 'staff assignment CRUD organizer-only'
    - file: 'web/src/features/auth/__tests__/register.test.tsx'
      scenarios:
        - 'valid submit -> token + attendee route; 409 -> copy; unsafe returnTo -> /my/tickets'
    - file: 'web/src/features/events/__tests__/invites.test.tsx'
      scenarios:
        - 'organizer creates/lists/revokes; assigned host/staff allowed; attendee forbidden'
    - file: 'web/src/features/attendee/__tests__/tickets.test.tsx'
      scenarios:
        - 'my tickets/QR; owner detail; non-owner 403; live Q&A/poll/quiz'
    - file: 'mobile/src/auth/__tests__/register.test.tsx'
      scenarios:
        - 'register 201 stores token; duplicate error; role -> attendee tickets'
    - file: 'mobile/src/auth/__tests__/role-gate.test.tsx'
      scenarios:
        - 'ATTENDEE/STAFF/ORGANIZER/HOST destinations; no cross-role leak'
    - file: 'mobile/src/features/organizer/__tests__/*.test.tsx'
      scenarios:
        - 'event/team/invite create; assigned event list; orders/tickets/check-in render'
    - file: 'web/e2e/{register,join,invites,attendee,hosts}.spec.ts'
      scenarios:
        - 'register/login/returnTo; invite preview/accept/QR; organizer assign staff; attendee live'
    - file: 'mobile/e2e/{attendee-register,attendee-join,organizer-team-invite,host-engagement}.yaml'
      scenarios:
        - 'real device/emulator deep link, registration, invite accept, team assignment, host controls'

  verification_commands:
    - 'bun run test'
    - 'bun run typecheck'
    - 'bun --cwd web typecheck'
    - 'bun --cwd web lint'
    - 'bun --cwd web test'
    - 'bun --cwd web e2e'
    - 'cd mobile && bun run typecheck && bun run lint && bun run test'
    - 'cd mobile && bunx expo export --platform android'
    - 'bun run seed && bun run demo:seed'
    - 'bun run e2e'
    - 'bun --cwd web gen:api'
    - 'cd mobile && bun run openapi:types'

  risks:
    - 'Staff event scope is a breaking access change; backfill assignments before enforcement.'
    - 'Event access check must be cached and fail 503, not 403, at the gate.'
    - 'Invite maxUses race and order compensation are the main data-integrity risks.'
    - 'Web attendee shell must not loosen the staff console gate.'
    - 'Mobile organizer/host is a multi-screen program; do not ship a partial console silently.'
    - 'Invite codes are bearer secrets; hash, rate-limit, expire, revoke, never log.'
    - 'Contract generation drift between web/mobile must be checked in CI.'
    - 'Presenter wall remains web-only; mobile remote is the agreed exception.'

  assumptions:
    - 'Invite v1 grants one free zero-price guest ticket; paid invitations are out of scope.'
    - 'Organizer sets an initial HOST/STAFF password; email activation/password reset is deferred.'
    - 'Assigned HOST/STAFF may create invites for their event; verify with product owner.'
    - 'This parity program supersedes the older mobile scope that excluded organizer/host surfaces; confirm before mobile organizer work.'
    - 'Current single organizer/global tenancy remains; no Organization entity.'
    - 'Existing staff backfilled to all demo events to preserve current behavior initially.'
    - 'Web attendee uses the same API and a new `/my` shell; no marketing site.'

  open_questions:
    - 'Should invite creation be organizer-only, or assigned HOST/STAFF too?'
    - 'Should an attendee be limited to one invite ticket per event, or may multiple invites stack?'
    - 'Is the invite ticket always free, or can an invite be a discounted/paid reservation?'
    - 'Do we need account disable/password reset/token revocation in the first release?'
    - 'Does “every feature” require the projected presenter wall on mobile, or is a remote control acceptable?'
    - 'Is multi-organization tenancy required? Current model has one global ORGANIZER role.'

  avoid:
    - 'Do not create a second ticket writer outside placeOrder/continueOrder/issueTickets.'
    - 'Do not store raw invite codes or QR tokens at rest/logs.'
    - 'Do not filter staff events only in the UI; enforce in event-service.'
    - 'Do not return 403 when event-service access is down at the gate; return 503 and keep the queue.'
    - 'Do not mix the organizer/host mobile parity program into one unreviewable PR.'
    - 'Do not add a second UI kit or new design language.'
```

## 12. Assumptions and Open Questions

Assumptions (must be confirmed before implementation):

- Invite v1 is a **free guest admission**: one zero-price ticket per accepted invite, using an existing zero-price ticket type. Paid/discounted invitations are a later billing feature. `[assumed]`
- Organizer creates HOST/STAFF with an initial password; there is no email service, activation link, password reset, or immediate JWT revocation in scope. `[assumed]`
- Assigned HOST/STAFF may create invites for their event. `[assumed]`
- This parity program intentionally supersedes the older `MOBILE_APP_TEAM_SPLIT_3.md` scope that kept organizer/host and purchase surfaces off mobile; confirm that product decision before starting the mobile organizer phase. `[assumed]`
- Staff backfill assigns existing staff to all existing events to avoid a deploy-day lockout; organizers then remove access. `[inferred]`
- Capability parity is required; pixel parity is not. The projected presenter wall stays web-only; mobile hosts get controls and an open-wall link. `[assumed]`
- Single global organizer tenancy remains. No Organization/multi-tenant model is added. `[assumed]`

Open questions:

1. Invite creators: organizer only, or organizer + assigned HOST/STAFF?
2. One invite ticket per attendee/event, or can multiple invites stack?
3. Free-only invites, or paid/discounted invites?
4. Account disable/password reset/revocation in v1, or create-only?
5. Presenter wall on mobile: remote controls acceptable?
6. Multi-organization tenancy needed?

Explicitly deferred (not in this plan): payment provider integration, email/SMS delivery, custom domains, analytics, push notifications, QR screenshot blocking on web, multi-tenant billing.

## 13. Definition of Done

- A new attendee can register on web and mobile and lands on their tickets; public registration never creates STAFF/HOST/ORGANIZER.
- Organizer can create HOST/STAFF accounts without seed scripts and assign/remove them per event; staff event lists and check-in are scoped; unassigned staff get 403 and event-service outage gets 503 without losing offline queue rows.
- Organizer/assigned staff can create an invite; an attendee can preview, register/login, accept, and receive exactly one free ticket; duplicate/expired/revoked/maxUses/cross-event cases are covered; no ticket means no QR.
- The 30-second QR works immediately after invite acceptance and at the gate; web owner ticket detail works; web cannot screenshot-block but shows the countdown/security note.
- Login screen uses the ticket+QR brand mark; web/mobile/launcher/splash icons match and contain no generic QR glyph.
- Web attendee has tickets/QR/live Q&A/polls/quiz; mobile organizer/host can perform all console capabilities except the web-only wall, with a presenter remote.
- Generated OpenAPI clients are in sync; service, web, mobile tests and E2E pass; parity matrix has no unexplained red rows.
- No raw invite code, QR token, JWT, or password hash is logged or stored in client storage.
