import { create } from "zustand";

export type ThemeMode = "light" | "dark";

interface UIState {
  theme: ThemeMode;
  toggleTheme: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  theme: "light",
  toggleTheme: () =>
    set((state) => ({ theme: state.theme === "light" ? "dark" : "light" })),
}));
