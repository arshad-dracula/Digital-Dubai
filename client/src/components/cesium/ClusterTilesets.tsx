import { useEffect, useRef } from "react";
import { useVenueStore } from "../../store/venueStore";
import { CLUSTER_TILESETS } from "../../types";

/**
 * Lazy per-cluster Ion tileset manager. Loads all asset IDs for the active
 * cluster (Downtown Dubai loads two: the downtown splat + extended area).
 * Each asset is cached by ID so it loads only once.
 */
export function ClusterTilesets({ viewer }: { viewer: any }) {
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const tilesetsRef = useRef<Map<number, any>>(new Map());
  const loadingRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!viewer) return;
    const C = window.Cesium;

    // Normalise to array of asset IDs for the active cluster
    const raw = activeCluster ? CLUSTER_TILESETS[activeCluster] : null;
    const activeIds: number[] = raw == null ? [] : Array.isArray(raw) ? raw : [raw];

    // Show only tilesets belonging to the active cluster
    for (const [id, ts] of tilesetsRef.current) ts.show = activeIds.includes(id);
    viewer.scene.requestRender?.();

    for (const assetId of activeIds) {
      if (tilesetsRef.current.has(assetId) || loadingRef.current.has(assetId)) continue;
      loadingRef.current.add(assetId);
      (async () => {
        try {
          const tileset = await C.Cesium3DTileset.fromIonAssetId(assetId, {
            maximumScreenSpaceError: 48,
            // Lower GPU/host cache so splat tiles outside view are evicted
            // sooner (less memory pressure on the cluster scene).
            cacheBytes: 128 * 1024 * 1024,                 // 128 MB working set
            maximumCacheOverflowBytes: 64 * 1024 * 1024,   // +64 MB transient
            maximumMemoryUsage: 128,                        // legacy fallback (older Cesium)
            skipLevelOfDetail: false,
            preferLeaves: false,
          });
          if (viewer.isDestroyed()) return;
          viewer.scene.primitives.add(tileset);
          tileset._isClusterSplat = true;
          tilesetsRef.current.set(assetId, tileset);
          // only show if this cluster is still active
          const cur = useVenueStore.getState().activeCluster;
          const curRaw = cur ? CLUSTER_TILESETS[cur] : null;
          const curIds = curRaw == null ? [] : Array.isArray(curRaw) ? curRaw : [curRaw];
          tileset.show = curIds.includes(assetId);
        } catch (err) {
          console.error(`Ion tileset ${assetId} failed:`, err);
        } finally {
          loadingRef.current.delete(assetId);
        }
      })();
    }
  }, [viewer, activeCluster]);

  useEffect(() => {
    return () => {
      if (viewer && !viewer.isDestroyed()) {
        for (const ts of tilesetsRef.current.values()) viewer.scene.primitives.remove(ts);
      }
      tilesetsRef.current.clear();
    };
  }, [viewer]);

  return null;
}
