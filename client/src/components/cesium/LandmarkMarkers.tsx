import { useEffect, useRef, useState } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useFilterStore } from "../../store/filterStore";
import { useDebugStore } from "../../store/debugStore";
import { clearOrbitPivot, flyToCluster, setOrbitPivot } from "../../cesium/cameraControl";
import {
  pinOffsetAboveRoof,
  roofHeightMeters,
  sampleLandmarkPinAltitudes,
} from "../../cesium/landmarkHeight";
import { CATEGORY_COLORS } from "../../types";
import { LANDMARKS, getLandmarkCategories } from "../../data/landmarks";

// Marker: a glowing category-coloured dot at the top with a vertical stem that
// fades out toward the bottom (anchored at the dot, hanging down to the ground).
function makeGlowDotSvg(color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="74" viewBox="0 0 34 74">
    <defs>
      <radialGradient id="g" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.55"/>
        <stop offset="55%" stop-color="${color}" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="stem" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect x="15.2" y="17" width="3.6" height="57" fill="url(#stem)"/>
    <circle cx="17" cy="17" r="16" fill="url(#g)"/>
    <circle cx="17" cy="17" r="6.5" fill="${color}" stroke="white" stroke-width="2"/>
  </svg>`;
}

const PIN_CACHE = new Map<string, string>();
function getPinUrl(color: string): string {
  if (!PIN_CACHE.has(color)) {
    PIN_CACHE.set(color, `data:image/svg+xml,${encodeURIComponent(makeGlowDotSvg(color))}`);
  }
  return PIN_CACHE.get(color)!;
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
export function LandmarkMarkers({ viewer }: { viewer: any }) {
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const activeLandmark = useVenueStore((s) => s.activeLandmark);
  const hoveredLandmark = useVenueStore((s) => s.hoveredLandmark);
  const phase = useVenueStore((s) => s.phase);
  const setActiveLandmark = useVenueStore((s) => s.setActiveLandmark);
  const clusterCameras = useDebugStore((s) => s.clusterCameras);
  const visible = useFilterStore((s) => s.layers.flags);
  const categoryFilter = useFilterStore((s) => s.filters.categories);
  const billboardsRef = useRef<any>(null);
  const labelsRef = useRef<any>(null);
  const prevLandmarkRef = useRef<typeof activeLandmark>(null);
  const pinAltitudesRef = useRef<number[]>([]);
  const shownLandmarksRef = useRef<typeof LANDMARKS>([]);
  const [altReady, setAltReady] = useState(0);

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
      const roofH = lm.heightM;
      const center = C.Cartesian3.fromDegrees(lm.lng, lm.lat, roofH * 0.55);
      const hpr = new C.HeadingPitchRange(
        C.Math.toRadians(landmarkHeadingDeg),
        C.Math.toRadians(landmarkPitchDeg),
        landmarkDistFactor * Math.max(roofH, 100)
      );
      clearOrbitPivot();
      viewer.camera.flyToBoundingSphere(
        new C.BoundingSphere(center, Math.max(roofH * 1.5, 150)),
        {
          duration: 1.8,
          offset: hpr,
          complete: () => {
            if (!viewer.isDestroyed()) setOrbitPivot(center, hpr);
          },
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

    // hover → surface the landmark's details (drives the floating 3D card)
    handler.setInputAction((movement: any) => {
      const picked = viewer.scene.pick(movement.endPosition);
      const lm = picked?.id?._landmark ?? null;
      viewer.scene.canvas.style.cursor = lm ? "pointer" : "default";
      const cur = useVenueStore.getState().hoveredLandmark;
      if (cur?.id !== lm?.id) useVenueStore.getState().setHoveredLandmark(lm);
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
    if (!bb || !viewer) return;

    const shown = activeCluster
      ? LANDMARKS.filter(
          (l) =>
            l.cluster === activeCluster &&
            (categoryFilter.length === 0 ||
              getLandmarkCategories(l).some((c) => categoryFilter.includes(c)))
        )
      : [];

    shownLandmarksRef.current = shown;
    const shouldShow = visible && shown.length > 0;
    bb.show = shouldShow;
    if (labelsRef.current) labelsRef.current.show = shouldShow;
    if (!shouldShow) {
      bb.removeAll();
      labelsRef.current?.removeAll();
      pinAltitudesRef.current = [];
      return;
    }

    sampleLandmarkPinAltitudes(viewer, shown)
      .then((altitudes) => {
        pinAltitudesRef.current = altitudes;
        setAltReady((n) => n + 1);
      })
      .catch(() => {
        pinAltitudesRef.current = shown.map(
          (lm) => roofHeightMeters(0, lm.heightM) + pinOffsetAboveRoof(lm.heightM),
        );
        setAltReady((n) => n + 1);
      });
  }, [viewer, activeCluster, visible, categoryFilter]);

  useEffect(() => {
    const bb = billboardsRef.current;
    const lbl = labelsRef.current;
    if (!bb || !lbl || !viewer) return;
    const C = window.Cesium;

    const landmarks = shownLandmarksRef.current;
    const altitudes = pinAltitudesRef.current;
    if (!landmarks.length || altitudes.length !== landmarks.length) return;

    bb.removeAll();
    lbl.removeAll();

    const focusId = activeLandmark?.id ?? hoveredLandmark?.id ?? null;

    for (let i = 0; i < landmarks.length; i++) {
      const lm = landmarks[i];
      const color = CATEGORY_COLORS_MAP[lm.category] ?? "#607D8B";
      const pos = C.Cartesian3.fromDegrees(lm.lng, lm.lat, altitudes[i]);
      const isActive = activeLandmark?.id === lm.id;
      const isHovered = hoveredLandmark?.id === lm.id;
      const isFocus = lm.id === focusId;
      const showLabel = !focusId || isFocus;

      bb.add({
        position: pos,
        image: getPinUrl(color),
        width: 34,
        height: 74,
        verticalOrigin: C.VerticalOrigin.TOP,
        pixelOffset: new C.Cartesian2(0, -17),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        id: { _landmark: lm },
      });

      if (!showLabel) continue;

      const labelBg = isActive
        ? C.Color.fromCssColorString("#00D4AA").withAlpha(0.95)
        : isHovered
          ? C.Color.fromCssColorString(color).withAlpha(0.92)
          : C.Color.fromCssColorString("#0d1117").withAlpha(0.9);

      lbl.add({
        position: pos,
        id: { _landmark: lm },
        text: lm.name,
        font: isActive
          ? "700 13px 'Poppins', ui-sans-serif, system-ui"
          : "600 12px 'Poppins', ui-sans-serif, system-ui",
        fillColor: C.Color.WHITE,
        showBackground: true,
        backgroundColor: labelBg,
        backgroundPadding: new C.Cartesian2(isActive ? 12 : 10, isActive ? 7 : 6),
        pixelOffset: new C.Cartesian2(0, isActive ? -30 : -26),
        verticalOrigin: C.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new C.NearFarScalar(
          200,
          isActive ? 1.2 : 1.1,
          4000,
          isActive ? 0.75 : 0.65,
        ),
      });
    }
    viewer.scene.requestRender?.();
  }, [viewer, activeCluster, activeLandmark, hoveredLandmark, visible, categoryFilter, altReady]);

  return null;
}
