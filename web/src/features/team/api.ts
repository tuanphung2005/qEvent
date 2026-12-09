import { api } from "@/lib/api/client";
import { unwrap } from "@/lib/api/errors";
import type { components } from "@/lib/api/generated";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type ManagedUser = components["schemas"]["User"];
export type CreateManagedUserInput = components["schemas"]["ManagedUserRequest"];
export type ManagedUserAssignment = components["schemas"]["ManagedUserAssignment"];

function useAccounts(role: "HOST" | "STAFF") {
  return useQuery({
    queryKey: ["users", role],
    queryFn: async () =>
      unwrap(await api.GET("/api/users", { params: { query: { role } } })).users as ManagedUser[],
    staleTime: 60_000,
  });
}

export function useTeamAccounts() {
  const hosts = useAccounts("HOST");
  const staff = useAccounts("STAFF");
  return {
    hosts: hosts.data ?? [],
    staff: staff.data ?? [],
    isLoading: hosts.isLoading || staff.isLoading,
    isError: hosts.isError || staff.isError,
    refetch: () => Promise.all([hosts.refetch(), staff.refetch()]),
  };
}

export function useCreateManagedUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateManagedUserInput) =>
      unwrap(await api.POST("/api/users", { body })),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["users", variables.role] });
      void queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useManagedUserAssignments(userId: string | null) {
  return useQuery({
    queryKey: ["users", "assignments", userId],
    queryFn: async () =>
      unwrap(
        await api.GET("/api/users/{id}/assignments", {
          params: { path: { id: userId ?? "" } },
        }),
      ).assignments as ManagedUserAssignment[],
    enabled: Boolean(userId),
  });
}

export function useDeleteManagedUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      unwrap(await api.DELETE("/api/users/{id}", { params: { path: { id: userId } } }));
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      // Event assignment lists and the events list both change.
      void queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
}
