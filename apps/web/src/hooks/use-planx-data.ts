"use client";

import type {
  AppSnapshot,
  CreateGoalInput,
  TaskStatus,
  UserProfile,
  VoiceSettings,
} from "@planx/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { dataClient } from "@/lib/data-client";

export const APP_SNAPSHOT_KEY = ["planx", "snapshot"] as const;

export function useAppSnapshot() {
  return useQuery({
    queryKey: APP_SNAPSHOT_KEY,
    queryFn: () => dataClient.getSnapshot(),
  });
}

export function useSetTaskStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      dataClient.setTaskStatus(taskId, status),
    onSuccess: (snapshot: AppSnapshot) => {
      qc.setQueryData(APP_SNAPSHOT_KEY, snapshot);
    },
  });
}

export function useRescheduleTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, newDate }: { taskId: string; newDate: string }) =>
      dataClient.rescheduleTask(taskId, newDate),
    onSuccess: (snapshot: AppSnapshot) => {
      qc.setQueryData(APP_SNAPSHOT_KEY, snapshot);
    },
  });
}

export function useCreateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateGoalInput) => dataClient.createGoal(input),
    onSuccess: (snapshot: AppSnapshot) => {
      qc.setQueryData(APP_SNAPSHOT_KEY, snapshot);
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Pick<UserProfile, "displayName" | "email" | "timezone">>) =>
      dataClient.updateProfile(patch),
    onSuccess: (snapshot: AppSnapshot) => {
      qc.setQueryData(APP_SNAPSHOT_KEY, snapshot);
    },
  });
}

export function useUpdateVoiceSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<VoiceSettings>) => dataClient.updateVoiceSettings(patch),
    onSuccess: (snapshot: AppSnapshot) => {
      qc.setQueryData(APP_SNAPSHOT_KEY, snapshot);
    },
  });
}

export function useSendAssistantMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => dataClient.sendAssistantMessage(text),
    onSuccess: ({ snapshot }) => {
      qc.setQueryData(APP_SNAPSHOT_KEY, snapshot);
    },
  });
}

export function useClearMessages() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => dataClient.clearMessages(),
    onSuccess: (snapshot: AppSnapshot) => {
      qc.setQueryData(APP_SNAPSHOT_KEY, snapshot);
    },
  });
}

export function useResetMockData() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => dataClient.resetMockData(),
    onSuccess: (snapshot: AppSnapshot) => {
      qc.setQueryData(APP_SNAPSHOT_KEY, snapshot);
    },
  });
}
