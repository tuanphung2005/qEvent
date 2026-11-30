import { api } from "@/lib/api/client";
import { unwrap } from "@/lib/api/errors";
import { useQueries, useQuery } from "@tanstack/react-query";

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
  sessions: Array<{
    id: string;
    title: string;
    speaker: string;
    startTime: string;
    endTime: string;
    isLive: boolean;
  }>;
  ticketTypes: Array<{ id: string; name: string; price: number }>;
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
