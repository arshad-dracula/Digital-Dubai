import { create } from "zustand";

import { CLUSTER_AREAS, CLUSTER_CAMERA } from "../types";



export interface ClusterCam {

  lng: number;

  lat: number;

  altitude: number;

  heading: number;

  pitch: number;

}



const DRAWN_POLYGONS_KEY = "digital-dubai-drawn-cluster-polygons";



const defaultZoneColors = Object.fromEntries(

  CLUSTER_AREAS.map((a) => [a.displayName, a.color]),

);



function cloneRing(ring: [number, number][]): [number, number][] {

  return ring.map(([lng, lat]) => [lng, lat] as [number, number]);

}



function loadDrawnPolygons(): Record<string, [number, number][]> {

  try {

    const raw = localStorage.getItem(DRAWN_POLYGONS_KEY);

    if (!raw) return {};

    const parsed = JSON.parse(raw) as Record<string, unknown>;

    const out: Record<string, [number, number][]> = {};

    for (const [zone, ring] of Object.entries(parsed)) {

      if (!Array.isArray(ring) || ring.length < 3) continue;

      const pts = ring

        .filter((p): p is [number, number] => Array.isArray(p) && p.length === 2)

        .map(([lng, lat]) => [Number(lng), Number(lat)] as [number, number]);

      if (pts.length >= 3) out[zone] = pts;

    }

    return out;

  } catch {

    return {};

  }

}



function persistDrawnPolygons(drawnPolygons: Record<string, [number, number][]>) {

  try {

    localStorage.setItem(DRAWN_POLYGONS_KEY, JSON.stringify(drawnPolygons));

  } catch {

    // ignore quota / private mode

  }

}



interface DebugStore {

  // Appearance

  outlineColor: string;

  fillAlpha: number;

  /** Per-zone outline/fill colour (displayName → hex). Does not affect Gaussian splats. */

  clusterZoneColors: Record<string, string>;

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

  setClusterZoneColor: (displayName: string, color: string) => void;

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

  clusterZoneColors: { ...defaultZoneColors },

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

  drawnPolygons: loadDrawnPolygons(),

  drawingZone: null,

  drawingPoints: [],



  setOutlineColor: (outlineColor) => set({ outlineColor }),

  setFillAlpha: (fillAlpha) => set({ fillAlpha }),

  setClusterZoneColor: (displayName, color) =>

    set((s) => ({

      clusterZoneColors: { ...s.clusterZoneColors, [displayName]: color },

    })),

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

    set((s) => {

      const drawnPolygons = { ...s.drawnPolygons, [zone]: cloneRing(ring) };

      persistDrawnPolygons(drawnPolygons);

      return { drawnPolygons };

    }),

  clearDrawnPolygon: (zone) =>

    set((s) => {

      const { [zone]: _, ...rest } = s.drawnPolygons;

      persistDrawnPolygons(rest);

      return { drawnPolygons: rest };

    }),

  startDrawing: (zone) => set({ drawingZone: zone, drawingPoints: [] }),

  addDrawingPoint: (pt) =>

    set((s) => ({ drawingPoints: [...s.drawingPoints, pt] })),

  finishDrawing: () =>

    set((s) => {

      if (!s.drawingZone || s.drawingPoints.length < 3) {

        return { drawingZone: null, drawingPoints: [] };

      }

      const ring = cloneRing(s.drawingPoints);

      const drawnPolygons = { ...s.drawnPolygons, [s.drawingZone]: ring };

      persistDrawnPolygons(drawnPolygons);

      return {

        drawnPolygons,

        drawingZone: null,

        drawingPoints: [],

      };

    }),

  cancelDrawing: () => set({ drawingZone: null, drawingPoints: [] }),

}));


