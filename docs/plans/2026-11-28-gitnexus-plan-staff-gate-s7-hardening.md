# GitNexus Engineering Plan

> Task: Harden the staff gate S7 — reject cross-event QR before any check-in, lock the online result mapping and token parser with tests, and close the automatable verification/evidence gaps.
> Evidence verified at commit 8038c8db6ab872504b6b29add665f6f8f752d885; GitNexus index refreshed this session (`analyze --index-only --pdg`), CLI 1.6.12, status up-to-date.
> Evidence provenance schema 2; global dirty digest 4e43177d63e5ae9e771e0e96282f31cc48c091ea3e4007e1794e68b9e38881d0; cited-path manifest 12 sorted entries; exact generated plan path excluded.

## 1. Objective

Close Vũ's remaining S7 work without changing backend or Tuấn's shared libs:

1. A staff device configured for event A must never send a QR signed for event B to `POST /api/checkins`, and must never queue an uncached cross-event ticket.
2. The seven-row online result mapping and the token parser get explicit regression tests.
3. Full automated verification (typecheck, lint, Jest, Android export) passes, the evidence README records the result, and device-only gaps are stated plainly instead of simulated.

## 2. Current Behaviour

`StaffScannerScreen.handleToken` debounces a scanned/pasted token and calls `performScan` with the selected `eventId`, `gate`, `deviceId`, cache DB, cached public key and online flag. `[verified: mobile/app/(staff)/scanner.tsx:157-201]`

`performScan` parses the token for lookup, rejects malformed tokens, then either calls `checkInOnline` (online) or `runOffline` (offline/fallback). `[verified: mobile/src/features/scanner/scan-service.ts:345-412]`

The current gap: `performScan` never compares `parsed.eid` with `input.eventId`. Offline detects a mismatch only through `evaluateOfflineScan` when the ticket is in cache (`ticket.eventId !== payload.eid`); an uncached cross-event token is queued yellow. Online sends the token straight to the server. `[verified: mobile/src/features/scanner/scan-service.ts:359-401; mobile/src/lib/offline/verify.ts:130-146]`

`describeOnlineError` already maps `409 ALREADY_CHECKED_IN` (yellow), `409 ORDER_NOT_CONFIRMED` (red), `400`/`INVALID_QR_TOKEN` (red), `401`, `403`, `422`, `503/504` (grey) and network (grey); `201` is handled as green in `performScan`. `[verified: mobile/src/features/scanner/scan-service.ts:90-181]`

The sync screen already guards against an automatic-retry loop with a stable `online-count` key and resets it when offline or empty. `[verified: mobile/app/(staff)/sync.tsx:143-156]`

Verification commands exist: `typecheck`, `lint`, `test` in `mobile/package.json`. `[verified: mobile/package.json:5-16]`

## 3. Relevant Architecture

- Feature ownership: `mobile/src/features/scanner/**`, `mobile/src/features/sync/**`, `mobile/app/(staff)/**`. Shared auth/API/offline/realtime stay read-only (Tuấn).
- The mobile contract treats the selected event as the gate scope. The token's `eid` is only a lookup/claim until the server verifies the RSA signature and TOTP; the proposed guard uses `eid` **only to reject**, never to accept.
- Offline acceptance still requires `evaluateOfflineScan`: signature, 30s `iat`, event match against the cached ticket, `CONFIRMED` order, `PAID` status and no local duplicate. The new guard runs earlier and closes the uncached-online/cross-event path.
- No service, gateway or shared-lib change is in scope.

## 4. GitNexus Findings

- `context performScan --file mobile/src/features/scanner/scan-service.ts`: incoming `handleToken`; outgoing `parseQrTicket`, `runOffline`, `describeOnlineError`, `checkInOnline`, `markCachedTicketCheckedIn`, `serverNow`. Processes: `OnBarcodeScanned`, `StaffScannerScreen`. `[graph]`
- `impact performScan --direction upstream --depth 3 --include-tests`: **LOW**, 3 impacted, 1 direct (`handleToken` at `mobile/app/(staff)/scanner.tsx:157`), 2 affected processes. `[graph]`
- `impact parseQrTicket --direction upstream --depth 3 --include-tests`: **LOW**, 4 impacted, 1 direct (`performScan`). `[graph]`
- `impact describeOnlineError --direction upstream --depth 3 --include-tests`: **LOW**, 4 impacted, 1 direct (`performScan`). `[graph]`
- `trace handleToken performScan`: one `CALLS` hop. `[graph]`
- Related test: `mobile/src/features/scanner/__tests__/scan-service.test.ts` imports `performScan` directly; the graph does not model that Jest edge, so it is accounted for from source. `[verified]`
- Cross-module relationship: the new guard sits between `parseQrTicket` and both `checkInOnline` and `runOffline`; the only external contract affected is the staff scan result, not the sync engine. `[inferred]`

## 5. Statement-Level PDG Findings

`impact performScan --mode pdg --line 366 --direction upstream` (the online branch) reports 5 intra-procedural statements: function entry (345), `nowMs = input.nowMs ?? serverNow()` (356), `at = new Date(nowMs).toISOString()` (357), `if (!parsed)` (361) and `if (input.online)` (365). `[graph]`

Planning consequences:

- A guard placed after the `!parsed` early return and before `if (input.online)` becomes a new control dependency for **both** the online call and the offline fallback. It must therefore run at that exact seam, not inside `runOffline` only.
- The guard reads `parsed.eid` (from `parseQrTicket`) and `input.eventId` (from the screen selection). Both values already feed the branch at 365; no new data source is introduced. `[verified]`
- `impact --mode pdg --line 359/360` returned `pdg-no-block-at-line` because the parser assignment is folded into the surrounding block; the anchor at 366 is the authoritative branch slice. `[graph]`
- `pdg_query`/`explain` are not exposed by the CLI in this installation; source reads at the pinned commit were used for the branch bodies. PDG layer is present (`--pdg` index, 16,087 nodes / 33,209 edges). `[verified]`

## 6. Proposed Changes

### 6.1 `mobile/src/features/scanner/scan-service.ts` — `performScan`

- Responsibility: reject a token whose payload event differs from the selected event before any network call or queue write.
- Insert after `if (!parsed) { ... }` and before `if (input.online)`:

```ts
if (input.eventId && parsed.eid !== input.eventId) {
  return {
    ...offlineFeedback('Vé thuộc sự kiện khác', parsed.tid),
    ticketId: parsed.tid,
    at,
    queued: false,
  };
}
```

- Behaviour: red "Sai sự kiện", `queued: false`; no `checkInOnline`, no `enqueueScan`.
- Constraints: do not verify the signature here; `eid` is an untrusted claim, used only to reject. A forged token that claims the selected event still reaches server/cache verification. Keep `offlineFeedback` copy so the seven-row wording stays consistent.
- Dependencies: existing `offlineFeedback` (223-258) and `parseQrTicket` (196-206).

### 6.2 `mobile/src/features/scanner/__tests__/scan-service.test.ts`

Add focused regression coverage (no production change):

- `OTHER_EVENT` constant and mismatch cases:
  - online + `eid: OTHER_EVENT` → red "Sai sự kiện"; injected `checkIn` is **not called**.
  - offline + `eid: OTHER_EVENT` → red "Sai sự kiện"; `listQueue` stays empty even when the ticket is not cached.
- Table-driven `describeOnlineError` rows: `ALREADY_CHECKED_IN`, `ORDER_NOT_CONFIRMED`, `INVALID_QR_TOKEN`, `INVALID_TICKET_STATUS`, `401`, `403`, `422`, `503`, `NETWORK` → exact tone + title.
- `parseQrTicket`: valid base64url payload → `{ tid, eid }`; malformed token, invalid JSON, and missing `tid`/`eid` → `null`.

### 6.3 `docs/evidence/mobile/staff/README.md`

Record the automated verification result and the explicit device-only blockers. Do not add fabricated screenshots. This is documentation, not a UI change.

## 7. Implementation Sequence

1. **Guard** — edit `performScan` exactly as §6.1. Impact is LOW; the only d=1 dependent is `handleToken`, which already enforces a selected event before calling. No commit (repo rule).
2. **Tests** — add the §6.2 cases; run `bun run test -- --runInBand src/features/scanner/__tests__/scan-service.test.ts`. Watch the mismatch test fail against the pre-fix behavior if the guard is temporarily reverted (discriminating test).
3. **Evidence** — update the staff evidence README with the command results and a clearly labelled "blocked: physical device" section.
4. **Full verification** — `bun run typecheck && bun run lint && bun run test -- --runInBand`, then `bunx expo export --platform android --output-dir .expo-export-test` and remove the export directory.
5. **Graph/final review** — refresh index (`analyze --index-only --pdg`), run `detect_changes --scope all`, then `gitnexus-review` on local changes. No commit, no push.

Step notes: steps 1-3 are independently coherent; step 4 needs steps 1-3; step 5 needs the final tree. `gitnexus-work` normally commits each step, but `docs/MOBILE_AGENT_PROMPTS_3.md` rule 1 forbids commits without explicit instruction, so the executor stops at a verified working tree and reports the deviation.

## 8. Test Strategy

New scenarios (input → action → expected):

| # | Input | Action | Expected |
|---|---|---|---|
| 1 | Token `eid = OTHER_EVENT`, selected `EVENT_ID`, online, injected checkIn | `performScan` | `tone=error`, `title="Sai sự kiện"`, `checkIn` not called, queue empty |
| 2 | Same token, offline, no cached ticket | `performScan` | red mismatch, queue empty |
| 3 | `409 ALREADY_CHECKED_IN` | `describeOnlineError` | `warning`, "Vé đã được soát" |
| 4 | `409 ORDER_NOT_CONFIRMED` | `describeOnlineError` | `error`, "Đơn chưa xác nhận" |
| 5 | `400 INVALID_QR_TOKEN` / `INVALID_TICKET_STATUS` | `describeOnlineError` | `error`, "Không soát được vé" |
| 6 | `401` / `403` / `422` | `describeOnlineError` | error copy for session/role/validation |
| 7 | `503` / status `0 NETWORK` | `describeOnlineError` | `neutral`, service/network copy |
| 8 | base64url JSON `{tid,eid}` | `parseQrTicket` | returns both ids |
| 9 | `not-a-token`, invalid JSON, missing field | `parseQrTicket` | `null` |

Existing tests must stay green: offline valid/expired/malformed/no-key/uncached, online success/duplicate/network fallback/invalid, queue shape, sync engine, verify engine.

Verification commands (verified to exist): `bun run typecheck`, `bun run lint`, `bun run test -- --runInBand`, `bunx expo export --platform android --output-dir .expo-export-test`.

Device-only checks remain blocked in this environment: `adb devices` is empty and Maestro is not installed; no iOS device/emulator. The existing `mobile/e2e/staff-scan.yaml` remains the flow to run on hardware. `[verified]`

## 9. Risk and Impact Analysis

- `performScan` risk **LOW**; 1 direct dependent (`handleToken`) and 2 processes. `handleToken` already returns early when `selection.eventId` is absent (`scanner.tsx:149`), so the new guard never sees an undefined selected event from the UI. `[graph + verified]`
- Cross-event rejection uses an unverified `eid`. It can only reject; it cannot accept. A forged `eid` equal to the selected event still goes through server signature/TOTP or offline RSA verification. No auth bypass.
- Offline behaviour changes for uncached cross-event tokens: previously yellow queued, now red and not queued. This is the intended hardening; same-event uncached tickets still queue yellow.
- The mapping tests are pure and mock the network; no backend flake.
- Performance: one string comparison per scan.
- Existing `detect_changes` CRITICAL from the earlier route-file work remains a repository-level warning; this plan does not touch `app/(staff)/_layout.tsx` or `events.tsx`. Review must still account for the local untracked staff files.
- Residual risk: the sync auto-retry key remains inline UI logic without a unit test; documented in §12 rather than abstracted for a four-line guard.
- No migration, concurrency, or observability change.

## 10. Files Expected to Change

| File | Symbols | Reason |
|---|---|---|
| `mobile/src/features/scanner/scan-service.ts` | `performScan` | Add cross-event guard before online/offline dispatch |
| `mobile/src/features/scanner/__tests__/scan-service.test.ts` | test groups | Mismatch, mapping table, parser regression |
| `docs/evidence/mobile/staff/README.md` | — | Automated status + blocked device checks |

## 11. Reusable Implementation Context

```yaml
implementation_context:
  task_summary: 'Harden staff S7: reject cross-event QR before check-in, lock mapping/parser with tests, verify and document evidence.'
  acceptance_criteria:
    - 'Online cross-event token returns red "Sai sự kiện" without calling POST /api/checkins.'
    - 'Offline cross-event token is not queued, even when absent from cache.'
    - 'Seven-row online mapping and parseQrTicket have explicit tests.'
    - 'typecheck, lint, Jest and Android export are green.'
    - 'No commit/push; device-only evidence is reported as blocked, not fabricated.'

  evidence_provenance:
    schema_version: 2
    head_commit: '8038c8db6ab872504b6b29add665f6f8f752d885'
    generated_plan_path: 'docs/plans/2026-11-28-gitnexus-plan-staff-gate-s7-hardening.md'
    global_dirty_digest:
      algorithm: 'sha256'
      canonicalization: 'gitnexus-evidence-provenance-v2 NUL-framed UTF-8 records'
      value: '4e43177d63e5ae9e771e0e96282f31cc48c091ea3e4007e1794e68b9e38881d0'
    cited_path_manifest:
      - path: 'docs/MOBILE_APP_TEAM_SPLIT_3.md'
        object_kind: { head: 'regular', index: 'regular', worktree: 'regular', untracked: 'absent' }
        state: 'clean'
        rename_from: null
        rename_to: null
        head_digest: 'sha256:90d83c3fd0c7db5ef47f200070c6040209445d0196074323940a63b8a7b2bdc2'
        index_digest: 'sha256:90d83c3fd0c7db5ef47f200070c6040209445d0196074323940a63b8a7b2bdc2'
        worktree_digest: 'sha256:90d83c3fd0c7db5ef47f200070c6040209445d0196074323940a63b8a7b2bdc2'
        untracked_digest: 'absent'
      - path: 'docs/evidence/mobile/staff/README.md'
        object_kind: { head: 'absent', index: 'absent', worktree: 'absent', untracked: 'regular' }
        state: 'untracked'
        rename_from: null
        rename_to: null
        head_digest: 'absent'
        index_digest: 'absent'
        worktree_digest: 'absent'
        untracked_digest: 'sha256:a95b9f3c896744bf3a719bd7b37abd65c5018b86508687a6165065c9f0a5556a'
      - path: 'mobile/app/(staff)/scanner.tsx'
        object_kind: { head: 'absent', index: 'absent', worktree: 'absent', untracked: 'regular' }
        state: 'untracked'
        rename_from: null
        rename_to: null
        head_digest: 'absent'
        index_digest: 'absent'
        worktree_digest: 'absent'
        untracked_digest: 'sha256:5d85a65f70abc73a2cc91c5361ed4984d9e88aed5adb32d71a6b9dc95717a6a4'
      - path: 'mobile/app/(staff)/sync.tsx'
        object_kind: { head: 'absent', index: 'absent', worktree: 'absent', untracked: 'regular' }
        state: 'untracked'
        rename_from: null
        rename_to: null
        head_digest: 'absent'
        index_digest: 'absent'
        worktree_digest: 'absent'
        untracked_digest: 'sha256:6cf1102e10ca5b143cd83955637a77f87ad5548d55d9a261433a43cc8ed55fd6'
      - path: 'mobile/e2e/staff-scan.yaml'
        object_kind: { head: 'absent', index: 'absent', worktree: 'absent', untracked: 'regular' }
        state: 'untracked'
        rename_from: null
        rename_to: null
        head_digest: 'absent'
        index_digest: 'absent'
        worktree_digest: 'absent'
        untracked_digest: 'sha256:f17abd43f6104f5fc467dd277666f38487d276bd1429bcab945d6cd1af9505c7'
      - path: 'mobile/package.json'
        object_kind: { head: 'regular', index: 'regular', worktree: 'regular', untracked: 'absent' }
        state: 'clean'
        rename_from: null
        rename_to: null
        head_digest: 'sha256:598121a8ddbf9679265a51aa60d5f5b2026a9faeb718bf02aee601299ca619b9'
        index_digest: 'sha256:598121a8ddbf9679265a51aa60d5f5b2026a9faeb718bf02aee601299ca619b9'
        worktree_digest: 'sha256:598121a8ddbf9679265a51aa60d5f5b2026a9faeb718bf02aee601299ca619b9'
        untracked_digest: 'absent'
      - path: 'mobile/src/api/errors.ts'
        object_kind: { head: 'regular', index: 'regular', worktree: 'regular', untracked: 'absent' }
        state: 'clean'
        rename_from: null
        rename_to: null
        head_digest: 'sha256:f622ef77bfb6c6b0d553410419108c3cf7bcf45a0864aaf4ff365bec18c65ad6'
        index_digest: 'sha256:f622ef77bfb6c6b0d553410419108c3cf7bcf45a0864aaf4ff365bec18c65ad6'
        worktree_digest: 'sha256:f622ef77bfb6c6b0d553410419108c3cf7bcf45a0864aaf4ff365bec18c65ad6'
        untracked_digest: 'absent'
      - path: 'mobile/src/features/scanner/__tests__/scan-service.test.ts'
        object_kind: { head: 'absent', index: 'absent', worktree: 'absent', untracked: 'regular' }
        state: 'untracked'
        rename_from: null
        rename_to: null
        head_digest: 'absent'
        index_digest: 'absent'
        worktree_digest: 'absent'
        untracked_digest: 'sha256:acc097235a7866aca2aae5e5cc0513de4f9d6befd96b86a75686f9ad179c4f24'
      - path: 'mobile/src/features/scanner/scan-service.ts'
        object_kind: { head: 'absent', index: 'absent', worktree: 'absent', untracked: 'regular' }
        state: 'untracked'
        rename_from: null
        rename_to: null
        head_digest: 'absent'
        index_digest: 'absent'
        worktree_digest: 'absent'
        untracked_digest: 'sha256:593ed48fa9c40f8fdd62f1b213e547595ffb568181781ebdba2cdfaece249a01'
      - path: 'mobile/src/lib/offline/cache.ts'
        object_kind: { head: 'regular', index: 'regular', worktree: 'regular', untracked: 'absent' }
        state: 'clean'
        rename_from: null
        rename_to: null
        head_digest: 'sha256:9a526e003275d90da9fa4d681e54e51fc95c9faee16fef78f0ef506de9b52cf7'
        index_digest: 'sha256:9a526e003275d90da9fa4d681e54e51fc95c9faee16fef78f0ef506de9b52cf7'
        worktree_digest: 'sha256:9a526e003275d90da9fa4d681e54e51fc95c9faee16fef78f0ef506de9b52cf7'
        untracked_digest: 'absent'
      - path: 'mobile/src/lib/offline/queue.ts'
        object_kind: { head: 'regular', index: 'regular', worktree: 'regular', untracked: 'absent' }
        state: 'clean'
        rename_from: null
        rename_to: null
        head_digest: 'sha256:73e7fedccc896bdfcf96bb97678fbdbf049ddc44cac23d3ee9fdc836953c2f81'
        index_digest: 'sha256:73e7fedccc896bdfcf96bb97678fbdbf049ddc44cac23d3ee9fdc836953c2f81'
        worktree_digest: 'sha256:73e7fedccc896bdfcf96bb97678fbdbf049ddc44cac23d3ee9fdc836953c2f81'
        untracked_digest: 'absent'
      - path: 'mobile/src/lib/offline/verify.ts'
        object_kind: { head: 'regular', index: 'regular', worktree: 'regular', untracked: 'absent' }
        state: 'clean'
        rename_from: null
        rename_to: null
        head_digest: 'sha256:408e4c83d48a8cad2bf0d27abce88248f33b44daeb6c3f52bab4660a0f1b9b17'
        index_digest: 'sha256:408e4c83d48a8cad2bf0d27abce88248f33b44daeb6c3f52bab4660a0f1b9b17'
        worktree_digest: 'sha256:408e4c83d48a8cad2bf0d27abce88248f33b44daeb6c3f52bab4660a0f1b9b17'
        untracked_digest: 'absent'

  primary_symbols:
    - symbol: 'performScan'
      file: 'mobile/src/features/scanner/scan-service.ts'
      lines: '345-412'
      role: 'Single scan decision; gains the cross-event guard'
    - symbol: 'parseQrTicket'
      file: 'mobile/src/features/scanner/scan-service.ts'
      lines: '196-206'
      role: 'Reads tid/eid for lookup; never grants trust'
    - symbol: 'describeOnlineError'
      file: 'mobile/src/features/scanner/scan-service.ts'
      lines: '90-181'
      role: 'Seven-row online result mapping'
    - symbol: 'handleToken'
      file: 'mobile/app/(staff)/scanner.tsx'
      lines: '157-201'
      role: 'Only caller of performScan; supplies selected event/gate/device'

  related_symbols:
    - symbol: 'runOffline'
      relationship: 'CALLS'
      relevance: 'Offline/fallback path; receives parsed.tid after the guard'
    - symbol: 'offlineFeedback'
      relationship: 'CALLS'
      relevance: 'Reused for the "Sai sự kiện" copy'
    - symbol: 'evaluateOfflineScan'
      relationship: 'CALLS'
      relevance: 'Offline trust decision; keeps cached-event check'
    - symbol: 'enqueueScan'
      relationship: 'CALLS'
      relevance: 'Must not run for a cross-event token'
    - symbol: 'checkInOnline'
      relationship: 'CALLS'
      relevance: 'Must not run for a cross-event token'
    - symbol: 'markCachedTicketCheckedIn'
      relationship: 'CALLS'
      relevance: 'Online success cache catch-up'
    - symbol: 'scan-service.test.ts'
      relationship: 'test-of'
      relevance: 'Regression coverage for guard, mapping, parser'

  execution_path:
    - 'Camera/manual input -> handleToken debounce (3s per token, busy ref)'
    - 'handleToken -> performScan with selected eventId/gate/deviceId'
    - 'performScan -> parseQrTicket; malformed -> red'
    - 'performScan -> [new] parsed.eid !== input.eventId -> red "Sai sự kiện", return'
    - 'performScan -> online -> checkInOnline -> success/red/yellow/grey'
    - 'performScan -> offline/network fallback -> runOffline -> evaluateOfflineScan -> queue yellow or red'

  pdg_constraints:
    - description: 'The online branch and the offline fallback are both control-dependent on the parsed-token guard.'
      affected_statements:
        - 'mobile/src/features/scanner/scan-service.ts:361'
        - 'mobile/src/features/scanner/scan-service.ts:365'
        - 'mobile/src/features/scanner/scan-service.ts:401'
      implementation_consequence: 'Insert the event guard between the !parsed return and if (input.online); do not put it only inside runOffline.'
    - description: 'parseQrTicket produces the only untrusted tid/eid used before verification.'
      affected_statements:
        - 'mobile/src/features/scanner/scan-service.ts:359'
        - 'mobile/src/features/scanner/scan-service.ts:394'
        - 'mobile/src/features/scanner/scan-service.ts:408'
      implementation_consequence: 'Use parsed.eid only for rejection; keep parsed.tid for cache lookup and error copy.'

  architectural_patterns:
    - pattern: 'Feature-local pure decision + injected network seam'
      example_location: 'mobile/src/features/scanner/scan-service.ts performScan(input.checkIn)'
      usage_guidance: 'Keep tests on performScan with an injected CheckInOnline; do not mock global fetch.'
    - pattern: 'Vietnamese result feedback with tone + beeps + vibrate'
      example_location: 'mobile/src/features/scanner/scan-service.ts describeOnlineError'
      usage_guidance: 'Reuse offlineFeedback for the mismatch copy; keep tone/beep semantics.'

  files_to_modify:
    - file: 'mobile/src/features/scanner/scan-service.ts'
      symbols: ['performScan']
      intended_change: 'Add cross-event guard before online/offline dispatch.'
    - file: 'mobile/src/features/scanner/__tests__/scan-service.test.ts'
      symbols: ['describe blocks']
      intended_change: 'Add mismatch, mapping-table and parser tests.'
    - file: 'docs/evidence/mobile/staff/README.md'
      symbols: []
      intended_change: 'Record automated verification and blocked device checks.'

  tests:
    - file: 'mobile/src/features/scanner/__tests__/scan-service.test.ts'
      scenarios:
        - 'online token eid=OTHER_EVENT -> red "Sai sự kiện", checkIn not called'
        - 'offline token eid=OTHER_EVENT without cache -> red, queue empty'
        - '409 ALREADY_CHECKED_IN -> warning "Vé đã được soát"'
        - '409 ORDER_NOT_CONFIRMED -> error "Đơn chưa xác nhận"'
        - '400 INVALID_QR_TOKEN and INVALID_TICKET_STATUS -> error "Không soát được vé"'
        - '401 -> "Phiên đã hết hạn"; 403 -> "Không có quyền"; 422 -> "Dữ liệu không hợp lệ"'
        - '503/504 and status 0 NETWORK -> neutral service/network copy'
        - 'parseQrTicket valid base64url -> ids; malformed/invalid/missing -> null'

  verification_commands:
    - 'bun run typecheck'
    - 'bun run lint'
    - 'bun run test -- --runInBand'
    - 'bunx expo export --platform android --output-dir .expo-export-test'

  risks:
    - 'LOW impact: one direct caller (handleToken); no shared-lib or backend change.'
    - 'Cross-event guard relies on non-empty selected eventId; the screen enforces it.'
    - 'Offline uncached cross-event tokens change from yellow queue to red rejection (intended).'
    - 'detect_changes CRITICAL from earlier route work still applies to the local tree.'
    - 'Device-only camera/beep/airplane tests remain unexecuted in this environment.'

  assumptions:
    - 'The signed payload eid is the ticket event id; verify against parseQrTicket and the backend token contract before coding.'
    - 'The staff screen cannot call performScan without selection.eventId (scanner.tsx early return).'
    - 'Jest Node crypto + injected checkIn are sufficient for the new cases; no network is needed.'

  open_questions:
    - 'Should the mismatch copy also show the event name? Deferred; ticket suffix is enough for the gate.'
    - 'Should the sync auto-retry key get a pure helper test? Deferred; current guard is four lines and commented.'
    - 'Can physical-device evidence be produced in this environment? No — adb has no device and Maestro is absent.'

  avoid:
    - 'Do not modify services/**, gateway/**, or mobile/src/lib/**.'
    - 'Do not weaken or delete the existing offline/online/queue tests.'
    - 'Do not verify the QR signature in the new guard; rejection only.'
    - 'Do not queue a cross-event token, online or offline.'
    - 'Do not add dependencies or a second validation path.'
    - 'Do not commit/push; the team prompt forbids it without explicit instruction.'
```

## 12. Assumptions and Open Questions

Assumptions: the token's `eid` is the event id (confirmed by `parseQrTicket` and the server contract); the staff UI never calls `performScan` without a selected event; Node's crypto in Jest and the injected `checkIn` seam are enough. `[verified]`

Open questions / deferred: whether to show the event name in the mismatch copy; whether to extract the sync auto-retry key for a unit test; physical-device evidence. Device testing is **blocked**: `adb devices` returned none and `maestro` is not installed. The Maestro flow and evidence checklist exist but cannot be executed here. `[verified]`

Explicitly deferred follow-ups: real iOS/Android screenshots and 10s offline→sync recording; hardware camera/silent-mode/airplane-mode checklist; performance profiling. These are not silently marked done.

## 13. Definition of Done

- [ ] Cross-event online scan returns red "Sai sự kiện" and never calls `POST /api/checkins`.
- [ ] Cross-event offline scan is not queued, cached or not.
- [ ] Seven-row mapping + parser regression tests pass.
- [ ] `bun run typecheck`, `bun run lint`, `bun run test -- --runInBand` and Android export are green.
- [ ] No token/QR logging or persistence added; no new dependency.
- [ ] Staff evidence README states the verified commands and the blocked device checks.
- [ ] `detect_changes`/review completed; remaining CRITICAL route-file warning documented.
- [ ] No commit/push.
