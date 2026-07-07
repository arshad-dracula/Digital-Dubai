import { useEffect, useRef } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useFilterStore } from "../../store/filterStore";
import { useScenarioStore } from "../../store/scenarioStore";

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

// Heat sheet sits just above the ground in the overview and is lifted to a
// canopy height inside a cluster so it floats over the Gaussian-splat city
// (an imagery drape only paints terrain — splat buildings would hide it).
const HEAT_HEIGHT_AERIAL = 20;
const HEAT_HEIGHT_CLUSTER = 220;

/**
 * Spend heatmap rendered over the scene. The 50×50 density grid is recalculated
 * on every filter change (spend gaussian-splatted around each venue,
 * normalized 0–1) and drawn through the color ramp to a canvas. The canvas is
 * applied as an image material on an elevated rectangle entity so it reads as
 * a translucent heat canopy over both terrain and the 3D splat tilesets.
 */
export function HeatmapLayer({ viewer }: { viewer: any }) {
  const venues = useVenueStore((s) => s.venues);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const visible = useFilterStore((s) => s.layers.heatmap);
  const placed = useScenarioStore((s) => s.placed);
  const simProgress = useScenarioStore((s) => s.simProgress);
  const layerRef = useRef<any>(null);

  useEffect(() => {
    if (!viewer) return;
    const C = window.Cesium;

    // recalculate the density grid
    const grid = new Float32Array(GRID * GRID);
    const lngSpan = BBOX.east - BBOX.west;
    const latSpan = BBOX.north - BBOX.south;
    const splat = (lng: number, lat: number, weight: number) => {
      const cx = ((lng - BBOX.west) / lngSpan) * GRID;
      const cy = ((lat - BBOX.south) / latSpan) * GRID;
      const reach = Math.ceil(SIGMA_CELLS * 3);
      for (let y = Math.max(0, Math.floor(cy - reach)); y < Math.min(GRID, cy + reach); y++) {
        for (let x = Math.max(0, Math.floor(cx - reach)); x < Math.min(GRID, cx + reach); x++) {
          const d2 = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2;
          grid[y * GRID + x] += weight * Math.exp(-d2 / (2 * SIGMA_CELLS * SIGMA_CELLS));
        }
      }
    };
    for (const v of venues) splat(v.lng, v.lat, v.total_spend);

    // Scenario blooming: placed hypothetical venues add density that grows with
    // the adoption ramp as the projection month advances.
    if (simProgress > 0 && placed.length) {
      const avgSpend = venues.length ? venues.reduce((a, v) => a + v.total_spend, 0) / venues.length : 1_000_000;
      for (const p of placed) {
        const mult = p.locationScore ?? 1;
        splat(p.lng, p.lat, avgSpend * 2.5 * simProgress * mult);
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

    // Update the heat canopy IN PLACE (swap only the material image) rather
    // than removing + re-adding the entity, which flickered every sim frame.
    const imgUrl = canvas.toDataURL();
    const height = activeCluster ? HEAT_HEIGHT_CLUSTER : HEAT_HEIGHT_AERIAL;
    const makeMaterial = () =>
      new C.ImageMaterialProperty({ image: imgUrl, transparent: true, color: C.Color.WHITE.withAlpha(0.62) });

    if (!visible || !venues.length) {
      if (layerRef.current) { viewer.entities.remove(layerRef.current); layerRef.current = null; }
    } else if (layerRef.current) {
      layerRef.current.rectangle.material = makeMaterial();
      layerRef.current.rectangle.height = height;
    } else {
      layerRef.current = viewer.entities.add({
        rectangle: {
          coordinates: C.Rectangle.fromDegrees(BBOX.west, BBOX.south, BBOX.east, BBOX.north),
          height,
          material: makeMaterial(),
        },
      });
    }
    viewer.scene.requestRender?.();
  }, [viewer, venues, visible, activeCluster, placed, simProgress]);

  useEffect(() => {
    return () => {
      if (viewer && !viewer.isDestroyed() && layerRef.current) {
        viewer.entities.remove(layerRef.current);
        layerRef.current = null;
      }
    };
  }, [viewer]);

  return null;
}
