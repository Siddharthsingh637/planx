import type { StudioDraftInput, VoiceState } from "@planx/types";
import { create } from "zustand";

export type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "planx.theme";
const SIDEBAR_STORAGE_KEY = "planx.sidebarCollapsed";

interface UIState {
  theme: ThemeMode;
  hydrated: boolean;
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  assistantOpen: boolean;
  voiceAutoListen: boolean;
  voiceState: VoiceState;
  studioPrefill: Partial<StudioDraftInput> | null;
  hydrate: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  toggleCommandPalette: () => void;
  resetWorkspaceUI: () => void;
  setAssistantOpen: (open: boolean) => void;
  openVoiceAgent: (autoListen?: boolean) => void;
  clearVoiceAutoListen: () => void;
  toggleAssistant: () => void;
  setVoiceState: (state: VoiceState) => void;
  setStudioPrefill: (draft: Partial<StudioDraftInput> | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  theme: "light",
  hydrated: false,
  sidebarCollapsed: false,
  commandPaletteOpen: false,
  assistantOpen: false,
  voiceAutoListen: false,
  voiceState: "idle",
  studioPrefill: null,
  hydrate: () => {
    let savedTheme: ThemeMode = "light";
    let savedSidebar = false;
    try {
      const rawTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (rawTheme === "dark" || rawTheme === "light") {
        savedTheme = rawTheme;
      } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        savedTheme = "dark";
      }
      savedSidebar = window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
    } catch {
      // ignore storage access issues
    }
    set({
      theme: savedTheme,
      sidebarCollapsed: savedSidebar,
      hydrated: true,
    });
  },
  setTheme: (theme) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
    set({ theme });
  },
  toggleTheme: () =>
    set((state) => {
      const next: ThemeMode = state.theme === "light" ? "dark" : "light";
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return { theme: next };
    }),
  toggleSidebar: () =>
    set((state) => {
      const next = !state.sidebarCollapsed;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return { sidebarCollapsed: next };
    }),
  setSidebarCollapsed: (collapsed) => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
    } catch {
      // ignore
    }
    set({ sidebarCollapsed: collapsed });
  },
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  toggleCommandPalette: () =>
    set((state) => ({ commandPaletteOpen: !state.commandPaletteOpen })),
  resetWorkspaceUI: () => set({
    assistantOpen: false,
    voiceAutoListen: false,
    commandPaletteOpen: false,
    voiceState: "idle",
    studioPrefill: null,
  }),
  setAssistantOpen: (open) =>
    set((state) => ({
      assistantOpen: open,
      voiceAutoListen: open ? state.voiceAutoListen : false,
    })),
  openVoiceAgent: (autoListen = true) =>
    set({
      commandPaletteOpen: false,
      assistantOpen: true,
      voiceAutoListen: autoListen,
    }),
  clearVoiceAutoListen: () => set({ voiceAutoListen: false }),
  toggleAssistant: () =>
    set((state) => ({
      assistantOpen: !state.assistantOpen,
      voiceAutoListen: !state.assistantOpen,
    })),
  setVoiceState: (voiceState) => set({ voiceState }),
  setStudioPrefill: (studioPrefill) => set({ studioPrefill }),
}));
