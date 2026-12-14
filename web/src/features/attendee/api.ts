import { api } from "@/lib/api/client";
import { toApiError, unwrap } from "@/lib/api/errors";
import type { Order, PaymentSummary, PaymentTransaction, RefundQuote } from "@/lib/api/types";
import { newId } from "@/lib/id";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";

export type PaymentMethod = "PAYOS" | "MOMO";

export type PlaceOrderResult = {
  order: Order;
  payment?: PaymentSummary;
};

export type OrderDetailResult = {
  order: Order;
  payment?: PaymentSummary | null;
  transactions?: PaymentTransaction[];
};

export type MyTicket = {
  id: string;
  eventId: string;
  ticketTypeId: string;
  status: "PENDING_PAYMENT" | "PAID" | "CHECKED_IN" | "CANCELLED";
  orderStatus: string;
  checkedInAt: string | null;
  createdAt: string;
};

export type AttendeeEvent = {
  id: string;
  name: string;
  venue: string;
  startTime: string;
  endTime: string;
  status?: "DRAFT" | "PUBLISHED" | "SALES_CLOSED";
  salesStartAt?: string | null;
  salesEndAt?: string | null;
  sessions: Array<{
    id: string;
    title: string;
    speaker: string;
    startTime: string;
    endTime: string;
    isLive: boolean;
  }>;
  ticketTypes: Array<{
    id: string;
    name: string;
    price: number;
    quota?: number;
    soldCount?: number;
    available?: number;
  }>;
};

export function useMyTickets() {
  return useQuery({
    queryKey: ["tickets", "my"],
    queryFn: async () => {
      const result = unwrap(await api.GET("/api/tickets/my"));
      return result.tickets as MyTicket[];
    },
    staleTime: 15_000,
  });
}

export function useAttendeeEvent(eventId: string | undefined) {
  return useQuery({
    queryKey: ["events", "detail", eventId ?? "none"],
    queryFn: async () =>
      unwrap(
        await api.GET("/api/events/{id}", {
          params: { path: { id: eventId ?? "" } },
        }),
      ).event as AttendeeEvent,
    enabled: Boolean(eventId),
    staleTime: 5 * 60_000,
  });
}

export function useAttendeeEvents(eventIds: string[]) {
  const ids = Array.from(new Set(eventIds));
  const queries = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["events", "detail", id],
      queryFn: async () =>
        unwrap(await api.GET("/api/events/{id}", { params: { path: { id } } }))
          .event as AttendeeEvent,
      staleTime: 5 * 60_000,
    })),
  });

  const byId = new Map<string, AttendeeEvent>();
  ids.forEach((id, index) => {
    const data = queries[index]?.data;
    if (data) byId.set(id, data);
  });

  return {
    byId,
    isLoading: queries.some((query) => query.isLoading),
    error: queries.find((query) => query.error)?.error ?? null,
  };
}

export function useMyTicket(ticketId: string | undefined) {
  return useQuery({
    queryKey: ["tickets", "detail", ticketId ?? "none"],
    queryFn: async () =>
      unwrap(await api.GET("/api/tickets/{id}", { params: { path: { id: ticketId ?? "" } } })),
    enabled: Boolean(ticketId),
  });
}

export function useAttendeeEventList() {
  return useQuery({
    queryKey: ["events", "attendee-list"],
    queryFn: async () => unwrap(await api.GET("/api/events")).events as AttendeeEvent[],
    staleTime: 60_000,
  });
}

export function usePublicEvents() {
  return useQuery({
    queryKey: ["events", "public-list"],
    queryFn: async () => unwrap(await api.GET("/api/public/events")).events as AttendeeEvent[],
    staleTime: 60_000,
  });
}

export function usePlaceOrder() {
  // One key per checkout attempt: a retry after a lost response must replay the
  // same order instead of creating a second one. A definitive 4xx rejection
  // means no order was created, so the next attempt gets a fresh key.
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null);
  return useMutation({
    mutationFn: async (input: {
      eventId: string;
      ticketTypeId: string;
      quantity: number;
      paymentMethod: PaymentMethod;
      attendees?: Array<{ name: string; email?: string }>;
    }) => {
      const fingerprint = JSON.stringify([
        input.eventId,
        input.ticketTypeId,
        input.quantity,
        input.attendees ?? null,
      ]);
      const key = attempt.current?.fingerprint === fingerprint ? attempt.current.key : newId();
      attempt.current = { fingerprint, key };
      return unwrap(
        await api.POST("/api/orders", {
          params: { header: { "Idempotency-Key": key } },
          body: input,
        }),
      ) as PlaceOrderResult;
    },
    onSuccess: () => {
      attempt.current = null;
    },
    onError: (error) => {
      const apiError = toApiError(error);
      // 4xx responses and an explicit ticket-issue failure are definite: the
      // order is closed, so the next click needs a new key. Timeouts and
      // gateway 5xx keep the key because the order may exist.
      if (
        (apiError.status >= 400 && apiError.status < 500) ||
        apiError.code === "TICKET_ISSUE_FAILED"
      ) {
        attempt.current = null;
      }
    },
  });
}

export function useMyOrders() {
  return useQuery({
    queryKey: ["orders", "my"],
    queryFn: async () =>
      unwrap(await api.GET("/api/orders/my", { params: { query: { limit: 50 } } })),
    staleTime: 10_000,
  });
}

export function useMyOrder(orderId: string | undefined) {
  return useQuery({
    queryKey: ["orders", "my", orderId ?? "none"],
    queryFn: async () =>
      unwrap(
        await api.GET("/api/orders/{id}", { params: { path: { id: orderId ?? "" } } }),
      ) as OrderDetailResult,
    enabled: Boolean(orderId),
    refetchInterval: (query) => {
      const status = query.state.data?.order.status;
      return status === "PENDING_PAYMENT" ? 5_000 : false;
    },
  });
}

export function useRefundQuote(orderId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["orders", "refund-quote", orderId ?? "none"],
    queryFn: async () => {
      const result = unwrap(
        await api.GET("/api/orders/{id}/refund-quote", {
          params: { path: { id: orderId ?? "" } },
        }),
      );
      return result.refund as RefundQuote;
    },
    enabled: Boolean(orderId) && enabled,
    retry: false,
  });
}

export function useCancelOrder(orderId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reason?: string) => {
      return unwrap(
        await api.POST("/api/orders/{id}/cancel", {
          params: { path: { id: orderId ?? "" } },
          body: { reason },
        }),
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      await queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
}

export function usePaymentProviders() {
  return useQuery({
    queryKey: ["payments", "providers"],
    queryFn: async () =>
      unwrap(await api.GET("/api/payments/providers")) as { providers: PaymentMethod[] },
    staleTime: 5 * 60_000,
  });
}

export function usePaymentTransaction(transactionId: string | undefined) {
  return useQuery({
    queryKey: ["payments", "transaction", transactionId ?? "none"],
    queryFn: async () =>
      unwrap(
        await api.GET("/api/payments/transactions/{transactionId}", {
          params: { path: { transactionId: transactionId ?? "" } },
        }),
      ) as { order: OrderDetailResult["order"]; payment: PaymentSummary },
    enabled: Boolean(transactionId),
    retry: false,
  });
}
