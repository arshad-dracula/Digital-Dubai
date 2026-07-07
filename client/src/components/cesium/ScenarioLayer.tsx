import { useEffect, useRef } from "react";
import { useScenarioStore } from "../../store/scenarioStore";
import { useVenueStore } from "../../store/venueStore";
import { scorePlacedPin } from "../../data/predict";
import { CATEGORY_COLORS } from "../../types";

// Pin quality ring — dashed outer colour reflects location score.
function proposedPinSvg(color: string, quality = 1): string {
  const ringOpacity = Math.min(1, 0.45 + quality * 0.35);
  const fillOpacity = Math.min(0.95, 0.55 + quality * 0.25);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="56" viewBox="0 0 40 56">
    <circle cx="20" cy="18" r="14" fill="#0d1117dd" stroke="${color}" stroke-width="2.5" stroke-dasharray="4 3" opacity="${ringOpacity}"/>
    <circle cx="20" cy="18" r="5" fill="${color}" opacity="${fillOpacity}"/>
    <path d="M14,30 L20,50 L26,30Z" fill="${color}" opacity="${fillOpacity * 0.9}"/>
    <g transform="translate(30,6)">
      <circle r="7" fill="#ef4444" stroke="white" stroke-width="1.5"/>
      <path d="M-3,-3 L3,3 M3,-3 L-3,3" stroke="white" stroke-width="1.8" stroke-linecap="round"/>
    </g>
  </svg>`;
}

/** Click-to-place hypothetical venues (multi-drop) + click-a-pin-to-remove. */
export function ScenarioLayer({ viewer }: { viewer: any }) {
  const open = useScenarioStore((s) => s.open);
  const placed = useScenarioStore((s) => s.placed);
  const billboardsRef = useRef<any>(null);
  const handlerRef = useRef<any>(null);

  // Single persistent handler while the planner is open.
  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;
    const C = window.Cesium;
    handlerRef.current?.destroy();
    handlerRef.current = null;
    if (!open) { viewer.scene.canvas.style.cursor = "default"; return; }

    const handler = new C.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((e: any) => {
      const st = useScenarioStore.getState();
      // remove if a placed pin was clicked
      const picked = viewer.scene.pick(e.position);
      const id = picked?.id?._placedId ?? picked?.primitive?.id?._placedId;
      if (typeof id === "number") { st.removePlaced(id); return; }
      // otherwise, drop a new venue when in placing mode
      if (!st.placing) return;
      const ray = viewer.camera.getPickRay(e.position);
      const cart = ray && viewer.scene.globe.pick(ray, viewer.scene);
      if (!cart) return;
      const c = C.Cartographic.fromCartesian(cart);
      const cluster = useVenueStore.getState().activeCluster;
      const venues = useVenueStore.getState().venues.filter((v) => v.cluster === cluster);
      const lng = C.Math.toDegrees(c.longitude);
      const lat = C.Math.toDegrees(c.latitude);
      const loc = scorePlacedPin(lng, lat, st.sector, venues);
      st.addPlaced({
        lng,
        lat,
        sector: st.sector,
        cluster,
        locationScore: loc.combined,
        metroScore: loc.metro,
        synergyScore: loc.synergy,
        anchorFitScore: loc.anchorFit,
        nearestMetroKm: loc.nearestMetroKm,
        topSynergy: loc.topSynergy,
        weakAnchors: loc.weakAnchors,
      });
    }, C.ScreenSpaceEventType.LEFT_CLICK);

    handler.setInputAction((e: any) => {
      const picked = viewer.scene.pick(e.endPosition);
      const isPin = typeof (picked?.id?._placedId ?? picked?.primitive?.id?._placedId) === "number";
      viewer.scene.canvas.style.cursor =
        isPin ? "pointer" : useScenarioStore.getState().placing ? "crosshair" : "default";
    }, C.ScreenSpaceEventType.MOUSE_MOVE);

    handlerRef.current = handler;
    return () => { handler.destroy(); if (!viewer.isDestroyed()) viewer.scene.canvas.style.cursor = "default"; };
  }, [viewer, open]);

  // render placed pins (hidden while planner is closed)
  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;
    const C = window.Cesium;
    if (!billboardsRef.current) {
      billboardsRef.current = viewer.scene.primitives.add(new C.BillboardCollection({ scene: viewer.scene }));
    }
    const bb = billboardsRef.current;
    bb.removeAll();
    if (!open) {
      viewer.scene.requestRender?.();
      return;
    }
    for (const p of placed) {
      const color = CATEGORY_COLORS[p.sector] ?? "#00D4AA";
      const quality = p.locationScore ?? 1;
      const url = `data:image/svg+xml,${encodeURIComponent(proposedPinSvg(color, quality))}`;
      bb.add({
        position: C.Cartesian3.fromDegrees(p.lng, p.lat, 60),
        image: url, width: 40, height: 56,
        verticalOrigin: C.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        id: { _placedId: p.id },
      });
    }
    viewer.scene.requestRender?.();
  }, [viewer, placed, open]);

  useEffect(() => () => {
    if (viewer && !viewer.isDestroyed() && billboardsRef.current) {
      viewer.scene.primitives.remove(billboardsRef.current);
      billboardsRef.current = null;
    }
  }, [viewer]);

  return null;
}
