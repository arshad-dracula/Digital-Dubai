import { useEffect, useRef, useState, type RefObject } from "react";
import { bindViewer, bootInSpace, installCameraControls } from "../cesium/cameraControl";
import { createWorldTerrainSync, applyWorldTerrainWithWaterMask } from "../cesium/terrain";

/**
 * Mounts a Cesium.Viewer in the given container (Cesium comes from the
 * Sandcastle CDN global). Boots in space at a cinematic angle for the
 * globe-entry scene; the GlobeEntry component flies it into Dubai.
 * Loads an optional Gaussian splat tileset from VITE_CESIUM_TILESET_URL.
 */
export function useCesiumViewer(containerRef: RefObject<HTMLDivElement>) {
  const viewerRef = useRef<any>(null);
  const [viewer, setViewer] = useState<any>(null);

  useEffect(() => {
    if (!containerRef.current || viewerRef.current) return;

    const C = window.Cesium;
    if (!C) {
      console.error("Cesium is not loaded — check index.html script tag.");
      return;
    }

    const ionToken = import.meta.env.VITE_CESIUM_ION_TOKEN as string | undefined;
    if (ionToken) C.Ion.defaultAccessToken = ionToken;

    const terrain = ionToken ? createWorldTerrainSync(C) : undefined;

    const v = new C.Viewer(containerRef.current, {
      ...(terrain ? { terrain } : {}),
      msaaSamples: 1,
      requestRenderMode: true,
      maximumRenderTimeChange: Infinity,
      timeline: false,
      animation: false,
      baseLayerPicker: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      fullscreenButton: false,
      infoBox: false,
      selectionIndicator: false,
      creditContainer: document.createElement("div"),
    });
    v.scene.globe.depthTestAgainstTerrain = true;
    try {
      v.useBrowserRecommendedResolution = false;
      v.resolutionScale = 1.0;
    } catch (e) {
      console.warn("resolution setup failed:", e);
    }
    v.scene.renderError.addEventListener((_scene: any, err: any) => {
      console.warn("Cesium render error (non-fatal):", err?.message ?? err);
    });

    const canvas = v.scene.canvas;
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    canvas.addEventListener("contextmenu", onContextMenu);

    bindViewer(v);
    bootInSpace();
    installCameraControls();

    // Ensure Ion world terrain (with water mask) even if sync constructor path failed.
    if (ionToken && !terrain) {
      applyWorldTerrainWithWaterMask(v, C).catch((err) =>
        console.warn("Async world terrain water mask failed:", err),
      );
    }

    viewerRef.current = v;
    setViewer(v);
    if (import.meta.env.DEV) (window as any).__viewer = v;

    const renderTicker = window.setInterval(() => {
      if (!v.isDestroyed()) v.scene.requestRender();
    }, 33);

    const tilesetUrl = import.meta.env.VITE_CESIUM_TILESET_URL as string | undefined;
    if (tilesetUrl) {
      C.Cesium3DTileset.fromUrl(tilesetUrl)
        .then((tileset: any) => {
          if (!v.isDestroyed()) v.scene.primitives.add(tileset);
        })
        .catch((err: unknown) => console.warn("env tileset failed to load:", err));
    }

    return () => {
      clearInterval(renderTicker);
      canvas.removeEventListener("contextmenu", onContextMenu);
      if (!v.isDestroyed()) v.destroy();
      viewerRef.current = null;
      setViewer(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return viewer;
}

// Re-export the camera-control flights so existing imports keep working.
export { flyToCluster, flyToAerial } from "../cesium/cameraControl";

export const flyToVenue = (viewer: any, lng: number, lat: number) => {
  const C = window.Cesium;
  viewer.camera.flyTo({
    destination: C.Cartesian3.fromDegrees(lng, lat - 0.0022, 300),
    orientation: { heading: 0, pitch: C.Math.toRadians(-40), roll: 0 },
    duration: 2.0,
  });
};
