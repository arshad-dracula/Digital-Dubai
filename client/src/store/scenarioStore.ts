import { create } from "zustand";
import type { Sector } from "../data/predict";

/** A hypothetical venue dropped on the map. */
export interface PlacedVenue {
  id: number;
  lng: number;
  lat: number;
  sector: Sector;
  cluster: string | null;
  /** Combined metro × synergy × anchor fit (0.25–1.65). */
  locationScore?: number;
  metroScore?: number;
  synergyScore?: number;
  anchorFitScore?: number;
  nearestMetroKm?: number;
  topSynergy?: string | null;
  weakAnchors?: string[];
}

interface ScenarioStore {
  open: boolean;
  sector: Sector;
  months: number;
  playing: boolean;
  /** Hypothetical new venues for projection (UE widget — no map placement). */
  hypotheticalCount: number;
  placed: PlacedVenue[];
  projFactor: number;
  simProgress: number;
  setOpen: (v: boolean) => void;
  setSector: (s: Sector) => void;
  setMonths: (m: number) => void;
  setPlaying: (p: boolean) => void;
  setHypotheticalCount: (n: number) => void;
  addPlaced: (v: Omit<PlacedVenue, "id">) => void;
  removePlaced: (id: number) => void;
  clearPlaced: () => void;
  setProjFactor: (f: number) => void;
  setSimProgress: (p: number) => void;
  reset: () => void;
}

let _pid = 1;

export const useScenarioStore = create<ScenarioStore>((set) => ({
  open: false,
  sector: "Restaurants",
  months: 4,
  playing: false,
  hypotheticalCount: 1,
  placed: [],
  projFactor: 1,
  simProgress: 0,
  setOpen: (open) => set({ open, playing: false, hypotheticalCount: 1, projFactor: 1, simProgress: 0 }),
  setSector: (sector) => set({ sector }),
  setMonths: (months) => set({ months: Math.max(0, Math.min(12, months)) }),
  setPlaying: (playing) => set({ playing }),
  setHypotheticalCount: (hypotheticalCount) =>
    set({ hypotheticalCount: Math.max(0, Math.min(20, hypotheticalCount)) }),
  addPlaced: (v) => set((s) => ({ placed: [...s.placed, { ...v, id: _pid++ }] })),
  removePlaced: (id) => set((s) => ({ placed: s.placed.filter((p) => p.id !== id) })),
  clearPlaced: () => set({ placed: [], hypotheticalCount: 0 }),
  setProjFactor: (projFactor) => set({ projFactor }),
  setSimProgress: (simProgress) => set({ simProgress }),
  reset: () => set({ playing: false, placed: [], hypotheticalCount: 1, months: 4, projFactor: 1, simProgress: 0 }),
}));

if (import.meta.env.DEV) (window as any).__scenarioStore = useScenarioStore;
