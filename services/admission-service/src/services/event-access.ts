import type { Deps } from "../deps";
import type { CurrentUser } from "../lib/auth";
import type { ServiceResult } from "../lib/result";
import { InfraError } from "./event-client";

/**
 * Event assignment gate shared by admission routes. A downstream outage must
 * return 503, never 403: a temporary event-service failure is not a revoked
 * staff account.
 */
export async function eventAccessFailure(
  deps: Deps,
  user: CurrentUser,
  eventId: string
): Promise<ServiceResult | null> {
  try {
    const result = await deps.eventClient.checkEventAccess({
      eventId,
      userId: user.id,
      role: user.role,
    });
    const body = result.body as { allowed?: unknown } | null;
    if (result.status >= 200 && result.status < 300 && body?.allowed === true) return null;
    // A downstream 5xx is an outage, not a revoked assignment: gates must know
    // they can retry instead of discarding queued scans.
    if (result.status >= 500) {
      return {
        status: 503,
        body: {
          code: "EVENT_ACCESS_UNAVAILABLE",
          message: "Event access could not be verified; retry without discarding scans",
        },
      };
    }
    if (result.status === 404) {
      return {
        status: 404,
        body: { code: "EVENT_NOT_FOUND", message: "Event was not found" },
      };
    }
    return {
      status: 403,
      body: { code: "EVENT_FORBIDDEN", message: "Staff is not assigned to this event" },
    };
  } catch (error) {
    if (error instanceof InfraError) {
      return {
        status: 503,
        body: {
          code: "EVENT_ACCESS_UNAVAILABLE",
          message: "Event access could not be verified; retry without discarding scans",
        },
      };
    }
    throw error;
  }
}
