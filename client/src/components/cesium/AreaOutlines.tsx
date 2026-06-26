import { useEffect, useRef, useState } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useDebugStore } from "../../store/debugStore";
import { CLUSTER_AREAS } from "../../types";

type Ring = [number, number][];

async function fetchOSMBoundary(query: string): Promise<Ring | null> {
  if (!query) return null;
  try {
    const url =
      `https://nominatim.openstreetmap.org/search?` +
      `q=${encodeURIComponent(query)}&format=geojson&polygon_geojson=1&countrycodes=ae&limit=1`;
    const r = await fetch(url, {
      headers: { "Accept-Language": "en" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) return null;
    const gj = await r.json();
    const feat = gj.features?.[0];
    if (!feat) return null;
    const { type, coordinates } = feat.geometry;
    if (type === "Polygon") {
      return (coordinates[0] as number[][]).map(([lng, lat]) => [lng, lat] as [number, number]);
    }
    if (type === "MultiPolygon") {
      const rings = (coordinates as number[][][][]).map((poly) => poly[0]);
      rings.sort((a, b) => b.length - a.length);
      return rings[0].map(([lng, lat]) => [lng, lat] as [number, number]);
    }
    return null;
  } catch {
    return null;
  }
}

function pip(lng: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

export function AreaOutlines({ viewer }: { viewer: any }) {
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const setActiveCluster = useVenueStore((s) => s.setActiveCluster);
  const phase = useVenueStore((s) => s.phase);
  const fillAlpha = useDebugStore((s) => s.fillAlpha);
  const overlayHeight = useDebugStore((s) => s.overlayHeight);
  const drawnPolygons = useDebugStore((s) => s.drawnPolygons);
  const drawingZone = useDebugStore((s) => s.drawingZone);
  const drawingPoints = useDebugStore((s) => s.drawingPoints);
  const addDrawingPoint = useDebugStore((s) => s.addDrawingPoint);

  const entitiesRef = useRef<Map<string, { area: any; label: any }>>(new Map());
  const drawPreviewRef = useRef<{ line: any; dots: any[] }>({ line: null, dots: [] });
  const handlerRef = useRef<any>(null);
  const pointerLeaveRef = useRef<((e: any) => void) | null>(null);
  const ringsRef = useRef<Ring[]>(CLUSTER_AREAS.map((a) => a.fallback));
  const [rings, setRings] = useState<Ring[]>(CLUSTER_AREAS.map((a) => a.fallback));

  // Apply drawn polygon overrides whenever drawnPolygons changes
  const effectiveRings = CLUSTER_AREAS.map((def, i) =>
    drawnPolygons[def.displayName] ?? rings[i]
  );

  // Fetch OSM boundaries sequentially
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const results: Ring[] = CLUSTER_AREAS.map((a) => a.fallback);
      for (let i = 0; i < CLUSTER_AREAS.length; i++) {
        if (cancelled) return;
        const ring = await fetchOSMBoundary(CLUSTER_AREAS[i].osmQuery);
        if (ring && ring.length >= 3) results[i] = ring;
        if (i < CLUSTER_AREAS.length - 1) await new Promise((r) => setTimeout(r, 1250));
      }
      if (!cancelled) {
        ringsRef.current = [...results];
        setRings([...results]);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => { ringsRef.current = effectiveRings; }, [effectiveRings]);

  // Rebuild zone entities
  useEffect(() => {
    if (!viewer) return;
    const C = window.Cesium;
    const entities = entitiesRef.current;

    if (!viewer.isDestroyed()) {
      for (const { area, label } of entities.values()) {
        viewer.entities.remove(area);
        viewer.entities.remove(label);
      }
    }
    entities.clear();
    handlerRef.current?.destroy();
    if (pointerLeaveRef.current && !viewer.isDestroyed()) {
      viewer.scene.canvas.removeEventListener("pointerleave", pointerLeaveRef.current);
      pointerLeaveRef.current = null;
    }

    // Newly built entities must respect the current cluster state — this
    // effect re-runs on any render (effectiveRings is a fresh array), e.g.
    // when the KPI row toggles, so default-true show would resurface outlines.
    const vs = useVenueStore.getState();
    const initialShow = vs.phase === "aerial" && !vs.activeCluster;

    for (let i = 0; i < CLUSTER_AREAS.length; i++) {
      const def = CLUSTER_AREAS[i];
      const ring = effectiveRings[i];
      const positions = C.Cartesian3.fromDegreesArray(ring.flat());
      const centerLng = ring.reduce((a, p) => a + p[0], 0) / ring.length;
      const centerLat = ring.reduce((a, p) => a + p[1], 0) / ring.length;
      const zoneColor = C.Color.fromCssColorString(def.color);
      const h = overlayHeight;

      const area = viewer.entities.add({
        name: def.displayName,
        show: initialShow,
        polygon: {
          hierarchy: h > 0
            ? C.Cartesian3.fromDegreesArrayHeights(ring.flatMap(([lng, lat]) => [lng, lat, h]))
            : positions,
          material: zoneColor.withAlpha(fillAlpha),
          outline: false,
          height: h,
          heightReference: h > 0 ? undefined : C.HeightReference.CLAMP_TO_GROUND,
          extrudedHeight: h > 0 ? h + 1 : undefined,
        },
        polyline: {
          positions: h > 0
            ? C.Cartesian3.fromDegreesArrayHeights(ring.flatMap(([lng, lat]) => [lng, lat, h]))
            : [...positions, positions[0]],
          width: 2.5,
          material: zoneColor,
          clampToGround: h === 0,
        },
      });
      area._clusterName = def.cluster;
      area._displayName = def.displayName;
      area._areaIndex = i;
      area._zoneColor = zoneColor;

      const label = viewer.entities.add({
        position: C.Cartesian3.fromDegrees(centerLng, centerLat, Math.max(h + 60, 60)),
        show: initialShow,
        label: def.hideLabel ? undefined : {
          text: def.displayName,
          // Match the chart titles' font (Poppins, bold). No background pill —
          // a subtle dark outline keeps it legible over imagery.
          font: "700 15px 'Poppins', system-ui, sans-serif",
          fillColor: C.Color.WHITE,
          style: C.LabelStyle.FILL_AND_OUTLINE,
          outlineColor: C.Color.fromCssColorString("#0d1117").withAlpha(0.9),
          outlineWidth: 4,
          showBackground: false,
          show: true,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });
      label._areaIndex = i;
      entities.set(def.displayName, { area, label });
    }

    const globePick = (screenPos: any): [number, number] | null => {
      const ray = viewer.camera.getPickRay(screenPos);
      if (!ray) return null;
      const cartesian = viewer.scene.globe.pick(ray, viewer.scene);
      if (!cartesian) return null;
      const cart = C.Cartographic.fromCartesian(cartesian);
      return [C.Math.toDegrees(cart.longitude), C.Math.toDegrees(cart.latitude)];
    };

    const hitTest = (screenPos: any): { displayName: string; cluster: string } | null => {
      const pt = globePick(screenPos);
      if (!pt) return null;
      for (let i = 0; i < CLUSTER_AREAS.length; i++) {
        if (pip(pt[0], pt[1], ringsRef.current[i]))
          return { displayName: CLUSTER_AREAS[i].displayName, cluster: CLUSTER_AREAS[i].cluster };
      }
      return null;
    };

    let hovered: string | null = null;
    const setHover = (displayName: string | null) => {
      // Keep the store's hoveredCluster in sync FIRST, before the closure-based
      // early-return below. The effect can rebuild (resetting `hovered` to null)
      // while the store still holds the last cluster — gating the store update
      // on the local `hovered` would then leave a stale tooltip that never clears.
      const clusterName = displayName
        ? CLUSTER_AREAS.find((a) => a.displayName === displayName)?.cluster ?? null
        : null;
      if (useVenueStore.getState().hoveredCluster !== clusterName) {
        useVenueStore.getState().setHoveredCluster(clusterName);
      }
      if (hovered === displayName) return;
      if (hovered) {
        const prev = entities.get(hovered);
        if (prev) {
          const col = prev.area._zoneColor;
          prev.area.polygon.material = col.withAlpha(fillAlpha);
          if (prev.label.label) prev.label.label.fillColor = C.Color.WHITE;
        }
      }
      hovered = displayName;
      if (displayName) {
        const cur = entities.get(displayName);
        if (cur) {
          const col = cur.area._zoneColor;
          cur.area.polygon.material = col.withAlpha(0.30);
          if (cur.label.label) cur.label.label.fillColor = col;
        }
      }
      viewer.scene.canvas.style.cursor = displayName ? "pointer" : "default";
    };

    const handler = new C.ScreenSpaceEventHandler(viewer.scene.canvas);

    handler.setInputAction((e: any) => {
      if (useVenueStore.getState().activeCluster) { setHover(null); return; }
      if (useDebugStore.getState().drawingZone) return;
      const hit = hitTest(e.endPosition);
      setHover(hit?.displayName ?? null);
    }, C.ScreenSpaceEventType.MOUSE_MOVE);

    // Clear the hover (and its tooltip) when the pointer leaves the canvas
    // entirely — Cesium's MOUSE_MOVE doesn't fire once the cursor is over a
    // UI panel or off-window, so the tooltip would otherwise stick.
    const onPointerLeave = () => setHover(null);
    viewer.scene.canvas.addEventListener("pointerleave", onPointerLeave);
    pointerLeaveRef.current = onPointerLeave;

    handler.setInputAction((e: any) => {
      const { drawingZone: dz } = useDebugStore.getState();
      if (dz) {
        const pt = globePick(e.position);
        if (pt) addDrawingPoint(pt);
        return;
      }
      if (useVenueStore.getState().activeCluster) return;

      // Primary: entity pick (label or polygon entity directly clicked)
      const picked = viewer.scene.pick(e.position);
      const entityCluster = picked?.id?._clusterName as string | undefined;

      // Fallback: globe-pick + PIP test
      const hit = entityCluster
        ? CLUSTER_AREAS.find(a => a.cluster === entityCluster) ?? null
        : null;
      const zone = hit
        ? { displayName: hit.displayName, cluster: hit.cluster }
        : hitTest(e.position);

      if (zone) {
        setHover(null);
        // Don't reframe the camera here — flyToCluster handles the zoom-in and
        // sets the orbit pivot in its complete callback. Setting lookAt now puts
        // the camera in a local frame, making the subsequent flyTo swing out.
        setActiveCluster(zone.cluster);
      }
    }, C.ScreenSpaceEventType.LEFT_CLICK);

    handlerRef.current = handler;
    viewer.scene.requestRender?.();
  }, [viewer, effectiveRings, fillAlpha, overlayHeight, setActiveCluster, addDrawingPoint]);

  // Drawing preview: update polyline as points accumulate
  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;
    const C = window.Cesium;
    const preview = drawPreviewRef.current;

    // Clean up old preview
    if (preview.line) { viewer.entities.remove(preview.line); preview.line = null; }
    for (const d of preview.dots) viewer.entities.remove(d);
    preview.dots = [];

    if (!drawingZone || drawingPoints.length === 0) {
      viewer.scene.canvas.style.cursor = drawingZone ? "crosshair" : "default";
      viewer.scene.requestRender?.();
      return;
    }

    viewer.scene.canvas.style.cursor = "crosshair";

    const pts = drawingPoints.map(([lng, lat]) => C.Cartesian3.fromDegrees(lng, lat, overlayHeight + 5));
    const closedPts = drawingPoints.length >= 3 ? [...pts, pts[0]] : pts;

    preview.line = viewer.entities.add({
      polyline: {
        positions: closedPts,
        width: 2,
        material: C.Color.YELLOW.withAlpha(0.85),
        clampToGround: overlayHeight === 0,
      },
    });

    for (const pt of pts) {
      preview.dots.push(viewer.entities.add({
        position: pt,
        point: { pixelSize: 8, color: C.Color.YELLOW, outlineColor: C.Color.WHITE, outlineWidth: 1.5 },
      }));
    }

    viewer.scene.requestRender?.();
    return () => {
      if (viewer.isDestroyed()) return;
      if (preview.line) { viewer.entities.remove(preview.line); preview.line = null; }
      for (const d of preview.dots) viewer.entities.remove(d);
      preview.dots = [];
    };
  }, [viewer, drawingZone, drawingPoints, overlayHeight]);

  // Show / hide on cluster activation and scene phase. Outlines only
  // appear in the aerial view with no cluster selected (hidden on the globe).
  useEffect(() => {
    const show = phase === "aerial" && !activeCluster;
    for (const { area, label } of entitiesRef.current.values()) {
      area.show = show;
      label.show = show;
    }
    viewer?.scene.requestRender?.();
  }, [viewer, activeCluster, phase]);

  // Cleanup
  useEffect(() => {
    return () => {
      handlerRef.current?.destroy();
      if (viewer && !viewer.isDestroyed()) {
        if (pointerLeaveRef.current) {
          viewer.scene.canvas.removeEventListener("pointerleave", pointerLeaveRef.current);
          pointerLeaveRef.current = null;
        }
        for (const { area, label } of entitiesRef.current.values()) {
          viewer.entities.remove(area);
          viewer.entities.remove(label);
        }
        const preview = drawPreviewRef.current;
        if (preview.line) viewer.entities.remove(preview.line);
        for (const d of preview.dots) viewer.entities.remove(d);
      }
      entitiesRef.current.clear();
    };
  }, [viewer]);

  return null;
}
