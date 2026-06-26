import { create } from "zustand";

/** Dashboard layout presets selectable from the debug menu. */
export type Layout = "default" | "mirror" | "focus";

export const LAYOUTS: { id: Layout; label: string; hint: string }[] = [
  { id: "default", label: "Split", hint: "Venue list left · details right" },
  { id: "mirror", label: "Mirror", hint: "Venue list right · details left" },
  { id: "focus", label: "Focus", hint: "Hide venue list · details only" },
];

interface UIStore {
  /** Glass-panel background opacity (0.1–1.0). */
  glassOpacity: number;
  layout: Layout;
  setGlassOpacity: (v: number) => void;
  setLayout: (l: Layout) => void;
}

export const useUIStore = create<UIStore>((set) => ({
  glassOpacity: 0.58,
  layout: "default",
  setGlassOpacity: (glassOpacity) => set({ glassOpacity }),
  setLayout: (layout) => set({ layout }),
}));
