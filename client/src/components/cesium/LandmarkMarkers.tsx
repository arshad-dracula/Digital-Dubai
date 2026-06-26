import { useEffect, useRef } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useFilterStore } from "../../store/filterStore";
import { useDebugStore } from "../../store/debugStore";
import { setOrbitPivot, clearOrbitPivot, flyToCluster } from "../../cesium/cameraControl";
import { CATEGORY_COLORS } from "../../types";
import { LANDMARKS, CATEGORY_ICONS, getLandmarkCategories } from "../../data/landmarks";

const fmtK = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : `${(n / 1_000).toFixed(0)}K`;

// Teardrop pin with the category emoji icon on a white disc, color-coded by
// the venue's primary category.
function makePinSvg(color: string, icon: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="56" viewBox="0 0 40 56">
    <defs>
      <filter id="s" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#000" flood-opacity="0.5"/>
      </filter>
    </defs>
    <g filter="url(#s)">
      <circle cx="20" cy="18" r="16" fill="${color}" stroke="white" stroke-width="2.5"/>
      <path d="M12,30 Q11,34 20,52 Q29,34 28,30 Q24.5,33 20,33.5 Q15.5,33 12,30Z" fill="${color}"/>
    </g>
    <circle cx="20" cy="18" r="11" fill="white" opacity="0.95"/>
    <text x="20" y="19" font-size="14" text-anchor="middle" dominant-baseline="central">${icon}</text>
  </svg>`;
}

const PIN_CACHE = new Map<string, string>();
function getPinUrl(color: string, icon: string): string {
  const key = `${color}|${icon}`;
  if (!PIN_CACHE.has(key)) {
    PIN_CACHE.set(key, `data:image/svg+xml,${encodeURIComponent(makePinSvg(color, icon))}`);
  }
  return PIN_CACHE.get(key)!;
}

const CATEGORY_COLORS_MAP: Record<string, string> = {
  ...CATEGORY_COLORS,
  Entertainment: "#7C3AED",
};

/**
 * POC landmark pins for the active cluster. Each pin is color-coded by
 * category with the name and spend shown in stacked label pills. Clicking
 * a pin opens the LandmarkPanel on the right.
 */
// Minimum display altitude so low-rise POIs still show pins above terrain
const MIN_PIN_ALT = 30;

export function LandmarkMarkers({ viewer }: { viewer: any }) {
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const activeLandmark = useVenueStore((s) => s.activeLandmark);
  const phase = useVenueStore((s) => s.phase);
  const setActiveLandmark = useVenueStore((s) => s.setActiveLandmark);
  const clusterCameras = useDebugStore((s) => s.clusterCameras);
  const visible = useFilterStore((s) => s.layers.flags);
  const categoryFilter = useFilterStore((s) => s.filters.categories);
  const billboardsRef = useRef<any>(null);
  const labelsRef = useRef<any>(null);
  const prevLandmarkRef = useRef<typeof activeLandmark>(null);

  // Fly to a clicked landmark — frame it, then pivot the camera around the pin
  // so left-drag orbits it. Shared by both pin clicks and left-panel clicks
  // (both just set activeLandmark; this effect performs the flight).
  useEffect(() => {
    const had = prevLandmarkRef.current;
    prevLandmarkRef.current = activeLandmark;
    if (phase !== "aerial" || !viewer || viewer.isDestroyed()) return;
    const C = window.Cesium;

    // landmark selected (and changed) → zoom in to it
    if (activeLandmark && had?.id !== activeLandmark.id) {
      const lm = activeLandmark;
      const { landmarkPitchDeg, landmarkHeadingDeg, landmarkDistFactor } = useDebugStore.getState();
      const center = C.Cartesian3.fromDegrees(lm.lng, lm.lat, lm.heightM * 0.5);
      const hpr = new C.HeadingPitchRange(
        C.Math.toRadians(landmarkHeadingDeg),
        C.Math.toRadians(landmarkPitchDeg),
        landmarkDistFactor * Math.max(lm.heightM, 100)
      );
      clearOrbitPivot();
      const pinPivot = C.Cartesian3.fromDegrees(lm.lng, lm.lat, 0);
      viewer.camera.flyToBoundingSphere(
        new C.BoundingSphere(center, Math.max(lm.heightM * 1.5, 150)),
        {
          duration: 1.8,
          offset: hpr,
          complete: () => { if (!viewer.isDestroyed()) setOrbitPivot(pinPivot); },
        }
      );
      return;
    }

    // landmark panel closed (→ null) while a cluster is active: fly back out
    if (had && !activeLandmark && activeCluster) {
      const cam = clusterCameras[activeCluster];
      if (cam) flyToCluster(cam.lng, cam.lat, cam.altitude, cam.heading ?? 0, cam.pitch ?? -55);
    }
  }, [activeLandmark, activeCluster, phase, clusterCameras, viewer]);

  useEffect(() => {
    if (!viewer) return;
    const C = window.Cesium;
    const billboards = new C.BillboardCollection({ scene: viewer.scene });
    const labels = new C.LabelCollection({ scene: viewer.scene });
    viewer.scene.primitives.add(billboards);
    viewer.scene.primitives.add(labels);
    billboardsRef.current = billboards;
    labelsRef.current = labels;

    const handler = new C.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((movement: any) => {
      const picked = viewer.scene.pick(movement.position);
      const lm = picked?.id?._landmark;
      // Just select — the activeLandmark effect performs the fly-to so pin
      // clicks and left-panel clicks share identical zoom behaviour.
      if (lm) setActiveLandmark(lm);
    }, C.ScreenSpaceEventType.LEFT_CLICK);

    // hover cursor
    handler.setInputAction((movement: any) => {
      const picked = viewer.scene.pick(movement.endPosition);
      viewer.scene.canvas.style.cursor = picked?.id?._landmark ? "pointer" : "default";
    }, C.ScreenSpaceEventType.MOUSE_MOVE);

    return () => {
      handler.destroy();
      if (!viewer.isDestroyed()) {
        viewer.scene.primitives.remove(billboards);
        viewer.scene.primitives.remove(labels);
      }
      billboardsRef.current = null;
      labelsRef.current = null;
    };
  }, [viewer, setActiveLandmark]);

  useEffect(() => {
    const bb = billboardsRef.current;
    const lbl = labelsRef.current;
    if (!bb || !viewer) return;
    const C = window.Cesium;
    bb.removeAll();
    lbl.removeAll();

    // Filter pins to the active cluster and the selected category filter
    // (a venue shows if ANY of its categories is selected; empty = all).
    const shown = activeCluster
      ? LANDMARKS.filter(
          (l) =>
            l.cluster === activeCluster &&
            (categoryFilter.length === 0 ||
              getLandmarkCategories(l).some((c) => categoryFilter.includes(c)))
        )
      : [];

    const shouldShow = visible && shown.length > 0;
    bb.show = shouldShow;
    lbl.show = shouldShow;
    if (!shouldShow) return;

    const addPins = (terrainHeights: number[]) => {
      if (bb.isDestroyed?.()) return;
      bb.removeAll();
      lbl.removeAll();
      for (let i = 0; i < shown.length; i++) {
        const lm = shown[i];
        const color = CATEGORY_COLORS_MAP[lm.category] ?? "#607D8B";
        const icon = CATEGORY_ICONS[lm.category] ?? "📍";
        const terrainH = terrainHeights[i] ?? 0;
        const alt = terrainH + Math.max(lm.heightM + 15, MIN_PIN_ALT);
        const pos = C.Cartesian3.fromDegrees(lm.lng, lm.lat, alt);

        bb.add({
          position: pos,
          image: getPinUrl(color, icon),
          width: 40,
          height: 56,
          verticalOrigin: C.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          id: { _landmark: lm },
        });

        lbl.add({
          position: pos,
          id: { _landmark: lm },
          text: lm.name,
          font: "600 12px ui-sans-serif, system-ui",
          fillColor: C.Color.WHITE,
          showBackground: true,
          backgroundColor: C.Color.fromCssColorString("#0d1117").withAlpha(0.92),
          backgroundPadding: new C.Cartesian2(8, 5),
          pixelOffset: new C.Cartesian2(0, -68),
          verticalOrigin: C.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance: new C.NearFarScalar(200, 1.1, 3000, 0.7),
        });

        lbl.add({
          position: pos,
          id: { _landmark: lm },
          text: `AED ${fmtK(lm.totalSpend)}`,
          font: "700 11px ui-sans-serif, system-ui",
          fillColor: C.Color.fromCssColorString(color),
          showBackground: true,
          backgroundColor: C.Color.fromCssColorString("#0d1117").withAlpha(0.92),
          backgroundPadding: new C.Cartesian2(8, 4),
          pixelOffset: new C.Cartesian2(0, -50),
          verticalOrigin: C.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance: new C.NearFarScalar(200, 1.1, 3000, 0.7),
        });
      }
      viewer.scene.requestRender?.();
    };

    // Sample terrain heights for accurate pin placement
    const cartographics = shown.map((lm) => C.Cartographic.fromDegrees(lm.lng, lm.lat));
    C.sampleTerrainMostDetailed(viewer.terrainProvider, cartographics)
      .then((updated: any[]) => {
        addPins(updated.map((c: any) => c.height ?? 0));
      })
      .catch(() => {
        addPins(shown.map(() => 0));
      });
  }, [viewer, activeCluster, visible, categoryFilter]);

  return null;
}
