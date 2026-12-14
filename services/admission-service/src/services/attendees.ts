export type AttendeeInput = { name: string; email?: string };

const MAX_NAME = 120;
const MAX_EMAIL = 254;

/**
 * Trims and validates the optional per-ticket holder list. Returns `null` when
 * the buyer did not provide holders, or `"invalid"` when the payload cannot be
 * trusted. The count check belongs to the order, which knows the quantity.
 */
export function normalizeAttendees(
  raw: unknown
): AttendeeInput[] | null | "invalid" {
  if (raw === undefined || raw === null) return null;
  if (!Array.isArray(raw)) return "invalid";

  const attendees: AttendeeInput[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") return "invalid";
    const record = entry as Record<string, unknown>;
    const name = typeof record.name === "string" ? record.name.trim() : "";
    if (!name || name.length > MAX_NAME) return "invalid";

    const rawEmail = record.email;
    if (rawEmail === undefined || rawEmail === null || rawEmail === "") {
      attendees.push({ name });
      continue;
    }
    if (typeof rawEmail !== "string") return "invalid";
    const email = rawEmail.trim();
    if (!email || email.length > MAX_EMAIL) return "invalid";
    attendees.push({ name, email });
  }
  return attendees;
}
