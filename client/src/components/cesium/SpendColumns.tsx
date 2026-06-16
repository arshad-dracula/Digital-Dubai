import { useEffect, useRef } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useFilterStore } from "../../store/filterStore";
import { CATEGORY_COLORS } from "../../types";

const MAX_HEIGHT_M = 300; // tallest column = 300 m world-space
const TOP_N = 5;
const ANIM_MS = 600;
const RADIUS_M = 38;

interface ColumnState {
  entity: any;
  current: number; // animated height (read by CallbackProperty)
  from: number;
  target: number;
  startedAt: number;
}

/**
 * 3D spend columns for the top five venues. Heights animate over 600ms via
 * CallbackProperty interpolation; a thin polyline ring marks each base.
 */
export function SpendColumns({ viewer }: { viewer: any }) {
  const venues = useVenueStore((s) => s.venues);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const visible = useFilterStore((s) => s.layers.columns);
  const columnsRef = useRef<Map<string, ColumnState>>(new Map());
  const ringsRef = useRef<any>(null);

  // animation tick — eases every column toward its target height
  useEffect(() => {
    if (!viewer) return;
    const tick = () => {
      const now = performance.now();
      for (const col of columnsRef.current.values()) {
        const t = Math.min(1, (now - col.startedAt) / ANIM_MS);
        const eased = 1 - Math.pow(1 - t, 3);
        col.current = col.from + (col.target - col.from) * eased;
      }
      viewer.scene.requestRender?.();
    };
    viewer.clock.onTick.addEventListener(tick);
    return () => viewer.clock.onTick.removeEventListener(tick);
  }, [viewer]);

  useEffect(() => {
    if (!viewer) return;
    const C = window.Cesium;
    const columns = columnsRef.current;

    if (!ringsRef.current) {
      ringsRef.current = new C.PolylineCollection();
      viewer.scene.primitives.add(ringsRef.current);
    }
    const rings = ringsRef.current;
    rings.removeAll();

    // columns only render inside an active cluster — overview stays clean
    const pool = activeCluster ? venues.filter((v) => v.cluster === activeCluster) : [];
    const top = visible ? [...pool].sort((a, b) => b.total_spend - a.total_spend).slice(0, TOP_N) : [];
    const maxSpend = top[0]?.total_spend || 1;
    const keep = new Set(top.map((v) => v.venue_id));

    // retire columns that fell out of the top five
    for (const [id, col] of columns) {
      if (!keep.has(id)) {
        viewer.entities.remove(col.entity);
        columns.delete(id);
      }
    }

    for (const venue of top) {
      const target = Math.max(20, (venue.total_spend / maxSpend) * MAX_HEIGHT_M);
      const color = C.Color.fromCssColorString(CATEGORY_COLORS[venue.top_category] ?? "#607D8B");
      let col = columns.get(venue.venue_id);

      if (!col) {
        const state: ColumnState = { entity: null, current: 0, from: 0, target, startedAt: performance.now() };
        state.entity = viewer.entities.add({
          position: new C.CallbackProperty(
            () => C.Cartesian3.fromDegrees(venue.lng, venue.lat, state.current / 2),
            false
          ),
          cylinder: {
            length: new C.CallbackProperty(() => Math.max(1, state.current), false),
            topRadius: RADIUS_M,
            bottomRadius: RADIUS_M,
            material: color.withAlpha(0.72),
            outline: false,
          },
        });
        columns.set(venue.venue_id, state);
        col = state;
      } else {
        col.from = col.current;
        col.target = target;
        col.startedAt = performance.now();
        col.entity.cylinder.material = color.withAlpha(0.72);
      }

      // thin base ring
      const ringPositions: number[] = [];
      for (let a = 0; a <= 360; a += 12) {
        const rad = (a * Math.PI) / 180;
        ringPositions.push(
          venue.lng + (Math.cos(rad) * (RADIUS_M + 14)) / 111320 / Math.cos((venue.lat * Math.PI) / 180),
          venue.lat + (Math.sin(rad) * (RADIUS_M + 14)) / 111320
        );
      }
      rings.add({
        positions: C.Cartesian3.fromDegreesArray(ringPositions),
        width: 2,
        material: C.Material.fromType("Color", { color: color.withAlpha(0.9) }),
      });
    }

    rings.show = visible;
  }, [viewer, venues, visible, activeCluster]);

  // teardown on unmount
  useEffect(() => {
    return () => {
      if (!viewer || viewer.isDestroyed()) return;
      for (const col of columnsRef.current.values()) viewer.entities.remove(col.entity);
      columnsRef.current.clear();
      if (ringsRef.current) viewer.scene.primitives.remove(ringsRef.current);
      ringsRef.current = null;
    };
  }, [viewer]);

  return null;
}
