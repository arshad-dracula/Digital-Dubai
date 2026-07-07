import { CLUSTER_AREAS } from "../types";

export type ClusterRing = [number, number][];

/** Custom debug-drawn polygon overrides static fallback per cluster zone. */
export function getEffectiveClusterRings(
  drawnPolygons: Record<string, ClusterRing>,
): ClusterRing[] {
  return CLUSTER_AREAS.map((def) => {
    const custom = drawnPolygons[def.displayName];
    return custom && custom.length >= 3 ? custom : def.fallback;
  });
}

export function clusterForPoint(
  lng: number,
  lat: number,
  rings: ClusterRing[],
): string | null {
  for (let i = 0; i < CLUSTER_AREAS.length; i++) {
    if (pointInRing(lng, lat, rings[i])) return CLUSTER_AREAS[i].cluster;
  }
  return null;
}

export function pointInRing(lng: number, lat: number, ring: ClusterRing): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}
