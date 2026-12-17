import { randomUUID } from 'expo-crypto';
import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, recordServerDate } from '@/api/client';
import { ApiError, toNetworkError, unwrap } from '@/api/errors';
import type { components as AdmissionComponents } from '@/api/generated/admission';
import type { components as EventComponents } from '@/api/generated/event';

export type AttendeeEvent = EventComponents['schemas']['Event'];
export type PaymentMethod = AdmissionComponents['schemas']['PlaceOrderRequest']['paymentMethod'];
export type AttendeeOrder = AdmissionComponents['schemas']['Order'];
export type MyOrder = AdmissionComponents['schemas']['MyOrder'];
export type OrderDetail = AdmissionComponents['schemas']['OrderDetailResponse'];
export type PaymentSummary = AdmissionComponents['schemas']['PaymentSummary'];
export type RefundQuote = AdmissionComponents['schemas']['RefundQuote'];

export type PlaceOrderInput = AdmissionComponents['schemas']['PlaceOrderRequest'];
export type PlaceOrderResult = {
  order: AttendeeOrder;
  payment?: PaymentSummary;
};

export const attendeeKeys = {
  publicEvents: ['events', 'public-list'] as const,
  events: ['events', 'attendee-list'] as const,
  myOrders: ['orders', 'my'] as const,
  myOrder: (orderId: string) => ['orders', 'my', orderId] as const,
  refundQuote: (orderId: string) => ['orders', 'refund-quote', orderId] as const,
  providers: ['payments', 'providers'] as const,
};

async function fetchEventList(path: '/api/events' | '/api/public/events') {
  const result = await api.GET(path);
  recordServerDate(result.response);
  return unwrap(result).events;
}

export function usePublicEvents() {
  return useQuery({
    queryKey: attendeeKeys.publicEvents,
    queryFn: () => fetchEventList('/api/public/events'),
    staleTime: 60_000,
  });
}

export function useAttendeeEvents() {
  return useQuery({
    queryKey: attendeeKeys.events,
    queryFn: () => fetchEventList('/api/events'),
    staleTime: 60_000,
  });
}

export function usePaymentProviders() {
  return useQuery({
    queryKey: attendeeKeys.providers,
    queryFn: async () => {
      const result = await api.GET('/api/payments/providers');
      recordServerDate(result.response);
      return unwrap(result).providers;
    },
    staleTime: 5 * 60_000,
  });
}

export function usePlaceOrder() {
  const queryClient = useQueryClient();
  // Reuse the key for retries of the same payload; 4xx means no order exists.
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null);

  return useMutation({
    mutationFn: async (input: PlaceOrderInput) => {
      const fingerprint = JSON.stringify([
        input.eventId,
        input.ticketTypeId,
        input.quantity,
        input.attendees ?? null,
      ]);
      const key = attempt.current?.fingerprint === fingerprint ? attempt.current.key : randomUUID();
      attempt.current = { fingerprint, key };
      const result = await api.POST('/api/orders', {
        params: { header: { 'Idempotency-Key': key } },
        body: input,
      });
      recordServerDate(result.response);
      return unwrap(result) as PlaceOrderResult;
    },
    onSuccess: () => {
      attempt.current = null;
      void queryClient.invalidateQueries({ queryKey: attendeeKeys.myOrders });
      void queryClient.invalidateQueries({ queryKey: ['tickets', 'my'] });
    },
    onError: (error) => {
      const apiError = error instanceof ApiError ? error : toNetworkError(error);
      if (
        (apiError.status >= 400 && apiError.status < 500) ||
        apiError.code === 'TICKET_ISSUE_FAILED'
      ) {
        attempt.current = null;
      }
    },
  });
}

export function useMyOrders() {
  return useQuery({
    queryKey: attendeeKeys.myOrders,
    queryFn: async () => {
      const result = await api.GET('/api/orders/my', { params: { query: { limit: 50 } } });
      recordServerDate(result.response);
      return unwrap(result);
    },
    staleTime: 10_000,
  });
}

export function useMyOrder(orderId: string | undefined) {
  return useQuery({
    queryKey: attendeeKeys.myOrder(orderId ?? 'none'),
    queryFn: async () => {
      if (!orderId) throw new Error('Chưa chọn đơn hàng.');
      const result = await api.GET('/api/orders/{id}', { params: { path: { id: orderId } } });
      recordServerDate(result.response);
      return unwrap(result) as OrderDetail;
    },
    enabled: Boolean(orderId),
    refetchInterval: (query) =>
      query.state.data?.order.status === 'PENDING_PAYMENT' ? 5_000 : false,
  });
}

export function useRefundQuote(orderId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: attendeeKeys.refundQuote(orderId ?? 'none'),
    queryFn: async () => {
      if (!orderId) throw new Error('Chưa chọn đơn hàng.');
      const result = await api.GET('/api/orders/{id}/refund-quote', {
        params: { path: { id: orderId } },
      });
      recordServerDate(result.response);
      return unwrap(result).refund;
    },
    enabled: Boolean(orderId) && enabled,
    retry: false,
  });
}

export function useCancelOrder(orderId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reason?: string) => {
      if (!orderId) throw new Error('Chưa chọn đơn hàng.');
      const result = await api.POST('/api/orders/{id}/cancel', {
        params: { path: { id: orderId } },
        body: { reason },
      });
      recordServerDate(result.response);
      return unwrap(result);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['orders'] });
      await queryClient.invalidateQueries({ queryKey: ['tickets'] });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}
