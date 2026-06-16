import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Mounts a Cesium.Viewer in the given container (Cesium comes from the
 * Sandcastle CDN global). Loads the Gaussian splat tileset from
 * VITE_CESIUM_TILESET_URL when provided; otherwise parks the camera over
 * Dubai so the overlay layers are still visible during development.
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
      // World terrain needs an Ion token; fall back to the ellipsoid without one
      ...(ionToken ? { terrain: C.Terrain.fromWorldTerrain() } : {}),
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
    });
    v.scene.globe.depthTestAgainstTerrain = true;
    // Prevent the red "rendering stopped" overlay — tile load errors are non-fatal
    v.scene.renderError.addEventListener((_scene: any, err: any) => {
      console.warn("Cesium render error (non-fatal):", err?.message ?? err);
    });
    // sun/moon shaders fail to compile on some software-WebGL stacks
    if (v.scene.sun) v.scene.sun.show = false;
    if (v.scene.moon) v.scene.moon.show = false;

    // Middle mouse button → pan via custom handler
    // Remove MIDDLE_DRAG from tilt so it doesn't conflict
    const ctrl = v.scene.screenSpaceCameraController;
    ctrl.tiltEventTypes = [
      { eventType: C.CameraEventType.LEFT_DRAG, modifier: C.KeyboardEventModifier.CTRL },
      { eventType: C.CameraEventType.RIGHT_DRAG, modifier: C.KeyboardEventModifier.SHIFT },
    ];

    // Custom middle-drag pan: compute world-space delta each frame and
    // translate camera.position so the globe point under the cursor stays put.
    const canvas = v.scene.canvas;
    let panActive = false;
    let panPrevX = 0;
    let panPrevY = 0;

    const onMiddleDown = (e: MouseEvent) => {
      if (e.button !== 1 && e.button !== 2) return;
      e.preventDefault();
      panActive = true;
      panPrevX = e.offsetX;
      panPrevY = e.offsetY;
    };
    const onPanMove = (e: MouseEvent) => {
      if (!panActive || v.isDestroyed()) return;
      const prev = new C.Cartesian2(panPrevX, panPrevY);
      const curr = new C.Cartesian2(e.offsetX, e.offsetY);
      const ray1 = v.camera.getPickRay(prev);
      const ray2 = v.camera.getPickRay(curr);
      if (ray1 && ray2) {
        const p1 = v.scene.globe.pick(ray1, v.scene);
        const p2 = v.scene.globe.pick(ray2, v.scene);
        if (p1 && p2) {
          const delta = C.Cartesian3.subtract(p1, p2, new C.Cartesian3());
          C.Cartesian3.add(v.camera.position, delta, v.camera.position);
        }
      }
      panPrevX = e.offsetX;
      panPrevY = e.offsetY;
    };
    const onMiddleUp = (e: MouseEvent) => {
      if (e.button !== 1 && e.button !== 2) return;
      panActive = false;
    };

    // Suppress context menu so right-drag pan doesn't pop it
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    canvas.addEventListener('contextmenu', onContextMenu);

    canvas.addEventListener('mousedown', onMiddleDown);
    canvas.addEventListener('mousemove', onPanMove);
    window.addEventListener('mouseup', onMiddleUp);

    // Atmosphere & skybox
    try {
      if (v.scene.skyAtmosphere) {
        v.scene.skyAtmosphere.show = true;
        v.scene.skyAtmosphere.atmosphereLightIntensity = 10.0;
        v.scene.skyAtmosphere.atmosphereRayleighScaleHeight = 10000;
        v.scene.skyAtmosphere.atmosphereMieScaleHeight = 3200;
        v.scene.skyAtmosphere.atmosphereMieAnisotropy = 0.9;
      }
      v.scene.globe.showGroundAtmosphere = true;
      v.scene.fog.enabled = true;
      v.scene.fog.density = 2.0e-4;
      v.scene.fog.screenSpaceErrorFactor = 4.0;
      if (v.scene.skyBox) v.scene.skyBox.show = true;
    } catch (e) {
      console.warn("Atmosphere setup failed:", e);
    }
    viewerRef.current = v;
    setViewer(v);
    if (import.meta.env.DEV) (window as any).__viewer = v;

    // start at the aerial overview — NNW heading centres all three clusters
    // in the unobstructed part of the screen (filter panel left, bottom panels)
    v.camera.setView({
      destination: C.Cartesian3.fromDegrees(55.20, 24.92, 38000),
      orientation: { heading: C.Math.toRadians(0), pitch: C.Math.toRadians(-60), roll: 0 },
    });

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
      canvas.removeEventListener('mousedown', onMiddleDown);
      canvas.removeEventListener('mousemove', onPanMove);
      window.removeEventListener('mouseup', onMiddleUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
      if (!v.isDestroyed()) v.destroy();
      viewerRef.current = null;
      setViewer(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return viewer;
}

export const flyToCluster = (
  viewer: any, lng: number, lat: number, altitude: number,
  headingDeg = 0, pitchDeg = -55, orbit = true
) => {
  const C = window.Cesium;
  const pivot = C.Cartesian3.fromDegrees(lng, lat, 0);
  viewer.camera.flyTo({
    destination: C.Cartesian3.fromDegrees(lng, lat, altitude),
    orientation: { heading: C.Math.toRadians(headingDeg), pitch: C.Math.toRadians(pitchDeg), roll: 0 },
    duration: 2.5,
    complete: () => {
      if (viewer.isDestroyed() || !orbit) return;
      viewer.camera.lookAt(
        pivot,
        new C.HeadingPitchRange(
          C.Math.toRadians(headingDeg),
          C.Math.toRadians(pitchDeg),
          altitude * 0.7
        )
      );
    },
  });
};

export const flyToVenue = (viewer: any, lng: number, lat: number) => {
  const C = window.Cesium;
  viewer.camera.flyTo({
    // near-building level, offset south so the venue stays centred in view
    destination: C.Cartesian3.fromDegrees(lng, lat - 0.0022, 300),
    orientation: { heading: 0, pitch: C.Math.toRadians(-40), roll: 0 },
    duration: 2.0,
  });
};
