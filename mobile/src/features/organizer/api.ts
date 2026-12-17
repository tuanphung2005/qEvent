import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, recordServerDate, serverNow } from '@/api/client';
import { unwrap } from '@/api/errors';
import type { components as AdmissionComponents } from '@/api/generated/admission';
import type { components as EventComponents } from '@/api/generated/event';
import { useEventSelection } from './event-selection';

export type Event = EventComponents['schemas']['Event'];
export type Room = EventComponents['schemas']['Room'];
export type Session = EventComponents['schemas']['Session'];
export type TicketType = EventComponents['schemas']['TicketType'];
export type EventHost = EventComponents['schemas']['EventHost'];
export type EventStaff = EventComponents['schemas']['EventStaff'];
export type CreateEventInput = EventComponents['schemas']['CreateEventRequest'];
export type UpdateEventInput = EventComponents['schemas']['UpdateEventRequest'];
export type RoomInput = EventComponents['schemas']['RoomRequest'];
export type UpdateRoomInput = EventComponents['schemas']['UpdateRoomRequest'];
export type SessionInput = EventComponents['schemas']['SessionRequest'];
export type UpdateSessionInput = EventComponents['schemas']['UpdateSessionRequest'];
export type TicketTypeInput = EventComponents['schemas']['TicketTypeRequest'];
export type UpdateTicketTypeInput = EventComponents['schemas']['UpdateTicketTypeRequest'];

export type ManagedUser = AdmissionComponents['schemas']['User'];
export type CreateManagedUserInput = AdmissionComponents['schemas']['ManagedUserRequest'];
export type EventInvite = AdmissionComponents['schemas']['EventInvite'];
export type CreateInviteInput = AdmissionComponents['schemas']['InviteCreateRequest'];
export type StaffTicket = AdmissionComponents['schemas']['StaffTicket'];
export type StaffTicketDetail = AdmissionComponents['schemas']['TicketDetailResponse'];
export type StaffOrder = AdmissionComponents['schemas']['StaffOrder'];
export type StaffOrderDetail = AdmissionComponents['schemas']['OrderDetailResponse'];
export type Order = AdmissionComponents['schemas']['Order'];
export type PaymentTransaction = AdmissionComponents['schemas']['PaymentTransaction'];
export type ManagedUserAssignment = AdmissionComponents['schemas']['ManagedUserAssignment'];
export type ApproveRefundInput = AdmissionComponents['schemas']['ApproveRefundRequest'];
export type CheckinFeedItem = AdmissionComponents['schemas']['CheckinFeedItem'];
export type AdmissionStats = AdmissionComponents['schemas']['AdmissionStatsResponse'];
export type QrTokenResponse = AdmissionComponents['schemas']['QrTokenResponse'];

export type TicketStatus = StaffTicket['status'];
export type OrderStatus = StaffOrder['status'];

/** The gateway overwrites this header from the JWT; the contract still requires it. */
const ORGANIZER_HEADER = { 'x-user-role': 'ORGANIZER' } as const;

export const organizerKeys = {
  events: ['organizer', 'events'] as const,
  event: (eventId: string) => ['organizer', 'events', eventId] as const,
  stats: (eventId: string) => ['organizer', 'checkins', 'stats', eventId] as const,
  tickets: (filter: object) => ['organizer', 'tickets', filter] as const,
  ticket: (ticketId: string) => ['organizer', 'tickets', 'detail', ticketId] as const,
  orders: (filter: object) => ['organizer', 'orders', filter] as const,
  order: (orderId: string) => ['organizer', 'orders', 'detail', orderId] as const,
  checkins: (eventId: string, gate: string) => ['organizer', 'checkins', eventId, gate] as const,
  users: (role: 'HOST' | 'STAFF') => ['organizer', 'users', role] as const,
  userAssignments: (userId: string) => ['organizer', 'users', 'assignments', userId] as const,
  hosts: (eventId: string) => ['organizer', 'events', eventId, 'hosts'] as const,
  staff: (eventId: string) => ['organizer', 'events', eventId, 'staff'] as const,
  invites: (eventId: string) => ['organizer', 'invites', eventId] as const,
};

function requireId(id: string | null | undefined, what: string): string {
  if (!id) throw new Error(`${what} chưa được chọn`);
  return id;
}

export function useOrganizerEvents() {
  return useQuery({
    queryKey: organizerKeys.events,
    queryFn: async () => {
      const result = await api.GET('/api/events');
      recordServerDate(result.response);
      return unwrap(result);
    },
  });
}

export function useOrganizerEvent(eventId: string | undefined) {
  return useQuery({
    queryKey: organizerKeys.event(eventId ?? 'none'),
    queryFn: async () => {
      const result = await api.GET('/api/events/{id}', {
        params: { path: { id: requireId(eventId, 'Sự kiện') } },
      });
      recordServerDate(result.response);
      return unwrap(result).event;
    },
    enabled: Boolean(eventId),
  });
}

function useInvalidateEvents() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: organizerKeys.events });
}

export function useCreateEvent() {
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: async (body: CreateEventInput) =>
      unwrap(
        await api.POST('/api/events', {
          body,
          params: { header: ORGANIZER_HEADER },
        })
      ).event,
    onSuccess: () => void invalidate(),
  });
}

export function useUpdateEvent(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: UpdateEventInput) =>
      unwrap(
        await api.PATCH('/api/events/{id}', {
          body,
          params: { path: { id: eventId }, header: ORGANIZER_HEADER },
        })
      ).event,
    onSuccess: (event) => {
      queryClient.setQueryData(organizerKeys.event(event.id), event);
      void queryClient.invalidateQueries({ queryKey: organizerKeys.events });
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (eventId: string) => {
      const result = await api.DELETE('/api/events/{id}', {
        params: { path: { id: eventId }, header: ORGANIZER_HEADER },
      });
      return unwrap(result);
    },
    onSuccess: (_data, eventId) => {
      void queryClient.invalidateQueries({ queryKey: organizerKeys.events });
      queryClient.removeQueries({ queryKey: organizerKeys.event(eventId) });
    },
  });
}

export function useCreateRoom(eventId: string) {
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: async (body: RoomInput) =>
      unwrap(
        await api.POST('/api/events/{id}/rooms', {
          body,
          params: { path: { id: eventId }, header: ORGANIZER_HEADER },
        })
      ).room,
    onSuccess: () => void invalidate(),
  });
}

export function useUpdateRoom(eventId: string) {
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: async ({ roomId, body }: { roomId: string; body: UpdateRoomInput }) =>
      unwrap(
        await api.PATCH('/api/events/{id}/rooms/{roomId}', {
          body,
          params: { path: { id: eventId, roomId }, header: ORGANIZER_HEADER },
        })
      ).room,
    onSuccess: () => void invalidate(),
  });
}

export function useCreateSession(eventId: string) {
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: async (body: SessionInput) =>
      unwrap(
        await api.POST('/api/events/{id}/sessions', {
          body,
          params: { path: { id: eventId }, header: ORGANIZER_HEADER },
        })
      ).session,
    onSuccess: () => void invalidate(),
  });
}

export function useUpdateSession(eventId: string) {
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: async ({ sessionId, body }: { sessionId: string; body: UpdateSessionInput }) =>
      unwrap(
        await api.PATCH('/api/events/{id}/sessions/{sessionId}', {
          body,
          params: { path: { id: eventId, sessionId }, header: ORGANIZER_HEADER },
        })
      ).session,
    onSuccess: () => void invalidate(),
  });
}

export function useCreateTicketType(eventId: string) {
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: async (body: TicketTypeInput) =>
      unwrap(
        await api.POST('/api/events/{id}/ticket-types', {
          body,
          params: { path: { id: eventId }, header: ORGANIZER_HEADER },
        })
      ).ticketType,
    onSuccess: () => void invalidate(),
  });
}

export function useUpdateTicketType(eventId: string) {
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: async ({
      ticketTypeId,
      body,
    }: {
      ticketTypeId: string;
      body: UpdateTicketTypeInput;
    }) =>
      unwrap(
        await api.PATCH('/api/events/{id}/ticket-types/{ticketTypeId}', {
          body,
          params: { path: { id: eventId, ticketTypeId }, header: ORGANIZER_HEADER },
        })
      ).ticketType,
    onSuccess: () => void invalidate(),
  });
}

export function useEventHosts(eventId: string) {
  return useQuery({
    queryKey: organizerKeys.hosts(eventId),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/events/{id}/hosts', {
          params: { path: { id: eventId }, header: ORGANIZER_HEADER },
        })
      ).hosts,
    enabled: Boolean(eventId),
  });
}

export function useEventStaff(eventId: string) {
  return useQuery({
    queryKey: organizerKeys.staff(eventId),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/events/{id}/staff', {
          params: { path: { id: eventId }, header: ORGANIZER_HEADER },
        })
      ).staff,
    enabled: Boolean(eventId),
  });
}

export function useManagedUsers(role: 'HOST' | 'STAFF', enabled = true) {
  return useQuery({
    queryKey: organizerKeys.users(role),
    queryFn: async () => unwrap(await api.GET('/api/users', { params: { query: { role } } })).users,
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateManagedUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateManagedUserInput) =>
      unwrap(await api.POST('/api/users', { body })).user,
    onSuccess: (_user, variables) => {
      void queryClient.invalidateQueries({ queryKey: organizerKeys.users(variables.role) });
      void queryClient.invalidateQueries({ queryKey: ['organizer', 'users'] });
    },
  });
}

export function useManagedUserAssignments(userId: string | null) {
  return useQuery({
    queryKey: organizerKeys.userAssignments(userId ?? 'none'),
    queryFn: async () => {
      if (!userId) throw new Error('Chưa chọn tài khoản.');
      return unwrap(
        await api.GET('/api/users/{id}/assignments', { params: { path: { id: userId } } })
      ).assignments;
    },
    enabled: Boolean(userId),
  });
}

export function useDeleteManagedUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const result = await api.DELETE('/api/users/{id}', { params: { path: { id: userId } } });
      return unwrap(result);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['organizer'] });
    },
  });
}

export function useAssignEventHost(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) =>
      unwrap(
        await api.PUT('/api/events/{id}/hosts/{userId}', {
          params: { path: { id: eventId, userId }, header: ORGANIZER_HEADER },
        })
      ).host,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: organizerKeys.hosts(eventId) });
      void queryClient.invalidateQueries({ queryKey: organizerKeys.events });
    },
  });
}

export function useUnassignEventHost(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) =>
      unwrap(
        await api.DELETE('/api/events/{id}/hosts/{userId}', {
          params: { path: { id: eventId, userId }, header: ORGANIZER_HEADER },
        })
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: organizerKeys.hosts(eventId) });
      void queryClient.invalidateQueries({ queryKey: organizerKeys.events });
    },
  });
}

export function useAssignEventStaff(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) =>
      unwrap(
        await api.PUT('/api/events/{id}/staff/{userId}', {
          params: { path: { id: eventId, userId }, header: ORGANIZER_HEADER },
        })
      ).staff,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: organizerKeys.staff(eventId) });
      void queryClient.invalidateQueries({ queryKey: organizerKeys.events });
    },
  });
}

export function useUnassignEventStaff(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) =>
      unwrap(
        await api.DELETE('/api/events/{id}/staff/{userId}', {
          params: { path: { id: eventId, userId }, header: ORGANIZER_HEADER },
        })
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: organizerKeys.staff(eventId) });
      void queryClient.invalidateQueries({ queryKey: organizerKeys.events });
    },
  });
}

export function useEventInvites(eventId: string) {
  return useQuery({
    queryKey: organizerKeys.invites(eventId),
    queryFn: async () =>
      unwrap(await api.GET('/api/invites', { params: { query: { eventId } } })).invites,
    enabled: Boolean(eventId),
  });
}

export function useCreateInvite(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateInviteInput) => unwrap(await api.POST('/api/invites', { body })),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: organizerKeys.invites(eventId) });
    },
  });
}

export function useRevokeInvite(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (inviteId: string) =>
      unwrap(await api.DELETE('/api/invites/{id}', { params: { path: { id: inviteId } } })),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: organizerKeys.invites(eventId) });
    },
  });
}

export function useCheckinStats(eventId: string | null | undefined) {
  return useQuery({
    queryKey: organizerKeys.stats(eventId ?? 'none'),
    queryFn: async () => {
      const result = await api.GET('/api/checkins/stats', {
        params: { query: { eventId: requireId(eventId, 'Sự kiện') } },
      });
      recordServerDate(result.response);
      return unwrap(result);
    },
    enabled: Boolean(eventId),
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
  });
}

export type TicketsFilter = {
  eventId: string;
  status?: TicketStatus;
  q?: string;
  cursor?: string;
};

export function useStaffTickets(filter: TicketsFilter | null) {
  return useQuery({
    queryKey: organizerKeys.tickets(filter ?? {}),
    queryFn: async () => {
      if (!filter) throw new Error('Chưa chọn sự kiện');
      const result = await api.GET('/api/tickets', {
        params: { query: { ...filter, limit: 20 } },
      });
      recordServerDate(result.response);
      return unwrap(result);
    },
    enabled: filter !== null,
    placeholderData: (previous) => previous,
  });
}

export function useStaffTicket(ticketId: string | undefined) {
  return useQuery({
    queryKey: organizerKeys.ticket(ticketId ?? 'none'),
    queryFn: async () => {
      const result = await api.GET('/api/tickets/{id}', {
        params: { path: { id: requireId(ticketId, 'Vé') } },
      });
      recordServerDate(result.response);
      return unwrap(result);
    },
    enabled: Boolean(ticketId),
  });
}

export type QrTokenData = QrTokenResponse & { expiresAt: number };

/** Issues a fresh 30-second token. Called only from an explicit reveal. */
export function useTicketQrToken(ticketId: string | undefined) {
  return useMutation({
    mutationFn: async (): Promise<QrTokenData> => {
      const result = await api.GET('/api/tickets/{id}/qr-token', {
        params: { path: { id: requireId(ticketId, 'Vé') } },
      });
      recordServerDate(result.response);
      const data = unwrap(result);
      return { ...data, expiresAt: serverNow() + data.expiresIn * 1000 };
    },
  });
}

export type OrdersFilter = {
  eventId: string;
  status?: OrderStatus;
  source?: 'PURCHASE' | 'INVITE';
  q?: string;
  cursor?: string;
};

export function useStaffOrders(filter: OrdersFilter | null) {
  return useQuery({
    queryKey: organizerKeys.orders(filter ?? {}),
    queryFn: async () => {
      if (!filter) throw new Error('Chưa chọn sự kiện');
      const result = await api.GET('/api/orders', {
        params: { query: { ...filter, limit: 20 } },
      });
      recordServerDate(result.response);
      return unwrap(result);
    },
    enabled: filter !== null,
    placeholderData: (previous) => previous,
  });
}

export function useStaffOrder(orderId: string | undefined) {
  return useQuery({
    queryKey: organizerKeys.order(orderId ?? 'none'),
    queryFn: async () => {
      const result = await api.GET('/api/orders/{id}', {
        params: { path: { id: requireId(orderId, 'Đơn hàng') } },
      });
      recordServerDate(result.response);
      return unwrap(result);
    },
    enabled: Boolean(orderId),
  });
}

export function useApproveRefund(orderId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ApproveRefundInput) =>
      unwrap(
        await api.POST('/api/orders/{id}/approve-refund', {
          params: { path: { id: requireId(orderId, 'Đơn hàng') } },
          body: input,
        })
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: organizerKeys.order(orderId ?? 'none') });
      void queryClient.invalidateQueries({ queryKey: ['organizer', 'orders'] });
    },
  });
}

export function useSessionStats(sessionId: string | null | undefined) {
  return useQuery({
    queryKey: ['organizer', 'session-stats', sessionId ?? 'none'],
    queryFn: async () => {
      const result = await api.GET('/api/sessions/{sessionId}/stats', {
        params: { path: { sessionId: requireId(sessionId, 'Phiên') } },
      });
      recordServerDate(result.response);
      return unwrap(result);
    },
    enabled: Boolean(sessionId),
  });
}

export function useCheckinFeed(eventId: string | null | undefined, gate = '') {
  return useQuery({
    queryKey: organizerKeys.checkins(eventId ?? 'none', gate),
    queryFn: async () => {
      const result = await api.GET('/api/checkins', {
        params: {
          query: {
            eventId: requireId(eventId, 'Sự kiện'),
            gate: gate || undefined,
            limit: 50,
          },
        },
      });
      recordServerDate(result.response);
      return unwrap(result);
    },
    enabled: Boolean(eventId),
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
    placeholderData: (previous) => previous,
  });
}

/**
 * Event list + persisted selection. `eventId` is the event every organizer
 * screen should query when it has no route parameter.
 */
export function useOrganizerEventScope() {
  const eventsQuery = useOrganizerEvents();
  const selection = useEventSelection();
  const events = eventsQuery.data?.events ?? [];
  const eventId = selection.eventId;
  const firstId = events[0]?.id ?? null;
  const exists = eventId ? events.some((event) => event.id === eventId) : false;
  const { select } = selection;

  useEffect(() => {
    if (!selection.ready || eventsQuery.isLoading) return;
    if (!eventId && firstId) {
      select(firstId);
      return;
    }
    if (eventId && !exists && firstId) select(firstId);
  }, [selection.ready, eventId, exists, firstId, eventsQuery.isLoading, select]);

  const selectedEvent = events.find((event) => event.id === eventId) ?? null;

  return {
    ...selection,
    eventsQuery,
    events,
    selectedEvent,
  };
}
