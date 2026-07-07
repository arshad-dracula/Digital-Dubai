import { useEffect, useRef } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useFilterStore } from "../../store/filterStore";
import { CATEGORY_COLORS } from "../../types";
import { LANDMARKS, getLandmarkCategories } from "../../data/landmarks";
import { getBarFaceLabelTexture } from "../../cesium/barLabelImage";

type BarTier = "normal" | "hover" | "dimmed" | "highlight";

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
  }
> = {
  normal: {
    scale: 6.5,
    width: 26,
    minH: 32,
    alpha: 0.82,
    outlineAlpha: 0.4,
    northM: 42,
    barSpacing: 30,
    maxCats: 4,
    showLabels: false,
  },
  hover: {
    scale: 10.5,
    width: 46,
    minH: 52,
    alpha: 0.94,
    outlineAlpha: 0.8,
    northM: 56,
    barSpacing: 44,
    maxCats: 5,
    showLabels: true,
  },
  dimmed: {
    scale: 2.8,
    width: 11,
    minH: 14,
    alpha: 0.28,
    outlineAlpha: 0.12,
    northM: 24,
    barSpacing: 14,
    maxCats: 3,
    showLabels: false,
  },
  highlight: {
    scale: 10.5,
    width: 46,
    minH: 52,
    alpha: 0.94,
    outlineAlpha: 0.8,
    northM: 56,
    barSpacing: 44,
    maxCats: 5,
    showLabels: true,
  },
};

/** South-facing quad (local −Y) — nearly full bar face for label texture. */
function barLabelFaceCorners(C: any, enu: any, barWidth: number, barHeight: number) {
  const half = barWidth / 2;
  const inset = barWidth * 0.02;
  const faceW = barWidth - inset * 2;
  const faceH = barHeight * 0.98;
  const z0 = (barHeight - faceH) / 2;
  const z1 = z0 + faceH;
  const y = -half - 0.08;

  const local = [
    new C.Cartesian3(-faceW / 2, y, z0),
    new C.Cartesian3(faceW / 2, y, z0),
    new C.Cartesian3(faceW / 2, y, z1),
    new C.Cartesian3(-faceW / 2, y, z1),
  ];
  return local.map((p: any) => C.Matrix4.multiplyByPoint(enu, p, new C.Cartesian3()));
}

/**
 * Category bar charts rendered in-scene beside every landmark in the active
 * cluster. Labels are 3D textures on the bar face (90° vertical text).
 */
export function Landmark3DBars({ viewer }: { viewer: any }) {
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const activeLandmark = useVenueStore((s) => s.activeLandmark);
  const hoveredLandmark = useVenueStore((s) => s.hoveredLandmark);
  const phase = useVenueStore((s) => s.phase);
  const categoryFilter = useFilterStore((s) => s.filters.categories);
  const bars3dVisible = useFilterStore((s) => s.layers.bars3d);
  const entitiesRef = useRef<any[]>([]);

  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;
    const C = window.Cesium;
    for (const e of entitiesRef.current) viewer.entities.remove(e);
    entitiesRef.current = [];

    if (!activeCluster || phase !== "aerial" || !bars3dVisible) {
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
      if (activeLandmark) {
        return activeLandmark.id === lmId ? "highlight" : "dimmed";
      }
      if (hoveredLandmark?.id === lmId) return "hover";
      return "normal";
    };

    const addBar = (
      lm: (typeof shown)[0],
      eastM: number,
      pct: number,
      color: any,
      category: string,
      tier: BarTier,
    ) => {
      const cfg = TIER[tier];
      const latRad = C.Math.toRadians(lm.lat);
      const mLat = 1 / 111_320;
      const mLng = 1 / (111_320 * Math.cos(latRad));
      const lng = lm.lng + eastM * mLng;
      const lat = lm.lat + cfg.northM * mLat;
      const h = Math.max(pct * cfg.scale, cfg.minH);

      const ground = C.Cartesian3.fromDegrees(lng, lat, 0);
      const enu = C.Transforms.eastNorthUpToFixedFrame(ground);
      const barCenter = C.Cartesian3.fromDegrees(lng, lat, h / 2);
      const orientation = C.Transforms.headingPitchRollQuaternion(
        barCenter,
        new C.HeadingPitchRoll(0, 0, 0),
      );

      entitiesRef.current.push(viewer.entities.add({
        position: C.Cartesian3.fromDegrees(lng, lat, h / 2),
        orientation,
        box: {
          dimensions: new C.Cartesian3(cfg.width, cfg.width, h),
          material: color.withAlpha(cfg.alpha),
          outline: true,
          outlineColor: C.Color.WHITE.withAlpha(cfg.outlineAlpha),
        },
      }));

      if (cfg.showLabels) {
        const inset = cfg.width * 0.02;
        const faceW = cfg.width - inset * 2;
        const faceH = h * 0.98;
        const texture = getBarFaceLabelTexture(category, pct, faceW, faceH);
        const corners = barLabelFaceCorners(C, enu, cfg.width, h);

        entitiesRef.current.push(viewer.entities.add({
          polygon: {
            hierarchy: new C.PolygonHierarchy(corners),
            material: new C.ImageMaterialProperty({
              image: texture,
              transparent: true,
            }),
            perPositionHeight: true,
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
          56 + i * cfg.barSpacing,
          pct,
          C.Color.fromCssColorString(CATEGORY_COLORS[cat] ?? "#607D8B"),
          cat,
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
  }, [viewer, activeCluster, activeLandmark, hoveredLandmark, phase, categoryFilter, bars3dVisible]);

  return null;
}
