# GitNexus Engineering Plan

> Task: Close the product limitations in event sales, public browsing, ticket holders and refund audit.
> Evidence verified at commit 5cb164e131fbf35e8dfa16ddf97cfc6b30b5dcf1; GitNexus index refreshed with `analyze --index-only --pdg` (24,677 nodes).
> Evidence provenance schema 2; global dirty digest `50d362554e2392004c3828f4e64ffbd69e566a59bb8dfec354c2d0a4855c070d`; cited-path manifest 30 sorted entries; exact generated plan path excluded.
> Deep form: 13 sections, impact depth 2 (direct dependents accounted), PDG slices for reservation, order placement and ticket issuance.

## 1. Objective

Make the event lifecycle explicit, expose a public storefront, let a buyer name the person each ticket belongs to, and make manual PayOS refunds auditable. MoMo stays code-complete but cannot be switched on without merchant credentials; that is an ops dependency, not a code gap.

Acceptance criteria:

- An organizer can create an event as draft or published, publish it later, and stop/resume sales with an optional sales window.
- Attendees only see published, not-ended events whose sales window is open; drafts and closed events stay in the organizer console.
- A logged-out visitor can browse on-sale events at `/discover`; purchasing still requires login.
- A buyer can enter holder name and optional email per ticket; tickets and staff views show the holder.
- Manual refunds require and store a bank reference, note and approving organizer.
- No fallback or sandbox payment path is introduced.

## 2. Current Behaviour

- `Event` has no lifecycle or sales-window columns (`services/event-service/prisma/schema.prisma:10-25`). Every event is returned by `listEvents` (`services/event-service/src/services/event.service.ts:112-126`) and any authenticated user can reach the catalogue; the gateway rejects only anonymous `/api/events` (`gateway/src/index.ts:267`).
- `createReservation` checks only ticket quota and event capacity, not event status, sales window or start time (`services/event-service/src/services/reservation.service.ts:69-215`), so a live or past event remains purchasable.
- `Ticket` has no holder fields; tickets are minted in `startPayment` (`services/admission-service/src/services/payment.service.ts:139-156`) and `issueTicketsInTx` (`services/admission-service/src/services/ticket-issuer.ts:105-115`) with the buyer as the only identity.
- `approveRefund` records only amounts and timestamps (`services/admission-service/src/services/payment.service.ts:774-910`); the manual PayOS branch has no bank reference or approver audit.
- `OrderInput` (`services/admission-service/src/services/order.service.ts:18-31`) and `POST /api/orders` (`services/admission-service/src/modules/order.routes.ts:20-49`) accept no per-ticket holders.
- The web attendee list (`web/src/features/attendee/pages/EventsPage.tsx`) is behind `RequireAttendee`; no public route exists (`web/src/app/router.tsx`).

## 3. Relevant Architecture

Event Service owns events, rooms, sessions, ticket types and reservations. Admission owns orders, tickets and payments. The gateway injects `x-user-id`/`x-user-role` after JWT verification and strips client-supplied values. Contracts are hand-written in each service's `src/openapi.ts`, exported to `openapi.json`, then merged into `web/src/lib/api/generated.ts` by `web/scripts/gen-api.ts`.

The existing reservation saga is the model: Admission creates an order and idempotency log, calls Event Service `POST /internal/reservations`, then either starts a provider payment or issues tickets. Event Service is the only place that can atomically hold capacity, so the sales gate belongs there, next to the conditional SQL updates.

## 4. GitNexus Findings

- `impact {target: "placeOrder", direction: "upstream", maxDepth: 2, file_path: "services/admission-service/src/services/order.service.ts"}` returned `risk: HIGH`, 4 impacted symbols, direct dependents `orderRoutes` and `redeemInvite`. Quote: `"risk":"HIGH"`. Adding holder fields must keep the invite redemption path source-compatible because it calls `placeOrder` internally.
- `impact {target: "createReservation", direction: "upstream", maxDepth: 2, file_path: "services/event-service/src/services/reservation.service.ts"}` returned `risk: LOW`, direct dependent `internalRoutes`. Quote: `"impactedCount":2`. The reservation gate has a single public seam.
- `impact {target: "issueTicketsInTx", direction: "upstream", maxDepth: 2}` returned `risk: LOW` with direct dependents `issueTickets` and `handleIpn`.
- `impact {target: "approveRefund", direction: "upstream", maxDepth: 2}` and `listEvents` each returned `risk: LOW` with `orderRoutes` / `eventRoutes` as the direct caller.
- `pdg_query {mode: "controls", target: "services/event-service/src/services/reservation.service.ts"}`: the capacity update at line 131 controls the quota update at line 142 (`label: "F"`), and `heldSeats === 0` at line 142 gates `throw SoldOutError`. Any new not-on-sale rejection must sit before these writes so a rejected sale never increments a counter.
- `pdg_query {mode: "controls", target: "services/admission-service/src/services/order.service.ts"}`: the idempotency lookup at line 121 gates order creation at line 126, and `isUniqueViolation` at line 149 gates the replay fallback. Holder validation must run before the idempotency check so a bad payload is never replayed as a valid order.
- `pdg_query {mode: "controls", target: "services/admission-service/src/services/ticket-issuer.ts"}`: `index < missing` at line 105 gates each `ticket.create`; holder assignment must be indexed by the same loop counter, not by a second query.

## 5. Statement-Level PDG Findings

- **`createReservation`** (`services/event-service/src/services/reservation.service.ts:69`): the existing replay path returns before validation. New status/window checks go after replay and before the transaction; otherwise an already-created reservation would become unreplayable when sales close.
- The capacity and quota updates are conditional SQL statements. They intentionally throw the same `SoldOutError`; the new gate must use a distinct `EVENT_NOT_ON_SALE` result so the client can explain the rejection.
- **`placeOrder`** (`services/admission-service/src/services/order.service.ts:102`): `fingerprintOf` hashes the input before the idempotency lookup. New `attendees` must enter the fingerprint, otherwise reusing a key with different holder names would replay the old response.
- `placeOrder` writes the order and idempotency row in one transaction, then delegates to `continueOrder`. Holder data must be stored on the order in that first transaction; the ticket creation paths run later and need the data available.
- **`issueTicketsInTx`** (`services/admission-service/src/services/ticket-issuer.ts:24`): `usable` filters non-cancelled tickets and `missing` counts the gap. The loop index is relative to missing units, so holder index must be `usable.length + index` to stay aligned after a partial replay.
- **`startPayment`** (`services/admission-service/src/services/payment.service.ts:75`): pending tickets are created before the payment transaction row. Holder assignment here must use the same `existingTickets` offset.
- **`approveRefund`** (`services/admission-service/src/services/payment.service.ts:774`): the manual branch is the only PayOS refund path. Audit fields must be written in the same transaction that flips the order to `REFUNDED`, so a crash cannot mark money returned without a reference.

## 6. Proposed Changes

### 6.1 Event lifecycle and sales window

- `services/event-service/prisma/schema.prisma` — add `status String @default("PUBLISHED")`, `salesStartAt DateTime?`, `salesEndAt DateTime?` to `Event`.
- New migration `services/event-service/prisma/migrations/20261214000000_event_sales_lifecycle/migration.sql` — add the columns, default `PUBLISHED`, and backfill existing rows to `PUBLISHED`.
- `serializeEvent` — expose `status`, `salesStartAt`, `salesEndAt`.
- `listEvents` — recognize `ATTENDEE` in the viewer; organizer sees all, host/staff keep their scoped lists, attendee/anonymous gets only `PUBLISHED` events with `startTime > now` and an open sales window.
- New `listPublicEvents(deps)` — same visibility predicate, used by an unauthenticated route.
- `createEvent` / `updateEvent` — accept `status`, `salesStartAt`, `salesEndAt`; validate status is one of `DRAFT|PUBLISHED|SALES_CLOSED`, sales start before sales end, and a sales window ends no later than the event start. Default remains `PUBLISHED` so existing API clients and tests keep working.
- `event.routes.ts` — add `GET /api/public/events`; extend create/update bodies.
- `gateway/src/index.ts` — map `/api/public/events` to Event Service. No auth rule change is needed because only `/api/events` is gated.

### 6.2 Reservation sales gate

- `reservation.service.ts` — after replay and before the transaction, load the ticket type with its event's `status`, `startTime`, `salesStartAt`, `salesEndAt`. Return 409 `EVENT_NOT_ON_SALE`, `SALES_NOT_STARTED`, `SALES_ENDED` or `EVENT_STARTED` as appropriate.
- Keep the existing capacity/quota SQL untouched; the gate is a pre-write refusal, not a replacement for atomic holds.

### 6.3 Public storefront and organizer controls

- `web/src/features/attendee/api.ts` — add `usePublicEvents()` against `/api/public/events`; extend `AttendeeEvent` with lifecycle fields and `attendees` order input.
- New `web/src/features/attendee/pages/PublicEventsPage.tsx` — public list with event name, venue, date, lowest available price and a login CTA carrying `state.from = /my/events/:id`.
- `web/src/features/attendee/routes.tsx` — export `publicRoutes` with `/discover`.
- `web/src/lib/routes.ts` — add `discover()`.
- `web/src/features/auth/pages/LoginPage.tsx` — link "Khám phá sự kiện" to `/discover`.
- `EventDetailLayout.tsx` — show lifecycle badge and organizer quick action "Công bố" / "Dừng bán" using `PATCH /api/events/:id`.
- `EventNewPage.tsx` and `EventOverviewPage.tsx` — status select and optional sales-window datetime fields; the overview edit form sends only changed values.
- `EventsPage.tsx` — empty-state copy already says "mở bán"; no structural change beyond the backend filter.

### 6.4 Per-ticket holder

- `services/admission-service/prisma/schema.prisma` — `Order.attendees Json?`, `Ticket.holderName String?`, `Ticket.holderEmail String?`.
- New migration `services/admission-service/prisma/migrations/20261214000100_ticket_holders_refund_audit/migration.sql` — add these columns.
- `OrderInput` — add `attendees?: Array<{ name: string; email?: string }>`.
- `fingerprintOf` — include trimmed attendees.
- `placeOrder` — reject `attendees.length !== quantity` with 422 `ATTENDEE_DETAILS_MISMATCH`; store the array on the order.
- `startPayment` — assign `holderName`/`holderEmail` from the order's attendees by `existingTickets + index`.
- `issueTicketsInTx` — assign holders by `usable.length + index`.
- `serializeOrder` and ticket route projections — expose holder fields.
- `CheckoutPage.tsx` — after quantity selection, show one name input per ticket prefilled with the buyer's `fullName`, plus an optional email field; include them in `POST /api/orders`.
- `MyTicketPage.tsx` / staff `TicketsPage` / `OrderDetailPage.tsx` — display holder name where a ticket is shown.

### 6.5 Manual refund audit

- `Order` — add `refundReference String?`, `refundNote String?`, `refundApprovedBy String?`.
- `approveRefund` — accept `{ reference?, note?, approvedBy }`; in the manual branch require a non-empty reference (422 `REFUND_REFERENCE_REQUIRED`) and write the audit fields in the refund transaction.
- `order.routes.ts` — accept the optional body and pass `currentUser.id`.
- `web/src/features/orders/api.ts` — `useApproveRefund` takes `{ reference, note }`.
- `OrderDetailPage.tsx` — replace the one-click approve with a small dialog: bank reference (required), note (optional), then approve. Show the stored reference and approver after refund.
- `services/admission-service/src/openapi.ts` and `services/event-service/src/openapi.ts` — document the new fields, paths and errors.

### 6.6 MoMo and CI

- MoMo is already implemented. It becomes selectable only when `MOMO_*` credentials exist on the VPS; no code change and no fake fallback. The plan records this as an ops task.
- The GitHub `web` e2e runner-resource failure is deferred; capping workers or using a larger runner is a CI change, not a product limitation.

## 7. Implementation Sequence

1. **Event schema and migration.** Add lifecycle columns, migration, serialization, create/update validation. Verify with event-service tests.
2. **Visibility and public endpoint.** Add `listPublicEvents`, attendee filtering, public route and gateway mapping. Add event tests for draft/closed/past/sales-window visibility.
3. **Reservation gate.** Add status/window checks before the reservation transaction; tests for each rejection code and for a replay after close.
4. **Organizer and public UI.** Add status/sales fields, quick publish/stop action, `/discover` page and login link. Verify typecheck and web tests.
5. **Holder schema and API.** Add columns, order input, fingerprint, validation, storage, ticket assignment in both mint paths, serializers. Tests for mismatch, assignment and idempotency.
6. **Holder UI.** Checkout fields, ticket/order/staff display. Tests for prefilling and payload.
7. **Refund audit.** Add columns, approve signature, manual-reference requirement, UI dialog. Tests for missing reference, stored audit and auto-refund unchanged.
8. **Contracts and seed once.** Run `bun run openapi` in event and admission, `bun run contracts`, update `web/e2e/fixtures.ts` to publish disposable events, then run the full verification suite.

Steps 1–3 are server-side and coherent alone. Steps 4–7 depend on the contracts from their server step. Step 8 is the single artifact-regeneration step.

## 8. Test Strategy

Event Service (`services/event-service/test/events.test.ts`, `reservations.test.ts`, `updates.test.ts`):

- Create with no status → 201, `status: "PUBLISHED"`.
- Create as `DRAFT` → attendee list excludes it, organizer list includes it; public list excludes it.
- Set `SALES_CLOSED` → attendee and public lists exclude, reservation returns `EVENT_NOT_ON_SALE`.
- Sales window in the future → reservation returns `SALES_NOT_STARTED`; window ended → `SALES_ENDED`; event already started → `EVENT_STARTED`.
- Published, future, open window → reservation 201 and counters increment once.
- Replay an existing reservation after closing sales → 200, no second hold.
- Invalid window (end before start, end after event start) → 422.

Admission Service (`services/admission-service/test/orders.test.ts`, `payments.test.ts`, `payments.test.ts` refund cases):

- Two holders with quantity 2 → 201, two tickets carry the supplied names/emails in order.
- One holder with quantity 2, or empty name → 422 `ATTENDEE_DETAILS_MISMATCH`, no order row.
- Same idempotency key with different holders → 409 `IDEMPOTENCY_CONFLICT`.
- Free/invite order with holders → tickets are `PAID` and holders persist.
- Manual PayOS refund without reference → 422; with reference → order `REFUNDED`, reference/note/approver stored.
- MoMo auto refund path unchanged → no reference required.

Web (`web/src/features/attendee/__tests__/checkout.test.tsx`, new public page test, `web/src/features/orders/__tests__/orders.test.tsx`):

- `/discover` renders on-sale events without a token; CTA points to login with `from`.
- Quantity 2 shows two holder inputs; values reach the order payload.
- Refund dialog blocks submit without a bank reference.

Verification commands, run from the repo root after dependencies are installed:

```
bun run typecheck
bun run test:event
bun run test:admission
bun --cwd web test
bun --cwd web lint
bun --cwd web build
```

`bun run contracts:check` is run after step 8. E2E is run locally when Docker is available; CI runner capacity is not part of this change.

## 9. Risk and Impact Analysis

- **HIGH: `placeOrder`** (4 direct/indirect dependents). Invite redemption calls the same service function; holder fields must remain optional and the invite path must keep its zero-amount branch. Mitigation: source-verify `redeemInvite` after the signature change and run invite tests.
- **Reservation gate ordering.** A check inside the transaction after a counter write would leak holds on rejection. Mitigation: gate before the transaction, and keep replay before the gate.
- **Idempotency drift.** Adding attendees to the fingerprint makes old in-flight keys conflict if the client changes holder data. That is the intended safe behavior.
- **Schema migration.** Both services deploy with `prisma migrate deploy`. Event backfill to `PUBLISHED` avoids hiding live events. Admission columns are nullable, so existing rows remain valid.
- **Public exposure.** Only the new public endpoint is anonymous; `/api/events` stays auth-gated and keeps host/staff scoping. Public projection must never include draft events.
- **Contract drift.** Hand-written OpenAPI can drift from Elysia routes. The existing `openapi.test.ts` exact-path assertions catch it; update both the spec and the test.
- **Manual refunds remain manual.** No PayOS refund API exists. The audit fields improve traceability, not automation.
- **MoMo.** Still unconfigured on production; checkout already filters providers from `GET /api/payments/providers`.

## 10. Files Expected to Change

| File | Symbols | Reason |
| ---- | ------- | ------ |
| `services/event-service/prisma/schema.prisma` | `Event` | lifecycle and sales window |
| `services/event-service/prisma/migrations/20261214000000_event_sales_lifecycle/migration.sql` | new | additive migration + backfill |
| `services/event-service/src/services/event.service.ts` | `serializeEvent`, `listEvents`, `listPublicEvents`, `createEvent`, `updateEvent` | visibility and validation |
| `services/event-service/src/services/reservation.service.ts` | `createReservation` | sales gate |
| `services/event-service/src/modules/event.routes.ts` | route bodies, public route | API surface |
| `services/event-service/src/openapi.ts` | event schemas/paths | contract |
| `services/event-service/test/events.test.ts`, `reservations.test.ts`, `updates.test.ts`, `openapi.test.ts` | tests | regression coverage |
| `services/admission-service/prisma/schema.prisma` | `Order`, `Ticket` | holders and refund audit |
| `services/admission-service/prisma/migrations/20261214000100_ticket_holders_refund_audit/migration.sql` | new | additive migration |
| `services/admission-service/src/services/order.service.ts` | `OrderInput`, `fingerprintOf`, `placeOrder`, `serializeOrder` | holder input and output |
| `services/admission-service/src/services/ticket-issuer.ts` | `issueTicketsInTx` | holder assignment |
| `services/admission-service/src/services/payment.service.ts` | `startPayment`, `approveRefund`, `serializeOrder` consumer | holder mint and refund audit |
| `services/admission-service/src/modules/order.routes.ts` | `POST /orders`, `POST /orders/:id/approve-refund` | request bodies |
| `services/admission-service/src/openapi.ts` | order/ticket/refund schemas | contract |
| `gateway/src/index.ts` | `getTargetService` | public event route |
| `web/src/features/attendee/api.ts` | `usePublicEvents`, `usePlaceOrder` | public list and holder payload |
| `web/src/features/attendee/pages/PublicEventsPage.tsx` | new | storefront |
| `web/src/features/attendee/pages/CheckoutPage.tsx` | holder inputs | buy for someone else |
| `web/src/features/attendee/routes.tsx`, `web/src/app/router.tsx`, `web/src/lib/routes.ts` | public route | storefront entry |
| `web/src/features/events/pages/EventNewPage.tsx`, `EventOverviewPage.tsx`, `EventDetailLayout.tsx` | lifecycle fields and quick action | organizer controls |
| `web/src/features/orders/api.ts`, `pages/OrderDetailPage.tsx` | refund mutation and dialog | audit UI |
| `web/e2e/fixtures.ts` | `createEvent` | publish disposable events |
| `services/admission-service/test/orders.test.ts`, `payments.test.ts`, `web/src/features/attendee/__tests__/checkout.test.tsx`, `web/src/features/orders/__tests__/orders.test.tsx` | tests | new behavior |

## 11. Reusable Implementation Context

```yaml
implementation_context:
  task_summary: >-
    Add event lifecycle and sales windows with a public storefront, per-ticket holder
    details, and an audited manual PayOS refund flow. MoMo remains a deployment
    credential task, not a code fallback.
  acceptance_criteria:
    - Organizer can create draft/published events, publish later, stop/resume sales, and set a sales window.
    - Attendee and public lists expose only published, not-ended events with open sales.
    - Anonymous visitors can browse /discover; checkout still requires login.
    - Every ticket can carry a holder name and optional email.
    - Manual refund approval requires and stores a bank reference, note and approving organizer.
    - Existing PayOS webhook, MoMo adapter and CI behavior are not replaced by sandbox code.

  evidence_provenance:
    schema_version: 2
    head_commit: "5cb164e131fbf35e8dfa16ddf97cfc6b30b5dcf1"
    generated_plan_path: "docs/plans/2026-12-14-gitnexus-plan-event-lifecycle-holder-refunds.md"
    global_dirty_digest:
      algorithm: "sha256"
      canonicalization: "gitnexus-evidence-provenance-v2 NUL-framed UTF-8 records"
      value: "50d362554e2392004c3828f4e64ffbd69e566a59bb8dfec354c2d0a4855c070d"
    cited_path_manifest:
      - path: "gateway/src/index.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:f911c19924a5345710e99b86166c1b23c96dd96937701f5f42dd31c5d890e1cf"
        index_digest: "sha256:f911c19924a5345710e99b86166c1b23c96dd96937701f5f42dd31c5d890e1cf"
        worktree_digest: "sha256:f911c19924a5345710e99b86166c1b23c96dd96937701f5f42dd31c5d890e1cf"
        untracked_digest: "absent"
      - path: "services/admission-service/prisma/schema.prisma"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:746575810d815569fb723c0577549faee655a32a0e4c86923861a6e12f544784"
        index_digest: "sha256:746575810d815569fb723c0577549faee655a32a0e4c86923861a6e12f544784"
        worktree_digest: "sha256:746575810d815569fb723c0577549faee655a32a0e4c86923861a6e12f544784"
        untracked_digest: "absent"
      - path: "services/admission-service/src/modules/order.routes.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:ee3befa08850b27142aec1a19c9acfc62d827b75113365c6b8ab2055be5eefdf"
        index_digest: "sha256:ee3befa08850b27142aec1a19c9acfc62d827b75113365c6b8ab2055be5eefdf"
        worktree_digest: "sha256:ee3befa08850b27142aec1a19c9acfc62d827b75113365c6b8ab2055be5eefdf"
        untracked_digest: "absent"
      - path: "services/admission-service/src/openapi.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:b9ecf20b47847236bc215d68074c0a4c4f2a95b55d7bece000f0544c31c29ff6"
        index_digest: "sha256:b9ecf20b47847236bc215d68074c0a4c4f2a95b55d7bece000f0544c31c29ff6"
        worktree_digest: "sha256:b9ecf20b47847236bc215d68074c0a4c4f2a95b55d7bece000f0544c31c29ff6"
        untracked_digest: "absent"
      - path: "services/admission-service/src/services/order.service.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:e57a2db50f17f6a51e49dc5faec473a70d5412aa97be47efd0d046de970d1bc5"
        index_digest: "sha256:e57a2db50f17f6a51e49dc5faec473a70d5412aa97be47efd0d046de970d1bc5"
        worktree_digest: "sha256:e57a2db50f17f6a51e49dc5faec473a70d5412aa97be47efd0d046de970d1bc5"
        untracked_digest: "absent"
      - path: "services/admission-service/src/services/payment.service.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:c2358b9b6b1360e7c3e34710d53235ac5217d12f7773d452e9a34e612d319dcf"
        index_digest: "sha256:c2358b9b6b1360e7c3e34710d53235ac5217d12f7773d452e9a34e612d319dcf"
        worktree_digest: "sha256:c2358b9b6b1360e7c3e34710d53235ac5217d12f7773d452e9a34e612d319dcf"
        untracked_digest: "absent"
      - path: "services/admission-service/src/services/ticket-issuer.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:3c416e6810e19983c35b80b3415cafdc92a0e1a9ac4b038783b10b7b3e42e7c8"
        index_digest: "sha256:3c416e6810e19983c35b80b3415cafdc92a0e1a9ac4b038783b10b7b3e42e7c8"
        worktree_digest: "sha256:3c416e6810e19983c35b80b3415cafdc92a0e1a9ac4b038783b10b7b3e42e7c8"
        untracked_digest: "absent"
      - path: "services/admission-service/test/orders.test.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:b8928ad69671367002d09ba4d84d4376f50637d2b2c8bfa633cf00fb9040e2a5"
        index_digest: "sha256:b8928ad69671367002d09ba4d84d4376f50637d2b2c8bfa633cf00fb9040e2a5"
        worktree_digest: "sha256:164c2a1928d1b4b6821fe55e8646064e8b8d61814fd215db27932721ccf9bf10"
        untracked_digest: "absent"
      - path: "services/admission-service/test/payments.test.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:eae5e0e522d8a33a5854eccfceb37c65a7504ca71e85793fd46d654dfde2ecd7"
        index_digest: "sha256:eae5e0e522d8a33a5854eccfceb37c65a7504ca71e85793fd46d654dfde2ecd7"
        worktree_digest: "sha256:eae5e0e522d8a33a5854eccfceb37c65a7504ca71e85793fd46d654dfde2ecd7"
        untracked_digest: "absent"
      - path: "services/event-service/prisma/schema.prisma"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:6c265a6aecf7d2f489bf216e5bbc299ff9fda0d5c622a40d0a84db64004ab02b"
        index_digest: "sha256:6c265a6aecf7d2f489bf216e5bbc299ff9fda0d5c622a40d0a84db64004ab02b"
        worktree_digest: "sha256:6c265a6aecf7d2f489bf216e5bbc299ff9fda0d5c622a40d0a84db64004ab02b"
        untracked_digest: "absent"
      - path: "services/event-service/prisma/seed.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:faed447bc4dcd04574f8f50d9c25b3a0042b240a0966b54fa59c91f91d1181f2"
        index_digest: "sha256:faed447bc4dcd04574f8f50d9c25b3a0042b240a0966b54fa59c91f91d1181f2"
        worktree_digest: "sha256:faed447bc4dcd04574f8f50d9c25b3a0042b240a0966b54fa59c91f91d1181f2"
        untracked_digest: "absent"
      - path: "services/event-service/src/modules/event.routes.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:6b53c9b056b98acf771215aceab8f305be7f21c2fad71f9cc1573a30dad3cacc"
        index_digest: "sha256:6b53c9b056b98acf771215aceab8f305be7f21c2fad71f9cc1573a30dad3cacc"
        worktree_digest: "sha256:6b53c9b056b98acf771215aceab8f305be7f21c2fad71f9cc1573a30dad3cacc"
        untracked_digest: "absent"
      - path: "services/event-service/src/openapi.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:535ef75bee4e43ff6f66e0a08a222aa4e0bccb85014178c18b4db808d77ce25d"
        index_digest: "sha256:535ef75bee4e43ff6f66e0a08a222aa4e0bccb85014178c18b4db808d77ce25d"
        worktree_digest: "sha256:535ef75bee4e43ff6f66e0a08a222aa4e0bccb85014178c18b4db808d77ce25d"
        untracked_digest: "absent"
      - path: "services/event-service/src/services/event.service.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:1f0baacae2c7c03f757d0dfb309f6f82827605d5c40e489ab96affe0d48b50ad"
        index_digest: "sha256:1f0baacae2c7c03f757d0dfb309f6f82827605d5c40e489ab96affe0d48b50ad"
        worktree_digest: "sha256:1f0baacae2c7c03f757d0dfb309f6f82827605d5c40e489ab96affe0d48b50ad"
        untracked_digest: "absent"
      - path: "services/event-service/src/services/reservation.service.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:bdb14806d088deffd3aee65a1d73ce77e3c69a4433b94396441cdfb301eec96d"
        index_digest: "sha256:bdb14806d088deffd3aee65a1d73ce77e3c69a4433b94396441cdfb301eec96d"
        worktree_digest: "sha256:4f164703af3bcd52e3bd73326770d83f12ace1630e50ebaa766789bd3eeb6d42"
        untracked_digest: "absent"
      - path: "services/event-service/test/events.test.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:5d69f2c533017027856ce4e66dd1690c7d21e7c2bf5dc200a0755c47d3e5e17b"
        index_digest: "sha256:5d69f2c533017027856ce4e66dd1690c7d21e7c2bf5dc200a0755c47d3e5e17b"
        worktree_digest: "sha256:5d69f2c533017027856ce4e66dd1690c7d21e7c2bf5dc200a0755c47d3e5e17b"
        untracked_digest: "absent"
      - path: "services/event-service/test/reservations.test.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:16cbe5153826892ca21970b7f27233c66bda5c6e3226e838ce55282956cbd684"
        index_digest: "sha256:16cbe5153826892ca21970b7f27233c66bda5c6e3226e838ce55282956cbd684"
        worktree_digest: "sha256:22a7b10ab8c76590d8b33287155dde89d0b63059211299bebf27bb4b77b62736"
        untracked_digest: "absent"
      - path: "web/e2e/fixtures.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:fca4a4a9535984ff2b278561b13ed481879a435e6be1ccefa1589c733cd0093a"
        index_digest: "sha256:fca4a4a9535984ff2b278561b13ed481879a435e6be1ccefa1589c733cd0093a"
        worktree_digest: "sha256:fca4a4a9535984ff2b278561b13ed481879a435e6be1ccefa1589c733cd0093a"
        untracked_digest: "absent"
      - path: "web/src/app/router.tsx"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:ceac4fea610b71aa08882eaf60a532cd2618c99a6d48fb33b421f4828d43c91c"
        index_digest: "sha256:ceac4fea610b71aa08882eaf60a532cd2618c99a6d48fb33b421f4828d43c91c"
        worktree_digest: "sha256:ceac4fea610b71aa08882eaf60a532cd2618c99a6d48fb33b421f4828d43c91c"
        untracked_digest: "absent"
      - path: "web/src/features/attendee/api.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:bb28d3ad8b2b2dc0b6c5e6c33e665287085eebefe6ea344a000fcb728b4cc22d"
        index_digest: "sha256:bb28d3ad8b2b2dc0b6c5e6c33e665287085eebefe6ea344a000fcb728b4cc22d"
        worktree_digest: "sha256:bb28d3ad8b2b2dc0b6c5e6c33e665287085eebefe6ea344a000fcb728b4cc22d"
        untracked_digest: "absent"
      - path: "web/src/features/attendee/pages/CheckoutPage.tsx"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:43721465d006ac6454953c14b69a827477e6290d72eb2f70d9782e62dda14cd3"
        index_digest: "sha256:43721465d006ac6454953c14b69a827477e6290d72eb2f70d9782e62dda14cd3"
        worktree_digest: "sha256:43721465d006ac6454953c14b69a827477e6290d72eb2f70d9782e62dda14cd3"
        untracked_digest: "absent"
      - path: "web/src/features/attendee/pages/EventsPage.tsx"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:452220830ce4662d323983f262ae9a63c929404f8d899be69e565390372f91bd"
        index_digest: "sha256:452220830ce4662d323983f262ae9a63c929404f8d899be69e565390372f91bd"
        worktree_digest: "sha256:452220830ce4662d323983f262ae9a63c929404f8d899be69e565390372f91bd"
        untracked_digest: "absent"
      - path: "web/src/features/attendee/routes.tsx"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:29ff10c4718bc41c5499feb807e8e4d7b1334388c0a3407cbe2700ed59645e69"
        index_digest: "sha256:29ff10c4718bc41c5499feb807e8e4d7b1334388c0a3407cbe2700ed59645e69"
        worktree_digest: "sha256:29ff10c4718bc41c5499feb807e8e4d7b1334388c0a3407cbe2700ed59645e69"
        untracked_digest: "absent"
      - path: "web/src/features/events/pages/EventDetailLayout.tsx"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:871abcf91acdcf8dec5f9347075dfb6a49db56e7dcb992922fb9f754d7f63dda"
        index_digest: "sha256:871abcf91acdcf8dec5f9347075dfb6a49db56e7dcb992922fb9f754d7f63dda"
        worktree_digest: "sha256:871abcf91acdcf8dec5f9347075dfb6a49db56e7dcb992922fb9f754d7f63dda"
        untracked_digest: "absent"
      - path: "web/src/features/events/pages/EventNewPage.tsx"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:be2479da6a736bfaaff690ef967812359478fe3f7fdb8d6ff91f5437c41392f3"
        index_digest: "sha256:be2479da6a736bfaaff690ef967812359478fe3f7fdb8d6ff91f5437c41392f3"
        worktree_digest: "sha256:be2479da6a736bfaaff690ef967812359478fe3f7fdb8d6ff91f5437c41392f3"
        untracked_digest: "absent"
      - path: "web/src/features/events/pages/EventOverviewPage.tsx"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:335b48a5b1b150afb867de97846b66b1ea52206543492d7d1363f2307d573478"
        index_digest: "sha256:335b48a5b1b150afb867de97846b66b1ea52206543492d7d1363f2307d573478"
        worktree_digest: "sha256:335b48a5b1b150afb867de97846b66b1ea52206543492d7d1363f2307d573478"
        untracked_digest: "absent"
      - path: "web/src/features/orders/api.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:0a259620c84272d2a8585bc5fa35e58248dd6111d5bcec846491d02b586815a1"
        index_digest: "sha256:0a259620c84272d2a8585bc5fa35e58248dd6111d5bcec846491d02b586815a1"
        worktree_digest: "sha256:0a259620c84272d2a8585bc5fa35e58248dd6111d5bcec846491d02b586815a1"
        untracked_digest: "absent"
      - path: "web/src/features/orders/pages/OrderDetailPage.tsx"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:92e7da276faec4dd9661dd1142d79fdf0f5d7463c62b76522f136d1178f01e6a"
        index_digest: "sha256:92e7da276faec4dd9661dd1142d79fdf0f5d7463c62b76522f136d1178f01e6a"
        worktree_digest: "sha256:92e7da276faec4dd9661dd1142d79fdf0f5d7463c62b76522f136d1178f01e6a"
        untracked_digest: "absent"
      - path: "web/src/lib/routes.ts"
        object_kind: { head: "regular", index: "regular", worktree: "regular", untracked: "absent" }
        state: "clean"
        rename_from: null
        rename_to: null
        head_digest: "sha256:6490f402d5a76c551ce47b21557448ed44cc26fc7a5aa5c9428d0dda60f7eb43"
        index_digest: "sha256:6490f402d5a76c551ce47b21557448ed44cc26fc7a5aa5c9428d0dda60f7eb43"
        worktree_digest: "sha256:6490f402d5a76c551ce47b21557448ed44cc26fc7a5aa5c9428d0dda60f7eb43"
        untracked_digest: "absent"

  primary_symbols:
    - symbol: "createReservation"
      file: "services/event-service/src/services/reservation.service.ts"
      lines: "69-215"
      role: "atomic seat hold; gains the sales gate"
    - symbol: "listEvents"
      file: "services/event-service/src/services/event.service.ts"
      lines: "112-126"
      role: "attendee/console visibility filter"
    - symbol: "placeOrder"
      file: "services/admission-service/src/services/order.service.ts"
      lines: "102-201"
      role: "order input, fingerprint and holder persistence"
    - symbol: "issueTicketsInTx"
      file: "services/admission-service/src/services/ticket-issuer.ts"
      lines: "24-129"
      role: "ticket materializer; holder assignment"
    - symbol: "approveRefund"
      file: "services/admission-service/src/services/payment.service.ts"
      lines: "774-910"
      role: "manual refund audit"
  related_symbols:
    - symbol: "startPayment"
      relationship: "CALLS"
      relevance: "creates PENDING_PAYMENT tickets before the webhook"
    - symbol: "serializeOrder"
      relationship: "called-by route"
      relevance: "holder/refund projections"
    - symbol: "redeemInvite"
      relationship: "CALLS placeOrder"
      relevance: "HIGH-risk indirect dependent"
    - symbol: "internalRoutes"
      relationship: "CALLS createReservation"
      relevance: "reservation API surface"
    - symbol: "eventRoutes"
      relationship: "CALLS listEvents/createEvent"
      relevance: "route and contract surface"
    - symbol: "orderRoutes"
      relationship: "CALLS placeOrder/approveRefund"
      relevance: "request bodies"

  execution_path:
    - "Organizer creates or updates an event; status and sales window are validated and stored."
    - "Attendee or anonymous visitor calls the catalogue; only published, future, open-window events are returned."
    - "Buyer posts an order with idempotency key, quantity and optional attendees."
    - "Admission validates holders, stores them on the order and asks Event Service to reserve."
    - "Event Service replays an existing reservation or rejects non-sale events, then holds capacity and quota."
    - "Paid orders create PENDING_PAYMENT tickets with holder data; free/invite orders materialize PAID tickets."
    - "PayOS webhook confirms the order; tickets remain holder-bound."
    - "Cancelled paid orders enter REFUND_PENDING; organizer sends the bank transfer, supplies a reference and approves."

  pdg_constraints:
    - description: "Sales gate must precede the capacity and quota updates."
      affected_statements:
        - "services/event-service/src/services/reservation.service.ts:103"
        - "services/event-service/src/services/reservation.service.ts:111"
      implementation_consequence: "Return 409 before the transaction; never increment counters for a closed event."
    - description: "Replay must precede the gate."
      affected_statements:
        - "services/event-service/src/services/reservation.service.ts:88"
      implementation_consequence: "An existing operationId stays replayable after sales close."
    - description: "Holder validation must precede the idempotency lookup."
      affected_statements:
        - "services/admission-service/src/services/order.service.ts:116"
        - "services/admission-service/src/services/order.service.ts:121"
      implementation_consequence: "A mismatched attendee list cannot be replayed as a valid order."
    - description: "Ticket loop index must account for already-existing units."
      affected_statements:
        - "services/admission-service/src/services/ticket-issuer.ts:105"
        - "services/admission-service/src/services/payment.service.ts:142"
      implementation_consequence: "Assign holders with usable.length/existingTickets offsets, not loop-local index alone."
    - description: "Manual refund audit writes must share the refund transaction."
      affected_statements:
        - "services/admission-service/src/services/payment.service.ts:884"
      implementation_consequence: "Order REFUNDED and audit fields commit atomically."

  architectural_patterns:
    - pattern: "Service-owned database with internal token routes"
      example_location: "services/event-service/src/modules/internal.routes.ts"
      usage_guidance: "Admission calls Event Service; never join event tables from admission."
    - pattern: "Conditional SQL for capacity and quota"
      example_location: "services/event-service/src/services/reservation.service.ts:103"
      usage_guidance: "Keep holds atomic; add gates outside the write path."
    - pattern: "Hand-written OpenAPI with exact-path tests"
      example_location: "services/event-service/src/openapi.ts; services/event-service/test/openapi.test.ts"
      usage_guidance: "Update schema, path, example and expected operation list together."
    - pattern: "Feature route modules collected by import.meta.glob"
      example_location: "web/src/app/router.tsx; web/src/features/attendee/routes.tsx"
      usage_guidance: "Add public pages through publicRoutes, not by editing AppShell."

  files_to_modify:
    - file: "services/event-service/prisma/schema.prisma"
      symbols: ["Event"]
      intended_change: "status, salesStartAt, salesEndAt"
    - file: "services/event-service/prisma/migrations/20261214000000_event_sales_lifecycle/migration.sql"
      symbols: []
      intended_change: "add columns, default PUBLISHED, backfill"
    - file: "services/event-service/src/services/event.service.ts"
      symbols: ["serializeEvent", "listEvents", "listPublicEvents", "createEvent", "updateEvent"]
      intended_change: "lifecycle visibility and validation"
    - file: "services/event-service/src/services/reservation.service.ts"
      symbols: ["createReservation"]
      intended_change: "sales gate"
    - file: "services/event-service/src/modules/event.routes.ts"
      symbols: ["eventRoutes"]
      intended_change: "public list, create/update bodies"
    - file: "services/event-service/src/openapi.ts"
      symbols: ["Event", "CreateEventRequest", "UpdateEventRequest", "paths"]
      intended_change: "contract"
    - file: "services/admission-service/prisma/schema.prisma"
      symbols: ["Order", "Ticket"]
      intended_change: "attendees JSON, holder columns, refund audit columns"
    - file: "services/admission-service/prisma/migrations/20261214000100_ticket_holders_refund_audit/migration.sql"
      symbols: []
      intended_change: "additive columns"
    - file: "services/admission-service/src/services/order.service.ts"
      symbols: ["OrderInput", "fingerprintOf", "placeOrder", "serializeOrder"]
      intended_change: "holder validation, persistence and projection"
    - file: "services/admission-service/src/services/ticket-issuer.ts"
      symbols: ["issueTicketsInTx"]
      intended_change: "holder assignment"
    - file: "services/admission-service/src/services/payment.service.ts"
      symbols: ["startPayment", "approveRefund"]
      intended_change: "holder mint and refund audit"
    - file: "services/admission-service/src/modules/order.routes.ts"
      symbols: ["orderRoutes"]
      intended_change: "request bodies"
    - file: "services/admission-service/src/openapi.ts"
      symbols: ["PlaceOrderRequest", "OrderTicket", "Order", "approve-refund"]
      intended_change: "contract"
    - file: "gateway/src/index.ts"
      symbols: ["getTargetService"]
      intended_change: "public event route"
    - file: "web/src/features/attendee/api.ts"
      symbols: ["usePublicEvents", "usePlaceOrder", "AttendeeEvent"]
      intended_change: "storefront and holder payload"
    - file: "web/src/features/attendee/pages/PublicEventsPage.tsx"
      symbols: []
      intended_change: "new public storefront"
    - file: "web/src/features/attendee/pages/CheckoutPage.tsx"
      symbols: ["CheckoutPage"]
      intended_change: "holder inputs"
    - file: "web/src/features/attendee/routes.tsx"
      symbols: ["publicRoutes"]
      intended_change: "discover route"
    - file: "web/src/features/events/pages/EventNewPage.tsx"
      symbols: ["schema", "EventNewPage"]
      intended_change: "status and sales window"
    - file: "web/src/features/events/pages/EventOverviewPage.tsx"
      symbols: ["schema", "EventOverviewPage"]
      intended_change: "status and sales window edit"
    - file: "web/src/features/events/pages/EventDetailLayout.tsx"
      symbols: ["EventDetailLayout"]
      intended_change: "lifecycle badge and quick action"
    - file: "web/src/features/orders/api.ts"
      symbols: ["useApproveRefund"]
      intended_change: "refund audit input"
    - file: "web/src/features/orders/pages/OrderDetailPage.tsx"
      symbols: ["OrderDetailPage"]
      intended_change: "refund dialog"
    - file: "web/src/lib/routes.ts"
      symbols: ["routes"]
      intended_change: "discover path"
    - file: "web/e2e/fixtures.ts"
      symbols: ["createEvent"]
      intended_change: "publish disposable events"

  tests:
    - file: "services/event-service/test/events.test.ts"
      scenarios:
        - "create without status → 201 status PUBLISHED"
        - "create DRAFT → organizer list contains, attendee/public list excludes"
        - "SALES_CLOSED → attendee/public list excludes"
        - "past or live event → attendee/public list excludes"
        - "public list returns only open, published, future events"
    - file: "services/event-service/test/reservations.test.ts"
      scenarios:
        - "DRAFT → 409 EVENT_NOT_ON_SALE, counters unchanged"
        - "future salesStartAt → 409 SALES_NOT_STARTED"
        - "past salesEndAt → 409 SALES_ENDED"
        - "started event → 409 EVENT_STARTED"
        - "replay existing operation after close → 200"
    - file: "services/event-service/test/updates.test.ts"
      scenarios:
        - "salesEndAt before salesStartAt → 422"
        - "salesEndAt after event startTime → 422"
        - "status other than DRAFT/PUBLISHED/SALES_CLOSED → 422"
    - file: "services/admission-service/test/orders.test.ts"
      scenarios:
        - "two attendees, quantity 2 → holderName/holderEmail on both tickets"
        - "one attendee, quantity 2 → 422 ATTENDEE_DETAILS_MISMATCH"
        - "blank holder name → 422"
        - "same key with changed attendees → 409 IDEMPOTENCY_CONFLICT"
    - file: "services/admission-service/test/payments.test.ts"
      scenarios:
        - "manual PayOS refund without reference → 422"
        - "manual PayOS refund with reference → REFUNDED and audit fields stored"
        - "MoMo auto refund → no reference required"
    - file: "web/src/features/attendee/__tests__/checkout.test.tsx"
      scenarios:
        - "quantity 2 shows two holder fields"
        - "submitted payload contains trimmed holder names"
    - file: "web/src/features/orders/__tests__/orders.test.tsx"
      scenarios:
        - "refund dialog submit disabled until reference is entered"

  verification_commands:
    - "bun run typecheck"
    - "bun run test:event"
    - "bun run test:admission"
    - "bun --cwd web test"
    - "bun --cwd web lint"
    - "bun --cwd web build"
    - "bun run contracts:check"

  risks:
    - "placeOrder is HIGH risk; invite redemption shares it."
    - "Gate ordering can leak holds if placed after counter writes."
    - "Migration must backfill existing events to PUBLISHED."
    - "Public endpoint must not expose drafts."
    - "Hand-written OpenAPI can drift; exact-path tests must be updated."

  assumptions:
    - "Check services/event-service/test/helpers.ts createEventWithTicketType default status after schema change: expect PUBLISHED, else pass status explicitly."
    - "Check services/admission-service/test/helpers.ts FakeEventClient signature still accepts placeOrder inputs; attendees are optional."
    - "Check generated types after bun run contracts; do not hand-edit web/src/lib/api/generated.ts."
    - "Check the e2e fixtures createEvent call sets status PUBLISHED so specs that buy/dispose events still work."

  open_questions:
    - "MoMo merchant credentials are not in the repo; live MoMo remains blocked until the VPS .env has MOMO_* values."
    - "GitHub web e2e runner capacity is deferred; local Docker e2e remains the acceptance path."

  avoid:
    - "Do not introduce PAYMENT_SANDBOX, a public mark-as-paid button or a fake refund."
    - "Do not change the PayOS signed-webhook verification or MoMo adapter."
    - "Do not hand-edit web/src/lib/api/generated.ts."
    - "Do not hide past tickets from /my/tickets or /my/orders; only the sales catalogue is filtered."
    - "Do not make /api/events anonymous; add /api/public/events."
```

## 12. Assumptions and Open Questions

Assumptions:

- `PUBLISHED` remains the default so existing API clients and seeded data behave as before; the migration backfills all rows.
- The public storefront is a list page; public event detail is not required because checkout needs an account.
- Holder email is optional and is not used for delivery in this change.
- Existing `EventPhase` (upcoming/live/past) stays a display concern; lifecycle status is a separate badge.

Open questions:

- MoMo: merchant keys must be added to the VPS before the provider can be selected. No code workaround is planned.
- Public storefront branding/copy can be refined later; this plan uses the existing card language.
- CI e2e runner capacity remains unresolved and is explicitly deferred.

Deferred follow-ups:

- A public event detail page with share metadata.
- Automatic refund reconciliation with PayOS (not offered by the provider).
- Ticket transfer between accounts.

## 13. Definition of Done

- Event Service schema and migration land; `Event` exposes status and sales window.
- Organizer create and edit forms set status and sales window; invalid windows return 422.
- Organizer can publish and stop sales from the event header.
- Attendee and public catalogue return only published, future, open-window events.
- `/discover` renders logged out and sends buyers to login with a return path.
- Reservation rejects all four closed states with distinct codes and no counter changes; replay still works.
- Order API accepts attendees, validates count, persists them and assigns holders in both mint paths.
- Checkout collects holder names/emails; ticket and staff views show the holder.
- Manual refund approval requires a bank reference and stores reference, note and approver.
- OpenAPI, generated web types, seed and e2e fixtures are consistent.
- `bun run typecheck`, `bun run test:event`, `bun run test:admission`, web tests, lint and build pass.
- Production deploy applies both migrations; `/api/public/events` works anonymously; PayOS/MoMo behavior is unchanged.
- MoMo is documented as credential-blocked, not silently faked.
