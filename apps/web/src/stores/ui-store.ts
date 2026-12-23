import type { VoiceState } from "@planx/types";
import { create } from "zustand";

export type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "planx.theme";
const AUTH_STORAGE_KEY = "planx.mockAuth";

interface UIState {
  theme: ThemeMode;
  hydrated: boolean;
  isAuthenticated: boolean;
  assistantOpen: boolean;
  voiceState: VoiceState;
  hydrate: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  signInMock: () => void;
  signOutMock: () => void;
  setAssistantOpen: (open: boolean) => void;
  toggleAssistant: () => void;
  setVoiceState: (state: VoiceState) => void;
}

export const useUIStore = create<UIState>((set) => ({
  theme: "light",
  hydrated: false,
  isAuthenticated: false,
  assistantOpen: false,
  voiceState: "idle",
  hydrate: () => {
    let savedTheme: ThemeMode = "light";
    let savedAuth = false;
    try {
      const rawTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (rawTheme === "dark" || rawTheme === "light") {
        savedTheme = rawTheme;
      } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        savedTheme = "dark";
      }
      savedAuth = window.localStorage.getItem(AUTH_STORAGE_KEY) === "1";
    } catch {
      // ignore storage access issues
    }
    set({ theme: savedTheme, isAuthenticated: savedAuth, hydrated: true });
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
  signInMock: () => {
    try {
      window.localStorage.setItem(AUTH_STORAGE_KEY, "1");
    } catch {
      // ignore
    }
    set({ isAuthenticated: true });
  },
  signOutMock: () => {
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
    set({ isAuthenticated: false, assistantOpen: false, voiceState: "idle" });
  },
  setAssistantOpen: (open) => set({ assistantOpen: open }),
  toggleAssistant: () =>
    set((state) => ({ assistantOpen: !state.assistantOpen })),
  setVoiceState: (voiceState) => set({ voiceState }),
}));
