import { create } from "zustand";
import type { AggregatedVenue, ClusterSummary, GlobalSummary } from "../types";
import type { Landmark } from "../data/landmarks";

/** 'globe' = cinematic space-entry scene; 'aerial' = inside the Dubai view. */
export type ScenePhase = "globe" | "aerial";

interface VenueStore {
  venues: AggregatedVenue[];
  clusters: ClusterSummary[];
  summary: GlobalSummary | null;
  activeCluster: string | null;
  hoveredCluster: string | null;
  activeVenue: AggregatedVenue | null;
  activeLandmark: Landmark | null;
  hoveredLandmark: Landmark | null;
  loading: boolean;
  /** Cinematic scene phase. Starts on the globe; entering flies into Dubai. */
  phase: ScenePhase;
  /** Drives the staggered UI fade-in once we're inside the Dubai view. */
  appReady: boolean;
  /** True while drawing a custom zone polygon on the map. */
  areaDrawing: boolean;
  setVenues: (v: AggregatedVenue[]) => void;
  setClusters: (c: ClusterSummary[]) => void;
  setSummary: (s: GlobalSummary) => void;
  setActiveCluster: (c: string | null) => void;
  setHoveredCluster: (c: string | null) => void;
  setActiveVenue: (v: AggregatedVenue | null) => void;
  setActiveLandmark: (l: Landmark | null) => void;
  setHoveredLandmark: (l: Landmark | null) => void;
  /** Select a venue and its cluster together (marker click). */
  selectVenue: (v: AggregatedVenue) => void;
  setLoading: (l: boolean) => void;
  setPhase: (p: ScenePhase) => void;
  setAppReady: (r: boolean) => void;
  setAreaDrawing: (drawing: boolean) => void;
}

export const useVenueStore = create<VenueStore>((set) => ({
  venues: [],
  clusters: [],
  summary: null,
  activeCluster: null,
  hoveredCluster: null,
  activeVenue: null,
  activeLandmark: null,
  hoveredLandmark: null,
  loading: false,
  phase: "globe",
  appReady: false,
  areaDrawing: false,
  setVenues: (venues) => set({ venues }),
  setClusters: (clusters) => set({ clusters }),
  setSummary: (summary) => set({ summary }),
  setActiveCluster: (activeCluster) => set({ activeCluster, hoveredCluster: null, activeVenue: null, activeLandmark: null }),
  setHoveredCluster: (hoveredCluster) => set({ hoveredCluster }),
  setActiveVenue: (activeVenue) => set({ activeVenue }),
  setActiveLandmark: (activeLandmark) => set({ activeLandmark }),
  setHoveredLandmark: (hoveredLandmark) => set({ hoveredLandmark }),
  selectVenue: (venue) => set({ activeCluster: venue.cluster, activeVenue: venue }),
  setLoading: (loading) => set({ loading }),
  setPhase: (phase) => set({ phase }),
  setAppReady: (appReady) => set({ appReady }),
  setAreaDrawing: (areaDrawing) => set({ areaDrawing }),
}));

if (import.meta.env.DEV) (window as any).__venueStore = useVenueStore;
