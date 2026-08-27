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
  filterPanelOpen: boolean;
  layersPanelOpen: boolean;
  setGlassOpacity: (v: number) => void;
  setLayout: (l: Layout) => void;
  setFilterPanelOpen: (open: boolean) => void;
  toggleFilterPanel: () => void;
  setLayersPanelOpen: (open: boolean) => void;
  toggleLayersPanel: () => void;
}

export const useUIStore = create<UIStore>((set) => ({
  glassOpacity: 0.58,
  layout: "default",
  filterPanelOpen: false,
  layersPanelOpen: false,
  setGlassOpacity: (glassOpacity) => set({ glassOpacity }),
  setLayout: (layout) => set({ layout }),
  setFilterPanelOpen: (filterPanelOpen) => set({ filterPanelOpen, layersPanelOpen: false }),
  toggleFilterPanel: () => set((s) => ({ filterPanelOpen: !s.filterPanelOpen, layersPanelOpen: false })),
  setLayersPanelOpen: (layersPanelOpen) => set({ layersPanelOpen, filterPanelOpen: false }),
  toggleLayersPanel: () => set((s) => ({ layersPanelOpen: !s.layersPanelOpen, filterPanelOpen: false })),
}));
