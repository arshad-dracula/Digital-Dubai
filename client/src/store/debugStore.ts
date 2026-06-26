import { create } from "zustand";
import { CLUSTER_CAMERA } from "../types";

export interface ClusterCam {
  lng: number;
  lat: number;
  altitude: number;
  heading: number;
  pitch: number;
}

interface DebugStore {
  // Appearance
  outlineColor: string;
  fillAlpha: number;
  // Cluster camera overrides (merges over CLUSTER_CAMERA defaults)
  clusterCameras: Record<string, ClusterCam>;
  // Overview / aerial camera
  overviewCam: ClusterCam;
  // Landmark camera offset
  landmarkPitchDeg: number;
  landmarkHeadingDeg: number;
  landmarkDistFactor: number;
  // Terrain / Imagery
  terrainMode: "world" | "flat";
  imageryMode: "default" | "bing-roads" | "osm" | "esri" | "dark" | "light";

  setOutlineColor: (c: string) => void;
  setFillAlpha: (a: number) => void;
  setClusterCamera: (cluster: string, cam: Partial<ClusterCam>) => void;
  setOverviewCam: (cam: Partial<ClusterCam>) => void;
  setLandmarkCamOffset: (o: Partial<Pick<DebugStore, "landmarkPitchDeg" | "landmarkHeadingDeg" | "landmarkDistFactor">>) => void;
  setTerrainMode: (m: "world" | "flat") => void;
  setImageryMode: (m: "default" | "bing-roads" | "osm" | "esri" | "dark" | "light") => void;
  overlayHeight: number;
  drawnPolygons: Record<string, [number, number][]>;
  drawingZone: string | null;
  drawingPoints: [number, number][];
  setOverlayHeight: (h: number) => void;
  saveDrawnPolygon: (zone: string, ring: [number, number][]) => void;
  clearDrawnPolygon: (zone: string) => void;
  startDrawing: (zone: string) => void;
  addDrawingPoint: (pt: [number, number]) => void;
  finishDrawing: () => void;
  cancelDrawing: () => void;
}

const defaultCams: Record<string, ClusterCam> = Object.fromEntries(
  Object.entries(CLUSTER_CAMERA).map(([k, v]) => [
    k,
    { lng: v.lng, lat: v.lat, altitude: v.altitude, heading: (v as any).heading ?? 0, pitch: -45 },
  ])
);

export const useDebugStore = create<DebugStore>((set) => ({
  outlineColor: "#42A5F5",
  fillAlpha: 0.12,
  clusterCameras: defaultCams,
  overviewCam: { lng: 55.20, lat: 24.92, altitude: 38000, heading: 0, pitch: -60 },
  landmarkPitchDeg: -30,
  landmarkHeadingDeg: 20,
  // Camera distance from a landmark = factor × max(heightM, 100). Higher =
  // less zoom. Bumped from 3 so landmark clicks don't slam in too close.
  landmarkDistFactor: 5,
  terrainMode: "world",
  imageryMode: "default",
  overlayHeight: 50,
  drawnPolygons: {},
  drawingZone: null,
  drawingPoints: [],

  setOutlineColor: (outlineColor) => set({ outlineColor }),
  setFillAlpha: (fillAlpha) => set({ fillAlpha }),
  setClusterCamera: (cluster, cam) =>
    set((s) => ({
      clusterCameras: {
        ...s.clusterCameras,
        [cluster]: { ...s.clusterCameras[cluster], ...cam },
      },
    })),
  setOverviewCam: (cam) =>
    set((s) => ({ overviewCam: { ...s.overviewCam, ...cam } })),
  setLandmarkCamOffset: (o) => set((s) => ({ ...s, ...o })),
  setTerrainMode: (terrainMode) => set({ terrainMode }),
  setImageryMode: (imageryMode) => set({ imageryMode }),
  setOverlayHeight: (overlayHeight) => set({ overlayHeight }),
  saveDrawnPolygon: (zone, ring) =>
    set((s) => ({ drawnPolygons: { ...s.drawnPolygons, [zone]: ring } })),
  clearDrawnPolygon: (zone) =>
    set((s) => {
      const { [zone]: _, ...rest } = s.drawnPolygons;
      return { drawnPolygons: rest };
    }),
  startDrawing: (zone) => set({ drawingZone: zone, drawingPoints: [] }),
  addDrawingPoint: (pt) =>
    set((s) => ({ drawingPoints: [...s.drawingPoints, pt] })),
  finishDrawing: () =>
    set((s) => {
      if (!s.drawingZone || s.drawingPoints.length < 3) return { drawingZone: null, drawingPoints: [] };
      return {
        drawnPolygons: { ...s.drawnPolygons, [s.drawingZone]: s.drawingPoints },
        drawingZone: null,
        drawingPoints: [],
      };
    }),
  cancelDrawing: () => set({ drawingZone: null, drawingPoints: [] }),
}));
