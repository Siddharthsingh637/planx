"use client";

import type { AdjustPlanAction, PlanStatus, TaskStatus, VoiceSettings, components } from "@planx/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SESSION_KEY, useSession, type Session } from "@/hooks/use-session";
import { adaptMessage, adaptPlan, adaptProgress, adaptWorkspace, apiRead, apiWrite, draftEdits, readPlans, type StudioPayload } from "@/lib/data-client";

type Schemas = components["schemas"];
const PLANS = ["planx", "plans"] as const;
const DETAIL = ["planx", "roadmap"] as const;
const TODAY = ["planx", "today"] as const;
const CHAT = ["planx", "chat"] as const;

export function useAppSnapshot(options: { planId?: string; detail?: boolean } = {}) {
  const auth = useSession();
  const session = auth.data;
  const plans = useQuery({
    queryKey: [...PLANS, session?.user.id],
    queryFn: ({ signal }) => readPlans(signal),
    enabled: Boolean(session),
  });
  const planId = options.planId ?? session?.active_plan_id;
  const detail = useQuery({
    queryKey: [...DETAIL, session?.user.id, planId],
    queryFn: ({ signal }) => apiRead<Schemas["RoadmapDetail"]>(`/plans/${planId}`, signal),
    enabled: Boolean(session && planId && options.detail),
    retry: false,
  });
  return {
    data: session && plans.data ? adaptWorkspace(session, plans.data.map((plan) =>
      detail.data?.plan.id === plan.id ? { ...plan, ...adaptPlan(detail.data.plan) } : plan,
    ), detail.data) : undefined,
    isLoading: auth.isPending || Boolean(session && plans.isPending) || Boolean(session && planId && options.detail && detail.isPending),
    isError: auth.isError || plans.isError || detail.isError,
    refetch: async () => {
      await auth.refetch();
      if (session) await plans.refetch();
      if (session && planId && options.detail) await detail.refetch();
    },
  };
}

export function useToday() {
  const session = useSession().data;
  return useQuery({
    queryKey: [...TODAY, session?.user.id, session?.active_plan_id],
    queryFn: ({ signal }) => apiRead<Schemas["TodayResponse"]>("/today", signal),
    enabled: Boolean(session),
  });
}

export function useProgress() {
  const session = useSession().data;
  return useQuery({
    queryKey: [...TODAY, "progress", session?.user.id, session?.active_plan_id],
    queryFn: ({ signal }) => apiRead<Schemas["ProgressResponse"]>("/progress", signal),
    select: adaptProgress,
    enabled: Boolean(session),
  });
}

function useApiMutation<TInput, TResult>(operation: (args: TInput, session: Session) => Promise<TResult>, onUpdate?: (session: Session, input: TInput, result: TResult) => Session, chat = false) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: TInput) => {
      const session = client.getQueryData<Session | null>(SESSION_KEY);
      if (!session) throw new Error("Sign in to continue.");
      return operation(input, session);
    },
    onSuccess: async (result, input) => {
      if (onUpdate) {
        client.setQueryData<Session | null>(SESSION_KEY, (session) => session ? onUpdate(session, input, result) : session);
      }
      await Promise.all([PLANS, DETAIL, TODAY, ...(chat ? [CHAT] : [])].map(
        (queryKey) => client.invalidateQueries({ queryKey }),
      ));
    },
  });
}

export function useSetActivePlan() {
  return useApiMutation(
    (planId: string, user) => apiWrite<Schemas["ActivePlanResponse"]>("/users/me/active-plan", "PUT", user.csrf_token, { plan_id: planId }),
    (session, _, response) => ({ ...session, active_plan_id: response.active_plan_id }),
  );
}

export function useSaveRoadmap() {
  return useApiMutation(
    ({ payload, activate = true }: { payload: StudioPayload; activate?: boolean }, user) =>
      apiWrite<Schemas["RoadmapDetail"]>("/plans", "POST", user.csrf_token, {
        draft_id: payload.draftId, draft_version: payload.draftVersion, edits: draftEdits(payload), activate,
      }),
    (session, input, saved) => ({ ...session, active_plan_id: (input.activate ?? true) ? saved.plan.id : session.active_plan_id }),
  );
}

export function useSetPlanStatus() {
  return useApiMutation(
    ({ planId, status, rowVersion }: { planId: string; status: PlanStatus; rowVersion: number }, user) =>
      apiWrite<Schemas["PlanView"]>(`/plans/${planId}/status`, "PATCH", user.csrf_token, { status, expected_row_version: rowVersion }),
    (session, input, plan) => ({ ...session, active_plan_id: plan.status === "archived" && session.active_plan_id === input.planId ? null : session.active_plan_id }),
  );
}

export function useDuplicatePlan() {
  return useApiMutation(async (id: string, user) => ({
    newPlanId: (await apiWrite<Schemas["RoadmapDetail"]>(`/plans/${id}/duplicate`, "POST", user.csrf_token)).plan.id,
  }));
}

export function useAdjustPlan() {
  return useApiMutation(
    ({ planId, action, value, rowVersion }: { planId: string; action: AdjustPlanAction; value: string | number; rowVersion: number }, user) =>
      apiWrite<Schemas["RoadmapDetail"]>(`/plans/${planId}/adjust`, "POST", user.csrf_token, { action, value, expected_row_version: rowVersion }),
  );
}

export function useRegenerateRemainingDays() {
  return useApiMutation(
    ({ planId, rowVersion }: { planId: string; rowVersion: number }, user) =>
      apiWrite<Schemas["RoadmapDetail"]>(`/plans/${planId}/regenerate-remaining`, "POST", user.csrf_token, { expected_row_version: rowVersion }),
  );
}

export function useUpdateDayNotes() {
  return useApiMutation(({ planId, dayNumber, notes }: { planId: string; dayNumber: number; notes: string }, user) =>
    apiWrite<Schemas["DayView"]>(`/plans/${planId}/days/${dayNumber}/notes`, "PATCH", user.csrf_token, { notes }));
}

export function useSetTaskStatus() {
  return useApiMutation(({ taskId, status }: { taskId: string; status: TaskStatus }, user) =>
    apiWrite<Schemas["TaskView"]>(`/tasks/${taskId}/status`, "PATCH", user.csrf_token, { status }));
}

export function useRescheduleTask() {
  return useApiMutation(({ taskId, newDate }: { taskId: string; newDate: string }, user) =>
    apiWrite<Schemas["TaskView"]>(`/tasks/${taskId}/reschedule`, "POST", user.csrf_token, { new_date: newDate }));
}

export function useReorderTasks() {
  return useApiMutation((body: Schemas["TaskReorderRequest"], user) =>
    apiWrite<Schemas["TaskListResponse"]>("/tasks/reorder", "POST", user.csrf_token, body));
}

export function useAddTask() {
  return useApiMutation(({ planId, day, title, minutes }: { planId: string; day: number; title: string; minutes: number }, user) =>
    apiWrite<Schemas["TaskView"]>(`/plans/${planId}/days/${day}/tasks`, "POST", user.csrf_token, { title, estimated_minutes: minutes }));
}

export function useUpdateProfile() {
  return useApiMutation((patch: { displayName: string; timezone: string }, user) =>
    apiWrite<Schemas["UserResponse"]>("/users/me", "PATCH", user.csrf_token, { display_name: patch.displayName, timezone: patch.timezone }),
  (session, _, response) => ({ ...session, user: response.user }));
}

export function useUpdateVoiceSettings() {
  return useApiMutation((patch: Partial<VoiceSettings>, user) =>
    apiWrite<Schemas["VoiceSettingsResponse"]>("/users/me/voice-settings", "PATCH", user.csrf_token, {
      wake_name: patch.wakeName, tts_enabled: patch.ttsEnabled, speech_rate: patch.speechRate, selected_voice_name: patch.selectedVoiceName,
    }),
  (session, _, response) => ({ ...session, voice_settings: response.voice_settings }));
}

export function useAssistantMessages() {
  const session = useSession().data;
  return useQuery({
    queryKey: [...CHAT, session?.user.id],
    queryFn: ({ signal }) => apiRead<Schemas["AssistantHistory"]>("/assistant/messages", signal),
    select: (history) => history.messages.map(adaptMessage),
    enabled: Boolean(session),
  });
}

export function useSendAssistantMessage() {
  return useApiMutation(async (text: string, user) => {
    const response = await apiWrite<Schemas["TurnResponse"]>("/assistant/message", "POST", user.csrf_token, { message: text });
    return { replyMessage: adaptMessage(response.assistant_message) };
  }, undefined, true);
}

export function useResolveConfirmation() {
  return useApiMutation(
    ({ messageId, decision }: { messageId: string; decision: "confirmed" | "dismissed" }, user) =>
      apiWrite<Schemas["AssistantMessageView"]>(`/assistant/confirmations/${messageId}`, "POST", user.csrf_token, { decision }),
    (session, input, message) => ({
      ...session, active_plan_id: input.decision === "confirmed" && message.confirmation?.kind === "switch_plan"
        ? message.confirmation.plan_id ?? session.active_plan_id : session.active_plan_id,
    }), true,
  );
}

export function useClearMessages() {
  return useApiMutation((_: void, user) => apiWrite<void>("/assistant/messages", "DELETE", user.csrf_token), undefined, true);
}
