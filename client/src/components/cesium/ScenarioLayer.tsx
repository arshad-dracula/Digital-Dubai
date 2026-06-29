import { useEffect, useRef } from "react";
import { useScenarioStore } from "../../store/scenarioStore";
import { useVenueStore } from "../../store/venueStore";
import { CATEGORY_COLORS } from "../../types";

// "Proposed venue" pin — a dashed ring in the sector colour with a small ✕
// remove badge (no category icon).
function proposedPinSvg(color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="56" viewBox="0 0 40 56">
    <circle cx="20" cy="18" r="14" fill="#0d1117dd" stroke="${color}" stroke-width="2.5" stroke-dasharray="4 3"/>
    <circle cx="20" cy="18" r="5" fill="${color}"/>
    <path d="M14,30 L20,50 L26,30Z" fill="${color}" opacity="0.85"/>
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
      st.addPlaced({
        lng: C.Math.toDegrees(c.longitude),
        lat: C.Math.toDegrees(c.latitude),
        sector: st.sector,
        cluster: useVenueStore.getState().activeCluster,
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

  // render placed pins
  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;
    const C = window.Cesium;
    if (!billboardsRef.current) {
      billboardsRef.current = viewer.scene.primitives.add(new C.BillboardCollection({ scene: viewer.scene }));
    }
    const bb = billboardsRef.current;
    bb.removeAll();
    for (const p of placed) {
      const color = CATEGORY_COLORS[p.sector] ?? "#00D4AA";
      const url = `data:image/svg+xml,${encodeURIComponent(proposedPinSvg(color))}`;
      bb.add({
        position: C.Cartesian3.fromDegrees(p.lng, p.lat, 60),
        image: url, width: 40, height: 56,
        verticalOrigin: C.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        id: { _placedId: p.id },
      });
    }
    viewer.scene.requestRender?.();
  }, [viewer, placed]);

  useEffect(() => () => {
    if (viewer && !viewer.isDestroyed() && billboardsRef.current) {
      viewer.scene.primitives.remove(billboardsRef.current);
      billboardsRef.current = null;
    }
  }, [viewer]);

  return null;
}
