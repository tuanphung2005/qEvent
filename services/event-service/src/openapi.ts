import type { swagger } from "@elysiajs/swagger";

type Documentation = NonNullable<
  NonNullable<Parameters<typeof swagger>[0]>["documentation"]
>;
type JsonSchema = Record<string, any>;

const SCHEMA_REF = "#/components/schemas/";
const ref = (name: string): JsonSchema => ({ $ref: SCHEMA_REF + name });

const obj = (
  properties: Record<string, JsonSchema>,
  required: string[] = Object.keys(properties)
): JsonSchema => ({ type: "object", required, properties });
const arr = (items: JsonSchema, extra: JsonSchema = {}): JsonSchema => ({
  type: "array",
  items,
  ...extra,
});
const str = (extra: JsonSchema = {}): JsonSchema => ({ type: "string", ...extra });
const en = (...values: string[]): JsonSchema => ({ type: "string", enum: values });
const int = (extra: JsonSchema = {}): JsonSchema => ({ type: "integer", ...extra });
const num = (extra: JsonSchema = {}): JsonSchema => ({ type: "number", ...extra });
const bool = (): JsonSchema => ({ type: "boolean" });

const uuid = str({ format: "uuid" });
const dateTime = str({ format: "date-time" });
const nullableDateTime = { type: "string", format: "date-time", nullable: true };
const eventStatus = {
  type: "string",
  enum: ["DRAFT", "PUBLISHED", "SALES_CLOSED"],
  example: "PUBLISHED",
};

const schemas: Record<string, JsonSchema> = {
  ErrorBody: obj({
    code: str({ example: "SOLD_OUT" }),
    message: str({ example: "Ticket type or event capacity is exhausted" }),
  }),
  ValidationError: obj(
    {
      type: str({ example: "validation" }),
      on: str({ example: "body" }),
      property: str({ example: "/maxCapacity" }),
      message: str({ example: "Expected number to be greater or equal to 1" }),
      summary: str(),
      expected: { type: "object", additionalProperties: true },
      found: { type: "object", additionalProperties: true },
      errors: arr({ type: "object", additionalProperties: true }),
    },
    ["type", "on", "property", "message"]
  ),
  HealthResponse: obj({
    status: en("ok", "degraded"),
    service: str({ example: "event-service" }),
    database: en("ok", "unavailable"),
  }),
  Room: obj({
    id: uuid,
    name: str({ example: "Main Hall" }),
    capacity: int({ minimum: 1, example: 500 }),
  }),
  Session: obj({
    id: uuid,
    title: str({ example: "Opening Keynote" }),
    speaker: str({ example: "Alex Nguyen" }),
    startTime: dateTime,
    endTime: dateTime,
    isLive: bool(),
  }),
  TicketType: obj({
    id: uuid,
    name: str({ example: "Standard" }),
    price: num({ minimum: 0, example: 25 }),
    quota: int({ minimum: 1, example: 500 }),
    soldCount: int({ minimum: 0, example: 12 }),
    available: int({ minimum: 0, example: 488 }),
  }),
  Event: obj({
    id: uuid,
    name: str({ example: "Tech Summit Vietnam 2026" }),
    venue: str({ example: "Saigon Exhibition and Convention Center" }),
    startTime: dateTime,
    endTime: dateTime,
    maxCapacity: int({ minimum: 1, example: 500 }),
    reservedCount: int({ minimum: 0, example: 12 }),
    status: eventStatus,
    salesStartAt: nullableDateTime,
    salesEndAt: nullableDateTime,
    createdAt: dateTime,
    rooms: arr(ref("Room")),
    sessions: arr(ref("Session")),
    ticketTypes: arr(ref("TicketType")),
  }),
  EventResponse: obj({ event: ref("Event") }),
  EventListResponse: obj({ events: arr(ref("Event")) }),
  EventHost: obj({
    id: uuid,
    eventId: uuid,
    userId: uuid,
    createdAt: dateTime,
  }),
  EventHostListResponse: obj({
    eventId: uuid,
    hosts: arr(ref("EventHost")),
  }),
  EventHostResponse: obj({ host: ref("EventHost") }),
  EventStaff: obj({
    id: uuid,
    eventId: uuid,
    userId: uuid,
    createdAt: dateTime,
  }),
  EventStaffListResponse: obj({
    eventId: uuid,
    staff: arr(ref("EventStaff")),
  }),
  EventStaffResponse: obj({ staff: ref("EventStaff") }),
  EventAccessResponse: obj({
    eventId: uuid,
    userId: uuid,
    role: en("HOST", "STAFF", "ORGANIZER"),
    allowed: bool(),
  }),
  UserAssignment: obj({
    eventId: uuid,
    eventName: str({ example: "Tech Summit Vietnam 2026" }),
    role: en("HOST", "STAFF"),
  }),
  UserAssignmentListResponse: obj({
    assignments: arr(ref("UserAssignment")),
  }),
  UserAssignmentsRemovedResponse: obj({
    removed: int({ minimum: 0, example: 2 }),
  }),
  RoomRequest: obj({
    name: str({ minLength: 1 }),
    capacity: int({ minimum: 1 }),
  }),
  RoomResponse: obj({ room: ref("Room") }),
  SessionRequest: obj({
    title: str({ minLength: 1 }),
    speaker: str({ minLength: 1 }),
    startTime: dateTime,
    endTime: dateTime,
    isLive: bool(),
  }),
  SessionResponse: obj({ session: ref("Session") }),
  TicketTypeRequest: obj({
    name: str({ minLength: 1 }),
    price: num({ minimum: 0 }),
    quota: int({ minimum: 1 }),
  }),
  TicketTypeResponse: obj({ ticketType: ref("TicketType") }),
  CreateEventRequest: obj(
    {
      name: str({ minLength: 1 }),
      venue: str({ minLength: 1 }),
      startTime: dateTime,
      endTime: dateTime,
      maxCapacity: int({ minimum: 1 }),
      status: eventStatus,
      salesStartAt: nullableDateTime,
      salesEndAt: nullableDateTime,
      rooms: arr(ref("RoomRequest")),
      sessions: arr(ref("SessionRequest")),
      ticketTypes: arr(ref("TicketTypeRequest")),
    },
    ["name", "venue", "startTime", "endTime", "maxCapacity"]
  ),
  UpdateEventRequest: {
    type: "object",
    minProperties: 1,
    properties: {
      name: str({ minLength: 1 }),
      venue: str({ minLength: 1 }),
      startTime: dateTime,
      endTime: dateTime,
      maxCapacity: int({ minimum: 1 }),
      status: eventStatus,
      salesStartAt: nullableDateTime,
      salesEndAt: nullableDateTime,
    },
  },
  UpdateRoomRequest: obj(
    {
      name: str({ minLength: 1 }),
      capacity: int({ minimum: 1 }),
    },
    []
  ),
  UpdateSessionRequest: obj(
    {
      title: str({ minLength: 1 }),
      speaker: str({ minLength: 1 }),
      startTime: dateTime,
      endTime: dateTime,
      isLive: bool(),
    },
    []
  ),
  UpdateTicketTypeRequest: obj(
    {
      name: str({ minLength: 1 }),
      price: num({ minimum: 0 }),
      quota: int({ minimum: 1 }),
    },
    []
  ),
  ReservationRequest: obj({
    operationId: str({ minLength: 1 }),
    eventId: str({ minLength: 1 }),
    ticketTypeId: str({ minLength: 1 }),
    quantity: int({ minimum: 1, example: 1 }),
  }),
  Reservation: obj({
    id: uuid,
    operationId: str({ example: "3f6f2f0e-9b2a-4c6d-8e1a-2b3c4d5e6f70" }),
    eventId: uuid,
    ticketTypeId: uuid,
    quantity: int({ minimum: 1 }),
    status: en("CONFIRMED", "RELEASED"),
    expiresAt: dateTime,
    createdAt: dateTime,
    unitPrice: num({ minimum: 0, example: 25 }),
  }),
  ReservationResponse: obj({ reservation: ref("Reservation") }),
  InternalSessionResponse: obj({
    session: obj({
      id: uuid,
      title: str({ example: "Opening Keynote" }),
      speaker: str({ example: "Alex Nguyen" }),
      startTime: dateTime,
      endTime: dateTime,
      isLive: bool(),
      hostAssigned: bool(),
      event: obj({
        id: uuid,
        name: str({ example: "Tech Summit Vietnam 2026" }),
        startTime: dateTime,
        endTime: dateTime,
      }),
    }),
  }),
};

const overrides: Record<string, unknown> = {
  "Event.ticketTypes": [
    {
      id: "44444444-4444-4444-8444-444444444444",
      name: "Standard",
      price: 25,
      quota: 500,
      soldCount: 12,
      available: 488,
    },
  ],
  "Event.reservedCount": 12,
  "TicketType.soldCount": 12,
  "TicketType.available": 488,
};

let uuidSeq = 0;
const nextUuid = () =>
  `00000000-0000-4000-8000-${String(++uuidSeq).padStart(12, "0")}`;

function sampleString(schema: JsonSchema, key: string): string {
  if (schema.format === "uuid") return nextUuid();
  if (schema.format === "date-time") return "2026-11-09T08:00:00.000Z";
  return "string";
}

function sampleValue(schema: JsonSchema, path: string): any {
  if (typeof schema.$ref === "string") {
    const name = schema.$ref.startsWith(SCHEMA_REF)
      ? schema.$ref.slice(SCHEMA_REF.length)
      : "";
    return name && schemas[name] ? sampleValue(schemas[name], name) : {};
  }
  if (Object.prototype.hasOwnProperty.call(overrides, path)) {
    return structuredClone(overrides[path]);
  }
  if (schema.example !== undefined) return structuredClone(schema.example);
  if (schema.default !== undefined) return schema.default;
  if (Array.isArray(schema.oneOf)) return sampleValue(schema.oneOf[0], path);
  if (Array.isArray(schema.enum)) return schema.enum[0];
  if (schema.type === "object") {
    const value: Record<string, any> = {};
    for (const [key, child] of Object.entries<JsonSchema>(schema.properties ?? {})) {
      value[key] = sampleValue(child, path ? `${path}.${key}` : key);
    }
    return value;
  }
  if (schema.type === "array") {
    return schema.items ? [sampleValue(schema.items, path)] : [];
  }
  if (schema.type === "integer" || schema.type === "number") {
    return schema.minimum ?? 1;
  }
  if (schema.type === "boolean") return true;
  return sampleString(schema, path.split(".").pop() ?? "");
}

function merge(base: any, patch: any): any {
  if (patch === undefined) return base;
  if (patch === null || typeof patch !== "object") return patch;
  if (Array.isArray(patch)) return patch;
  if (!base || typeof base !== "object" || Array.isArray(base)) return patch;
  const merged: Record<string, any> = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    merged[key] = merge(base[key], value);
  }
  return merged;
}

const media = (schema: JsonSchema, example: unknown) => ({
  "application/json": { schema, example },
});

const ok = (description: string, schemaName: string, patch?: JsonSchema) => ({
  description,
  content: media(ref(schemaName), merge(sampleValue(ref(schemaName), schemaName), patch)),
});

const fail = (description: string, code: string, message: string) => ({
  description,
  content: media(ref("ErrorBody"), { code, message }),
});

const examples = (
  description: string,
  schema: JsonSchema,
  values: Record<string, unknown>
) => ({
  description,
  content: {
    "application/json": {
      schema,
      examples: Object.fromEntries(
        Object.entries(values).map(([label, value]) => [label, { value }])
      ),
    },
  },
});

const body = (schemaName: string, patch?: JsonSchema) => ({
  required: true,
  content: media(ref(schemaName), merge(sampleValue(ref(schemaName), schemaName), patch)),
});

const idParameter = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};
const operationParameter = {
  name: "operationId",
  in: "path",
  required: true,
  schema: { type: "string" },
};
const organizerHeader = {
  name: "x-user-role",
  in: "header",
  required: true,
  schema: { type: "string", enum: ["ORGANIZER"] },
  description:
    "Forwarded by the API Gateway after JWT verification. The service rejects other roles with 403.",
};
const bearer = [{ bearerAuth: [] }];
const serviceAuth = [{ serviceToken: [] }];

const unauthorized = { $ref: "#/components/responses/Unauthorized" };
const forbidden = { $ref: "#/components/responses/Forbidden" };
const serviceUnauthorized = { $ref: "#/components/responses/ServiceUnauthorized" };
const validationFailed = { $ref: "#/components/responses/ValidationFailed" };

const components = {
  securitySchemes: {
    bearerAuth: {
      type: "http",
      scheme: "bearer",
      bearerFormat: "JWT",
      description: "JWT verified by the API Gateway before the request is forwarded.",
    },
    serviceToken: {
      type: "apiKey",
      in: "header",
      name: "x-service-token",
      description: "Shared service credential for internal endpoints.",
    },
  },
  schemas,
  responses: {
    Unauthorized: fail(
      "Authentication is missing or the JWT is invalid.",
      "UNAUTHORIZED",
      "Authentication is required"
    ),
    Forbidden: fail(
      "The caller is not an ORGANIZER.",
      "FORBIDDEN",
      "Organizer role is required"
    ),
    ServiceUnauthorized: fail(
      "The service token is missing or invalid.",
      "UNAUTHORIZED_SERVICE",
      "Valid service token is required"
    ),
    ValidationFailed: {
      description: "The request body or parameters do not satisfy the declared schema.",
      content: media(
        ref("ValidationError"),
        sampleValue(ref("ValidationError"), "ValidationError")
      ),
    },
  },
};

const paths = {
  "/health": {
    get: {
      tags: ["health"],
      summary: "Report service and database readiness",
      operationId: "getHealth",
      responses: {
        "200": ok("Service and database are reachable.", "HealthResponse"),
        "503": ok("Database is unavailable.", "HealthResponse", {
          status: "degraded",
          database: "unavailable",
        }),
      },
    },
  },
  "/api/public/events": {
    get: {
      tags: ["events"],
      summary: "List events that are currently on sale",
      description:
        "Anonymous catalogue. Returns only published, future events whose sales window is open.",
      operationId: "listPublicEvents",
      responses: {
        "200": ok("Events currently on sale.", "EventListResponse"),
      },
    },
  },
  "/api/events": {
    get: {
      tags: ["events"],
      summary: "List events",
      description: "Public. Returns events ordered by start time.",
      operationId: "listEvents",
      responses: {
        "200": ok("Events ordered by start time.", "EventListResponse"),
      },
    },
    post: {
      tags: ["events"],
      summary: "Create an event with optional rooms, sessions and ticket types",
      description:
        "Requires the ORGANIZER role. `startTime` must be before `endTime` and must not be in the past, otherwise `422 INVALID_EVENT_TIME` is returned.",
      operationId: "createEvent",
      security: bearer,
      parameters: [organizerHeader],
      requestBody: body("CreateEventRequest"),
      responses: {
        "201": ok("Event created.", "EventResponse"),
        "401": unauthorized,
        "403": forbidden,
        "422": examples(
          "The event or session time is invalid.",
          ref("ErrorBody"),
          {
            invalidEventTime: {
              code: "INVALID_EVENT_TIME",
              message: "Start time must be before end time",
            },
            invalidSessionTime: {
              code: "INVALID_SESSION_TIME",
              message: "Session start time must be before end time",
            },
          }
        ),
      },
    },
  },
  "/api/events/{id}": {
    get: {
      tags: ["events"],
      summary: "Get an event with rooms, sessions and ticket types",
      operationId: "getEvent",
      parameters: [idParameter],
      responses: {
        "200": ok("Event found.", "EventResponse"),
        "403": forbidden,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
      },
    },
    patch: {
      tags: ["events"],
      summary: "Update an event",
      description:
        "Requires the ORGANIZER role. Capacity cannot be lowered below the number of reserved seats.",
      operationId: "updateEvent",
      security: bearer,
      parameters: [idParameter, organizerHeader],
      requestBody: body("UpdateEventRequest"),
      responses: {
        "200": ok("Event updated.", "EventResponse"),
        "401": unauthorized,
        "403": forbidden,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
        "409": fail(
          "The new capacity is lower than the reserved seats.",
          "CAPACITY_BELOW_RESERVED",
          "maxCapacity cannot be lower than the number of reserved seats"
        ),
        "422": fail(
          "The event time is invalid.",
          "INVALID_EVENT_TIME",
          "Start time must be before end time"
        ),
      },
    },
    delete: {
      tags: ["events"],
      summary: "Delete an event",
      description:
        "Requires the ORGANIZER role. Rooms, sessions, ticket types, reservations and assignments are removed with the event. Refused with 409 when any ticket was sold or any seat is still held, because admission orders and tickets reference the event.",
      operationId: "deleteEvent",
      security: bearer,
      parameters: [idParameter, organizerHeader],
      responses: {
        "204": { description: "Event deleted." },
        "401": unauthorized,
        "403": forbidden,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
        "409": fail(
          "The event has sold tickets or held seats.",
          "EVENT_HAS_SALES",
          "Event has sold tickets or reserved seats and cannot be deleted"
        ),
      },
    },
  },
  "/api/events/{id}/hosts": {
    get: {
      tags: ["events"],
      summary: "List hosts assigned to an event",
      operationId: "listEventHosts",
      security: bearer,
      parameters: [idParameter, organizerHeader],
      responses: {
        "200": ok("Hosts assigned to the event.", "EventHostListResponse"),
        "401": unauthorized,
        "403": forbidden,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
      },
    },
  },
  "/api/events/{id}/hosts/{userId}": {
    put: {
      tags: ["events"],
      summary: "Assign a HOST to an event",
      operationId: "assignEventHost",
      security: bearer,
      parameters: [
        idParameter,
        {
          name: "userId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
        organizerHeader,
      ],
      responses: {
        "201": ok("Host assigned.", "EventHostResponse"),
        "401": unauthorized,
        "403": forbidden,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
      },
    },
    delete: {
      tags: ["events"],
      summary: "Remove a HOST from an event",
      operationId: "unassignEventHost",
      security: bearer,
      parameters: [
        idParameter,
        {
          name: "userId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
        organizerHeader,
      ],
      responses: {
        "204": { description: "Host assignment removed." },
        "401": unauthorized,
        "403": forbidden,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
      },
    },
  },
  "/api/events/{id}/staff": {
    get: {
      tags: ["events"],
      summary: "List staff assigned to an event",
      operationId: "listEventStaff",
      security: bearer,
      parameters: [idParameter, organizerHeader],
      responses: {
        "200": ok("Staff assigned to the event.", "EventStaffListResponse"),
        "401": unauthorized,
        "403": forbidden,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
      },
    },
  },
  "/api/events/{id}/staff/{userId}": {
    put: {
      tags: ["events"],
      summary: "Assign a STAFF account to an event",
      operationId: "assignEventStaff",
      security: bearer,
      parameters: [
        idParameter,
        {
          name: "userId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
        organizerHeader,
      ],
      responses: {
        "201": ok("Staff assigned.", "EventStaffResponse"),
        "401": unauthorized,
        "403": forbidden,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
      },
    },
    delete: {
      tags: ["events"],
      summary: "Remove a STAFF account from an event",
      operationId: "unassignEventStaff",
      security: bearer,
      parameters: [
        idParameter,
        {
          name: "userId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
        organizerHeader,
      ],
      responses: {
        "204": { description: "Staff assignment removed." },
        "401": unauthorized,
        "403": forbidden,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
      },
    },
  },
  "/api/events/{id}/rooms": {
    post: {
      tags: ["events"],
      summary: "Add a room to an event",
      operationId: "addRoom",
      security: bearer,
      parameters: [idParameter, organizerHeader],
      requestBody: body("RoomRequest"),
      responses: {
        "201": ok("Room added.", "RoomResponse"),
        "401": unauthorized,
        "403": forbidden,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
        "422": validationFailed,
      },
    },
  },
  "/api/events/{id}/sessions": {
    post: {
      tags: ["events"],
      summary: "Add a session to an event",
      operationId: "addSession",
      security: bearer,
      parameters: [idParameter, organizerHeader],
      requestBody: body("SessionRequest"),
      responses: {
        "201": ok("Session added.", "SessionResponse"),
        "401": unauthorized,
        "403": forbidden,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
        "422": fail(
          "The session time is invalid.",
          "INVALID_SESSION_TIME",
          "Session start time must be before end time"
        ),
      },
    },
  },
  "/api/events/{id}/ticket-types": {
    post: {
      tags: ["events"],
      summary: "Add a ticket type to an event",
      operationId: "addTicketType",
      security: bearer,
      parameters: [idParameter, organizerHeader],
      requestBody: body("TicketTypeRequest"),
      responses: {
        "201": ok("Ticket type added.", "TicketTypeResponse"),
        "401": unauthorized,
        "403": forbidden,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
        "422": validationFailed,
      },
    },
  },
  "/api/events/{id}/rooms/{roomId}": {
    patch: {
      tags: ["events"],
      summary: "Update a room",
      operationId: "updateRoom",
      security: bearer,
      parameters: [
        idParameter,
        { name: "roomId", in: "path", required: true, schema: { type: "string" } },
        organizerHeader,
      ],
      requestBody: body("UpdateRoomRequest"),
      responses: {
        "200": ok("Room updated.", "RoomResponse"),
        "401": unauthorized,
        "403": forbidden,
        "404": fail("The room does not belong to this event.", "ROOM_NOT_FOUND", "Room was not found"),
        "422": validationFailed,
      },
    },
  },
  "/api/events/{id}/sessions/{sessionId}": {
    patch: {
      tags: ["events"],
      summary: "Update a session, including its live flag",
      description:
        "Partial update. When either time is supplied the merged start/end must still be valid. `isLive` toggles attendee interaction for that session.",
      operationId: "updateSession",
      security: bearer,
      parameters: [
        idParameter,
        { name: "sessionId", in: "path", required: true, schema: { type: "string" } },
        organizerHeader,
      ],
      requestBody: body("UpdateSessionRequest"),
      responses: {
        "200": ok("Session updated.", "SessionResponse"),
        "401": unauthorized,
        "403": forbidden,
        "404": fail(
          "The session does not belong to this event.",
          "SESSION_NOT_FOUND",
          "Session was not found"
        ),
        "422": fail(
          "The resulting session time is invalid.",
          "INVALID_SESSION_TIME",
          "Session start time must be before end time"
        ),
      },
    },
  },
  "/api/events/{id}/ticket-types/{ticketTypeId}": {
    patch: {
      tags: ["events"],
      summary: "Update a ticket type",
      description: "`quota` cannot be lower than the number of tickets already sold.",
      operationId: "updateTicketType",
      security: bearer,
      parameters: [
        idParameter,
        { name: "ticketTypeId", in: "path", required: true, schema: { type: "string" } },
        organizerHeader,
      ],
      requestBody: body("UpdateTicketTypeRequest"),
      responses: {
        "200": ok("Ticket type updated.", "TicketTypeResponse"),
        "401": unauthorized,
        "403": forbidden,
        "404": fail(
          "The ticket type does not belong to this event.",
          "TICKET_TYPE_NOT_FOUND",
          "Ticket type was not found"
        ),
        "409": fail(
          "The new quota is below the sold count.",
          "QUOTA_BELOW_SOLD",
          "quota cannot be lower than the number of sold tickets"
        ),
        "422": validationFailed,
      },
    },
  },
  "/internal/reservations": {
    post: {
      tags: ["internal"],
      summary: "Atomically hold seats for an order",
      description:
        "Used by the Admission Service saga. The operation is idempotent per `operationId`: replaying the same payload returns the stored reservation, while a different payload returns `409 IDEMPOTENCY_CONFLICT`. Capacity is enforced with conditional updates on the event and ticket type inside one transaction, so concurrent callers cannot oversell.",
      operationId: "createReservation",
      security: serviceAuth,
      requestBody: body("ReservationRequest"),
      responses: {
        "201": ok("Seats held and reservation confirmed.", "ReservationResponse"),
        "200": ok("Existing reservation replayed for the same operationId.", "ReservationResponse"),
        "401": serviceUnauthorized,
        "404": fail(
          "The ticket type does not exist.",
          "TICKET_TYPE_NOT_FOUND",
          "Ticket type was not found"
        ),
        "409": examples(
          "Capacity is exhausted or the operationId conflicts with another payload.",
          ref("ErrorBody"),
          {
            soldOut: {
              code: "SOLD_OUT",
              message: "Ticket type or event capacity is exhausted",
            },
            idempotencyConflict: {
              code: "IDEMPOTENCY_CONFLICT",
              message: "operationId reused with a different payload",
            },
            ticketTypeEventMismatch: {
              code: "TICKET_TYPE_EVENT_MISMATCH",
              message: "Ticket type does not belong to the event",
            },
            reservationReleased: {
              code: "RESERVATION_RELEASED",
              message: "Reservation was already released and cannot be reused",
            },
          }
        ),
        "422": validationFailed,
      },
    },
  },
  "/internal/reservations/{operationId}": {
    delete: {
      tags: ["internal"],
      summary: "Release a reservation and return its seats",
      description:
        "Compensating action for the Admission saga. Releasing an already released reservation is idempotent and does not decrement the counters twice.",
      operationId: "releaseReservation",
      security: serviceAuth,
      parameters: [operationParameter],
      responses: {
        "200": ok("Reservation released.", "ReservationResponse"),
        "401": serviceUnauthorized,
        "404": fail(
          "The reservation does not exist.",
          "RESERVATION_NOT_FOUND",
          "Reservation was not found"
        ),
      },
    },
  },
  "/internal/events/{id}": {
    get: {
      tags: ["internal"],
      summary: "Read event metadata for another service",
      operationId: "getInternalEvent",
      security: serviceAuth,
      parameters: [idParameter],
      responses: {
        "200": ok("Event found.", "EventResponse"),
        "401": serviceUnauthorized,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
      },
    },
  },
  "/internal/events/{id}/access": {
    get: {
      tags: ["internal"],
      summary: "Check whether a HOST or STAFF may operate an event",
      description:
        "ORGANIZER always passes. HOST and STAFF are checked against their event assignments. Admission calls this before a gate mutation.",
      operationId: "checkEventAccess",
      security: serviceAuth,
      parameters: [
        idParameter,
        {
          name: "userId",
          in: "query",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
        {
          name: "role",
          in: "query",
          required: true,
          schema: en("HOST", "STAFF", "ORGANIZER"),
        },
      ],
      responses: {
        "200": ok("Access decision.", "EventAccessResponse"),
        "401": serviceUnauthorized,
        "404": fail("The event does not exist.", "EVENT_NOT_FOUND", "Event was not found"),
        "422": validationFailed,
      },
    },
  },
  "/internal/sessions/{id}": {
    get: {
      tags: ["internal"],
      summary: "Read session metadata and its live flag",
      operationId: "getInternalSession",
      security: serviceAuth,
      parameters: [
        idParameter,
        {
          name: "userId",
          in: "query",
          required: false,
          schema: { type: "string", format: "uuid" },
          description: "When provided, the response says whether this user is an assigned host.",
        },
      ],
      responses: {
        "200": ok("Session found.", "InternalSessionResponse"),
        "401": serviceUnauthorized,
        "404": fail(
          "The session does not exist.",
          "SESSION_NOT_FOUND",
          "Session was not found"
        ),
      },
    },
  },
  "/internal/users/{userId}/assignments": {
    get: {
      tags: ["internal"],
      summary: "List the events a HOST or STAFF is assigned to",
      description: "Admission calls this before deleting a managed account so the organizer can be warned.",
      operationId: "listUserAssignments",
      security: serviceAuth,
      parameters: [
        {
          name: "userId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": ok("Assignments for the user, oldest first.", "UserAssignmentListResponse"),
        "401": serviceUnauthorized,
      },
    },
    delete: {
      tags: ["internal"],
      summary: "Remove every event assignment for a user",
      description: "Called by admission before it deletes a managed HOST or STAFF account.",
      operationId: "clearUserAssignments",
      security: serviceAuth,
      parameters: [
        {
          name: "userId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": ok("Assignments removed.", "UserAssignmentsRemovedResponse"),
        "401": serviceUnauthorized,
      },
    },
  },
};

export const openapiDocumentation = {
  info: {
    title: "qEvent Event Service",
    version: "1.0.0",
    description:
      "Events, rooms, sessions, ticket types and atomic seat reservations. " +
      "The service owns `qevent_event` and never joins another service database. " +
      "Organizer endpoints trust the `x-user-role` header forwarded by the API Gateway after JWT verification. " +
      "Errors use `{ code, message }` except request validation failures, which return the Elysia validation payload.",
  },
  servers: [
    { url: "http://localhost:3001", description: "Direct service port (Docker network)" },
    { url: "http://localhost:8000", description: "API Gateway entry point" },
  ],
  tags: [
    { name: "events", description: "Event, room, session and ticket type management" },
    { name: "internal", description: "Service-to-service reservations and metadata" },
    { name: "health", description: "Service and database readiness" },
  ],
  components,
  paths,
} as Documentation;
