import type { Landmark } from "../data/landmarks";

/** Metres above the roof line where the pin dot is anchored. */
export function pinOffsetAboveRoof(heightM: number): number {
  if (heightM <= 12) return 5;
  if (heightM <= 60) return 8;
  if (heightM <= 150) return 12;
  return Math.min(22, Math.round(heightM * 0.015));
}

/** Best estimate of roof elevation (metres, WGS84 ellipsoid). */
export function roofHeightMeters(
  terrainH: number,
  buildingHeightM: number,
  meshRoofH?: number | null,
): number {
  const dataRoof = terrainH + buildingHeightM;
  if (meshRoofH == null || !Number.isFinite(meshRoofH)) return dataRoof;
  // Tileset hit well above ground — use it when it plausibly matches the tower.
  if (meshRoofH >= terrainH + buildingHeightM * 0.45) {
    return Math.max(dataRoof, meshRoofH);
  }
  return dataRoof;
}

export function landmarkPinAltitudeMeters(
  lm: Landmark,
  terrainH: number,
  meshRoofH?: number | null,
): number {
  const roof = roofHeightMeters(terrainH, lm.heightM, meshRoofH);
  return roof + pinOffsetAboveRoof(lm.heightM);
}

/** Sample terrain + optional 3D mesh roof heights for a batch of landmarks. */
export async function sampleLandmarkPinAltitudes(
  viewer: any,
  landmarks: Landmark[],
): Promise<number[]> {
  if (!landmarks.length) return [];
  const C = window.Cesium;
  const cartographics = landmarks.map((lm) =>
    C.Cartographic.fromDegrees(lm.lng, lm.lat),
  );

  if (viewer.terrainProvider) {
    try {
      await C.sampleTerrainMostDetailed(viewer.terrainProvider, cartographics);
    } catch {
      /* flat / missing terrain — heights stay at 0 */
    }
  }

  const meshHeights = await Promise.all(
    cartographics.map(async (carto: any) => {
      if (!viewer.scene.clampToHeightSupported) return null;
      try {
        const clamped = await viewer.scene.clampToHeightMostDetailed(
          C.Cartographic.clone(carto),
        );
        if (C.defined(clamped)) {
          return C.Cartographic.fromCartesian(clamped).height as number;
        }
      } catch {
        /* no mesh at this location */
      }
      return null;
    }),
  );

  return landmarks.map((lm, i) =>
    landmarkPinAltitudeMeters(lm, cartographics[i].height ?? 0, meshHeights[i]),
  );
}
