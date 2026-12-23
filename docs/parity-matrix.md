# Web ↔ mobile parity

Capability parity, not pixel parity. Any deliberate difference is listed as an
exception with the reason.

| Capability | Web | Mobile | Notes |
| --- | --- | --- | --- |
| Attendee registration | `/register` | `/(auth)/register` | Public registration always creates ATTENDEE |
| Attendee tickets + 30s QR | `/my/tickets`, `/my/tickets/:id` | Tickets tab + ticket detail | Owner-only API access |
| Attendee live Q&A | `/my/live/:sessionId?tab=qa` | Attendee live Q&A | Checked-in tickets only |
| Attendee polls | `/my/live/:sessionId?tab=polls` | Attendee live polls | One vote per attendee |
| Attendee quiz | `/my/live/:sessionId?tab=quiz` | Attendee live quiz | Leaderboard after reveal |
| Invite preview + redeem | `/join/:code` | `qevent://join/<code>`, code entry in tickets | Raw code returned once |
| Organizer dashboard | `/dashboard` | `(organizer)/(tabs)/dashboard` | Event-scoped stats |
| Events CRUD | `/events`, `/events/new`, event tabs | `(organizer)/(tabs)/events`, `(organizer)/events/**` | Create, edit, rooms, sessions, ticket types |
| Host/staff assignment | Event “Đội ngũ” tab | `(organizer)/events/[id]/team` | Organizer-only writes |
| Managed HOST/STAFF accounts | `/team` | Team screen in organizer event | Initial password, no email delivery |
| Invite management | Event “Lời mời” tab | `(organizer)/events/[id]/invites` | Create, list, revoke, share |
| Orders | `/orders`, `/orders/:id` | `(organizer)/orders`, `(organizer)/orders/[id]` | Event-scoped, cursor pagination |
| Tickets admin + QR | `/tickets`, `/tickets/:id` | `(organizer)/(tabs)/tickets`, `(organizer)/tickets/[id]` | Reveal uses the same 30s token |
| Check-in feed + stats | `/checkins` | `(organizer)/(tabs)/checkins` | Scanner/sync reuse the shared staff screens |
| Scanner + sync screen | `/scan`, `/sync` | `(staff)/scanner`, `(staff)/(tabs)/sync`, `(organizer)/scanner`, `(organizer)/sync` | Shared screen code; each role has its own route copy. Web scans online only; the offline queue is mobile-only and `/sync` explains the limit. Event assignment enforced server-side |
| Host Q&A/polls/quiz controls | `/engagement/:sessionId` | `(host)/(tabs)/engagement` | Assigned events only |
| Presenter wall | `/present/:sessionId` | Remote link to web | **Exception:** projected wall stays web |
| Account | `/settings` | Role-specific profile tabs | Logout clears token |

## Exceptions

- The projected presenter wall is a large-screen surface. Mobile hosts get the
  same controls and a link to open the wall on web; rendering the wall on a
  phone is not a parity requirement.
- Web cannot block OS screenshots. It shows the rotating token and countdown
  and documents the limit. Mobile relies on the platform screenshot policy and
  never stores the raw token beyond the QR screen.
- Push notifications and email delivery are not implemented on either surface.

## Security invariants

- Public registration cannot create HOST, STAFF or ORGANIZER.
- Invite codes are hashed at rest, returned once, rate-limited, revocable and
  never written to request logs.
- STAFF access is event-scoped in event-service; UI filtering is never the
  authorization boundary.
- Gate access checks fail closed with 503, never 403, when event-service is
  unavailable, so offline queue rows are not discarded.
- The QR token is bound to one ticket and event and expires after 30 seconds.
