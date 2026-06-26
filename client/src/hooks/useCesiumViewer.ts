import { useEffect, useRef, useState, type RefObject } from "react";
import { bindViewer, bootInSpace, installPan } from "../cesium/cameraControl";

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

    const ionToken = import.meta.env.VITE_CESIUM_ION_TOKEN as string | undefined;
    if (ionToken) C.Ion.defaultAccessToken = ionToken;

    const v = new C.Viewer(containerRef.current, {
      // World terrain with animated water + vertex normals for shaded relief
      // (matches the Dubai-RE-Digital-Twin reference). Needs an Ion token;
      // falls back to the ellipsoid without one.
      ...(ionToken
        ? { terrain: C.Terrain.fromWorldTerrain({ requestWaterMask: true, requestVertexNormals: true }) }
        : {}),
      msaaSamples: 4,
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
      // Render Cesium's credit/attribution into a detached node so the
      // logo + "Data attribution" strip never shows in the UI.
      creditContainer: document.createElement("div"),
    });
    v.scene.globe.depthTestAgainstTerrain = true;
    // Prevent the red "rendering stopped" overlay — tile load errors are non-fatal
    v.scene.renderError.addEventListener((_scene: any, err: any) => {
      console.warn("Cesium render error (non-fatal):", err?.message ?? err);
    });
    // sun/moon shaders fail to compile on some software-WebGL stacks
    if (v.scene.sun) v.scene.sun.show = false;
    if (v.scene.moon) v.scene.moon.show = false;

    const canvas = v.scene.canvas;
    // Suppress context menu so right-drag pan doesn't pop it
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    canvas.addEventListener('contextmenu', onContextMenu);

    // Atmosphere / skybox baseline (lighting mode is swapped by cameraControl)
    try {
      if (v.scene.skyAtmosphere) {
        v.scene.skyAtmosphere.show = true;
        v.scene.skyAtmosphere.atmosphereLightIntensity = 10.0;
        v.scene.skyAtmosphere.atmosphereRayleighScaleHeight = 10000;
        v.scene.skyAtmosphere.atmosphereMieScaleHeight = 3200;
        v.scene.skyAtmosphere.atmosphereMieAnisotropy = 0.9;
      }
      v.scene.globe.showGroundAtmosphere = true;
      v.scene.fog.screenSpaceErrorFactor = 4.0;
      if (v.scene.skyBox) v.scene.skyBox.show = true;
    } catch (e) {
      console.warn("Atmosphere setup failed:", e);
    }

    // Wire the camera-control module, boot in space, and install pan.
    bindViewer(v);
    bootInSpace();
    installPan();

    viewerRef.current = v;
    setViewer(v);
    if (import.meta.env.DEV) (window as any).__viewer = v;

    // optional extra splat layer via env URL (loads alongside, no zoom)
    const tilesetUrl = import.meta.env.VITE_CESIUM_TILESET_URL as string | undefined;
    if (tilesetUrl) {
      C.Cesium3DTileset.fromUrl(tilesetUrl)
        .then((tileset: any) => {
          if (!v.isDestroyed()) v.scene.primitives.add(tileset);
        })
        .catch((err: unknown) => console.warn("env tileset failed to load:", err));
    }

    return () => {
      canvas.removeEventListener('contextmenu', onContextMenu);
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
    // near-building level, offset south so the venue stays centred in view
    destination: C.Cartesian3.fromDegrees(lng, lat - 0.0022, 300),
    orientation: { heading: 0, pitch: C.Math.toRadians(-40), roll: 0 },
    duration: 2.0,
  });
};
