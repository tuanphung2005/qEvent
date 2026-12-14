/**
 * GENERATED FILE — do not edit. Run `bun run gen:api` instead.
 * Source: services/{event,admission,engagement}-service/openapi.json
 */
export interface paths {
    "/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Report service and database readiness */
        get: operations["getHealth"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/public/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List events that are currently on sale
         * @description Anonymous catalogue. Returns only published, future events whose sales window is open.
         */
        get: operations["listPublicEvents"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List events
         * @description Public. Returns events ordered by start time.
         */
        get: operations["listEvents"];
        put?: never;
        /**
         * Create an event with optional rooms, sessions and ticket types
         * @description Requires the ORGANIZER role. `startTime` must be before `endTime` and must not be in the past, otherwise `422 INVALID_EVENT_TIME` is returned.
         */
        post: operations["createEvent"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/events/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get an event with rooms, sessions and ticket types */
        get: operations["getEvent"];
        put?: never;
        post?: never;
        /**
         * Delete an event
         * @description Requires the ORGANIZER role. Rooms, sessions, ticket types, reservations and assignments are removed with the event. Refused with 409 when any ticket was sold or any seat is still held, because admission orders and tickets reference the event.
         */
        delete: operations["deleteEvent"];
        options?: never;
        head?: never;
        /**
         * Update an event
         * @description Requires the ORGANIZER role. Capacity cannot be lowered below the number of reserved seats.
         */
        patch: operations["updateEvent"];
        trace?: never;
    };
    "/api/events/{id}/rooms/{roomId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Update a room */
        patch: operations["updateRoom"];
        trace?: never;
    };
    "/api/events/{id}/sessions/{sessionId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update a session, including its live flag
         * @description Partial update. When either time is supplied the merged start/end must still be valid. `isLive` toggles attendee interaction for that session.
         */
        patch: operations["updateSession"];
        trace?: never;
    };
    "/api/events/{id}/ticket-types/{ticketTypeId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update a ticket type
         * @description `quota` cannot be lower than the number of tickets already sold.
         */
        patch: operations["updateTicketType"];
        trace?: never;
    };
    "/api/events/{id}/rooms": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Add a room to an event */
        post: operations["addRoom"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/events/{id}/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Add a session to an event */
        post: operations["addSession"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/events/{id}/ticket-types": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Add a ticket type to an event */
        post: operations["addTicketType"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/events/{id}/hosts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List hosts assigned to an event */
        get: operations["listEventHosts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/events/{id}/hosts/{userId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Assign a HOST to an event */
        put: operations["assignEventHost"];
        post?: never;
        /** Remove a HOST from an event */
        delete: operations["unassignEventHost"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/events/{id}/staff": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List staff assigned to an event */
        get: operations["listEventStaff"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/events/{id}/staff/{userId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Assign a STAFF account to an event */
        put: operations["assignEventStaff"];
        post?: never;
        /** Remove a STAFF account from an event */
        delete: operations["unassignEventStaff"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/internal/reservations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Atomically hold seats for an order
         * @description Used by the Admission Service saga. The operation is idempotent per `operationId`: replaying the same payload returns the stored reservation, while a different payload returns `409 IDEMPOTENCY_CONFLICT`. Capacity is enforced with conditional updates on the event and ticket type inside one transaction, so concurrent callers cannot oversell.
         */
        post: operations["createReservation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/internal/reservations/{operationId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Release a reservation and return its seats
         * @description Compensating action for the Admission saga. Releasing an already released reservation is idempotent and does not decrement the counters twice.
         */
        delete: operations["releaseReservation"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/internal/events/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read event metadata for another service */
        get: operations["getInternalEvent"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/internal/events/{id}/access": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Check whether a HOST or STAFF may operate an event
         * @description ORGANIZER always passes. HOST and STAFF are checked against their event assignments. Admission calls this before a gate mutation.
         */
        get: operations["checkEventAccess"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/internal/sessions/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read session metadata and its live flag */
        get: operations["getInternalSession"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/internal/users/{userId}/assignments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List the events a HOST or STAFF is assigned to
         * @description Admission calls this before deleting a managed account so the organizer can be warned.
         */
        get: operations["listUserAssignments"];
        put?: never;
        post?: never;
        /**
         * Remove every event assignment for a user
         * @description Called by admission before it deletes a managed HOST or STAFF account.
         */
        delete: operations["clearUserAssignments"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Return the authenticated user
         * @description Restores the staff web session after a reload. The role always comes from the database, not from client input.
         */
        get: operations["getCurrentUser"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/register": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Register an attendee
         * @description Creates an ATTENDEE account and returns a JWT. The optional `role` field is ignored.
         */
        post: operations["register"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Log in and issue a JWT */
        post: operations["login"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/users": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List accounts for organizer assignment pickers
         * @description Requires ORGANIZER. Returns id, email, full name and role only; credentials and hashes are never exposed.
         */
        get: operations["listUsers"];
        put?: never;
        /**
         * Create a HOST or STAFF account
         * @description Requires ORGANIZER. Public registration can only create ATTENDEE accounts; organizers create the staff and host accounts they later assign to events.
         */
        post: operations["createManagedUser"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/users/{id}/assignments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List the events a managed account is assigned to
         * @description Requires ORGANIZER. Proxies event-service assignment data so the console can warn before deleting the account.
         */
        get: operations["listManagedUserAssignments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/users/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Delete a managed HOST or STAFF account
         * @description Requires ORGANIZER. Event assignments are cleared first. Accounts that own orders or tickets are refused with 409 so financial history is never deleted.
         */
        delete: operations["deleteManagedUser"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/orders": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List orders for an event (staff)
         * @description Requires STAFF or ORGANIZER. Filters by status and searches by order id, attendee email or name. Cursor pagination.
         */
        get: operations["listOrders"];
        put?: never;
        /**
         * Place a ticket order through the Event Service saga
         * @description Requires a unique `Idempotency-Key` per user. Replaying the same key and payload returns the stored result; reusing it with a different payload returns `409 IDEMPOTENCY_CONFLICT`. When the downstream result is unknown (timeout or 5xx), the order stays pending and the response is `202` with `Location` for polling.
         */
        post: operations["placeOrder"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/orders/my": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List the caller's orders
         * @description Cursor-paginated order history for the authenticated attendee.
         */
        get: operations["listMyOrders"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/orders/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get an order and its tickets
         * @description Attendees can read only their own orders; STAFF and ORGANIZER can read any order.
         */
        get: operations["getOrder"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/orders/{id}/refund-quote": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Quote the refund for cancelling a confirmed order
         * @description Applies the event-start policy (>=7 days: 100%, 3-7 days: 50%, <3 days: 0%) and rejects orders with a checked-in ticket.
         */
        get: operations["getRefundQuote"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/orders/{id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Cancel an unpaid order or refund a confirmed one
         * @description PENDING/PENDING_PAYMENT orders cancel immediately and release the reservation. CONFIRMED orders apply the refund policy, call the payment gateway refund, cancel the tickets and release quota. A checked-in ticket returns 409.
         */
        post: operations["cancelOrder"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/orders/{id}/approve-refund": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Approve a pending manual refund (organizer) */
        post: operations["approveRefund"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/payments/providers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List configured payment providers
         * @description Only providers with complete credentials on this deployment are returned. There is no sandbox fallback.
         */
        get: operations["getPaymentProviders"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/payments/transactions/{transactionId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Load a payment transaction for the order owner
         * @description Used by the provider return page; the return URL is never trusted for state.
         */
        get: operations["getPaymentTransaction"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/payments/payos/webhook": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * PayOS payment webhook
         * @description Public server-to-server webhook. The signature is HMAC-SHA256 over the sorted data fields; a 2xx stops retries.
         */
        post: operations["payosWebhook"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/payments/momo/ipn": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * MoMo IPN callback
         * @description Public server-to-server callback. MoMo does not depend on the response body; a 2xx stops retries.
         */
        post: operations["momoIpn"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tickets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List tickets for an event (staff)
         * @description Requires STAFF or ORGANIZER. Filters by status and searches by ticket id, attendee email or name. Attendees must use `/api/tickets/my`.
         */
        get: operations["listStaffTickets"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tickets/my": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the caller's tickets */
        get: operations["listMyTickets"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tickets/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get a ticket with its order and check-in logs (staff)
         * @description Requires STAFF or ORGANIZER. QR secrets are never returned; use `/api/tickets/{id}/qr-token` to reveal a fresh token.
         */
        get: operations["getStaffTicket"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tickets/{id}/qr-token": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Issue a dynamic QR token
         * @description Only the ticket owner or STAFF/ORGANIZER may request it. The token expires after 30 seconds and is bound to the ticket and event.
         */
        get: operations["getTicketQrToken"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/qr/public-key": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Public key for offline QR verification
         * @description Public by design: staff devices cache this key before losing network so they can verify the RSA signature on a scanned ticket. The private key never leaves the service.
         */
        get: operations["getQrPublicKey"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/checkins": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List the check-in feed for an event (staff)
         * @description Requires STAFF or ORGANIZER. Newest first; filter by `since` and gate (deviceId). Cursor pagination.
         */
        get: operations["listCheckins"];
        put?: never;
        /**
         * Check in one ticket online
         * @description Requires STAFF or ORGANIZER. Verifies the RSA signature and the 30-second TOTP before a compare-and-set update from PAID to CHECKED_IN. When `eventId` is sent, a ticket from another event is rejected with `EVENT_MISMATCH`. Concurrent scans accept exactly one request.
         */
        post: operations["checkIn"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/checkins/sync-offline": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Synchronize offline check-in logs
         * @description Requires STAFF or ORGANIZER. Scans are applied in chronological order and must belong to `eventId`; a ticket from another event is reported as ERROR/EVENT_MISMATCH. When a log carries `qrToken`, its RSA signature and TOTP are verified at `scannedAt`; a bad token is reported as ERROR/INVALID_QR_TOKEN and never checks anyone in. Timestamps more than 5 minutes in the future are rejected. The first scan per ticket wins; later scans are reported as CONFLICT. Replayed scans are reported as DUPLICATE and do not change state.
         */
        post: operations["syncOfflineCheckins"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/checkins/stats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Dashboard counters for an event (staff)
         * @description Requires STAFF or ORGANIZER. `byGate` groups check-in logs by deviceId; scanners should send a stable value such as `gate-1`.
         */
        get: operations["getCheckinStats"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/invites": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List invite metadata for an event
         * @description Requires ORGANIZER, or a HOST/STAFF assigned to the event. Raw codes are never returned.
         */
        get: operations["listInvites"];
        put?: never;
        /**
         * Create an invite code for an event
         * @description Requires ORGANIZER, or a HOST/STAFF assigned to the event. The ticket type must be zero-price. The raw code is returned once; only a SHA-256 hash is stored.
         */
        post: operations["createInvite"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/invites/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Revoke an invite
         * @description The creator or an organizer may revoke it. Tickets already issued stay valid.
         */
        delete: operations["revokeInvite"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/invites/{code}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Preview an invite without signing in
         * @description Returns event name, venue, time and ticket type only. No attendee data. Expired, revoked and exhausted invites return 410.
         */
        get: operations["previewInvite"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/invites/{code}/redeem": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Redeem an invite for one free ticket
         * @description Requires ATTENDEE. Idempotent per attendee and invite. Uses the normal order saga and claims one invite use inside the ticket transaction.
         */
        post: operations["redeemInvite"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/internal/tickets/verify-access": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Check whether a user checked in to an event
         * @description Used by the Engagement Service to enforce BR-6. Requires the shared service token instead of a user JWT.
         */
        get: operations["verifyAccess"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/sessions/{sessionId}/questions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List questions for a session ordered by upvotes */
        get: operations["listQuestions"];
        put?: never;
        /**
         * Ask a question in a live session
         * @description Requires BR-6: the session must be live and the caller must have checked in to the session's real event. The event id is resolved from Event Service, never accepted from the client.
         */
        post: operations["createQuestion"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/questions/{questionId}/votes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Toggle an upvote on a question
         * @description Requires BR-6 against the question's session. Calling it twice removes the vote.
         */
        put: operations["toggleQuestionVote"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/questions/{questionId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Delete a question (host only)
         * @description Soft delete: the question and its votes stay in the database and appear in `deletedQuestions` for hosts.
         */
        delete: operations["deleteQuestion"];
        options?: never;
        head?: never;
        /**
         * Edit a question's text (host only)
         * @description Staff and organizers can reword a question; votes and author are kept.
         */
        patch: operations["updateQuestion"];
        trace?: never;
    };
    "/api/questions/{questionId}/restore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Restore a soft-deleted question (host only) */
        post: operations["restoreQuestion"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/sessions/{sessionId}/polls": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List polls for a session */
        get: operations["listPolls"];
        put?: never;
        /** Create a poll (host only) */
        post: operations["createPoll"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/polls/{pollId}/vote": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Cast, switch, or remove a poll vote
         * @description Requires BR-6 against the poll's session. Voting on a closed poll returns 400.
         */
        post: operations["votePoll"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/polls/{pollId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Delete a poll (host only)
         * @description Soft delete: the poll keeps its options and votes and appears in `deletedPolls` for hosts.
         */
        delete: operations["deletePoll"];
        options?: never;
        head?: never;
        /**
         * Edit a poll or open/close it (host only)
         * @description Sending `options` replaces the option set and clears its votes, because votes are attached to option ids.
         */
        patch: operations["updatePoll"];
        trace?: never;
    };
    "/api/polls/{pollId}/restore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Restore a soft-deleted poll (host only) */
        post: operations["restorePoll"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/sessions/{sessionId}/game": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read the game for a session
         * @description Hosts also receive the editable question list and the soft-deleted questions; attendees get counters only.
         */
        get: operations["getSessionGame"];
        put?: never;
        /** Create or return the session's quiz game (host only) */
        post: operations["createSessionGame"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/game/{gameId}/settings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Choose what attendee phones show during a quiz */
        patch: operations["updateGameSettings"];
        trace?: never;
    };
    "/api/game/{gameId}/question": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Add a question while the game is WAITING (host only) */
        post: operations["addGameQuestion"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/game/{gameId}/question/{questionId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Delete a quiz question while WAITING (host only)
         * @description Soft delete: the question and its answers stay in the database and can be restored from `deletedQuestions`.
         */
        delete: operations["deleteGameQuestion"];
        options?: never;
        head?: never;
        /** Edit a quiz question while WAITING (host only) */
        patch: operations["updateGameQuestion"];
        trace?: never;
    };
    "/api/game/{gameId}/question/{questionId}/restore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Restore a soft-deleted quiz question while WAITING (host only) */
        post: operations["restoreGameQuestion"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/game/{gameId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read game state (hosts also see correct answers)
         * @description Attendees never receive `correctOption` before ROUND_REVEALED; hosts receive the full question list plus soft-deleted ones.
         */
        get: operations["getGame"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/game/{gameId}/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Start the first question (host only, CAS) */
        post: operations["startGame"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/game/{gameId}/reveal": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reveal the correct answer (host only, CAS) */
        post: operations["revealGameAnswer"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/game/{gameId}/next": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Advance to the next question (host only, CAS) */
        post: operations["nextGameQuestion"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/game/{gameId}/end": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Finish the game (host only) */
        post: operations["endGame"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/game/{gameId}/restart": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Replay a finished round (host only)
         * @description Returns the game to WAITING with index 0 and clears the previous answers and scores; questions are kept.
         */
        post: operations["restartGame"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/game/{gameId}/answer": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Submit an answer for the active question
         * @description Requires BR-6. Identity comes from the JWT and timing from the server; `userId` and `responseTimeMs` in the body are ignored.
         */
        post: operations["submitGameAnswer"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/game/{gameId}/leaderboard": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read the game leaderboard */
        get: operations["getGameLeaderboard"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/sessions/{sessionId}/stats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Dashboard counters for a session (host only) */
        get: operations["getSessionStats"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        ErrorBody: {
            /** @example SOLD_OUT */
            code: string;
            /** @example Ticket type or event capacity is exhausted */
            message: string;
        };
        ValidationError: {
            /** @example validation */
            type: string;
            /** @example body */
            on: string;
            /** @example /maxCapacity */
            property: string;
            /** @example Expected number to be greater or equal to 1 */
            message: string;
            summary?: string;
            expected?: {
                [key: string]: unknown;
            };
            found?: {
                [key: string]: unknown;
            };
            errors?: {
                [key: string]: unknown;
            }[];
        };
        HealthResponse: {
            /** @enum {string} */
            status: "ok" | "degraded";
            /** @example event-service */
            service: string;
            /** @enum {string} */
            database: "ok" | "unavailable";
        };
        Room: {
            /** Format: uuid */
            id: string;
            /** @example Main Hall */
            name: string;
            /** @example 500 */
            capacity: number;
        };
        Session: {
            /** Format: uuid */
            id: string;
            /** @example Opening Keynote */
            title: string;
            /** @example Alex Nguyen */
            speaker: string;
            /** Format: date-time */
            startTime: string;
            /** Format: date-time */
            endTime: string;
            isLive: boolean;
        };
        TicketType: {
            /** Format: uuid */
            id: string;
            /** @example Standard */
            name: string;
            /** @example 25 */
            price: number;
            /** @example 500 */
            quota: number;
            /** @example 12 */
            soldCount: number;
            /** @example 488 */
            available: number;
        };
        Event: {
            /** Format: uuid */
            id: string;
            /** @example Tech Summit Vietnam 2026 */
            name: string;
            /** @example Saigon Exhibition and Convention Center */
            venue: string;
            /** Format: date-time */
            startTime: string;
            /** Format: date-time */
            endTime: string;
            /** @example 500 */
            maxCapacity: number;
            /** @example 12 */
            reservedCount: number;
            /**
             * @example PUBLISHED
             * @enum {string}
             */
            status: "DRAFT" | "PUBLISHED" | "SALES_CLOSED";
            /** Format: date-time */
            salesStartAt: string | null;
            /** Format: date-time */
            salesEndAt: string | null;
            /** Format: date-time */
            createdAt: string;
            rooms: components["schemas"]["Room"][];
            sessions: components["schemas"]["Session"][];
            ticketTypes: components["schemas"]["TicketType"][];
        };
        EventResponse: {
            event: components["schemas"]["Event"];
        };
        EventListResponse: {
            events: components["schemas"]["Event"][];
        };
        EventHost: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            userId: string;
            /** Format: date-time */
            createdAt: string;
        };
        EventHostListResponse: {
            /** Format: uuid */
            eventId: string;
            hosts: components["schemas"]["EventHost"][];
        };
        EventHostResponse: {
            host: components["schemas"]["EventHost"];
        };
        EventStaff: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            userId: string;
            /** Format: date-time */
            createdAt: string;
        };
        EventStaffListResponse: {
            /** Format: uuid */
            eventId: string;
            staff: components["schemas"]["EventStaff"][];
        };
        EventStaffResponse: {
            staff: components["schemas"]["EventStaff"];
        };
        EventAccessResponse: {
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            userId: string;
            /** @enum {string} */
            role: "HOST" | "STAFF" | "ORGANIZER";
            allowed: boolean;
        };
        UserAssignment: {
            /** Format: uuid */
            eventId: string;
            /** @example Tech Summit Vietnam 2026 */
            eventName: string;
            /** @enum {string} */
            role: "HOST" | "STAFF";
        };
        UserAssignmentListResponse: {
            assignments: components["schemas"]["UserAssignment"][];
        };
        UserAssignmentsRemovedResponse: {
            /** @example 2 */
            removed: number;
        };
        RoomRequest: {
            name: string;
            capacity: number;
        };
        RoomResponse: {
            room: components["schemas"]["Room"];
        };
        SessionRequest: {
            title: string;
            speaker: string;
            /** Format: date-time */
            startTime: string;
            /** Format: date-time */
            endTime: string;
            isLive: boolean;
        };
        SessionResponse: {
            session: components["schemas"]["Session"];
        };
        TicketTypeRequest: {
            name: string;
            price: number;
            quota: number;
        };
        TicketTypeResponse: {
            ticketType: components["schemas"]["TicketType"];
        };
        CreateEventRequest: {
            name: string;
            venue: string;
            /** Format: date-time */
            startTime: string;
            /** Format: date-time */
            endTime: string;
            maxCapacity: number;
            /**
             * @example PUBLISHED
             * @enum {string}
             */
            status?: "DRAFT" | "PUBLISHED" | "SALES_CLOSED";
            /** Format: date-time */
            salesStartAt?: string | null;
            /** Format: date-time */
            salesEndAt?: string | null;
            rooms?: components["schemas"]["RoomRequest"][];
            sessions?: components["schemas"]["SessionRequest"][];
            ticketTypes?: components["schemas"]["TicketTypeRequest"][];
        };
        UpdateEventRequest: {
            name?: string;
            venue?: string;
            /** Format: date-time */
            startTime?: string;
            /** Format: date-time */
            endTime?: string;
            maxCapacity?: number;
            /**
             * @example PUBLISHED
             * @enum {string}
             */
            status?: "DRAFT" | "PUBLISHED" | "SALES_CLOSED";
            /** Format: date-time */
            salesStartAt?: string | null;
            /** Format: date-time */
            salesEndAt?: string | null;
        };
        UpdateRoomRequest: {
            name?: string;
            capacity?: number;
        };
        UpdateSessionRequest: {
            title?: string;
            speaker?: string;
            /** Format: date-time */
            startTime?: string;
            /** Format: date-time */
            endTime?: string;
            isLive?: boolean;
        };
        UpdateTicketTypeRequest: {
            name?: string;
            price?: number;
            quota?: number;
        };
        ReservationRequest: {
            operationId: string;
            eventId: string;
            ticketTypeId: string;
            /** @example 1 */
            quantity: number;
        };
        Reservation: {
            /** Format: uuid */
            id: string;
            /** @example 3f6f2f0e-9b2a-4c6d-8e1a-2b3c4d5e6f70 */
            operationId: string;
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            ticketTypeId: string;
            quantity: number;
            /** @enum {string} */
            status: "CONFIRMED" | "RELEASED";
            /** Format: date-time */
            expiresAt: string;
            /** Format: date-time */
            createdAt: string;
            /** @example 25 */
            unitPrice: number;
        };
        ReservationResponse: {
            reservation: components["schemas"]["Reservation"];
        };
        InternalSessionResponse: {
            session: {
                /** Format: uuid */
                id: string;
                /** @example Opening Keynote */
                title: string;
                /** @example Alex Nguyen */
                speaker: string;
                /** Format: date-time */
                startTime: string;
                /** Format: date-time */
                endTime: string;
                isLive: boolean;
                hostAssigned: boolean;
                event: {
                    /** Format: uuid */
                    id: string;
                    /** @example Tech Summit Vietnam 2026 */
                    name: string;
                    /** Format: date-time */
                    startTime: string;
                    /** Format: date-time */
                    endTime: string;
                };
            };
        };
        AdmissionErrorBody: {
            /** @example ALREADY_CHECKED_IN */
            code: string;
            /** @example Ticket has already been checked in */
            message: string;
        };
        AdmissionValidationError: {
            /** @example validation */
            type: string;
            /** @example body */
            on: string;
            /** @example /password */
            property: string;
            /** @example Expected string length greater or equal to 8 */
            message: string;
            summary?: string;
            expected?: {
                [key: string]: unknown;
            };
            found?: {
                [key: string]: unknown;
            };
            errors?: {
                [key: string]: unknown;
            }[];
        };
        AdmissionHealthResponse: {
            /** @enum {string} */
            status: "ok" | "degraded";
            /** @example admission-service */
            service: string;
            /** @enum {string} */
            database: "ok" | "unavailable";
        };
        RegisterRequest: {
            /** Format: email */
            email: string;
            /** Format: password */
            password: string;
            fullName: string;
            /** @description Ignored; public registration always creates an ATTENDEE. */
            role?: string;
        };
        LoginRequest: {
            /** Format: email */
            email: string;
            password: string;
        };
        User: {
            /** Format: uuid */
            id: string;
            /** Format: email */
            email: string;
            fullName: string;
            /** @enum {string} */
            role: "ORGANIZER" | "HOST" | "STAFF" | "ATTENDEE";
        };
        UserListResponse: {
            users: components["schemas"]["User"][];
        };
        UserResponse: {
            user: components["schemas"]["User"];
        };
        ManagedUserAssignment: {
            /** Format: uuid */
            eventId: string;
            /** @example Tech Summit Vietnam 2026 */
            eventName: string;
            /** @enum {string} */
            role: "HOST" | "STAFF";
        };
        ManagedUserAssignmentListResponse: {
            assignments: components["schemas"]["ManagedUserAssignment"][];
        };
        ManagedUserRequest: {
            /** Format: email */
            email: string;
            /** Format: password */
            password: string;
            fullName: string;
            /** @enum {string} */
            role: "HOST" | "STAFF";
        };
        InviteCreateRequest: {
            eventId: string;
            ticketTypeId: string;
            label?: string;
            /** @default 1 */
            maxUses: number;
            /** Format: date-time */
            expiresAt?: string;
        };
        EventInvite: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            ticketTypeId: string;
            /** @example Khách của BTC */
            label: string | null;
            /**
             * @description Raw invite code so the share link can be reopened.
             * @example QE-INV-7F3A91C2
             */
            code: string | null;
            /** @example 10 */
            maxUses: number;
            /** @example 3 */
            usedCount: number;
            /** @example 7 */
            remainingUses: number;
            /** Format: date-time */
            expiresAt: string | null;
            /** Format: date-time */
            revokedAt: string | null;
            /** Format: date-time */
            createdAt: string;
            /** @enum {string} */
            status: "ACTIVE" | "REVOKED" | "EXPIRED" | "EXHAUSTED";
        };
        InviteCreateResponse: {
            invite: components["schemas"]["EventInvite"];
            /** @description Raw invite code; also stored for later display. */
            code: string;
        };
        InviteListResponse: {
            invites: components["schemas"]["EventInvite"][];
        };
        InviteResponse: {
            invite: components["schemas"]["EventInvite"];
        };
        InvitePreviewResponse: {
            invite: {
                /** Format: uuid */
                eventId: string;
                label: string | null;
                /** Format: uuid */
                ticketTypeId: string;
                /** @example Khách mời */
                ticketTypeName: string;
                /** @example 7 */
                remainingUses: number;
                /** Format: date-time */
                expiresAt: string | null;
            };
            event: {
                /** Format: uuid */
                id: string;
                /** @example Tech Summit Vietnam 2026 */
                name: string;
                /** @example Saigon Exhibition and Convention Center */
                venue: string;
                /** Format: date-time */
                startTime: string;
                /** Format: date-time */
                endTime: string;
            };
        };
        InviteRedeemResponse: {
            ticket: components["schemas"]["TicketSummary"];
            alreadyRedeemed: boolean;
        };
        AuthResponse: {
            /** @description JWT valid for 12 hours. */
            token: string;
            user: components["schemas"]["User"];
        };
        AttendeeDetails: {
            /** @example Nguyễn Văn An */
            name: string;
            /** Format: email */
            email?: string | null;
        };
        PlaceOrderRequest: {
            eventId: string;
            ticketTypeId: string;
            /** @default 1 */
            quantity: number;
            /**
             * @description Payment provider used for this purchase.
             * @enum {string}
             */
            paymentMethod: "PAYOS" | "MOMO";
            /** @description Optional holder per ticket; when present, length must equal quantity. */
            attendees?: components["schemas"]["AttendeeDetails"][];
        };
        ApproveRefundRequest: {
            /** @description Bank-transfer reference. Required for manual (PayOS) refunds. */
            reference?: string;
            note?: string;
        };
        OrderTicket: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            status: "PENDING_PAYMENT" | "PAID" | "CHECKED_IN" | "CANCELLED";
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            ticketTypeId: string;
            /** @example Nguyễn Văn An */
            holderName?: string | null;
            /** Format: email */
            holderEmail?: string | null;
            /** Format: date-time */
            checkedInAt: string | null;
            /** Format: date-time */
            createdAt: string;
        };
        Order: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            userId: string;
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            ticketTypeId: string;
            /** @enum {string} */
            status: "PENDING" | "PENDING_PAYMENT" | "PENDING_RECONCILIATION" | "COMPENSATING" | "CONFIRMED" | "CANCELLED" | "REFUND_PENDING" | "REFUNDED" | "FAILED";
            /** @enum {string} */
            source: "PURCHASE" | "INVITE";
            quantity: number;
            /** @example 50 */
            totalAmount: number;
            /** @enum {string|null} */
            paymentMethod: "PAYOS" | "MOMO" | null;
            /** Format: date-time */
            expiresAt: string | null;
            /** @example 250000 */
            refundAmount: number | null;
            /** Format: date-time */
            refundedAt: string | null;
            /** @example VCB-123456 */
            refundReference: string | null;
            /** @example Đã chuyển khoản cho khách */
            refundNote: string | null;
            /** @description Organizer user id */
            refundApprovedBy: string | null;
            /** @example SOLD_OUT */
            failureCode: string | null;
            /** Format: date-time */
            createdAt: string;
            tickets: components["schemas"]["OrderTicket"][];
        };
        OrderResponse: {
            order: components["schemas"]["Order"];
            payment?: components["schemas"]["PaymentSummary"];
        };
        OrderDetailResponse: {
            order: components["schemas"]["Order"];
            attendee?: components["schemas"]["Attendee"];
            payment?: components["schemas"]["PaymentSummary"];
            transactions?: components["schemas"]["PaymentTransaction"][];
        };
        PaymentSummary: {
            /** @example 1700000000000123 */
            transactionId: string;
            /** @enum {string} */
            provider: "PAYOS" | "MOMO";
            /** @example 500000 */
            amount: number;
            /** @enum {string} */
            status: "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "REFUND_PENDING" | "REFUND_PROCESSING" | "REFUNDED" | "REFUND_FAILED";
            /** @example https://pay.payos.vn/web/link-1 */
            checkoutUrl: string | null;
            /** Format: date-time */
            expiresAt: string | null;
        };
        PaymentTransaction: {
            /** @example 1700000000000123 */
            id: string;
            /** @enum {string} */
            provider: "PAYOS" | "MOMO";
            gatewayTxnId: string | null;
            providerRequestId: string | null;
            /** @example 500000 */
            amount: number;
            /** @enum {string} */
            status: "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "REFUND_PENDING" | "REFUND_PROCESSING" | "REFUNDED" | "REFUND_FAILED";
            /** Format: date-time */
            paidAt: string | null;
            /** Format: date-time */
            refundedAt: string | null;
            /** @example 250000 */
            refundAmount: number | null;
            providerRefundId: string | null;
            failureReason: string | null;
            /** Format: date-time */
            createdAt: string;
        };
        RefundQuote: {
            refundable: boolean;
            /**
             * @example 50
             * @enum {integer}
             */
            percent: 100 | 50 | 0;
            /** @example 250000 */
            amount: number;
            /** Format: date-time */
            eventStartTime: string;
            policy: {
                /** @example 7 */
                minDays: number;
                /** @enum {integer} */
                percent: 100 | 50 | 0;
            }[];
        };
        RefundQuoteResponse: {
            refund: components["schemas"]["RefundQuote"];
        };
        CancelOrderRequest: {
            reason?: string;
        };
        CancelOrderResponse: {
            order: components["schemas"]["Order"];
            refund: {
                refundable: boolean;
                /** @enum {integer} */
                percent: 100 | 50 | 0;
                amount: number;
                pending: boolean;
            };
        };
        MyOrder: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            ticketTypeId: string;
            /** @example PENDING_PAYMENT */
            status: string;
            /** @enum {string} */
            source: "PURCHASE" | "INVITE";
            quantity: number;
            /** @example 500000 */
            totalAmount: number;
            /** @enum {string|null} */
            paymentMethod: "PAYOS" | "MOMO" | null;
            /** @example PENDING */
            paymentStatus: string | null;
            checkoutUrl: string | null;
            /** Format: date-time */
            expiresAt: string | null;
            refundAmount: number | null;
            failureCode: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            ticketsCount: number;
        };
        MyOrderListResponse: {
            orders: components["schemas"]["MyOrder"][];
            nextCursor: string | null;
        };
        PaymentProvidersResponse: {
            providers: ("PAYOS" | "MOMO")[];
        };
        PayosWebhookResponse: {
            success: boolean;
        };
        PayosWebhookRequest: {
            /** @example 00 */
            code: string;
            /** @example success */
            desc: string;
            success: boolean;
            data: {
                /** @example 1700000000000123 */
                orderCode: number;
                /** @example 500000 */
                amount: number;
                /** @example QE0000123 */
                description: string;
                /** @example 12345678 */
                accountNumber: string;
                /** @example TF230204212323 */
                reference: string;
                /** @example 2026-12-14 10:00:00 */
                transactionDateTime: string;
                /** @example VND */
                currency: string;
                /** @example link-1 */
                paymentLinkId: string;
                /** @example 00 */
                code: string;
                /** @example Success */
                desc: string;
            };
            /** @example 9f8e7d6c5b4a */
            signature: string;
        };
        MomoIpnRequest: {
            /** @example MOMOBKUN20180529 */
            partnerCode: string;
            /** @example txn-1 */
            orderId: string;
            /** @example a1b2c3d4e5f6 */
            requestId: string;
            /** @example 500000 */
            amount: number;
            /** @example Thanh toan don hang */
            orderInfo: string;
            /** @example momo_wallet */
            orderType: string;
            /** @example 2400000001 */
            transId: number;
            /** @example 0 */
            resultCode: number;
            /** @example Successful. */
            message: string;
            /** @example qr */
            payType: string;
            /** @example 1710000000000 */
            responseTime: number;
            /** @example  */
            extraData: string;
            /** @example 9f8e7d6c5b4a */
            signature: string;
        };
        PaymentTransactionResponse: {
            order: components["schemas"]["Order"];
            payment: components["schemas"]["PaymentSummary"];
        };
        TicketSummary: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            ticketTypeId: string;
            /** @enum {string} */
            status: "PENDING_PAYMENT" | "PAID" | "CHECKED_IN" | "CANCELLED";
            /** @example CONFIRMED */
            orderStatus: string;
            /** @example Nguyễn Văn An */
            holderName?: string | null;
            /** Format: email */
            holderEmail?: string | null;
            /** Format: date-time */
            checkedInAt: string | null;
            /** Format: date-time */
            createdAt: string;
        };
        TicketListResponse: {
            tickets: components["schemas"]["TicketSummary"][];
        };
        QrTokenResponse: {
            /** Format: uuid */
            ticketId: string;
            /** @description Ticket-bound JWT signed with RSA-SHA256 and carrying a TOTP code for the current 30-second step. */
            qrToken: string;
            /** @example 30 */
            expiresIn: number;
            /** @enum {string} */
            status: "PENDING_PAYMENT" | "PAID" | "CHECKED_IN" | "CANCELLED";
            /** Format: date-time */
            checkedInAt: string | null;
        };
        CheckinRequest: {
            qrToken: string;
            deviceId?: string;
            gate?: string;
            /** @description Event selected on the gate screen. When present, a ticket from another event is rejected with EVENT_MISMATCH. */
            eventId?: string;
        };
        CheckinTicket: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            status: "CHECKED_IN";
            /** Format: date-time */
            checkedInAt: string;
            attendeeName: string;
        };
        CheckinSuccess: {
            /** @enum {string} */
            status: "CHECKIN_SUCCESS";
            /** @enum {string} */
            code: "CHECKIN_SUCCESS";
            ticket: components["schemas"]["CheckinTicket"];
            /** Format: uuid */
            logId: string;
        };
        CheckinConflict: {
            /** @enum {string} */
            code: "ALREADY_CHECKED_IN";
            message: string;
            ticket: {
                /** Format: uuid */
                id: string;
                /** @enum {string} */
                status: "CHECKED_IN";
                /** Format: date-time */
                checkedInAt: string | null;
                attendeeName: string;
            };
        };
        OfflineSyncRequest: {
            /** Format: uuid */
            eventId: string;
            logs: {
                ticketId: string;
                /** Format: date-time */
                scannedAt: string;
                deviceId?: string;
                /** @description Signed token captured at the gate. When present the server verifies the signature and TOTP at scannedAt. */
                qrToken?: string;
            }[];
        };
        OfflineSyncResult: {
            ticketId: string;
            /** @enum {string} */
            status: "SYNCED" | "CONFLICT" | "DUPLICATE" | "ERROR";
            /** @example TICKET_NOT_FOUND */
            reason?: string;
            message?: string;
            attendeeName?: string;
            /** Format: uuid */
            logId?: string;
        };
        OfflineSyncResponse: {
            /** @example 2 */
            processed: number;
            /** @example 1 */
            synced: number;
            /** @example 1 */
            conflicts: number;
            /** @example 0 */
            duplicates: number;
            results: components["schemas"]["OfflineSyncResult"][];
        };
        PublicKeyResponse: {
            /** @example -----BEGIN PUBLIC KEY-----\nMIIBIjANBgkq...\n-----END PUBLIC KEY----- */
            publicKey: string;
            /** @example 3f9c2a1b7d4e5f60 */
            kid: string;
        };
        InternalAccessResponse: {
            /** Format: uuid */
            userId: string;
            /** Format: uuid */
            eventId: string;
            checkedIn: boolean;
            hasAccess: boolean;
            /** Format: uuid */
            ticketId: string | null;
        };
        Attendee: {
            /** Format: uuid */
            id: string;
            /** Format: email */
            email: string;
            fullName: string;
        };
        AuthMeResponse: {
            user: components["schemas"]["User"];
        };
        StaffOrder: {
            /** Format: uuid */
            id: string;
            attendee: components["schemas"]["Attendee"];
            /** @enum {string} */
            status: "PENDING" | "PENDING_PAYMENT" | "PENDING_RECONCILIATION" | "COMPENSATING" | "CONFIRMED" | "CANCELLED" | "REFUND_PENDING" | "REFUNDED" | "FAILED";
            /** @enum {string} */
            source: "PURCHASE" | "INVITE";
            quantity: number;
            /** @example 50 */
            totalAmount: number;
            /** @example SOLD_OUT */
            failureCode: string | null;
            /** @example PAID */
            paymentStatus: string | null;
            /** @example PAYOS */
            paymentProvider: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            /** @example 2 */
            ticketsCount: number;
        };
        OrderListResponse: {
            orders: components["schemas"]["StaffOrder"][];
            nextCursor: string | null;
        };
        StaffTicket: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            ticketTypeId: string;
            /** Format: uuid */
            orderId: string;
            /** @enum {string} */
            status: "PENDING_PAYMENT" | "PAID" | "CHECKED_IN" | "CANCELLED";
            /** @example CONFIRMED */
            orderStatus: string;
            /** @example Nguyễn Văn An */
            holderName?: string | null;
            /** Format: email */
            holderEmail?: string | null;
            /** Format: date-time */
            checkedInAt: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            attendee: components["schemas"]["Attendee"];
        };
        StaffTicketListResponse: {
            tickets: components["schemas"]["StaffTicket"][];
            nextCursor: string | null;
        };
        StaffOrderDetail: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            status: "PENDING" | "PENDING_PAYMENT" | "PENDING_RECONCILIATION" | "COMPENSATING" | "CONFIRMED" | "CANCELLED" | "REFUND_PENDING" | "REFUNDED" | "FAILED";
            quantity: number;
            /** @example 50 */
            totalAmount: number;
            /** Format: date-time */
            createdAt: string;
        };
        CheckinLog: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            scannedBy: string;
            /** Format: date-time */
            scannedAt: string;
            isOffline: boolean;
            /** @example gate-1 */
            deviceId: string | null;
            /** @enum {string} */
            syncStatus: "SYNCED" | "CONFLICT";
        };
        TicketDetailResponse: {
            ticket: components["schemas"]["StaffTicket"];
            order: components["schemas"]["StaffOrderDetail"];
            checkinLogs: components["schemas"]["CheckinLog"][];
        };
        CheckinFeedItem: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            ticketId: string;
            /** Format: date-time */
            scannedAt: string;
            isOffline: boolean;
            /** @enum {string} */
            syncStatus: "SYNCED" | "CONFLICT";
            /** @example gate-1 */
            deviceId: string | null;
            attendee: components["schemas"]["Attendee"];
            /** @enum {string} */
            ticketStatus: "PENDING_PAYMENT" | "PAID" | "CHECKED_IN" | "CANCELLED";
        };
        CheckinFeedResponse: {
            checkins: components["schemas"]["CheckinFeedItem"][];
            nextCursor: string | null;
        };
        AdmissionStatsResponse: {
            /** Format: uuid */
            eventId: string;
            tickets: {
                /** @example 100 */
                total: number;
                /** @example 42 */
                checkedIn: number;
                /** @example 58 */
                remaining: number;
            };
            orders: {
                /** @example 80 */
                total: number;
                /** @example 75 */
                confirmed: number;
                /** @example 3 */
                pending: number;
                /** @example 2 */
                failed: number;
                /** @example 100 */
                soldTickets: number;
            };
            byGate: {
                /** @example gate-1 */
                gate: string;
                /** @example 30 */
                count: number;
            }[];
            /** Format: date-time */
            lastCheckinAt: string | null;
        };
        EngagementErrorBody: {
            /** @example SESSION_NOT_LIVE */
            code: string;
            /** @example Session is not live yet */
            message: string;
        };
        EngagementValidationError: {
            /** @example validation */
            type: string;
            /** @example body */
            on: string;
            /** @example /content */
            property: string;
            /** @example Expected string to have a length of at least 1 */
            message: string;
            summary?: string;
            expected?: {
                [key: string]: unknown;
            };
            found?: {
                [key: string]: unknown;
            };
            errors?: {
                [key: string]: unknown;
            }[];
        };
        EngagementHealthResponse: {
            /** @enum {string} */
            status: "ok" | "degraded";
            /** @example engagement-service */
            service: string;
            /** @enum {string} */
            database: "ok" | "unavailable";
        };
        QAQuestion: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            sessionId: string;
            /** Format: uuid */
            userId: string;
            /** @example How does the circuit breaker recover? */
            content: string;
            /** @example 4 */
            upvotes: number;
            /** Format: date-time */
            createdAt: string;
        };
        QAQuestionListResponse: {
            /** Format: uuid */
            sessionId: string;
            questions: components["schemas"]["QAQuestion"][];
            deletedQuestions?: {
                /** Format: uuid */
                id: string;
                content: string;
                /** Format: date-time */
                deletedAt?: string;
            }[];
        };
        CreateQuestionRequest: {
            content: string;
        };
        CreateQuestionResponse: {
            question: components["schemas"]["QAQuestion"];
        };
        VoteResponse: {
            /** Format: uuid */
            questionId: string;
            /** @example 5 */
            upvotes: number;
            hasVoted: boolean;
        };
        PollOption: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            pollId: string;
            /** @example Very good */
            content: string;
            /** @example 12 */
            voteCount: number;
            /** @example 0 */
            orderNum: number;
        };
        Poll: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            sessionId: string;
            /** @example How was the keynote? */
            title: string;
            isActive: boolean;
            /** Format: date-time */
            createdAt: string;
            options: components["schemas"]["PollOption"][];
        };
        PollListResponse: {
            /** Format: uuid */
            sessionId: string;
            polls: components["schemas"]["Poll"][];
            deletedPolls?: {
                /** Format: uuid */
                id: string;
                title: string;
                /** Format: date-time */
                deletedAt?: string;
            }[];
        };
        PollResponse: {
            poll: components["schemas"]["Poll"];
        };
        PollVoteResponse: {
            /** Format: uuid */
            pollId: string;
            /** Format: uuid */
            optionId: string;
            voted: boolean;
        };
        CreatePollRequest: {
            title: string;
            options: string[];
        };
        UpdatePollRequest: {
            title?: string;
            isActive?: boolean;
            options?: string[];
        };
        SessionStatsResponse: {
            /** Format: uuid */
            sessionId: string;
            questions: {
                /** @example 12 */
                total: number;
                topQuestion: {
                    /** Format: uuid */
                    id: string;
                    /** @example How does the circuit breaker recover? */
                    content: string;
                    /** @example 7 */
                    upvotes: number;
                } | null;
            };
            activePoll: {
                /** Format: uuid */
                id: string;
                /** @example How was the keynote? */
                title: string;
                isActive: boolean;
                /** @example 31 */
                totalVotes: number;
            } | null;
            game: {
                /** @enum {string} */
                status: "WAITING" | "QUESTION_ACTIVE" | "ROUND_REVEALED" | "FINISHED";
                /** @example 1 */
                currentQuestionIndex: number;
                /** @example 3 */
                totalQuestions: number;
            } | null;
        };
        PollVoteRequest: {
            /** Format: uuid */
            optionId: string;
        };
        GameQuestion: {
            /** Format: uuid */
            id: string;
            /** @example 0 */
            orderNum: number;
            /** @example Which algorithm prevents double check-in? */
            content: string;
            options: string[];
            correctOption?: number;
            /** @example 30 */
            timeLimitSec?: number;
            /** Format: date-time */
            questionStartedAt?: string | null;
        };
        Game: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            sessionId: string;
            /** @enum {string} */
            status: "WAITING" | "QUESTION_ACTIVE" | "ROUND_REVEALED" | "FINISHED";
            /** @example 0 */
            currentQuestionIndex: number;
            /** @enum {string} */
            displayMode?: "FULL" | "LETTERS";
            /** @example 3 */
            totalQuestions?: number;
            questions?: components["schemas"]["GameQuestion"][];
            currentQuestion?: components["schemas"]["GameQuestion"];
        };
        GameResponse: {
            game: components["schemas"]["Game"];
            deletedQuestions?: components["schemas"]["DeletedGameQuestion"][];
        };
        AddQuestionRequest: {
            content: string;
            options: string[];
            correctOption: number;
            timeLimitSec: number;
        };
        UpdateGameSettingsRequest: {
            /** @enum {string} */
            displayMode: "FULL" | "LETTERS";
        };
        UpdateGameQuestionRequest: {
            content?: string;
            options?: string[];
            correctOption?: number;
            timeLimitSec?: number;
        };
        QuizQuestionResponse: {
            question: components["schemas"]["GameQuestion"];
        };
        DeletedGameQuestion: {
            /** Format: uuid */
            id: string;
            /** @example Which service owns the check-in ledger? */
            content: string;
            /** Format: date-time */
            deletedAt?: string;
        };
        RestoreGameQuestionResponse: {
            question: components["schemas"]["GameQuestion"];
        };
        StartGameResponse: {
            game: components["schemas"]["Game"];
            currentQuestion: components["schemas"]["GameQuestion"];
        };
        RevealGameResponse: {
            game: components["schemas"]["Game"];
            correctOption: number;
        };
        AnswerRequest: {
            /** Format: uuid */
            questionId: string;
            selectedOption: number;
            /** @description Ignored; identity always comes from the JWT. */
            userId?: string;
            /** @description Ignored; the server measures elapsed time. */
            responseTimeMs?: number;
        };
        AnswerResponse: {
            isCorrect: boolean;
            /** @example 750 */
            score: number;
            /** @example 10000 */
            responseTimeMs: number;
        };
        LeaderboardEntry: {
            /** @example 1 */
            rank: number;
            /** Format: uuid */
            userId: string;
            /** @example 2750 */
            totalScore: number;
            /** @example 3 */
            correctCount: number;
        };
        LeaderboardResponse: {
            /** Format: uuid */
            gameId: string;
            leaderboard: components["schemas"]["LeaderboardEntry"][];
        };
    };
    responses: {
        /** @description Authentication is missing or the JWT is invalid. */
        Unauthorized: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                /**
                 * @example {
                 *       "code": "UNAUTHORIZED",
                 *       "message": "Authentication is required"
                 *     }
                 */
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description The caller is not an ORGANIZER. */
        Forbidden: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                /**
                 * @example {
                 *       "code": "FORBIDDEN",
                 *       "message": "Organizer role is required"
                 *     }
                 */
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description The service token is missing or invalid. */
        ServiceUnauthorized: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                /**
                 * @example {
                 *       "code": "UNAUTHORIZED_SERVICE",
                 *       "message": "Valid service token is required"
                 *     }
                 */
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description The request body or parameters do not satisfy the declared schema. */
        ValidationFailed: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                /**
                 * @example {
                 *       "type": "validation",
                 *       "on": "body",
                 *       "property": "/maxCapacity",
                 *       "message": "Expected number to be greater or equal to 1",
                 *       "summary": "string",
                 *       "expected": {},
                 *       "found": {},
                 *       "errors": [
                 *         {}
                 *       ]
                 *     }
                 */
                "application/json": components["schemas"]["ValidationError"];
            };
        };
        /** @description Authentication is missing or the JWT is invalid. */
        AdmissionUnauthorized: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                /**
                 * @example {
                 *       "code": "UNAUTHORIZED",
                 *       "message": "Authentication is required"
                 *     }
                 */
                "application/json": components["schemas"]["AdmissionErrorBody"];
            };
        };
        /** @description The service token is missing or invalid. */
        AdmissionServiceUnauthorized: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                /**
                 * @example {
                 *       "code": "UNAUTHORIZED_SERVICE",
                 *       "message": "Valid service token is required"
                 *     }
                 */
                "application/json": components["schemas"]["AdmissionErrorBody"];
            };
        };
        /** @description The request body or query does not satisfy the declared schema. */
        AdmissionValidationFailed: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                /**
                 * @example {
                 *       "type": "validation",
                 *       "on": "body",
                 *       "property": "/password",
                 *       "message": "Expected string length greater or equal to 8",
                 *       "summary": "string",
                 *       "expected": {},
                 *       "found": {},
                 *       "errors": [
                 *         {}
                 *       ]
                 *     }
                 */
                "application/json": components["schemas"]["AdmissionValidationError"];
            };
        };
        /** @description Authentication is missing or the JWT is invalid. */
        EngagementUnauthorized: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                /**
                 * @example {
                 *       "code": "UNAUTHORIZED",
                 *       "message": "Authentication is required"
                 *     }
                 */
                "application/json": components["schemas"]["EngagementErrorBody"];
            };
        };
        /** @description The caller is not a STAFF, HOST or ORGANIZER for the host-only action. */
        EngagementForbidden: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                /**
                 * @example {
                 *       "code": "FORBIDDEN",
                 *       "message": "Only staff or organizer can perform this action"
                 *     }
                 */
                "application/json": components["schemas"]["EngagementErrorBody"];
            };
        };
        /** @description The request body or parameters do not satisfy the declared schema. */
        EngagementValidationFailed: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                /**
                 * @example {
                 *       "type": "validation",
                 *       "on": "body",
                 *       "property": "/content",
                 *       "message": "Expected string to have a length of at least 1",
                 *       "summary": "string",
                 *       "expected": {},
                 *       "found": {},
                 *       "errors": [
                 *         {}
                 *       ]
                 *     }
                 */
                "application/json": components["schemas"]["EngagementValidationError"];
            };
        };
        /** @description A dependency (Event Service or Admission Service) could not be reached. The client may retry with backoff. */
        UpstreamUnavailable: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                /**
                 * @example {
                 *       "code": "EVENT_SERVICE_UNAVAILABLE",
                 *       "message": "Event Service is unavailable; try again later"
                 *     }
                 */
                "application/json": components["schemas"]["EngagementErrorBody"];
            };
        };
        /** @description A dependency did not answer within the internal timeout. The client may retry with backoff. */
        UpstreamTimeout: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["EngagementErrorBody"];
            };
        };
    };
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getHealth: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Service and database are reachable. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "status": "ok",
                     *       "service": "event-service",
                     *       "database": "ok"
                     *     }
                     */
                    "application/json": components["schemas"]["HealthResponse"];
                };
            };
            /** @description Database is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "status": "degraded",
                     *       "service": "event-service",
                     *       "database": "unavailable"
                     *     }
                     */
                    "application/json": components["schemas"]["HealthResponse"];
                };
            };
        };
    };
    listPublicEvents: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Events currently on sale. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "events": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000001",
                     *           "name": "Tech Summit Vietnam 2026",
                     *           "venue": "Saigon Exhibition and Convention Center",
                     *           "startTime": "2026-11-09T08:00:00.000Z",
                     *           "endTime": "2026-11-09T08:00:00.000Z",
                     *           "maxCapacity": 500,
                     *           "reservedCount": 12,
                     *           "status": "PUBLISHED",
                     *           "salesStartAt": "2026-11-09T08:00:00.000Z",
                     *           "salesEndAt": "2026-11-09T08:00:00.000Z",
                     *           "createdAt": "2026-11-09T08:00:00.000Z",
                     *           "rooms": [
                     *             {
                     *               "id": "00000000-0000-4000-8000-000000000002",
                     *               "name": "Main Hall",
                     *               "capacity": 500
                     *             }
                     *           ],
                     *           "sessions": [
                     *             {
                     *               "id": "00000000-0000-4000-8000-000000000003",
                     *               "title": "Opening Keynote",
                     *               "speaker": "Alex Nguyen",
                     *               "startTime": "2026-11-09T08:00:00.000Z",
                     *               "endTime": "2026-11-09T08:00:00.000Z",
                     *               "isLive": true
                     *             }
                     *           ],
                     *           "ticketTypes": [
                     *             {
                     *               "id": "44444444-4444-4444-8444-444444444444",
                     *               "name": "Standard",
                     *               "price": 25,
                     *               "quota": 500,
                     *               "soldCount": 12,
                     *               "available": 488
                     *             }
                     *           ]
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["EventListResponse"];
                };
            };
        };
    };
    listEvents: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Events ordered by start time. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "events": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000004",
                     *           "name": "Tech Summit Vietnam 2026",
                     *           "venue": "Saigon Exhibition and Convention Center",
                     *           "startTime": "2026-11-09T08:00:00.000Z",
                     *           "endTime": "2026-11-09T08:00:00.000Z",
                     *           "maxCapacity": 500,
                     *           "reservedCount": 12,
                     *           "status": "PUBLISHED",
                     *           "salesStartAt": "2026-11-09T08:00:00.000Z",
                     *           "salesEndAt": "2026-11-09T08:00:00.000Z",
                     *           "createdAt": "2026-11-09T08:00:00.000Z",
                     *           "rooms": [
                     *             {
                     *               "id": "00000000-0000-4000-8000-000000000005",
                     *               "name": "Main Hall",
                     *               "capacity": 500
                     *             }
                     *           ],
                     *           "sessions": [
                     *             {
                     *               "id": "00000000-0000-4000-8000-000000000006",
                     *               "title": "Opening Keynote",
                     *               "speaker": "Alex Nguyen",
                     *               "startTime": "2026-11-09T08:00:00.000Z",
                     *               "endTime": "2026-11-09T08:00:00.000Z",
                     *               "isLive": true
                     *             }
                     *           ],
                     *           "ticketTypes": [
                     *             {
                     *               "id": "44444444-4444-4444-8444-444444444444",
                     *               "name": "Standard",
                     *               "price": 25,
                     *               "quota": 500,
                     *               "soldCount": 12,
                     *               "available": 488
                     *             }
                     *           ]
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["EventListResponse"];
                };
            };
        };
    };
    createEvent: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "name": "string",
                 *       "venue": "string",
                 *       "startTime": "2026-11-09T08:00:00.000Z",
                 *       "endTime": "2026-11-09T08:00:00.000Z",
                 *       "maxCapacity": 1,
                 *       "status": "PUBLISHED",
                 *       "salesStartAt": "2026-11-09T08:00:00.000Z",
                 *       "salesEndAt": "2026-11-09T08:00:00.000Z",
                 *       "rooms": [
                 *         {
                 *           "name": "string",
                 *           "capacity": 1
                 *         }
                 *       ],
                 *       "sessions": [
                 *         {
                 *           "title": "string",
                 *           "speaker": "string",
                 *           "startTime": "2026-11-09T08:00:00.000Z",
                 *           "endTime": "2026-11-09T08:00:00.000Z",
                 *           "isLive": true
                 *         }
                 *       ],
                 *       "ticketTypes": [
                 *         {
                 *           "name": "string",
                 *           "price": 0,
                 *           "quota": 1
                 *         }
                 *       ]
                 *     }
                 */
                "application/json": components["schemas"]["CreateEventRequest"];
            };
        };
        responses: {
            /** @description Event created. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "event": {
                     *         "id": "00000000-0000-4000-8000-000000000007",
                     *         "name": "Tech Summit Vietnam 2026",
                     *         "venue": "Saigon Exhibition and Convention Center",
                     *         "startTime": "2026-11-09T08:00:00.000Z",
                     *         "endTime": "2026-11-09T08:00:00.000Z",
                     *         "maxCapacity": 500,
                     *         "reservedCount": 12,
                     *         "status": "PUBLISHED",
                     *         "salesStartAt": "2026-11-09T08:00:00.000Z",
                     *         "salesEndAt": "2026-11-09T08:00:00.000Z",
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "rooms": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000008",
                     *             "name": "Main Hall",
                     *             "capacity": 500
                     *           }
                     *         ],
                     *         "sessions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000009",
                     *             "title": "Opening Keynote",
                     *             "speaker": "Alex Nguyen",
                     *             "startTime": "2026-11-09T08:00:00.000Z",
                     *             "endTime": "2026-11-09T08:00:00.000Z",
                     *             "isLive": true
                     *           }
                     *         ],
                     *         "ticketTypes": [
                     *           {
                     *             "id": "44444444-4444-4444-8444-444444444444",
                     *             "name": "Standard",
                     *             "price": 25,
                     *             "quota": 500,
                     *             "soldCount": 12,
                     *             "available": 488
                     *           }
                     *         ]
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["EventResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The event or session time is invalid. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    getEvent: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Event found. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "event": {
                     *         "id": "00000000-0000-4000-8000-000000000010",
                     *         "name": "Tech Summit Vietnam 2026",
                     *         "venue": "Saigon Exhibition and Convention Center",
                     *         "startTime": "2026-11-09T08:00:00.000Z",
                     *         "endTime": "2026-11-09T08:00:00.000Z",
                     *         "maxCapacity": 500,
                     *         "reservedCount": 12,
                     *         "status": "PUBLISHED",
                     *         "salesStartAt": "2026-11-09T08:00:00.000Z",
                     *         "salesEndAt": "2026-11-09T08:00:00.000Z",
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "rooms": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000011",
                     *             "name": "Main Hall",
                     *             "capacity": 500
                     *           }
                     *         ],
                     *         "sessions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000012",
                     *             "title": "Opening Keynote",
                     *             "speaker": "Alex Nguyen",
                     *             "startTime": "2026-11-09T08:00:00.000Z",
                     *             "endTime": "2026-11-09T08:00:00.000Z",
                     *             "isLive": true
                     *           }
                     *         ],
                     *         "ticketTypes": [
                     *           {
                     *             "id": "44444444-4444-4444-8444-444444444444",
                     *             "name": "Standard",
                     *             "price": 25,
                     *             "quota": 500,
                     *             "soldCount": 12,
                     *             "available": 488
                     *           }
                     *         ]
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["EventResponse"];
                };
            };
            403: components["responses"]["Forbidden"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    deleteEvent: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Event deleted. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description The event has sold tickets or held seats. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_HAS_SALES",
                     *       "message": "Event has sold tickets or reserved seats and cannot be deleted"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    updateEvent: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "name": "string",
                 *       "venue": "string",
                 *       "startTime": "2026-11-09T08:00:00.000Z",
                 *       "endTime": "2026-11-09T08:00:00.000Z",
                 *       "maxCapacity": 1,
                 *       "status": "PUBLISHED",
                 *       "salesStartAt": "2026-11-09T08:00:00.000Z",
                 *       "salesEndAt": "2026-11-09T08:00:00.000Z"
                 *     }
                 */
                "application/json": components["schemas"]["UpdateEventRequest"];
            };
        };
        responses: {
            /** @description Event updated. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "event": {
                     *         "id": "00000000-0000-4000-8000-000000000013",
                     *         "name": "Tech Summit Vietnam 2026",
                     *         "venue": "Saigon Exhibition and Convention Center",
                     *         "startTime": "2026-11-09T08:00:00.000Z",
                     *         "endTime": "2026-11-09T08:00:00.000Z",
                     *         "maxCapacity": 500,
                     *         "reservedCount": 12,
                     *         "status": "PUBLISHED",
                     *         "salesStartAt": "2026-11-09T08:00:00.000Z",
                     *         "salesEndAt": "2026-11-09T08:00:00.000Z",
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "rooms": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000014",
                     *             "name": "Main Hall",
                     *             "capacity": 500
                     *           }
                     *         ],
                     *         "sessions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000015",
                     *             "title": "Opening Keynote",
                     *             "speaker": "Alex Nguyen",
                     *             "startTime": "2026-11-09T08:00:00.000Z",
                     *             "endTime": "2026-11-09T08:00:00.000Z",
                     *             "isLive": true
                     *           }
                     *         ],
                     *         "ticketTypes": [
                     *           {
                     *             "id": "44444444-4444-4444-8444-444444444444",
                     *             "name": "Standard",
                     *             "price": 25,
                     *             "quota": 500,
                     *             "soldCount": 12,
                     *             "available": 488
                     *           }
                     *         ]
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["EventResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description The new capacity is lower than the reserved seats. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "CAPACITY_BELOW_RESERVED",
                     *       "message": "maxCapacity cannot be lower than the number of reserved seats"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description The event time is invalid. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_EVENT_TIME",
                     *       "message": "Start time must be before end time"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    updateRoom: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
                roomId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "name": "string",
                 *       "capacity": 1
                 *     }
                 */
                "application/json": components["schemas"]["UpdateRoomRequest"];
            };
        };
        responses: {
            /** @description Room updated. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "room": {
                     *         "id": "00000000-0000-4000-8000-000000000033",
                     *         "name": "Main Hall",
                     *         "capacity": 500
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RoomResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The room does not belong to this event. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ROOM_NOT_FOUND",
                     *       "message": "Room was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            422: components["responses"]["ValidationFailed"];
        };
    };
    updateSession: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
                sessionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "title": "string",
                 *       "speaker": "string",
                 *       "startTime": "2026-11-09T08:00:00.000Z",
                 *       "endTime": "2026-11-09T08:00:00.000Z",
                 *       "isLive": true
                 *     }
                 */
                "application/json": components["schemas"]["UpdateSessionRequest"];
            };
        };
        responses: {
            /** @description Session updated. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "session": {
                     *         "id": "00000000-0000-4000-8000-000000000034",
                     *         "title": "Opening Keynote",
                     *         "speaker": "Alex Nguyen",
                     *         "startTime": "2026-11-09T08:00:00.000Z",
                     *         "endTime": "2026-11-09T08:00:00.000Z",
                     *         "isLive": true
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["SessionResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The session does not belong to this event. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "SESSION_NOT_FOUND",
                     *       "message": "Session was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description The resulting session time is invalid. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_SESSION_TIME",
                     *       "message": "Session start time must be before end time"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    updateTicketType: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
                ticketTypeId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "name": "string",
                 *       "price": 0,
                 *       "quota": 1
                 *     }
                 */
                "application/json": components["schemas"]["UpdateTicketTypeRequest"];
            };
        };
        responses: {
            /** @description Ticket type updated. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "ticketType": {
                     *         "id": "00000000-0000-4000-8000-000000000035",
                     *         "name": "Standard",
                     *         "price": 25,
                     *         "quota": 500,
                     *         "soldCount": 12,
                     *         "available": 488
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["TicketTypeResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The ticket type does not belong to this event. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "TICKET_TYPE_NOT_FOUND",
                     *       "message": "Ticket type was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description The new quota is below the sold count. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "QUOTA_BELOW_SOLD",
                     *       "message": "quota cannot be lower than the number of sold tickets"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            422: components["responses"]["ValidationFailed"];
        };
    };
    addRoom: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "name": "string",
                 *       "capacity": 1
                 *     }
                 */
                "application/json": components["schemas"]["RoomRequest"];
            };
        };
        responses: {
            /** @description Room added. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "room": {
                     *         "id": "00000000-0000-4000-8000-000000000030",
                     *         "name": "Main Hall",
                     *         "capacity": 500
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RoomResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            422: components["responses"]["ValidationFailed"];
        };
    };
    addSession: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "title": "string",
                 *       "speaker": "string",
                 *       "startTime": "2026-11-09T08:00:00.000Z",
                 *       "endTime": "2026-11-09T08:00:00.000Z",
                 *       "isLive": true
                 *     }
                 */
                "application/json": components["schemas"]["SessionRequest"];
            };
        };
        responses: {
            /** @description Session added. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "session": {
                     *         "id": "00000000-0000-4000-8000-000000000031",
                     *         "title": "Opening Keynote",
                     *         "speaker": "Alex Nguyen",
                     *         "startTime": "2026-11-09T08:00:00.000Z",
                     *         "endTime": "2026-11-09T08:00:00.000Z",
                     *         "isLive": true
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["SessionResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description The session time is invalid. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_SESSION_TIME",
                     *       "message": "Session start time must be before end time"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    addTicketType: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "name": "string",
                 *       "price": 0,
                 *       "quota": 1
                 *     }
                 */
                "application/json": components["schemas"]["TicketTypeRequest"];
            };
        };
        responses: {
            /** @description Ticket type added. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "ticketType": {
                     *         "id": "00000000-0000-4000-8000-000000000032",
                     *         "name": "Standard",
                     *         "price": 25,
                     *         "quota": 500,
                     *         "soldCount": 12,
                     *         "available": 488
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["TicketTypeResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            422: components["responses"]["ValidationFailed"];
        };
    };
    listEventHosts: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Hosts assigned to the event. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "eventId": "00000000-0000-4000-8000-000000000016",
                     *       "hosts": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000017",
                     *           "eventId": "00000000-0000-4000-8000-000000000018",
                     *           "userId": "00000000-0000-4000-8000-000000000019",
                     *           "createdAt": "2026-11-09T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["EventHostListResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    assignEventHost: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
                userId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Host assigned. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "host": {
                     *         "id": "00000000-0000-4000-8000-000000000020",
                     *         "eventId": "00000000-0000-4000-8000-000000000021",
                     *         "userId": "00000000-0000-4000-8000-000000000022",
                     *         "createdAt": "2026-11-09T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["EventHostResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    unassignEventHost: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
                userId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Host assignment removed. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    listEventStaff: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Staff assigned to the event. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "eventId": "00000000-0000-4000-8000-000000000023",
                     *       "staff": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000024",
                     *           "eventId": "00000000-0000-4000-8000-000000000025",
                     *           "userId": "00000000-0000-4000-8000-000000000026",
                     *           "createdAt": "2026-11-09T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["EventStaffListResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    assignEventStaff: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
                userId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Staff assigned. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "staff": {
                     *         "id": "00000000-0000-4000-8000-000000000027",
                     *         "eventId": "00000000-0000-4000-8000-000000000028",
                     *         "userId": "00000000-0000-4000-8000-000000000029",
                     *         "createdAt": "2026-11-09T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["EventStaffResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    unassignEventStaff: {
        parameters: {
            query?: never;
            header: {
                /** @description Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403. */
                "x-user-role": "ORGANIZER";
            };
            path: {
                id: string;
                userId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Staff assignment removed. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    createReservation: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "operationId": "string",
                 *       "eventId": "string",
                 *       "ticketTypeId": "string",
                 *       "quantity": 1
                 *     }
                 */
                "application/json": components["schemas"]["ReservationRequest"];
            };
        };
        responses: {
            /** @description Existing reservation replayed for the same operationId. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "reservation": {
                     *         "id": "00000000-0000-4000-8000-000000000039",
                     *         "operationId": "3f6f2f0e-9b2a-4c6d-8e1a-2b3c4d5e6f70",
                     *         "eventId": "00000000-0000-4000-8000-000000000040",
                     *         "ticketTypeId": "00000000-0000-4000-8000-000000000041",
                     *         "quantity": 1,
                     *         "status": "CONFIRMED",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z",
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "unitPrice": 25
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["ReservationResponse"];
                };
            };
            /** @description Seats held and reservation confirmed. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "reservation": {
                     *         "id": "00000000-0000-4000-8000-000000000036",
                     *         "operationId": "3f6f2f0e-9b2a-4c6d-8e1a-2b3c4d5e6f70",
                     *         "eventId": "00000000-0000-4000-8000-000000000037",
                     *         "ticketTypeId": "00000000-0000-4000-8000-000000000038",
                     *         "quantity": 1,
                     *         "status": "CONFIRMED",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z",
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "unitPrice": 25
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["ReservationResponse"];
                };
            };
            401: components["responses"]["ServiceUnauthorized"];
            /** @description The ticket type does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "TICKET_TYPE_NOT_FOUND",
                     *       "message": "Ticket type was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Capacity is exhausted or the operationId conflicts with another payload. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            422: components["responses"]["ValidationFailed"];
        };
    };
    releaseReservation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                operationId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Reservation released. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "reservation": {
                     *         "id": "00000000-0000-4000-8000-000000000042",
                     *         "operationId": "3f6f2f0e-9b2a-4c6d-8e1a-2b3c4d5e6f70",
                     *         "eventId": "00000000-0000-4000-8000-000000000043",
                     *         "ticketTypeId": "00000000-0000-4000-8000-000000000044",
                     *         "quantity": 1,
                     *         "status": "CONFIRMED",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z",
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "unitPrice": 25
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["ReservationResponse"];
                };
            };
            401: components["responses"]["ServiceUnauthorized"];
            /** @description The reservation does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "RESERVATION_NOT_FOUND",
                     *       "message": "Reservation was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    getInternalEvent: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Event found. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "event": {
                     *         "id": "00000000-0000-4000-8000-000000000045",
                     *         "name": "Tech Summit Vietnam 2026",
                     *         "venue": "Saigon Exhibition and Convention Center",
                     *         "startTime": "2026-11-09T08:00:00.000Z",
                     *         "endTime": "2026-11-09T08:00:00.000Z",
                     *         "maxCapacity": 500,
                     *         "reservedCount": 12,
                     *         "status": "PUBLISHED",
                     *         "salesStartAt": "2026-11-09T08:00:00.000Z",
                     *         "salesEndAt": "2026-11-09T08:00:00.000Z",
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "rooms": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000046",
                     *             "name": "Main Hall",
                     *             "capacity": 500
                     *           }
                     *         ],
                     *         "sessions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000047",
                     *             "title": "Opening Keynote",
                     *             "speaker": "Alex Nguyen",
                     *             "startTime": "2026-11-09T08:00:00.000Z",
                     *             "endTime": "2026-11-09T08:00:00.000Z",
                     *             "isLive": true
                     *           }
                     *         ],
                     *         "ticketTypes": [
                     *           {
                     *             "id": "44444444-4444-4444-8444-444444444444",
                     *             "name": "Standard",
                     *             "price": 25,
                     *             "quota": 500,
                     *             "soldCount": 12,
                     *             "available": 488
                     *           }
                     *         ]
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["EventResponse"];
                };
            };
            401: components["responses"]["ServiceUnauthorized"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    checkEventAccess: {
        parameters: {
            query: {
                userId: string;
                role: "HOST" | "STAFF" | "ORGANIZER";
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Access decision. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "eventId": "00000000-0000-4000-8000-000000000048",
                     *       "userId": "00000000-0000-4000-8000-000000000049",
                     *       "role": "HOST",
                     *       "allowed": true
                     *     }
                     */
                    "application/json": components["schemas"]["EventAccessResponse"];
                };
            };
            401: components["responses"]["ServiceUnauthorized"];
            /** @description The event does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_NOT_FOUND",
                     *       "message": "Event was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            422: components["responses"]["ValidationFailed"];
        };
    };
    getInternalSession: {
        parameters: {
            query?: {
                /** @description When provided, the response says whether this user is an assigned host. */
                userId?: string;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Session found. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "session": {
                     *         "id": "00000000-0000-4000-8000-000000000050",
                     *         "title": "Opening Keynote",
                     *         "speaker": "Alex Nguyen",
                     *         "startTime": "2026-11-09T08:00:00.000Z",
                     *         "endTime": "2026-11-09T08:00:00.000Z",
                     *         "isLive": true,
                     *         "hostAssigned": true,
                     *         "event": {
                     *           "id": "00000000-0000-4000-8000-000000000051",
                     *           "name": "Tech Summit Vietnam 2026",
                     *           "startTime": "2026-11-09T08:00:00.000Z",
                     *           "endTime": "2026-11-09T08:00:00.000Z"
                     *         }
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["InternalSessionResponse"];
                };
            };
            401: components["responses"]["ServiceUnauthorized"];
            /** @description The session does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "SESSION_NOT_FOUND",
                     *       "message": "Session was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    listUserAssignments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                userId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Assignments for the user, oldest first. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "assignments": [
                     *         {
                     *           "eventId": "00000000-0000-4000-8000-000000000052",
                     *           "eventName": "Tech Summit Vietnam 2026",
                     *           "role": "HOST"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["UserAssignmentListResponse"];
                };
            };
            401: components["responses"]["ServiceUnauthorized"];
        };
    };
    clearUserAssignments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                userId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Assignments removed. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "removed": 2
                     *     }
                     */
                    "application/json": components["schemas"]["UserAssignmentsRemovedResponse"];
                };
            };
            401: components["responses"]["ServiceUnauthorized"];
        };
    };
    getCurrentUser: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The authenticated user. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "user": {
                     *         "id": "00000000-0000-4000-8000-000000000004",
                     *         "email": "attendee@qevent.dev",
                     *         "fullName": "Nguyen Van A",
                     *         "role": "ATTENDEE"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AuthMeResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
        };
    };
    register: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "email": "attendee@qevent.dev",
                 *       "password": "password123",
                 *       "fullName": "Nguyen Van A",
                 *       "role": "string"
                 *     }
                 */
                "application/json": components["schemas"]["RegisterRequest"];
            };
        };
        responses: {
            /** @description Account created and JWT issued. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjVmM2I2ZSJ9.signature",
                     *       "user": {
                     *         "id": "00000000-0000-4000-8000-000000000002",
                     *         "email": "attendee@qevent.dev",
                     *         "fullName": "Nguyen Van A",
                     *         "role": "ATTENDEE"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AuthResponse"];
                };
            };
            /** @description The email is already registered. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EMAIL_TAKEN",
                     *       "message": "Email is already registered"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            422: components["responses"]["AdmissionValidationFailed"];
        };
    };
    login: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "email": "attendee@qevent.dev",
                 *       "password": "password123"
                 *     }
                 */
                "application/json": components["schemas"]["LoginRequest"];
            };
        };
        responses: {
            /** @description Credentials accepted. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjVmM2I2ZSJ9.signature",
                     *       "user": {
                     *         "id": "00000000-0000-4000-8000-000000000003",
                     *         "email": "attendee@qevent.dev",
                     *         "fullName": "Nguyen Van A",
                     *         "role": "ATTENDEE"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AuthResponse"];
                };
            };
            /** @description The email or password is incorrect. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_CREDENTIALS",
                     *       "message": "Email or password is incorrect"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            422: components["responses"]["AdmissionValidationFailed"];
        };
    };
    listUsers: {
        parameters: {
            query?: {
                role?: "ORGANIZER" | "HOST" | "STAFF" | "ATTENDEE";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Accounts visible to the organizer. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "users": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000005",
                     *           "email": "attendee@qevent.dev",
                     *           "fullName": "Nguyen Van A",
                     *           "role": "ATTENDEE"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["UserListResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description Organizer role is required. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Organizer role is required"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    createManagedUser: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "email": "attendee@qevent.dev",
                 *       "password": "password123",
                 *       "fullName": "Nguyen Van A",
                 *       "role": "HOST"
                 *     }
                 */
                "application/json": components["schemas"]["ManagedUserRequest"];
            };
        };
        responses: {
            /** @description Account created. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "user": {
                     *         "id": "00000000-0000-4000-8000-000000000006",
                     *         "email": "attendee@qevent.dev",
                     *         "fullName": "Nguyen Van A",
                     *         "role": "ATTENDEE"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["UserResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description Organizer role is required. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Organizer role is required"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The email is already registered. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EMAIL_TAKEN",
                     *       "message": "Email is already registered"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            422: components["responses"]["AdmissionValidationFailed"];
        };
    };
    listManagedUserAssignments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Assignments for the managed account. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "assignments": [
                     *         {
                     *           "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *           "eventName": "Tech Summit Vietnam 2026",
                     *           "role": "HOST"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ManagedUserAssignmentListResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description Only HOST or STAFF accounts can be removed. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Only HOST or STAFF accounts can be removed"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The user does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "USER_NOT_FOUND",
                     *       "message": "User was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description Event assignments could not be loaded. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "USER_ASSIGNMENTS_UNAVAILABLE",
                     *       "message": "Event assignments could not be loaded"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    deleteManagedUser: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Account deleted. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description Only HOST or STAFF accounts can be removed. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Only HOST or STAFF accounts can be removed"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The user does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "USER_NOT_FOUND",
                     *       "message": "User was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The account owns orders or tickets. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "USER_HAS_ACTIVITY",
                     *       "message": "Account has orders or tickets and cannot be deleted"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description Event assignments could not be cleared. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "USER_ASSIGNMENTS_UNAVAILABLE",
                     *       "message": "Event assignments could not be cleared"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    listOrders: {
        parameters: {
            query: {
                eventId: string;
                status?: "PENDING" | "PENDING_PAYMENT" | "PENDING_RECONCILIATION" | "COMPENSATING" | "CONFIRMED" | "CANCELLED" | "REFUND_PENDING" | "REFUNDED" | "FAILED";
                source?: "PURCHASE" | "INVITE";
                q?: string;
                cursor?: string;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Orders ordered by creation time, newest first. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "orders": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000013",
                     *           "attendee": {
                     *             "id": "00000000-0000-4000-8000-000000000014",
                     *             "email": "attendee@qevent.dev",
                     *             "fullName": "Nguyen Van A"
                     *           },
                     *           "status": "PENDING",
                     *           "source": "PURCHASE",
                     *           "quantity": 1,
                     *           "totalAmount": 50,
                     *           "failureCode": "SOLD_OUT",
                     *           "paymentStatus": "PAID",
                     *           "paymentProvider": "PAYOS",
                     *           "createdAt": "2026-11-09T08:00:00.000Z",
                     *           "updatedAt": "2026-11-09T08:00:00.000Z",
                     *           "ticketsCount": 2
                     *         }
                     *       ],
                     *       "nextCursor": "string"
                     *     }
                     */
                    "application/json": components["schemas"]["OrderListResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description The caller is not STAFF or ORGANIZER. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Staff or organizer role is required"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            422: components["responses"]["AdmissionValidationFailed"];
        };
    };
    placeOrder: {
        parameters: {
            query?: never;
            header: {
                /** @description Client-generated unique key scoped to the authenticated user. */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                 *       "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                 *       "quantity": 1,
                 *       "paymentMethod": "PAYOS",
                 *       "attendees": [
                 *         {
                 *           "name": "Nguyễn Văn An",
                 *           "email": "attendee@qevent.dev"
                 *         }
                 *       ]
                 *     }
                 */
                "application/json": components["schemas"]["PlaceOrderRequest"];
            };
        };
        responses: {
            /** @description Priced orders return PENDING_PAYMENT with a signed checkout URL; free/invite orders return CONFIRMED with PAID tickets. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "order": {
                     *         "id": "00000000-0000-4000-8000-000000000015",
                     *         "userId": "5f3b6e2a-1c4d-4a8e-9b7f-2d6c8a1e4b90",
                     *         "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *         "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *         "status": "PENDING_PAYMENT",
                     *         "source": "PURCHASE",
                     *         "quantity": 1,
                     *         "totalAmount": 500000,
                     *         "paymentMethod": "PAYOS",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z",
                     *         "refundAmount": 250000,
                     *         "refundedAt": "2026-11-09T08:00:00.000Z",
                     *         "refundReference": "VCB-123456",
                     *         "refundNote": "Đã chuyển khoản cho khách",
                     *         "refundApprovedBy": "string",
                     *         "failureCode": null,
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "tickets": []
                     *       },
                     *       "payment": {
                     *         "transactionId": "1700000000000123",
                     *         "provider": "PAYOS",
                     *         "amount": 500000,
                     *         "status": "PENDING",
                     *         "checkoutUrl": "https://pay.payos.vn/web/link-1",
                     *         "expiresAt": "2026-11-09T08:15:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["OrderResponse"];
                };
            };
            /** @description Reservation outcome is unknown; the order is pending reconciliation. */
            202: {
                headers: {
                    /** @description Order status URL for polling. */
                    Location?: string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "order": {
                     *         "id": "00000000-0000-4000-8000-000000000017",
                     *         "userId": "5f3b6e2a-1c4d-4a8e-9b7f-2d6c8a1e4b90",
                     *         "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *         "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *         "status": "PENDING_RECONCILIATION",
                     *         "source": "PURCHASE",
                     *         "quantity": 1,
                     *         "totalAmount": 0,
                     *         "paymentMethod": "PAYOS",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z",
                     *         "refundAmount": 250000,
                     *         "refundedAt": "2026-11-09T08:00:00.000Z",
                     *         "refundReference": "VCB-123456",
                     *         "refundNote": "Đã chuyển khoản cho khách",
                     *         "refundApprovedBy": "string",
                     *         "failureCode": null,
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "tickets": []
                     *       },
                     *       "payment": {
                     *         "transactionId": "1700000000000123",
                     *         "provider": "PAYOS",
                     *         "amount": 500000,
                     *         "status": "PENDING",
                     *         "checkoutUrl": "https://pay.payos.vn/web/link-1",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["OrderResponse"];
                };
            };
            /** @description The Idempotency-Key header is missing. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "IDEMPOTENCY_KEY_REQUIRED",
                     *       "message": "Idempotency-Key header is required"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description The key conflicts with another payload, or capacity is exhausted. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            422: components["responses"]["AdmissionValidationFailed"];
            /** @description Tickets could not be issued and the reservation was released. */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "TICKET_ISSUE_FAILED",
                     *       "message": "Ticket issuance failed; reservation was released"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    listMyOrders: {
        parameters: {
            query?: {
                cursor?: string;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Orders ordered by creation time, newest first. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "orders": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000022",
                     *           "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *           "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *           "status": "PENDING_PAYMENT",
                     *           "source": "PURCHASE",
                     *           "quantity": 1,
                     *           "totalAmount": 500000,
                     *           "paymentMethod": "PAYOS",
                     *           "paymentStatus": "PENDING",
                     *           "checkoutUrl": "string",
                     *           "expiresAt": "2026-11-09T08:00:00.000Z",
                     *           "refundAmount": 1,
                     *           "failureCode": "string",
                     *           "createdAt": "2026-11-09T08:00:00.000Z",
                     *           "updatedAt": "2026-11-09T08:00:00.000Z",
                     *           "ticketsCount": 0
                     *         }
                     *       ],
                     *       "nextCursor": "string"
                     *     }
                     */
                    "application/json": components["schemas"]["MyOrderListResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
        };
    };
    getOrder: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Order found. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "order": {
                     *         "id": "00000000-0000-4000-8000-000000000019",
                     *         "userId": "5f3b6e2a-1c4d-4a8e-9b7f-2d6c8a1e4b90",
                     *         "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *         "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *         "status": "CONFIRMED",
                     *         "source": "PURCHASE",
                     *         "quantity": 1,
                     *         "totalAmount": 50,
                     *         "paymentMethod": "PAYOS",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z",
                     *         "refundAmount": 250000,
                     *         "refundedAt": "2026-11-09T08:00:00.000Z",
                     *         "refundReference": "VCB-123456",
                     *         "refundNote": "Đã chuyển khoản cho khách",
                     *         "refundApprovedBy": "string",
                     *         "failureCode": null,
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "tickets": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000020",
                     *             "status": "PAID",
                     *             "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *             "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *             "holderName": "Nguyễn Văn An",
                     *             "holderEmail": "attendee@qevent.dev",
                     *             "checkedInAt": null,
                     *             "createdAt": "2026-11-09T08:00:00.000Z"
                     *           }
                     *         ]
                     *       },
                     *       "attendee": {
                     *         "id": "00000000-0000-4000-8000-000000000021",
                     *         "email": "attendee@qevent.dev",
                     *         "fullName": "Nguyen Van A"
                     *       },
                     *       "payment": {
                     *         "transactionId": "1700000000000123",
                     *         "provider": "PAYOS",
                     *         "amount": 500000,
                     *         "status": "PENDING",
                     *         "checkoutUrl": "https://pay.payos.vn/web/link-1",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z"
                     *       },
                     *       "transactions": [
                     *         {
                     *           "id": "1700000000000123",
                     *           "provider": "PAYOS",
                     *           "gatewayTxnId": "string",
                     *           "providerRequestId": "string",
                     *           "amount": 500000,
                     *           "status": "PENDING",
                     *           "paidAt": "2026-11-09T08:00:00.000Z",
                     *           "refundedAt": "2026-11-09T08:00:00.000Z",
                     *           "refundAmount": 250000,
                     *           "providerRefundId": "string",
                     *           "failureReason": "string",
                     *           "createdAt": "2026-11-09T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["OrderDetailResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description The order does not exist or is not visible to the caller. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ORDER_NOT_FOUND",
                     *       "message": "Order was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    getRefundQuote: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Refund quote calculated. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "refund": {
                     *         "refundable": true,
                     *         "percent": 50,
                     *         "amount": 250000,
                     *         "eventStartTime": "2026-11-09T08:00:00.000Z",
                     *         "policy": [
                     *           {
                     *             "minDays": 7,
                     *             "percent": 100
                     *           }
                     *         ]
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RefundQuoteResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description Order was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ORDER_NOT_FOUND",
                     *       "message": "Order was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description Order cannot be refunded. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description Event start time is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_UNAVAILABLE",
                     *       "message": "Event start time is unavailable"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    cancelOrder: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "reason": "TICKET_NOT_FOUND"
                 *     }
                 */
                "application/json": components["schemas"]["CancelOrderRequest"];
            };
        };
        responses: {
            /** @description Order cancelled or refunded. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "order": {
                     *         "id": "00000000-0000-4000-8000-000000000023",
                     *         "userId": "5f3b6e2a-1c4d-4a8e-9b7f-2d6c8a1e4b90",
                     *         "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *         "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *         "status": "CONFIRMED",
                     *         "source": "PURCHASE",
                     *         "quantity": 1,
                     *         "totalAmount": 50,
                     *         "paymentMethod": "PAYOS",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z",
                     *         "refundAmount": 250000,
                     *         "refundedAt": "2026-11-09T08:00:00.000Z",
                     *         "refundReference": "VCB-123456",
                     *         "refundNote": "Đã chuyển khoản cho khách",
                     *         "refundApprovedBy": "string",
                     *         "failureCode": null,
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "tickets": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000024",
                     *             "status": "PAID",
                     *             "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *             "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *             "holderName": "Nguyễn Văn An",
                     *             "holderEmail": "attendee@qevent.dev",
                     *             "checkedInAt": null,
                     *             "createdAt": "2026-11-09T08:00:00.000Z"
                     *           }
                     *         ]
                     *       },
                     *       "refund": {
                     *         "refundable": true,
                     *         "percent": 100,
                     *         "amount": 1,
                     *         "pending": true
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["CancelOrderResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description Order was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ORDER_NOT_FOUND",
                     *       "message": "Order was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description Order cannot be cancelled. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The reservation could not be released. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "RESERVATION_RELEASE_FAILED",
                     *       "message": "Could not release the reservation; try again"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    approveRefund: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "reference": "string",
                 *       "note": "string"
                 *     }
                 */
                "application/json": components["schemas"]["ApproveRefundRequest"];
            };
        };
        responses: {
            /** @description Refund approved and recorded. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "order": {
                     *         "id": "00000000-0000-4000-8000-000000000025",
                     *         "userId": "5f3b6e2a-1c4d-4a8e-9b7f-2d6c8a1e4b90",
                     *         "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *         "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *         "status": "CONFIRMED",
                     *         "source": "PURCHASE",
                     *         "quantity": 1,
                     *         "totalAmount": 50,
                     *         "paymentMethod": "PAYOS",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z",
                     *         "refundAmount": 250000,
                     *         "refundedAt": "2026-11-09T08:00:00.000Z",
                     *         "refundReference": "VCB-123456",
                     *         "refundNote": "Đã chuyển khoản cho khách",
                     *         "refundApprovedBy": "string",
                     *         "failureCode": null,
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "tickets": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000026",
                     *             "status": "PAID",
                     *             "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *             "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *             "holderName": "Nguyễn Văn An",
                     *             "holderEmail": "attendee@qevent.dev",
                     *             "checkedInAt": null,
                     *             "createdAt": "2026-11-09T08:00:00.000Z"
                     *           }
                     *         ]
                     *       },
                     *       "payment": {
                     *         "transactionId": "1700000000000123",
                     *         "provider": "PAYOS",
                     *         "amount": 500000,
                     *         "status": "PENDING",
                     *         "checkoutUrl": "https://pay.payos.vn/web/link-1",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["OrderResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description Organizer role is required. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Organizer role is required"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description Order was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ORDER_NOT_FOUND",
                     *       "message": "Order was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description Order has no pending refund. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ORDER_NOT_REFUND_PENDING",
                     *       "message": "Order has no pending refund"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description A manual refund needs a bank reference. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "REFUND_REFERENCE_REQUIRED",
                     *       "message": "A bank-transfer reference is required for a manual refund"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description Provider refund failed again. */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "REFUND_FAILED",
                     *       "message": "Provider refund failed again"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    getPaymentProviders: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Payment providers enabled on this deployment. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "providers": [
                     *         "PAYOS"
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["PaymentProvidersResponse"];
                };
            };
            /** @description No payment provider is configured. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "PAYMENT_PROVIDER_UNAVAILABLE",
                     *       "message": "No payment provider is configured"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    getPaymentTransaction: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                transactionId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Transaction and its order. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "order": {
                     *         "id": "00000000-0000-4000-8000-000000000027",
                     *         "userId": "5f3b6e2a-1c4d-4a8e-9b7f-2d6c8a1e4b90",
                     *         "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *         "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *         "status": "CONFIRMED",
                     *         "source": "PURCHASE",
                     *         "quantity": 1,
                     *         "totalAmount": 50,
                     *         "paymentMethod": "PAYOS",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z",
                     *         "refundAmount": 250000,
                     *         "refundedAt": "2026-11-09T08:00:00.000Z",
                     *         "refundReference": "VCB-123456",
                     *         "refundNote": "Đã chuyển khoản cho khách",
                     *         "refundApprovedBy": "string",
                     *         "failureCode": null,
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "tickets": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000028",
                     *             "status": "PAID",
                     *             "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *             "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *             "holderName": "Nguyễn Văn An",
                     *             "holderEmail": "attendee@qevent.dev",
                     *             "checkedInAt": null,
                     *             "createdAt": "2026-11-09T08:00:00.000Z"
                     *           }
                     *         ]
                     *       },
                     *       "payment": {
                     *         "transactionId": "1700000000000123",
                     *         "provider": "PAYOS",
                     *         "amount": 500000,
                     *         "status": "PENDING",
                     *         "checkoutUrl": "https://pay.payos.vn/web/link-1",
                     *         "expiresAt": "2026-11-09T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["PaymentTransactionResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description Transaction not found or owned by another user. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "PAYMENT_NOT_FOUND",
                     *       "message": "Payment transaction was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    payosWebhook: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "code": "00",
                 *       "desc": "success",
                 *       "success": true,
                 *       "data": {
                 *         "orderCode": 1700000000000123,
                 *         "amount": 500000,
                 *         "description": "QE0000123",
                 *         "accountNumber": "12345678",
                 *         "reference": "TF230204212323",
                 *         "transactionDateTime": "2026-12-14 10:00:00",
                 *         "currency": "VND",
                 *         "paymentLinkId": "link-1",
                 *         "code": "00",
                 *         "desc": "Success"
                 *       },
                 *       "signature": "9f8e7d6c5b4a"
                 *     }
                 */
                "application/json": components["schemas"]["PayosWebhookRequest"];
            };
        };
        responses: {
            /** @description Webhook processed. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "success": true
                     *     }
                     */
                    "application/json": components["schemas"]["PayosWebhookResponse"];
                };
            };
            /** @description Invalid signature or malformed webhook. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_SIGNATURE",
                     *       "message": "Payment signature is invalid"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    momoIpn: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "partnerCode": "MOMOBKUN20180529",
                 *       "orderId": "txn-1",
                 *       "requestId": "a1b2c3d4e5f6",
                 *       "amount": 500000,
                 *       "orderInfo": "Thanh toan don hang",
                 *       "orderType": "momo_wallet",
                 *       "transId": 2400000001,
                 *       "resultCode": 0,
                 *       "message": "Successful.",
                 *       "payType": "qr",
                 *       "responseTime": 1710000000000,
                 *       "extraData": "",
                 *       "signature": "9f8e7d6c5b4a"
                 *     }
                 */
                "application/json": components["schemas"]["MomoIpnRequest"];
            };
        };
        responses: {
            /** @description Callback accepted. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Invalid signature or malformed callback. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_SIGNATURE",
                     *       "message": "Payment signature is invalid"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    listStaffTickets: {
        parameters: {
            query: {
                eventId: string;
                status?: "PENDING_PAYMENT" | "PAID" | "CHECKED_IN" | "CANCELLED";
                q?: string;
                cursor?: string;
                /** @description Only tickets changed at or after this time (offline cache refresh). */
                since?: string;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Tickets ordered by creation time, newest first. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "tickets": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000029",
                     *           "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *           "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *           "orderId": "00000000-0000-4000-8000-000000000030",
                     *           "status": "PENDING_PAYMENT",
                     *           "orderStatus": "CONFIRMED",
                     *           "holderName": "Nguyễn Văn An",
                     *           "holderEmail": "attendee@qevent.dev",
                     *           "checkedInAt": "2026-11-09T08:00:00.000Z",
                     *           "createdAt": "2026-11-09T08:00:00.000Z",
                     *           "updatedAt": "2026-11-09T08:00:00.000Z",
                     *           "attendee": {
                     *             "id": "00000000-0000-4000-8000-000000000031",
                     *             "email": "attendee@qevent.dev",
                     *             "fullName": "Nguyen Van A"
                     *           }
                     *         }
                     *       ],
                     *       "nextCursor": "string"
                     *     }
                     */
                    "application/json": components["schemas"]["StaffTicketListResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description The caller is not STAFF or ORGANIZER. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Staff or organizer role is required"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            422: components["responses"]["AdmissionValidationFailed"];
        };
    };
    listMyTickets: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Tickets owned by the authenticated user. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "tickets": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000001",
                     *           "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *           "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *           "status": "CHECKED_IN",
                     *           "orderStatus": "CONFIRMED",
                     *           "holderName": "Nguyễn Văn An",
                     *           "holderEmail": "attendee@qevent.dev",
                     *           "checkedInAt": "2026-11-09T09:15:00.000Z",
                     *           "createdAt": "2026-11-09T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["TicketListResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
        };
    };
    getStaffTicket: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Ticket detail. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "ticket": {
                     *         "id": "00000000-0000-4000-8000-000000000033",
                     *         "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *         "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *         "orderId": "00000000-0000-4000-8000-000000000034",
                     *         "status": "PENDING_PAYMENT",
                     *         "orderStatus": "CONFIRMED",
                     *         "holderName": "Nguyễn Văn An",
                     *         "holderEmail": "attendee@qevent.dev",
                     *         "checkedInAt": "2026-11-09T08:00:00.000Z",
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "updatedAt": "2026-11-09T08:00:00.000Z",
                     *         "attendee": {
                     *           "id": "00000000-0000-4000-8000-000000000035",
                     *           "email": "attendee@qevent.dev",
                     *           "fullName": "Nguyen Van A"
                     *         }
                     *       },
                     *       "order": {
                     *         "id": "00000000-0000-4000-8000-000000000036",
                     *         "status": "PENDING",
                     *         "quantity": 1,
                     *         "totalAmount": 50,
                     *         "createdAt": "2026-11-09T08:00:00.000Z"
                     *       },
                     *       "checkinLogs": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000037",
                     *           "scannedBy": "00000000-0000-4000-8000-000000000038",
                     *           "scannedAt": "2026-11-09T08:00:00.000Z",
                     *           "isOffline": true,
                     *           "deviceId": "gate-1",
                     *           "syncStatus": "SYNCED"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["TicketDetailResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description The caller is not STAFF or ORGANIZER. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Staff or organizer role is required"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The ticket does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "TICKET_NOT_FOUND",
                     *       "message": "Ticket was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    getTicketQrToken: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description A fresh dynamic QR token. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "ticketId": "1b4d7f9a-3c6e-4a2b-8d5f-7e9c1a3b5d20",
                     *       "qrToken": "eyJhbGciOiJSUzI1NiJ9.eyJ0aWQiOiIxYjRkN2Y5YSIsImVpZCI6IjdjMWU5YTNkIiwiY29kZSI6IjEyMzQ1NiJ9.signature",
                     *       "expiresIn": 30,
                     *       "status": "PAID",
                     *       "checkedInAt": null
                     *     }
                     */
                    "application/json": components["schemas"]["QrTokenResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description The ticket belongs to another attendee. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Ticket belongs to another attendee"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The ticket does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "TICKET_NOT_FOUND",
                     *       "message": "Ticket was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The ticket cannot produce a usable QR token. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    getQrPublicKey: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Active public key and its id. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "publicKey": "-----BEGIN PUBLIC KEY-----\\nMIIBIjANBgkq...\\n-----END PUBLIC KEY-----",
                     *       "kid": "3f9c2a1b7d4e5f60"
                     *     }
                     */
                    "application/json": components["schemas"]["PublicKeyResponse"];
                };
            };
            /** @description The signing key could not be loaded. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "KEY_UNAVAILABLE",
                     *       "message": "Signing key is unavailable"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    listCheckins: {
        parameters: {
            query: {
                eventId: string;
                since?: string;
                gate?: string;
                cursor?: string;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Check-in logs, newest first. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "checkins": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000039",
                     *           "ticketId": "1b4d7f9a-3c6e-4a2b-8d5f-7e9c1a3b5d20",
                     *           "scannedAt": "2026-11-09T08:00:00.000Z",
                     *           "isOffline": true,
                     *           "syncStatus": "SYNCED",
                     *           "deviceId": "gate-1",
                     *           "attendee": {
                     *             "id": "00000000-0000-4000-8000-000000000040",
                     *             "email": "attendee@qevent.dev",
                     *             "fullName": "Nguyen Van A"
                     *           },
                     *           "ticketStatus": "PENDING_PAYMENT"
                     *         }
                     *       ],
                     *       "nextCursor": "string"
                     *     }
                     */
                    "application/json": components["schemas"]["CheckinFeedResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description The caller is not STAFF or ORGANIZER. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Staff or organizer role is required"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The since filter is not a valid ISO date-time. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_SINCE",
                     *       "message": "since must be an ISO date-time"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    checkIn: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "qrToken": "eyJhbGciOiJSUzI1NiJ9.eyJ0aWQiOiIxYjRkN2Y5YSIsImVpZCI6IjdjMWU5YTNkIiwiY29kZSI6IjEyMzQ1NiJ9.signature",
                 *       "deviceId": "gate-1",
                 *       "gate": "gate-a",
                 *       "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60"
                 *     }
                 */
                "application/json": components["schemas"]["CheckinRequest"];
            };
        };
        responses: {
            /** @description The ticket was checked in. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "status": "CHECKIN_SUCCESS",
                     *       "code": "CHECKIN_SUCCESS",
                     *       "ticket": {
                     *         "id": "00000000-0000-4000-8000-000000000041",
                     *         "status": "CHECKED_IN",
                     *         "checkedInAt": "2026-11-09T08:00:00.000Z",
                     *         "attendeeName": "Nguyen Van A"
                     *       },
                     *       "logId": "3d6f8b2c-5e9a-4c4d-8f7b-9a2e1c3d5f40"
                     *     }
                     */
                    "application/json": components["schemas"]["CheckinSuccess"];
                };
            };
            /** @description The QR token is invalid, expired, or the ticket status is unusable. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description The caller is not STAFF or ORGANIZER. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Staff role is required"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The ticket was already checked in or its order is not confirmed. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CheckinConflict"] | components["schemas"]["AdmissionErrorBody"];
                };
            };
            422: components["responses"]["AdmissionValidationFailed"];
        };
    };
    syncOfflineCheckins: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                 *       "logs": [
                 *         {
                 *           "ticketId": "1b4d7f9a-3c6e-4a2b-8d5f-7e9c1a3b5d20",
                 *           "scannedAt": "2026-11-09T08:00:00.000Z",
                 *           "deviceId": "gate-1",
                 *           "qrToken": "eyJhbGciOiJSUzI1NiJ9.eyJ0aWQiOiIxYjRkN2Y5YSIsImVpZCI6IjdjMWU5YTNkIiwiY29kZSI6IjEyMzQ1NiJ9.signature"
                 *         }
                 *       ]
                 *     }
                 */
                "application/json": components["schemas"]["OfflineSyncRequest"];
            };
        };
        responses: {
            /** @description Per-scan synchronization results. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "processed": 1,
                     *       "synced": 1,
                     *       "conflicts": 0,
                     *       "duplicates": 0,
                     *       "results": [
                     *         {
                     *           "ticketId": "1b4d7f9a-3c6e-4a2b-8d5f-7e9c1a3b5d20",
                     *           "status": "SYNCED",
                     *           "reason": "TICKET_NOT_FOUND",
                     *           "message": "Ticket has already been checked in",
                     *           "attendeeName": "Nguyen Van A",
                     *           "logId": "3d6f8b2c-5e9a-4c4d-8f7b-9a2e1c3d5f40"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["OfflineSyncResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description The caller is not STAFF or ORGANIZER. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Staff role is required"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            422: components["responses"]["AdmissionValidationFailed"];
        };
    };
    getCheckinStats: {
        parameters: {
            query: {
                eventId: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Ticket, order and gate counters. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *       "tickets": {
                     *         "total": 100,
                     *         "checkedIn": 42,
                     *         "remaining": 58
                     *       },
                     *       "orders": {
                     *         "total": 80,
                     *         "confirmed": 75,
                     *         "pending": 3,
                     *         "failed": 2,
                     *         "soldTickets": 100
                     *       },
                     *       "byGate": [
                     *         {
                     *           "gate": "gate-1",
                     *           "count": 30
                     *         }
                     *       ],
                     *       "lastCheckinAt": "2026-11-09T08:00:00.000Z"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionStatsResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description The caller is not STAFF or ORGANIZER. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Staff or organizer role is required"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            422: components["responses"]["AdmissionValidationFailed"];
        };
    };
    listInvites: {
        parameters: {
            query: {
                eventId: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Invite metadata, newest first. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "invites": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000008",
                     *           "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *           "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *           "label": "Khách của BTC",
                     *           "code": "QE-INV-7F3A91C2",
                     *           "maxUses": 10,
                     *           "usedCount": 3,
                     *           "remainingUses": 7,
                     *           "expiresAt": "2026-11-09T08:00:00.000Z",
                     *           "revokedAt": "2026-11-09T08:00:00.000Z",
                     *           "createdAt": "2026-11-09T08:00:00.000Z",
                     *           "status": "ACTIVE"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["InviteListResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description The caller is not assigned to this event. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_FORBIDDEN",
                     *       "message": "You are not assigned to this event"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            422: components["responses"]["AdmissionValidationFailed"];
        };
    };
    createInvite: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                 *       "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                 *       "label": "string",
                 *       "maxUses": 1,
                 *       "expiresAt": "2026-11-09T08:00:00.000Z"
                 *     }
                 */
                "application/json": components["schemas"]["InviteCreateRequest"];
            };
        };
        responses: {
            /** @description Invite created. Store the returned code now. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "invite": {
                     *         "id": "00000000-0000-4000-8000-000000000007",
                     *         "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *         "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *         "label": "Khách của BTC",
                     *         "code": "QE-INV-7F3A91C2",
                     *         "maxUses": 10,
                     *         "usedCount": 3,
                     *         "remainingUses": 7,
                     *         "expiresAt": "2026-11-09T08:00:00.000Z",
                     *         "revokedAt": "2026-11-09T08:00:00.000Z",
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "status": "ACTIVE"
                     *       },
                     *       "code": "string"
                     *     }
                     */
                    "application/json": components["schemas"]["InviteCreateResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description The caller is not assigned to this event. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_FORBIDDEN",
                     *       "message": "You are not assigned to this event"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The event or ticket type does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "TICKET_TYPE_NOT_FOUND",
                     *       "message": "Ticket type was not found on this event"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The invite cannot be created with these values. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The event service could not verify the event. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_SERVICE_UNAVAILABLE",
                     *       "message": "Event service is unavailable"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    revokeInvite: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Invite revoked. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "invite": {
                     *         "id": "00000000-0000-4000-8000-000000000009",
                     *         "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *         "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *         "label": "Khách của BTC",
                     *         "code": "QE-INV-7F3A91C2",
                     *         "maxUses": 10,
                     *         "usedCount": 3,
                     *         "remainingUses": 7,
                     *         "expiresAt": "2026-11-09T08:00:00.000Z",
                     *         "revokedAt": "2026-11-09T08:00:00.000Z",
                     *         "createdAt": "2026-11-09T08:00:00.000Z",
                     *         "status": "ACTIVE"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["InviteResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description Only the creator or an organizer can revoke this invite. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "FORBIDDEN",
                     *       "message": "Only the creator or an organizer can revoke this invite"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The invite does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVITE_NOT_FOUND",
                     *       "message": "Invite was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    previewInvite: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                code: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Invite preview. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "invite": {
                     *         "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *         "label": "string",
                     *         "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *         "ticketTypeName": "Khách mời",
                     *         "remainingUses": 7,
                     *         "expiresAt": "2026-11-09T08:00:00.000Z"
                     *       },
                     *       "event": {
                     *         "id": "00000000-0000-4000-8000-000000000010",
                     *         "name": "Tech Summit Vietnam 2026",
                     *         "venue": "Saigon Exhibition and Convention Center",
                     *         "startTime": "2026-11-09T08:00:00.000Z",
                     *         "endTime": "2026-11-09T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["InvitePreviewResponse"];
                };
            };
            /** @description The invite does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVITE_NOT_FOUND",
                     *       "message": "Invite was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The invite can no longer be used. */
            410: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The event service could not load the event. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "EVENT_SERVICE_UNAVAILABLE",
                     *       "message": "Event service is unavailable"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    redeemInvite: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                code: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description This attendee already redeemed the invite. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "ticket": {
                     *         "id": "00000000-0000-4000-8000-000000000012",
                     *         "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *         "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *         "status": "PAID",
                     *         "orderStatus": "CONFIRMED",
                     *         "holderName": "Nguyễn Văn An",
                     *         "holderEmail": "attendee@qevent.dev",
                     *         "checkedInAt": null,
                     *         "createdAt": "2026-11-09T08:00:00.000Z"
                     *       },
                     *       "alreadyRedeemed": true
                     *     }
                     */
                    "application/json": components["schemas"]["InviteRedeemResponse"];
                };
            };
            /** @description Ticket issued. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "ticket": {
                     *         "id": "00000000-0000-4000-8000-000000000011",
                     *         "eventId": "7c1e9a3d-2b6f-4c8a-8e5d-3a9b1c7e2f60",
                     *         "ticketTypeId": "9a2d5c7e-4f1b-4e3a-8c6d-5b2e9f1a3c70",
                     *         "status": "PAID",
                     *         "orderStatus": "CONFIRMED",
                     *         "holderName": "Nguyễn Văn An",
                     *         "holderEmail": "attendee@qevent.dev",
                     *         "checkedInAt": null,
                     *         "createdAt": "2026-11-09T08:00:00.000Z"
                     *       },
                     *       "alreadyRedeemed": true
                     *     }
                     */
                    "application/json": components["schemas"]["InviteRedeemResponse"];
                };
            };
            401: components["responses"]["AdmissionUnauthorized"];
            /** @description Only attendee accounts can redeem invites. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ATTENDEE_REQUIRED",
                     *       "message": "Only attendee accounts can redeem invites"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The invite does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVITE_NOT_FOUND",
                     *       "message": "Invite was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The invite race was lost or the order failed. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            /** @description The invite can no longer be used. */
            410: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
            422: components["responses"]["AdmissionValidationFailed"];
            /** @description The ticket is being issued asynchronously; retry the same link shortly. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdmissionErrorBody"];
                };
            };
        };
    };
    verifyAccess: {
        parameters: {
            query: {
                userId: string;
                eventId: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Access decision for the user and event. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InternalAccessResponse"];
                };
            };
            401: components["responses"]["AdmissionServiceUnauthorized"];
            422: components["responses"]["AdmissionValidationFailed"];
        };
    };
    listQuestions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                sessionId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Questions ordered by upvotes, then creation time. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "sessionId": "00000000-0000-4000-8000-000000000001",
                     *       "questions": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000002",
                     *           "sessionId": "00000000-0000-4000-8000-000000000003",
                     *           "userId": "00000000-0000-4000-8000-000000000004",
                     *           "content": "How does the circuit breaker recover?",
                     *           "upvotes": 4,
                     *           "createdAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       ],
                     *       "deletedQuestions": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000005",
                     *           "content": "string",
                     *           "deletedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["QAQuestionListResponse"];
                };
            };
        };
    };
    createQuestion: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                sessionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "content": "string"
                 *     }
                 */
                "application/json": components["schemas"]["CreateQuestionRequest"];
            };
        };
        responses: {
            /** @description Question created. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "question": {
                     *         "id": "00000000-0000-4000-8000-000000000006",
                     *         "sessionId": "00000000-0000-4000-8000-000000000007",
                     *         "userId": "00000000-0000-4000-8000-000000000008",
                     *         "content": "How does the circuit breaker recover?",
                     *         "upvotes": 4,
                     *         "createdAt": "2026-11-14T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["CreateQuestionResponse"];
                };
            };
            /** @description The question content is empty. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "VALIDATION",
                     *       "message": "content must not be empty"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            /** @description Attendee access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The session does not exist in Event Service. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "SESSION_NOT_FOUND",
                     *       "message": "Session was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            422: components["responses"]["EngagementValidationFailed"];
            503: components["responses"]["UpstreamUnavailable"];
            504: components["responses"]["UpstreamTimeout"];
        };
    };
    toggleQuestionVote: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                questionId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Vote toggled. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "questionId": "00000000-0000-4000-8000-000000000015",
                     *       "upvotes": 5,
                     *       "hasVoted": true
                     *     }
                     */
                    "application/json": components["schemas"]["VoteResponse"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            /** @description The attendee has not checked in to the session's event (BR-6). */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "NOT_CHECKED_IN",
                     *       "message": "Attendee has not checked in to this event"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The question does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "QUESTION_NOT_FOUND",
                     *       "message": "Question was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            503: components["responses"]["UpstreamUnavailable"];
            504: components["responses"]["UpstreamTimeout"];
        };
    };
    deleteQuestion: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                questionId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Question archived. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The question does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "QUESTION_NOT_FOUND",
                     *       "message": "Question was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    updateQuestion: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                questionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "content": "string"
                 *     }
                 */
                "application/json": components["schemas"]["CreateQuestionRequest"];
            };
        };
        responses: {
            /** @description Question updated. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "question": {
                     *         "id": "00000000-0000-4000-8000-000000000009",
                     *         "sessionId": "00000000-0000-4000-8000-000000000010",
                     *         "userId": "00000000-0000-4000-8000-000000000011",
                     *         "content": "How does the circuit breaker recover?",
                     *         "upvotes": 4,
                     *         "createdAt": "2026-11-14T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["CreateQuestionResponse"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The question does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "QUESTION_NOT_FOUND",
                     *       "message": "Question was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            422: components["responses"]["EngagementValidationFailed"];
        };
    };
    restoreQuestion: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                questionId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Question restored. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "question": {
                     *         "id": "00000000-0000-4000-8000-000000000012",
                     *         "sessionId": "00000000-0000-4000-8000-000000000013",
                     *         "userId": "00000000-0000-4000-8000-000000000014",
                     *         "content": "How does the circuit breaker recover?",
                     *         "upvotes": 4,
                     *         "createdAt": "2026-11-14T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["CreateQuestionResponse"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description No deleted question with that id. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "QUESTION_NOT_FOUND",
                     *       "message": "Deleted question was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    listPolls: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                sessionId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Polls ordered by creation time (newest first). */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "sessionId": "00000000-0000-4000-8000-000000000016",
                     *       "polls": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000017",
                     *           "sessionId": "00000000-0000-4000-8000-000000000018",
                     *           "title": "How was the keynote?",
                     *           "isActive": true,
                     *           "createdAt": "2026-11-14T08:00:00.000Z",
                     *           "options": [
                     *             {
                     *               "id": "00000000-0000-4000-8000-000000000019",
                     *               "pollId": "00000000-0000-4000-8000-000000000020",
                     *               "content": "Very good",
                     *               "voteCount": 12,
                     *               "orderNum": 0
                     *             }
                     *           ]
                     *         }
                     *       ],
                     *       "deletedPolls": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000021",
                     *           "title": "string",
                     *           "deletedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["PollListResponse"];
                };
            };
        };
    };
    createPoll: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                sessionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "title": "string",
                 *       "options": [
                 *         "string"
                 *       ]
                 *     }
                 */
                "application/json": components["schemas"]["CreatePollRequest"];
            };
        };
        responses: {
            /** @description Poll created. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "poll": {
                     *         "id": "00000000-0000-4000-8000-000000000022",
                     *         "sessionId": "00000000-0000-4000-8000-000000000023",
                     *         "title": "How was the keynote?",
                     *         "isActive": true,
                     *         "createdAt": "2026-11-14T08:00:00.000Z",
                     *         "options": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000024",
                     *             "pollId": "00000000-0000-4000-8000-000000000025",
                     *             "content": "Very good",
                     *             "voteCount": 12,
                     *             "orderNum": 0
                     *           }
                     *         ]
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["PollResponse"];
                };
            };
            /** @description The poll has fewer than 2 non-empty options. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_OPTIONS",
                     *       "message": "Poll must have at least 2 options"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            422: components["responses"]["EngagementValidationFailed"];
        };
    };
    votePoll: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                pollId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "optionId": "00000000-0000-4000-8000-000000000026"
                 *     }
                 */
                "application/json": components["schemas"]["PollVoteRequest"];
            };
        };
        responses: {
            /** @description Vote applied (or removed when voting the same option twice). */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "pollId": "00000000-0000-4000-8000-000000000027",
                     *       "optionId": "00000000-0000-4000-8000-000000000028",
                     *       "voted": true
                     *     }
                     */
                    "application/json": components["schemas"]["PollVoteResponse"];
                };
            };
            /** @description The poll is closed or the option is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            /** @description The attendee has not checked in to the session's event (BR-6). */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "NOT_CHECKED_IN",
                     *       "message": "Attendee has not checked in to this event"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The poll does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "POLL_NOT_FOUND",
                     *       "message": "Poll was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            422: components["responses"]["EngagementValidationFailed"];
            503: components["responses"]["UpstreamUnavailable"];
            504: components["responses"]["UpstreamTimeout"];
        };
    };
    deletePoll: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                pollId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Poll archived. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The poll does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "POLL_NOT_FOUND",
                     *       "message": "Poll was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    updatePoll: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                pollId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "title": "string",
                 *       "isActive": true,
                 *       "options": [
                 *         "string"
                 *       ]
                 *     }
                 */
                "application/json": components["schemas"]["UpdatePollRequest"];
            };
        };
        responses: {
            /** @description Poll updated. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "poll": {
                     *         "id": "00000000-0000-4000-8000-000000000029",
                     *         "sessionId": "00000000-0000-4000-8000-000000000030",
                     *         "title": "How was the keynote?",
                     *         "isActive": true,
                     *         "createdAt": "2026-11-14T08:00:00.000Z",
                     *         "options": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000031",
                     *             "pollId": "00000000-0000-4000-8000-000000000032",
                     *             "content": "Very good",
                     *             "voteCount": 12,
                     *             "orderNum": 0
                     *           }
                     *         ]
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["PollResponse"];
                };
            };
            /** @description The request has no fields or fewer than 2 options. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_OPTIONS",
                     *       "message": "Poll must have at least 2 options"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The poll does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "POLL_NOT_FOUND",
                     *       "message": "Poll was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            422: components["responses"]["EngagementValidationFailed"];
        };
    };
    restorePoll: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                pollId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Poll restored. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "poll": {
                     *         "id": "00000000-0000-4000-8000-000000000033",
                     *         "sessionId": "00000000-0000-4000-8000-000000000034",
                     *         "title": "How was the keynote?",
                     *         "isActive": true,
                     *         "createdAt": "2026-11-14T08:00:00.000Z",
                     *         "options": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000035",
                     *             "pollId": "00000000-0000-4000-8000-000000000036",
                     *             "content": "Very good",
                     *             "voteCount": 12,
                     *             "orderNum": 0
                     *           }
                     *         ]
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["PollResponse"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description No deleted poll with that id. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "POLL_NOT_FOUND",
                     *       "message": "Deleted poll was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    getSessionGame: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                sessionId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Game summary. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "game": {
                     *         "id": "00000000-0000-4000-8000-000000000040",
                     *         "sessionId": "00000000-0000-4000-8000-000000000041",
                     *         "status": "WAITING",
                     *         "currentQuestionIndex": 0,
                     *         "displayMode": "FULL",
                     *         "totalQuestions": 3,
                     *         "questions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000042",
                     *             "orderNum": 0,
                     *             "content": "Which algorithm prevents double check-in?",
                     *             "options": [
                     *               "string"
                     *             ],
                     *             "correctOption": 0,
                     *             "timeLimitSec": 30,
                     *             "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *           }
                     *         ],
                     *         "currentQuestion": {
                     *           "id": "00000000-0000-4000-8000-000000000043",
                     *           "orderNum": 0,
                     *           "content": "Which algorithm prevents double check-in?",
                     *           "options": [
                     *             "string"
                     *           ],
                     *           "correctOption": 0,
                     *           "timeLimitSec": 30,
                     *           "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       },
                     *       "deletedQuestions": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000044",
                     *           "content": "Which service owns the check-in ledger?",
                     *           "deletedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["GameResponse"];
                };
            };
            /** @description No game exists for this session. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "No quiz game found for this session"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    createSessionGame: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                sessionId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Game already existed and is returned unchanged. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "game": {
                     *         "id": "00000000-0000-4000-8000-000000000045",
                     *         "sessionId": "00000000-0000-4000-8000-000000000046",
                     *         "status": "WAITING",
                     *         "currentQuestionIndex": 0,
                     *         "displayMode": "FULL",
                     *         "totalQuestions": 3,
                     *         "questions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000047",
                     *             "orderNum": 0,
                     *             "content": "Which algorithm prevents double check-in?",
                     *             "options": [
                     *               "string"
                     *             ],
                     *             "correctOption": 0,
                     *             "timeLimitSec": 30,
                     *             "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *           }
                     *         ],
                     *         "currentQuestion": {
                     *           "id": "00000000-0000-4000-8000-000000000048",
                     *           "orderNum": 0,
                     *           "content": "Which algorithm prevents double check-in?",
                     *           "options": [
                     *             "string"
                     *           ],
                     *           "correctOption": 0,
                     *           "timeLimitSec": 30,
                     *           "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       },
                     *       "deletedQuestions": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000049",
                     *           "content": "Which service owns the check-in ledger?",
                     *           "deletedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["GameResponse"];
                };
            };
            /** @description Game created. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "game": {
                     *         "id": "00000000-0000-4000-8000-000000000050",
                     *         "sessionId": "00000000-0000-4000-8000-000000000051",
                     *         "status": "WAITING",
                     *         "currentQuestionIndex": 0,
                     *         "displayMode": "FULL",
                     *         "totalQuestions": 3,
                     *         "questions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000052",
                     *             "orderNum": 0,
                     *             "content": "Which algorithm prevents double check-in?",
                     *             "options": [
                     *               "string"
                     *             ],
                     *             "correctOption": 0,
                     *             "timeLimitSec": 30,
                     *             "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *           }
                     *         ],
                     *         "currentQuestion": {
                     *           "id": "00000000-0000-4000-8000-000000000053",
                     *           "orderNum": 0,
                     *           "content": "Which algorithm prevents double check-in?",
                     *           "options": [
                     *             "string"
                     *           ],
                     *           "correctOption": 0,
                     *           "timeLimitSec": 30,
                     *           "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       },
                     *       "deletedQuestions": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000054",
                     *           "content": "Which service owns the check-in ledger?",
                     *           "deletedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["GameResponse"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
        };
    };
    updateGameSettings: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "displayMode": "FULL"
                 *     }
                 */
                "application/json": components["schemas"]["UpdateGameSettingsRequest"];
            };
        };
        responses: {
            /** @description Display mode saved. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "game": {
                     *         "id": "00000000-0000-4000-8000-000000000063",
                     *         "sessionId": "00000000-0000-4000-8000-000000000064",
                     *         "status": "WAITING",
                     *         "currentQuestionIndex": 0,
                     *         "displayMode": "FULL",
                     *         "totalQuestions": 3,
                     *         "questions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000065",
                     *             "orderNum": 0,
                     *             "content": "Which algorithm prevents double check-in?",
                     *             "options": [
                     *               "string"
                     *             ],
                     *             "correctOption": 0,
                     *             "timeLimitSec": 30,
                     *             "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *           }
                     *         ],
                     *         "currentQuestion": {
                     *           "id": "00000000-0000-4000-8000-000000000066",
                     *           "orderNum": 0,
                     *           "content": "Which algorithm prevents double check-in?",
                     *           "options": [
                     *             "string"
                     *           ],
                     *           "correctOption": 0,
                     *           "timeLimitSec": 30,
                     *           "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       },
                     *       "deletedQuestions": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000067",
                     *           "content": "Which service owns the check-in ledger?",
                     *           "deletedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["GameResponse"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    addGameQuestion: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "content": "string",
                 *       "options": [
                 *         "string"
                 *       ],
                 *       "correctOption": 0,
                 *       "timeLimitSec": 1
                 *     }
                 */
                "application/json": components["schemas"]["AddQuestionRequest"];
            };
        };
        responses: {
            /** @description Question added at the next order number. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "question": {
                     *         "id": "00000000-0000-4000-8000-000000000055",
                     *         "orderNum": 0,
                     *         "content": "Which algorithm prevents double check-in?",
                     *         "options": [
                     *           "string"
                     *         ],
                     *         "correctOption": 0,
                     *         "timeLimitSec": 30,
                     *         "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["QuizQuestionResponse"];
                };
            };
            /** @description The question payload is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The game has already started. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_GAME_STATE",
                     *       "message": "Game status changed while adding question"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            422: components["responses"]["EngagementValidationFailed"];
        };
    };
    deleteGameQuestion: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
                questionId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Question archived. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The game is not WAITING. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_GAME_STATE",
                     *       "message": "Cannot delete questions when game is QUESTION_ACTIVE"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    updateGameQuestion: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
                questionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "content": "string",
                 *       "options": [
                 *         "string"
                 *       ],
                 *       "correctOption": 0,
                 *       "timeLimitSec": 1
                 *     }
                 */
                "application/json": components["schemas"]["UpdateGameQuestionRequest"];
            };
        };
        responses: {
            /** @description Question updated. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "question": {
                     *         "id": "00000000-0000-4000-8000-000000000056",
                     *         "orderNum": 0,
                     *         "content": "Which algorithm prevents double check-in?",
                     *         "options": [
                     *           "string"
                     *         ],
                     *         "correctOption": 0,
                     *         "timeLimitSec": 30,
                     *         "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["QuizQuestionResponse"];
                };
            };
            /** @description The question payload is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The game is not WAITING. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_GAME_STATE",
                     *       "message": "Cannot edit questions when game is QUESTION_ACTIVE"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            422: components["responses"]["EngagementValidationFailed"];
        };
    };
    restoreGameQuestion: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
                questionId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Question restored. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "question": {
                     *         "id": "00000000-0000-4000-8000-000000000057",
                     *         "orderNum": 0,
                     *         "content": "Which algorithm prevents double check-in?",
                     *         "options": [
                     *           "string"
                     *         ],
                     *         "correctOption": 0,
                     *         "timeLimitSec": 30,
                     *         "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RestoreGameQuestionResponse"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The game is not WAITING. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_GAME_STATE",
                     *       "message": "Cannot restore questions when game is QUESTION_ACTIVE"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    getGame: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Game state for the caller's role. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "game": {
                     *         "id": "00000000-0000-4000-8000-000000000058",
                     *         "sessionId": "00000000-0000-4000-8000-000000000059",
                     *         "status": "WAITING",
                     *         "currentQuestionIndex": 0,
                     *         "displayMode": "FULL",
                     *         "totalQuestions": 3,
                     *         "questions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000060",
                     *             "orderNum": 0,
                     *             "content": "Which algorithm prevents double check-in?",
                     *             "options": [
                     *               "string"
                     *             ],
                     *             "correctOption": 0,
                     *             "timeLimitSec": 30,
                     *             "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *           }
                     *         ],
                     *         "currentQuestion": {
                     *           "id": "00000000-0000-4000-8000-000000000061",
                     *           "orderNum": 0,
                     *           "content": "Which algorithm prevents double check-in?",
                     *           "options": [
                     *             "string"
                     *           ],
                     *           "correctOption": 0,
                     *           "timeLimitSec": 30,
                     *           "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       },
                     *       "deletedQuestions": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000062",
                     *           "content": "Which service owns the check-in ledger?",
                     *           "deletedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["GameResponse"];
                };
            };
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    startGame: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Game started and the first question is active. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "game": {
                     *         "id": "00000000-0000-4000-8000-000000000068",
                     *         "sessionId": "00000000-0000-4000-8000-000000000069",
                     *         "status": "WAITING",
                     *         "currentQuestionIndex": 0,
                     *         "displayMode": "FULL",
                     *         "totalQuestions": 3,
                     *         "questions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000070",
                     *             "orderNum": 0,
                     *             "content": "Which algorithm prevents double check-in?",
                     *             "options": [
                     *               "string"
                     *             ],
                     *             "correctOption": 0,
                     *             "timeLimitSec": 30,
                     *             "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *           }
                     *         ],
                     *         "currentQuestion": {
                     *           "id": "00000000-0000-4000-8000-000000000071",
                     *           "orderNum": 0,
                     *           "content": "Which algorithm prevents double check-in?",
                     *           "options": [
                     *             "string"
                     *           ],
                     *           "correctOption": 0,
                     *           "timeLimitSec": 30,
                     *           "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       },
                     *       "currentQuestion": {
                     *         "id": "00000000-0000-4000-8000-000000000072",
                     *         "orderNum": 0,
                     *         "content": "Which algorithm prevents double check-in?",
                     *         "options": [
                     *           "string"
                     *         ],
                     *         "correctOption": 0,
                     *         "timeLimitSec": 30,
                     *         "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["StartGameResponse"];
                };
            };
            /** @description The game has no questions. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "NO_QUESTIONS",
                     *       "message": "Game must have at least one question to start"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The game is not WAITING, or another request won the transition. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_GAME_STATE",
                     *       "message": "Cannot start a game with status QUESTION_ACTIVE"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    revealGameAnswer: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Round revealed. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "game": {
                     *         "id": "00000000-0000-4000-8000-000000000073",
                     *         "sessionId": "00000000-0000-4000-8000-000000000074",
                     *         "status": "WAITING",
                     *         "currentQuestionIndex": 0,
                     *         "displayMode": "FULL",
                     *         "totalQuestions": 3,
                     *         "questions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000075",
                     *             "orderNum": 0,
                     *             "content": "Which algorithm prevents double check-in?",
                     *             "options": [
                     *               "string"
                     *             ],
                     *             "correctOption": 0,
                     *             "timeLimitSec": 30,
                     *             "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *           }
                     *         ],
                     *         "currentQuestion": {
                     *           "id": "00000000-0000-4000-8000-000000000076",
                     *           "orderNum": 0,
                     *           "content": "Which algorithm prevents double check-in?",
                     *           "options": [
                     *             "string"
                     *           ],
                     *           "correctOption": 0,
                     *           "timeLimitSec": 30,
                     *           "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       },
                     *       "correctOption": 0
                     *     }
                     */
                    "application/json": components["schemas"]["RevealGameResponse"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The game is not in QUESTION_ACTIVE. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_GAME_STATE",
                     *       "message": "Cannot reveal answer when game is ROUND_REVEALED"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    nextGameQuestion: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Next question is active. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "game": {
                     *         "id": "00000000-0000-4000-8000-000000000077",
                     *         "sessionId": "00000000-0000-4000-8000-000000000078",
                     *         "status": "WAITING",
                     *         "currentQuestionIndex": 0,
                     *         "displayMode": "FULL",
                     *         "totalQuestions": 3,
                     *         "questions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000079",
                     *             "orderNum": 0,
                     *             "content": "Which algorithm prevents double check-in?",
                     *             "options": [
                     *               "string"
                     *             ],
                     *             "correctOption": 0,
                     *             "timeLimitSec": 30,
                     *             "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *           }
                     *         ],
                     *         "currentQuestion": {
                     *           "id": "00000000-0000-4000-8000-000000000080",
                     *           "orderNum": 0,
                     *           "content": "Which algorithm prevents double check-in?",
                     *           "options": [
                     *             "string"
                     *           ],
                     *           "correctOption": 0,
                     *           "timeLimitSec": 30,
                     *           "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       },
                     *       "currentQuestion": {
                     *         "id": "00000000-0000-4000-8000-000000000081",
                     *         "orderNum": 0,
                     *         "content": "Which algorithm prevents double check-in?",
                     *         "options": [
                     *           "string"
                     *         ],
                     *         "correctOption": 0,
                     *         "timeLimitSec": 30,
                     *         "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["StartGameResponse"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The transition is not allowed. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    endGame: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Game finished. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "game": {
                     *         "id": "00000000-0000-4000-8000-000000000082",
                     *         "sessionId": "00000000-0000-4000-8000-000000000083",
                     *         "status": "WAITING",
                     *         "currentQuestionIndex": 0,
                     *         "displayMode": "FULL",
                     *         "totalQuestions": 3,
                     *         "questions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000084",
                     *             "orderNum": 0,
                     *             "content": "Which algorithm prevents double check-in?",
                     *             "options": [
                     *               "string"
                     *             ],
                     *             "correctOption": 0,
                     *             "timeLimitSec": 30,
                     *             "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *           }
                     *         ],
                     *         "currentQuestion": {
                     *           "id": "00000000-0000-4000-8000-000000000085",
                     *           "orderNum": 0,
                     *           "content": "Which algorithm prevents double check-in?",
                     *           "options": [
                     *             "string"
                     *           ],
                     *           "correctOption": 0,
                     *           "timeLimitSec": 30,
                     *           "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       },
                     *       "deletedQuestions": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000086",
                     *           "content": "Which service owns the check-in ledger?",
                     *           "deletedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["GameResponse"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The game is already finished. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_GAME_STATE",
                     *       "message": "Game is already finished"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    restartGame: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Game reset for a replay. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "game": {
                     *         "id": "00000000-0000-4000-8000-000000000087",
                     *         "sessionId": "00000000-0000-4000-8000-000000000088",
                     *         "status": "WAITING",
                     *         "currentQuestionIndex": 0,
                     *         "displayMode": "FULL",
                     *         "totalQuestions": 3,
                     *         "questions": [
                     *           {
                     *             "id": "00000000-0000-4000-8000-000000000089",
                     *             "orderNum": 0,
                     *             "content": "Which algorithm prevents double check-in?",
                     *             "options": [
                     *               "string"
                     *             ],
                     *             "correctOption": 0,
                     *             "timeLimitSec": 30,
                     *             "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *           }
                     *         ],
                     *         "currentQuestion": {
                     *           "id": "00000000-0000-4000-8000-000000000090",
                     *           "orderNum": 0,
                     *           "content": "Which algorithm prevents double check-in?",
                     *           "options": [
                     *             "string"
                     *           ],
                     *           "correctOption": 0,
                     *           "timeLimitSec": 30,
                     *           "questionStartedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       },
                     *       "deletedQuestions": [
                     *         {
                     *           "id": "00000000-0000-4000-8000-000000000091",
                     *           "content": "Which service owns the check-in ledger?",
                     *           "deletedAt": "2026-11-14T08:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["GameResponse"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The round is still running. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "INVALID_GAME_STATE",
                     *       "message": "Cannot restart a game while it is QUESTION_ACTIVE"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    submitGameAnswer: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "questionId": "00000000-0000-4000-8000-000000000092",
                 *       "selectedOption": 0,
                 *       "userId": "string",
                 *       "responseTimeMs": 1
                 *     }
                 */
                "application/json": components["schemas"]["AnswerRequest"];
            };
        };
        responses: {
            /** @description Answer scored. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "isCorrect": true,
                     *       "score": 750,
                     *       "responseTimeMs": 10000
                     *     }
                     */
                    "application/json": components["schemas"]["AnswerResponse"];
                };
            };
            /** @description The answer cannot be accepted. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            /** @description The attendee has not checked in to the session's event (BR-6). */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "NOT_CHECKED_IN",
                     *       "message": "Attendee has not checked in to this event"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            /** @description The answer was already submitted or the question has not started. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ALREADY_ANSWERED",
                     *       "message": "You have already submitted an answer for this question"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
            422: components["responses"]["EngagementValidationFailed"];
            503: components["responses"]["UpstreamUnavailable"];
            504: components["responses"]["UpstreamTimeout"];
        };
    };
    getGameLeaderboard: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                gameId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Leaderboard ordered by total score. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "gameId": "00000000-0000-4000-8000-000000000093",
                     *       "leaderboard": [
                     *         {
                     *           "rank": 1,
                     *           "userId": "00000000-0000-4000-8000-000000000094",
                     *           "totalScore": 2750,
                     *           "correctCount": 3
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["LeaderboardResponse"];
                };
            };
            /** @description The quiz game does not exist. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "GAME_NOT_FOUND",
                     *       "message": "Quiz game was not found"
                     *     }
                     */
                    "application/json": components["schemas"]["EngagementErrorBody"];
                };
            };
        };
    };
    getSessionStats: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                sessionId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Question, poll and game counters. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "sessionId": "00000000-0000-4000-8000-000000000037",
                     *       "questions": {
                     *         "total": 12,
                     *         "topQuestion": {
                     *           "id": "00000000-0000-4000-8000-000000000038",
                     *           "content": "How does the circuit breaker recover?",
                     *           "upvotes": 7
                     *         }
                     *       },
                     *       "activePoll": {
                     *         "id": "00000000-0000-4000-8000-000000000039",
                     *         "title": "How was the keynote?",
                     *         "isActive": true,
                     *         "totalVotes": 31
                     *       },
                     *       "game": {
                     *         "status": "WAITING",
                     *         "currentQuestionIndex": 1,
                     *         "totalQuestions": 3
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["SessionStatsResponse"];
                };
            };
            401: components["responses"]["EngagementUnauthorized"];
            403: components["responses"]["EngagementForbidden"];
        };
    };
}

