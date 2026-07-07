import { useEffect, useMemo, useRef } from "react";
import { clearOrbitPivot } from "../../cesium/cameraControl";
import { pickGroundLngLat } from "../../cesium/pickGround";
import { getEffectiveClusterRings, pointInRing, type ClusterRing } from "../../data/clusterRings";
import { useVenueStore } from "../../store/venueStore";
import { useDebugStore } from "../../store/debugStore";
import { CLUSTER_AREAS } from "../../types";

type Ring = ClusterRing;

function ringsKey(rings: Ring[]): string {
  return rings.map((r) => r.map(([lng, lat]) => `${lng.toFixed(5)},${lat.toFixed(5)}`).join(";")).join("|");
}

function ringCenter(ring: Ring): [number, number] {
  const centerLng = ring.reduce((a, p) => a + p[0], 0) / ring.length;
  const centerLat = ring.reduce((a, p) => a + p[1], 0) / ring.length;
  return [centerLng, centerLat];
}

function ringHierarchy(C: any, ring: Ring, heightM: number) {
  if (heightM > 0) {
    return new C.PolygonHierarchy(
      C.Cartesian3.fromDegreesArrayHeights(ring.flatMap(([lng, lat]) => [lng, lat, heightM])),
    );
  }
  return new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(ring.flat()));
}

function ringOutlinePositions(C: any, ring: Ring, heightM: number) {
  const positions = heightM > 0
    ? C.Cartesian3.fromDegreesArrayHeights(ring.flatMap(([lng, lat]) => [lng, lat, heightM]))
    : C.Cartesian3.fromDegreesArray(ring.flat());
  return heightM > 0 ? positions : [...positions, positions[0]];
}

function setRingGeometry(
  C: any,
  entry: { area: any; label: any },
  ring: Ring,
  heightM: number,
  fillAlpha: number,
  isHovered: boolean,
) {
  const hierarchy = ringHierarchy(C, ring, heightM);
  const outline = ringOutlinePositions(C, ring, heightM);
  const [centerLng, centerLat] = ringCenter(ring);

  entry.area.polygon.hierarchy = new C.ConstantProperty(hierarchy);
  entry.area.polygon.height = heightM;
  entry.area.polygon.heightReference = heightM > 0 ? undefined : C.HeightReference.CLAMP_TO_GROUND;
  entry.area.polygon.extrudedHeight = heightM > 0 ? heightM + 1 : undefined;
  entry.area.polygon.material = entry.area._zoneColor.withAlpha(isHovered ? 0.30 : fillAlpha);
  entry.area.polyline.positions = new C.ConstantProperty(outline);
  entry.area.polyline.clampToGround = heightM === 0;
  entry.label.position = C.Cartesian3.fromDegrees(centerLng, centerLat, Math.max(heightM + 60, 60));
}

export function AreaOutlines({ viewer }: { viewer: any }) {
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const setActiveCluster = useVenueStore((s) => s.setActiveCluster);
  const phase = useVenueStore((s) => s.phase);
  const fillAlpha = useDebugStore((s) => s.fillAlpha);
  const clusterZoneColors = useDebugStore((s) => s.clusterZoneColors);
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
  const hoveredRef = useRef<string | null>(null);
  const fillAlphaRef = useRef(fillAlpha);

  const effectiveRings = useMemo(
    () => getEffectiveClusterRings(drawnPolygons),
    [drawnPolygons],
  );
  const effectiveRingsKey = useMemo(() => ringsKey(effectiveRings), [effectiveRings]);

  useEffect(() => { fillAlphaRef.current = fillAlpha; }, [fillAlpha]);

  useEffect(() => { ringsRef.current = effectiveRings; }, [effectiveRings]);

  const applyHoverVisual = (displayName: string | null, alpha: number) => {
    if (!displayName) return;
    const entry = entitiesRef.current.get(displayName);
    if (!entry) return;
    const col = entry.area._zoneColor;
    entry.area.polygon.material = col.withAlpha(alpha);
    if (entry.label.label) {
      entry.label.label.fillColor = alpha > fillAlphaRef.current + 0.05 ? col : window.Cesium.Color.WHITE;
    }
  };

  const setHover = (displayName: string | null) => {
    const clusterName = displayName
      ? CLUSTER_AREAS.find((a) => a.displayName === displayName)?.cluster ?? null
      : null;
    if (useVenueStore.getState().hoveredCluster !== clusterName) {
      useVenueStore.getState().setHoveredCluster(clusterName);
    }
    if (hoveredRef.current === displayName) return;

    if (hoveredRef.current) {
      applyHoverVisual(hoveredRef.current, fillAlphaRef.current);
    }
    hoveredRef.current = displayName;
    if (displayName) {
      applyHoverVisual(displayName, 0.30);
    }
    if (viewer && !viewer.isDestroyed()) {
      viewer.scene.canvas.style.cursor = displayName ? "pointer" : "default";
      viewer.scene.requestRender?.();
    }
  };

  // Create entities once per viewer.
  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;
    const C = window.Cesium;
    const entities = entitiesRef.current;
    if (entities.size > 0) return;

    const vs = useVenueStore.getState();
    const initialShow = vs.phase === "aerial" && !vs.activeCluster;

    for (let i = 0; i < CLUSTER_AREAS.length; i++) {
      const def = CLUSTER_AREAS[i];
      const ring = effectiveRings[i];
      const [centerLng, centerLat] = ringCenter(ring);
      const colorHex = clusterZoneColors[def.displayName] ?? def.color;
      const zoneColor = C.Color.fromCssColorString(colorHex);
      const h = overlayHeight;

      const area = viewer.entities.add({
        name: def.displayName,
        show: initialShow,
        polygon: {
          hierarchy: ringHierarchy(C, ring, h),
          material: zoneColor.withAlpha(fillAlphaRef.current),
          outline: false,
          height: h,
          heightReference: h > 0 ? undefined : C.HeightReference.CLAMP_TO_GROUND,
          extrudedHeight: h > 0 ? h + 1 : undefined,
        },
        polyline: {
          positions: ringOutlinePositions(C, ring, h),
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

    viewer.scene.requestRender?.();
  }, [viewer]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update polygon geometry when custom rings or height change.
  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;
    const C = window.Cesium;
    const entities = entitiesRef.current;
    if (entities.size === 0) return;

    for (let i = 0; i < CLUSTER_AREAS.length; i++) {
      const def = CLUSTER_AREAS[i];
      const entry = entities.get(def.displayName);
      if (!entry) continue;
      const ring = effectiveRings[i];
      const isHovered = hoveredRef.current === def.displayName;
      setRingGeometry(C, entry, ring, overlayHeight, fillAlphaRef.current, isHovered);
    }

    viewer.scene.requestRender?.();
  }, [viewer, effectiveRingsKey, overlayHeight, effectiveRings]);

  // Refresh base fill alpha when the debug slider changes (preserve hover).
  useEffect(() => {
    for (const [name, { area, label }] of entitiesRef.current) {
      const isHovered = hoveredRef.current === name;
      area.polygon.material = area._zoneColor.withAlpha(isHovered ? 0.30 : fillAlpha);
      if (label.label) {
        label.label.fillColor = isHovered ? area._zoneColor : window.Cesium.Color.WHITE;
      }
    }
    viewer?.scene.requestRender?.();
  }, [viewer, fillAlpha]);

  // Per-cluster zone colour updates (outline/fill only — not Gaussian splats).
  useEffect(() => {
    if (!viewer) return;
    const C = window.Cesium;
    for (const def of CLUSTER_AREAS) {
      const entry = entitiesRef.current.get(def.displayName);
      if (!entry) continue;
      const hex = clusterZoneColors[def.displayName] ?? def.color;
      const zoneColor = C.Color.fromCssColorString(hex);
      entry.area._zoneColor = zoneColor;
      const isHovered = hoveredRef.current === def.displayName;
      entry.area.polygon.material = zoneColor.withAlpha(isHovered ? 0.30 : fillAlphaRef.current);
      entry.area.polyline.material = zoneColor;
      if (entry.label.label) {
        entry.label.label.fillColor = isHovered ? zoneColor : C.Color.WHITE;
      }
    }
    viewer.scene.requestRender?.();
  }, [viewer, clusterZoneColors, fillAlpha]);

  // Persistent hover / click handler — never recreated on ring updates.
  useEffect(() => {
    if (!viewer) return;
    const C = window.Cesium;

    handlerRef.current?.destroy();
    if (pointerLeaveRef.current && !viewer.isDestroyed()) {
      viewer.scene.canvas.removeEventListener("pointerleave", pointerLeaveRef.current);
    }

    const hitTest = (screenPos: any): { displayName: string; cluster: string } | null => {
      const pt = pickGroundLngLat(viewer, screenPos);
      if (!pt) return null;
      for (let i = 0; i < CLUSTER_AREAS.length; i++) {
        if (pointInRing(pt[0], pt[1], ringsRef.current[i]))
          return { displayName: CLUSTER_AREAS[i].displayName, cluster: CLUSTER_AREAS[i].cluster };
      }
      return null;
    };

    const handler = new C.ScreenSpaceEventHandler(viewer.scene.canvas);

    handler.setInputAction((e: any) => {
      if (useVenueStore.getState().activeCluster) { setHover(null); return; }
      if (useDebugStore.getState().drawingZone) return;
      const hit = hitTest(e.endPosition);
      setHover(hit?.displayName ?? null);
    }, C.ScreenSpaceEventType.MOUSE_MOVE);

    const onPointerLeave = () => setHover(null);
    viewer.scene.canvas.addEventListener("pointerleave", onPointerLeave);
    pointerLeaveRef.current = onPointerLeave;

    handler.setInputAction((e: any) => {
      const { drawingZone: dz } = useDebugStore.getState();
      if (dz) {
        const pt = pickGroundLngLat(viewer, e.position);
        if (pt) addDrawingPoint(pt);
        return;
      }
      if (useVenueStore.getState().activeCluster) return;

      const geoHit = hitTest(e.position);
      if (geoHit) {
        setHover(null);
        setActiveCluster(geoHit.cluster);
        return;
      }

      const picked = viewer.scene.pick(e.position);
      const entityCluster = picked?.id?._clusterName as string | undefined;
      if (entityCluster) {
        setHover(null);
        setActiveCluster(entityCluster);
      }
    }, C.ScreenSpaceEventType.LEFT_CLICK);

    handlerRef.current = handler;

    return () => {
      handler.destroy();
      if (!viewer.isDestroyed() && pointerLeaveRef.current) {
        viewer.scene.canvas.removeEventListener("pointerleave", pointerLeaveRef.current);
        pointerLeaveRef.current = null;
      }
    };
  }, [viewer, setActiveCluster, addDrawingPoint]);

  // Entering draw mode: reset orbit pivot and lock rotation so clicks stay accurate.
  useEffect(() => {
    if (!viewer || viewer.isDestroyed() || !drawingZone) return;
    clearOrbitPivot();
    const controller = viewer.scene.screenSpaceCameraController;
    const prevRotate = controller.enableRotate;
    controller.enableRotate = false;
    return () => {
      if (viewer.isDestroyed()) return;
      controller.enableRotate = prevRotate;
    };
  }, [viewer, drawingZone]);

  // Drawing preview: update polyline as points accumulate
  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;
    const C = window.Cesium;
    const preview = drawPreviewRef.current;

    if (preview.line) { viewer.entities.remove(preview.line); preview.line = null; }
    for (const d of preview.dots) viewer.entities.remove(d);
    preview.dots = [];

    if (!drawingZone || drawingPoints.length === 0) {
      viewer.scene.canvas.style.cursor = drawingZone ? "crosshair" : "default";
      viewer.scene.requestRender?.();
      return;
    }

    viewer.scene.canvas.style.cursor = "crosshair";

    const pts = drawingPoints.map(([lng, lat]) => C.Cartesian3.fromDegrees(lng, lat));
    const closedPts = drawingPoints.length >= 3 ? [...pts, pts[0]] : pts;

    preview.line = viewer.entities.add({
      polyline: {
        positions: closedPts,
        width: 2,
        material: C.Color.YELLOW.withAlpha(0.85),
        clampToGround: true,
      },
    });

    for (const [lng, lat] of drawingPoints) {
      preview.dots.push(viewer.entities.add({
        position: C.Cartesian3.fromDegrees(lng, lat),
        point: {
          pixelSize: 8,
          color: C.Color.YELLOW,
          outlineColor: C.Color.WHITE,
          outlineWidth: 1.5,
          heightReference: C.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      }));
    }

    viewer.scene.requestRender?.();
    return () => {
      if (viewer.isDestroyed()) return;
      if (preview.line) { viewer.entities.remove(preview.line); preview.line = null; }
      for (const d of preview.dots) viewer.entities.remove(d);
      preview.dots = [];
    };
  }, [viewer, drawingZone, drawingPoints]);

  // Show / hide on cluster activation and scene phase.
  useEffect(() => {
    const show = phase === "aerial" && !activeCluster;
    for (const { area, label } of entitiesRef.current.values()) {
      area.show = show;
      label.show = show;
    }
    if (!show) setHover(null);
    viewer?.scene.requestRender?.();
  }, [viewer, activeCluster, phase]);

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
      hoveredRef.current = null;
    };
  }, [viewer]);

  return null;
}
