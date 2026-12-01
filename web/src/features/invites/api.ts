import { api } from "@/lib/api/client";
import { unwrap } from "@/lib/api/errors";
import type { components } from "@/lib/api/generated";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type EventInvite = components["schemas"]["EventInvite"];
export type CreateInviteInput = components["schemas"]["InviteCreateRequest"];

export function useInvitePreview(code: string | undefined) {
  return useQuery({
    queryKey: ["invites", "preview", code ?? "none"],
    queryFn: async () =>
      unwrap(
        await api.GET("/api/invites/{code}", {
          params: { path: { code: code ?? "" } },
        }),
      ),
    enabled: Boolean(code),
    retry: false,
  });
}

export function useRedeemInvite(code: string) {
  return useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST("/api/invites/{code}/redeem", {
          params: { path: { code } },
        }),
      ),
  });
}

export function useEventInvites(eventId: string, enabled = true) {
  return useQuery({
    queryKey: ["invites", "event", eventId],
    queryFn: async () => unwrap(await api.GET("/api/invites", { params: { query: { eventId } } })),
    enabled: Boolean(eventId) && enabled,
  });
}

export function useCreateInvite(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateInviteInput) => unwrap(await api.POST("/api/invites", { body })),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["invites", "event", eventId] });
    },
  });
}

export function useRevokeInvite(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (inviteId: string) =>
      unwrap(await api.DELETE("/api/invites/{id}", { params: { path: { id: inviteId } } })),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["invites", "event", eventId] });
    },
  });
}
