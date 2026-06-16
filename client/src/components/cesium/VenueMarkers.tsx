import { useEffect, useRef } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useFilterStore } from "../../store/filterStore";
import { CATEGORY_COLORS, fmtShort } from "../../types";
import { flyToVenue } from "../../hooks/useCesiumViewer";

const MIN_R = 14;
const MAX_R = 48;

/** Circle texture drawn at runtime — one canvas per (radius, color) pair. */
const circleCanvas = (() => {
  const cache = new Map<string, HTMLCanvasElement>();
  return (radius: number, color: string) => {
    const key = `${radius}|${color}`;
    let canvas = cache.get(key);
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.width = canvas.height = radius * 2 + 4;
      const ctx = canvas.getContext("2d")!;
      ctx.beginPath();
      ctx.arc(radius + 2, radius + 2, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.stroke();
      cache.set(key, canvas);
    }
    return canvas;
  };
})();

/**
 * Proportional venue markers + name labels for the active cluster only —
 * at the aerial overview the scene shows just the area outlines. Marker and
 * label sets follow the dashboard's active filters.
 */
export function VenueMarkers({ viewer }: { viewer: any }) {
  const venues = useVenueStore((s) => s.venues);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const selectVenue = useVenueStore((s) => s.selectVenue);
  const sortBy = useFilterStore((s) => s.filters.sort_by);
  const visible = useFilterStore((s) => s.layers.flags);
  const billboardsRef = useRef<any>(null);
  const labelsRef = useRef<any>(null);

  // create collections + click handler once per viewer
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
      // markers and their label pills both carry the venue object as their id
      const venue = viewer.scene.pick(movement.position)?.id;
      if (venue?.venue_id) {
        selectVenue(venue);
        flyToVenue(viewer, venue.lng, venue.lat);
      }
    }, C.ScreenSpaceEventType.LEFT_CLICK);

    return () => {
      handler.destroy();
      if (!viewer.isDestroyed()) {
        viewer.scene.primitives.remove(billboards);
        viewer.scene.primitives.remove(labels);
      }
      billboardsRef.current = null;
      labelsRef.current = null;
    };
  }, [viewer, selectVenue]);

  // rebuild markers/labels when results, cluster, or sort metric change
  useEffect(() => {
    const billboards = billboardsRef.current;
    const labels = labelsRef.current;
    if (!billboards || !viewer) return;
    const C = window.Cesium;
    billboards.removeAll();
    labels.removeAll();

    const shown = activeCluster ? venues.filter((v) => v.cluster === activeCluster) : [];
    billboards.show = visible;
    labels.show = visible;
    if (!shown.length) {
      viewer.scene.requestRender?.();
      return;
    }

    const values = shown.map((v) => v[sortBy]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;

    for (const venue of shown) {
      const t = (venue[sortBy] - min) / span; // normalized across current result set
      const radius = Math.round(MIN_R + t * (MAX_R - MIN_R));
      const color = CATEGORY_COLORS[venue.top_category] ?? "#607D8B";
      billboards.add({
        position: C.Cartesian3.fromDegrees(venue.lng, venue.lat, 12),
        image: circleCanvas(radius, color),
        id: venue,
        verticalOrigin: C.VerticalOrigin.CENTER,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      });
      // pill label: venue name with its spend value beneath in the metric color
      labels.add({
        position: C.Cartesian3.fromDegrees(venue.lng, venue.lat, 12),
        id: venue,
        text: venue.name,
        font: "600 13px ui-sans-serif, system-ui",
        fillColor: C.Color.WHITE,
        showBackground: true,
        backgroundColor: C.Color.fromCssColorString("#080C18").withAlpha(0.88),
        backgroundPadding: new C.Cartesian2(10, 6),
        pixelOffset: new C.Cartesian2(0, -(radius + 30)),
        verticalOrigin: C.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      });
      labels.add({
        position: C.Cartesian3.fromDegrees(venue.lng, venue.lat, 12),
        id: venue,
        text: fmtShort(venue.total_spend),
        font: "700 12px ui-sans-serif, system-ui",
        fillColor: C.Color.fromCssColorString("#5EB6FF"),
        showBackground: true,
        backgroundColor: C.Color.fromCssColorString("#080C18").withAlpha(0.88),
        backgroundPadding: new C.Cartesian2(10, 4),
        pixelOffset: new C.Cartesian2(0, -(radius + 8)),
        verticalOrigin: C.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      });
    }
    viewer.scene.requestRender?.();
  }, [viewer, venues, sortBy, visible, activeCluster]);

  return null;
}
