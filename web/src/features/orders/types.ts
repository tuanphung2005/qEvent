import type { components } from "@/lib/api/generated";

/** Response shapes stay in `lib/api/types.ts`; these are only narrowed unions. */
export type OrderStatus = components["schemas"]["StaffOrder"]["status"];

export const ORDER_STATUSES: OrderStatus[] = [
  "PENDING",
  "PENDING_PAYMENT",
  "PENDING_RECONCILIATION",
  "COMPENSATING",
  "CONFIRMED",
  "CANCELLED",
  "REFUND_PENDING",
  "REFUNDED",
  "FAILED",
];
