import { useEffect, useRef } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useLightingStore } from "../../store/lightingStore";
import { reapplyBasemapGrading } from "../../cesium/sceneLighting";
import type { LightingViewKey } from "../../data/lighting_config";

function viewForScene(phase: "globe" | "aerial", activeCluster: string | null): LightingViewKey {
  if (phase === "globe") return "globe";
  if (activeCluster) return "cluster";
  return "aerial";
}

/**
 * Keeps Cesium lighting in sync with scene phase (globe / aerial / cluster) and
 * re-applies basemap grading when imagery layers finish loading.
 */
export function LightingSync({ viewer }: { viewer: any }) {
  const phase = useVenueStore((s) => s.phase);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const setViewer = useLightingStore((s) => s.setViewer);
  const syncSceneView = useLightingStore((s) => s.syncSceneView);
  const reapplyTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const prevSceneViewRef = useRef<LightingViewKey | null>(null);

  useEffect(() => {
    setViewer(viewer);
    return () => setViewer(null);
  }, [viewer, setViewer]);

  useEffect(() => {
    if (!viewer) return;
    const next = viewForScene(phase, activeCluster);
    const prev = prevSceneViewRef.current;
    prevSceneViewRef.current = next;
    // First mount: apply instantly. Later: gradual cross-fade.
    syncSceneView(next, prev === null ? { instant: true } : undefined);
  }, [viewer, phase, activeCluster, syncSceneView]);

  // Re-apply grading when imagery layers appear (do not reload preset — that resets config).
  useEffect(() => {
    if (!viewer) return;
    const layers = viewer.scene.imageryLayers;

    const scheduleReapply = () => {
      clearTimeout(reapplyTimerRef.current);
      reapplyTimerRef.current = setTimeout(() => {
        const { presets, sceneView } = useLightingStore.getState();
        reapplyBasemapGrading(viewer, presets[sceneView]);
      }, 50);
    };

    layers.layerAdded.addEventListener(scheduleReapply);
    if (layers.length > 0) scheduleReapply();

    return () => {
      clearTimeout(reapplyTimerRef.current);
      layers.layerAdded.removeEventListener(scheduleReapply);
    };
  }, [viewer, syncSceneView]);

  return null;
}
