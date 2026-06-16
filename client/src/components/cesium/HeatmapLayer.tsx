import { useEffect, useRef } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useFilterStore } from "../../store/filterStore";

const GRID = 50; // 50×50 density grid, normalized 0–1
const BBOX = { west: 55.08, south: 25.03, east: 55.34, north: 25.30 }; // Dubai clusters extent
const SIGMA_CELLS = 2.6; // gaussian falloff radius in grid cells

// density 1 → red … density 0 → blue (red→orange→yellow→cyan→blue ramp)
const RAMP: [number, [number, number, number]][] = [
  [1.0, [255, 59, 48]],
  [0.75, [255, 149, 0]],
  [0.5, [255, 214, 10]],
  [0.25, [50, 215, 230]],
  [0.0, [10, 80, 220]],
];

const rampColor = (d: number): [number, number, number] => {
  for (let i = 0; i < RAMP.length - 1; i++) {
    const [hi, hiC] = RAMP[i];
    const [lo, loC] = RAMP[i + 1];
    if (d >= lo) {
      const t = (d - lo) / (hi - lo || 1);
      return [0, 1, 2].map((k) => Math.round(loC[k] + (hiC[k] - loC[k]) * t)) as never;
    }
  }
  return RAMP[RAMP.length - 1][1];
};

/**
 * Spend heatmap draped over the scene. The 50×50 density grid is recalculated
 * on every filter change (spend gaussian-splatted around each venue,
 * normalized 0–1), rendered through the color ramp to a canvas, and draped as
 * a single-tile imagery layer over the cluster extent — the canvas plays the
 * role of the CustomShader uniform array.
 */
export function HeatmapLayer({ viewer }: { viewer: any }) {
  const venues = useVenueStore((s) => s.venues);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const visible = useFilterStore((s) => s.layers.heatmap);
  const layerRef = useRef<any>(null);

  useEffect(() => {
    if (!viewer) return;
    const C = window.Cesium;

    // recalculate the density grid
    const grid = new Float32Array(GRID * GRID);
    const lngSpan = BBOX.east - BBOX.west;
    const latSpan = BBOX.north - BBOX.south;
    for (const v of venues) {
      const cx = ((v.lng - BBOX.west) / lngSpan) * GRID;
      const cy = ((v.lat - BBOX.south) / latSpan) * GRID;
      const reach = Math.ceil(SIGMA_CELLS * 3);
      for (let y = Math.max(0, Math.floor(cy - reach)); y < Math.min(GRID, cy + reach); y++) {
        for (let x = Math.max(0, Math.floor(cx - reach)); x < Math.min(GRID, cx + reach); x++) {
          const d2 = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2;
          grid[y * GRID + x] += v.total_spend * Math.exp(-d2 / (2 * SIGMA_CELLS * SIGMA_CELLS));
        }
      }
    }
    const max = Math.max(...grid, 1);

    // render grid → canvas through the ramp
    const SCALE = 8; // upsample for smoother drape
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = GRID * SCALE;
    const ctx = canvas.getContext("2d")!;
    const small = document.createElement("canvas");
    small.width = small.height = GRID;
    const sctx = small.getContext("2d")!;
    const img = sctx.createImageData(GRID, GRID);
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const d = grid[y * GRID + x] / max; // normalized 0–1
        const [r, g, b] = rampColor(d);
        const o = ((GRID - 1 - y) * GRID + x) * 4; // canvas y is north-down
        img.data[o] = r;
        img.data[o + 1] = g;
        img.data[o + 2] = b;
        img.data[o + 3] = Math.round(Math.min(1, d * 2.2) * 165); // fade out where density ~0
      }
    }
    sctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(small, 0, 0, canvas.width, canvas.height);

    // swap the draped imagery layer
    if (layerRef.current) {
      viewer.imageryLayers.remove(layerRef.current, true);
      layerRef.current = null;
    }
    if (visible && venues.length) {
      const provider = new C.SingleTileImageryProvider({
        url: canvas.toDataURL(),
        rectangle: C.Rectangle.fromDegrees(BBOX.west, BBOX.south, BBOX.east, BBOX.north),
        tileWidth: canvas.width,
        tileHeight: canvas.height,
      });
      layerRef.current = viewer.imageryLayers.addImageryProvider(provider);
      layerRef.current.alpha = 0.65;
    }
  }, [viewer, venues, visible, activeCluster]);

  useEffect(() => {
    return () => {
      if (viewer && !viewer.isDestroyed() && layerRef.current) {
        viewer.imageryLayers.remove(layerRef.current, true);
        layerRef.current = null;
      }
    };
  }, [viewer]);

  return null;
}
