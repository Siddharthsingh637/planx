"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { components } from "@planx/types";
import { ApiError, apiJson } from "@/lib/api";
import { useUIStore } from "@/stores/ui-store";

export type Session = components["schemas"]["AuthSession"];
export const SESSION_KEY = ["planx", "session"] as const;

export async function fetchSession(signal?: AbortSignal): Promise<Session | null> {
  try {
    return await apiJson<Session>("/api/v1/auth/me", { signal });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export function useSession() {
  return useQuery({
    queryKey: SESSION_KEY,
    queryFn: ({ signal }) => fetchSession(signal),
    staleTime: 60_000,
    retry: false,
  });
}

export function useGoogleSignIn() {
  return useQuery({
    queryKey: ["auth", "providers"],
    queryFn: ({ signal }) => apiJson<components["schemas"]["AuthProviders"]>("/api/v1/auth/providers", { signal }),
    staleTime: 300_000,
    retry: false,
  });
}

export function useSignIn() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: components["schemas"]["LoginRequest"] | components["schemas"]["SignupRequest"]) =>
      apiJson<Session>(`/api/v1/auth/${"display_name" in input ? "signup" : "login"}`, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: async (session) => {
      await client.cancelQueries();
      client.removeQueries();
      client.setQueryData(SESSION_KEY, session);
    },
  });
}

export function useSignOut() {
  const client = useQueryClient();
  const resetUI = useUIStore((state) => state.resetWorkspaceUI);
  return useMutation({
    mutationFn: async () => {
      const session = client.getQueryData<Session | null>(SESSION_KEY);
      if (session) {
        try {
          await apiJson<void>("/api/v1/auth/logout", { method: "POST" }, session.csrf_token);
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 401) throw error;
        }
      }
    },
    onSuccess: async () => {
      await client.cancelQueries();
      client.removeQueries();
      client.setQueryData(SESSION_KEY, null);
      resetUI();
    },
  });
}
