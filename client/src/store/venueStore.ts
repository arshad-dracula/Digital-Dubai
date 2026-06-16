import { create } from "zustand";
import type { AggregatedVenue, ClusterSummary, GlobalSummary } from "../types";
import type { Landmark } from "../data/landmarks";

interface VenueStore {
  venues: AggregatedVenue[];
  clusters: ClusterSummary[];
  summary: GlobalSummary | null;
  activeCluster: string | null;
  activeVenue: AggregatedVenue | null;
  activeLandmark: Landmark | null;
  loading: boolean;
  setVenues: (v: AggregatedVenue[]) => void;
  setClusters: (c: ClusterSummary[]) => void;
  setSummary: (s: GlobalSummary) => void;
  setActiveCluster: (c: string | null) => void;
  setActiveVenue: (v: AggregatedVenue | null) => void;
  setActiveLandmark: (l: Landmark | null) => void;
  /** Select a venue and its cluster together (marker click). */
  selectVenue: (v: AggregatedVenue) => void;
  setLoading: (l: boolean) => void;
}

export const useVenueStore = create<VenueStore>((set) => ({
  venues: [],
  clusters: [],
  summary: null,
  activeCluster: null,
  activeVenue: null,
  activeLandmark: null,
  loading: false,
  setVenues: (venues) => set({ venues }),
  setClusters: (clusters) => set({ clusters }),
  setSummary: (summary) => set({ summary }),
  setActiveCluster: (activeCluster) => set({ activeCluster, activeVenue: null, activeLandmark: null }),
  setActiveVenue: (activeVenue) => set({ activeVenue }),
  setActiveLandmark: (activeLandmark) => set({ activeLandmark }),
  selectVenue: (venue) => set({ activeCluster: venue.cluster, activeVenue: venue }),
  setLoading: (loading) => set({ loading }),
}));

if (import.meta.env.DEV) (window as any).__venueStore = useVenueStore;
