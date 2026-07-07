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
  months: number;     // current projection month (also the play head), 0–12
  playing: boolean;
  placing: boolean;   // next map clicks drop venues of the selected sector
  placed: PlacedVenue[];
  /** Live projection multiplier (1 = today) for the current month — drives hover. */
  projFactor: number;
  /** Adoption ramp 0..1 at the current month (0 = no active scenario) — drives heatmap blooming. */
  simProgress: number;
  setOpen: (v: boolean) => void;
  setSector: (s: Sector) => void;
  setMonths: (m: number) => void;
  setPlaying: (p: boolean) => void;
  setPlacing: (p: boolean) => void;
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
  placing: false,
  placed: [],
  projFactor: 1,
  simProgress: 0,
  setOpen: (open) =>
    set((s) => ({
      open,
      playing: false,
      placing: false,
      projFactor: 1,
      simProgress: 0,
      placed: open ? s.placed : [],
    })),
  setSector: (sector) => set({ sector }),
  setMonths: (months) => set({ months: Math.max(0, Math.min(12, months)) }),
  setPlaying: (playing) => set({ playing }),
  setPlacing: (placing) => set({ placing }),
  // Placing stays armed so several venues can be dropped without re-toggling.
  addPlaced: (v) => set((s) => ({ placed: [...s.placed, { ...v, id: _pid++ }] })),
  removePlaced: (id) => set((s) => ({ placed: s.placed.filter((p) => p.id !== id) })),
  clearPlaced: () => set({ placed: [] }),
  setProjFactor: (projFactor) => set({ projFactor }),
  setSimProgress: (simProgress) => set({ simProgress }),
  reset: () => set({ playing: false, placing: false, placed: [], months: 4, projFactor: 1, simProgress: 0 }),
}));

if (import.meta.env.DEV) (window as any).__scenarioStore = useScenarioStore;
