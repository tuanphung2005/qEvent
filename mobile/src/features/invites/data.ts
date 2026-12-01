import { useMutation, useQuery } from '@tanstack/react-query';

import { api, recordServerDate } from '@/api/client';
import { unwrap } from '@/api/errors';
import type { components as AdmissionComponents } from '@/api/generated/admission';

export type InvitePreview = {
  invite: {
    eventId: string;
    label: string | null;
    ticketTypeId: string;
    ticketTypeName: string;
    remainingUses: number;
    expiresAt: string | null;
  };
  event: {
    id: string;
    name: string;
    venue: string;
    startTime: string;
    endTime: string;
  };
};

export type RedeemedTicket = AdmissionComponents['schemas']['TicketSummary'];

export const inviteKeys = {
  preview: (code: string) => ['invites', 'preview', code] as const,
};

export function useInvitePreview(code: string | undefined) {
  return useQuery({
    queryKey: inviteKeys.preview(code ?? 'none'),
    queryFn: async () => {
      const result = await api.GET('/api/invites/{code}', {
        params: { path: { code: code as string } },
      });
      recordServerDate(result.response);
      return unwrap(result) as InvitePreview;
    },
    enabled: Boolean(code),
    retry: false,
  });
}

export function useRedeemInvite(code: string) {
  return useMutation({
    mutationFn: async () => {
      const result = await api.POST('/api/invites/{code}/redeem', {
        params: { path: { code } },
      });
      recordServerDate(result.response);
      return unwrap(result) as { ticket: RedeemedTicket; alreadyRedeemed: boolean };
    },
  });
}
