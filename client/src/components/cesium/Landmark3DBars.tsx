import { useEffect, useRef } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useFilterStore } from "../../store/filterStore";
import { CATEGORY_COLORS } from "../../types";
import { LANDMARKS, getLandmarkCategories } from "../../data/landmarks";

type BarTier = "normal" | "dimmed" | "highlight";

const TIER: Record<
  BarTier,
  {
    scale: number;
    width: number;
    minH: number;
    alpha: number;
    outlineAlpha: number;
    northM: number;
    barSpacing: number;
    maxCats: number;
    showLabels: boolean;
    font: string;
    labelOffset: number;
    labelNearScale: number;
    labelFarScale: number;
  }
> = {
  // Cluster view — no landmark selected: all bars large with labels
  normal: {
    scale: 5.2,
    width: 18,
    minH: 28,
    alpha: 0.82,
    outlineAlpha: 0.4,
    northM: 38,
    barSpacing: 22,
    maxCats: 4,
    showLabels: true,
    font: "600 12px 'Poppins', sans-serif",
    labelOffset: 22,
    labelNearScale: 1.15,
    labelFarScale: 0.72,
  },
  // Another landmark is selected — recede into the background
  dimmed: {
    scale: 2.6,
    width: 9,
    minH: 12,
    alpha: 0.28,
    outlineAlpha: 0.12,
    northM: 22,
    barSpacing: 12,
    maxCats: 3,
    showLabels: false,
    font: "600 10px 'Poppins', sans-serif",
    labelOffset: 14,
    labelNearScale: 0.8,
    labelFarScale: 0.4,
  },
  // Selected landmark — dominant height, width, and labels
  highlight: {
    scale: 8.5,
    width: 28,
    minH: 42,
    alpha: 0.96,
    outlineAlpha: 0.75,
    northM: 52,
    barSpacing: 32,
    maxCats: 5,
    showLabels: true,
    font: "700 15px 'Poppins', sans-serif",
    labelOffset: 32,
    labelNearScale: 1.35,
    labelFarScale: 0.85,
  },
};

/**
 * Category bar charts rendered in-scene beside every landmark in the active
 * cluster. Visible once a cluster is selected (not only when one pin is open).
 */
export function Landmark3DBars({ viewer }: { viewer: any }) {
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const activeLandmark = useVenueStore((s) => s.activeLandmark);
  const phase = useVenueStore((s) => s.phase);
  const categoryFilter = useFilterStore((s) => s.filters.categories);
  const entitiesRef = useRef<any[]>([]);

  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;
    const C = window.Cesium;
    for (const e of entitiesRef.current) viewer.entities.remove(e);
    entitiesRef.current = [];

    if (!activeCluster || phase !== "aerial") {
      viewer.scene.requestRender?.();
      return;
    }

    const shown = LANDMARKS.filter(
      (l) =>
        l.cluster === activeCluster &&
        (categoryFilter.length === 0 ||
          getLandmarkCategories(l).some((c) => categoryFilter.includes(c))),
    );

    const tierFor = (lmId: string): BarTier => {
      if (!activeLandmark) return "normal";
      return activeLandmark.id === lmId ? "highlight" : "dimmed";
    };

    const addBar = (
      lm: (typeof shown)[0],
      eastM: number,
      pct: number,
      color: any,
      label: string,
      tier: BarTier,
    ) => {
      const cfg = TIER[tier];
      const latRad = C.Math.toRadians(lm.lat);
      const mLat = 1 / 111_320;
      const mLng = 1 / (111_320 * Math.cos(latRad));
      const lng = lm.lng + eastM * mLng;
      const lat = lm.lat + cfg.northM * mLat;
      const h = Math.max(pct * cfg.scale, cfg.minH);

      entitiesRef.current.push(viewer.entities.add({
        position: C.Cartesian3.fromDegrees(lng, lat, h / 2),
        box: {
          dimensions: new C.Cartesian3(cfg.width, cfg.width, h),
          material: color.withAlpha(cfg.alpha),
          outline: true,
          outlineColor: C.Color.WHITE.withAlpha(cfg.outlineAlpha),
        },
      }));

      if (cfg.showLabels) {
        entitiesRef.current.push(viewer.entities.add({
          position: C.Cartesian3.fromDegrees(lng, lat, h + cfg.labelOffset),
          label: {
            text: label,
            font: cfg.font,
            fillColor: tier === "highlight" ? C.Color.WHITE : C.Color.fromCssColorString("#e8eaed"),
            style: C.LabelStyle.FILL_AND_OUTLINE,
            outlineColor: C.Color.fromCssColorString("#0d1117").withAlpha(0.95),
            outlineWidth: tier === "highlight" ? 4 : 3,
            verticalOrigin: C.VerticalOrigin.BOTTOM,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
            scaleByDistance: new C.NearFarScalar(
              400,
              cfg.labelNearScale,
              8000,
              cfg.labelFarScale,
            ),
            showBackground: tier === "highlight",
            backgroundColor: C.Color.fromCssColorString("#0d1117").withAlpha(0.72),
            backgroundPadding: new C.Cartesian2(8, 5),
          },
        }));
      }
    };

    for (const lm of shown) {
      const tier = tierFor(lm.id);
      const cfg = TIER[tier];
      const cats = getLandmarkCategories(lm).slice(0, cfg.maxCats);
      const weights = cats.map((_, i) => Math.pow(0.62, i));
      const wSum = weights.reduce((a, b) => a + b, 0) || 1;
      cats.forEach((cat, i) => {
        const pct = (weights[i] / wSum) * 100;
        addBar(
          lm,
          48 + i * cfg.barSpacing,
          pct,
          C.Color.fromCssColorString(CATEGORY_COLORS[cat] ?? "#607D8B"),
          `${cat}\n${pct.toFixed(0)}%`,
          tier,
        );
      });
    }

    viewer.scene.requestRender?.();
    return () => {
      if (viewer.isDestroyed()) return;
      for (const e of entitiesRef.current) viewer.entities.remove(e);
      entitiesRef.current = [];
    };
  }, [viewer, activeCluster, activeLandmark, phase, categoryFilter]);

  return null;
}
