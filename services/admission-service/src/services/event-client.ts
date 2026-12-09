import { InfraError, resilientFetch, type ResilientFetchOptions } from "../lib/resilient-fetch";

export type ReservationRequest = {
  operationId: string;
  eventId: string;
  ticketTypeId: string;
  quantity: number;
};

export type DownstreamResponse = { status: number; body: unknown };

export type EventAccessRequest = {
  eventId: string;
  userId: string;
  role: string;
};

export interface EventClient {
  createReservation(input: ReservationRequest): Promise<DownstreamResponse>;
  releaseReservation(operationId: string): Promise<DownstreamResponse>;
  getEvent(eventId: string): Promise<DownstreamResponse>;
  checkEventAccess(input: EventAccessRequest): Promise<DownstreamResponse>;
  listUserAssignments(userId: string): Promise<DownstreamResponse>;
  clearUserAssignments(userId: string): Promise<DownstreamResponse>;
}

export class HttpEventClient implements EventClient {
  /** Event assignments change rarely; a 60s cache keeps the gate off the network. */
  private readonly accessCache = new Map<
    string,
    { expiresAt: number; response: DownstreamResponse }
  >();

  constructor(
    private readonly baseUrl: string,
    private readonly serviceToken: string,
    private readonly options: ResilientFetchOptions = {}
  ) {}

  private headers(): Record<string, string> {
    return {
      "content-type": "application/json",
      "x-service-token": this.serviceToken,
    };
  }

  createReservation(input: ReservationRequest): Promise<DownstreamResponse> {
    return resilientFetch(
      `${this.baseUrl}/internal/reservations`,
      { method: "POST", headers: this.headers(), body: JSON.stringify(input) },
      this.options
    );
  }

  releaseReservation(operationId: string): Promise<DownstreamResponse> {
    return resilientFetch(
      `${this.baseUrl}/internal/reservations/${encodeURIComponent(operationId)}`,
      { method: "DELETE", headers: this.headers() },
      this.options
    );
  }

  getEvent(eventId: string): Promise<DownstreamResponse> {
    return resilientFetch(
      `${this.baseUrl}/internal/events/${encodeURIComponent(eventId)}`,
      { headers: this.headers() },
      this.options
    );
  }

  async checkEventAccess(input: EventAccessRequest): Promise<DownstreamResponse> {
    const key = `${input.userId}:${input.eventId}:${input.role}`;
    const cached = this.accessCache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.response;

    const query = new URLSearchParams({ userId: input.userId, role: input.role });
    const response = await resilientFetch(
      `${this.baseUrl}/internal/events/${encodeURIComponent(input.eventId)}/access?${query}`,
      { headers: this.headers() },
      this.options
    );
    if (response.status >= 200 && response.status < 300) {
      this.accessCache.set(key, { expiresAt: Date.now() + 60_000, response });
    }
    return response;
  }

  listUserAssignments(userId: string): Promise<DownstreamResponse> {
    return resilientFetch(
      `${this.baseUrl}/internal/users/${encodeURIComponent(userId)}/assignments`,
      { headers: this.headers() },
      this.options
    );
  }

  clearUserAssignments(userId: string): Promise<DownstreamResponse> {
    return resilientFetch(
      `${this.baseUrl}/internal/users/${encodeURIComponent(userId)}/assignments`,
      { method: "DELETE", headers: this.headers() },
      this.options
    );
  }
}

export { InfraError };
