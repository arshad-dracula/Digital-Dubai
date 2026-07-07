/** Sync world terrain for Viewer constructor (`terrain` option — not terrainProvider). */
export function createWorldTerrainSync(C: any) {
  if (C.Terrain?.fromWorldTerrain) {
    return C.Terrain.fromWorldTerrain({
      requestWaterMask: true,
      requestVertexNormals: true,
    });
  }
  return undefined;
}

/** Apply world terrain with water mask when toggling terrain at runtime (Debug panel). */
export async function applyWorldTerrainWithWaterMask(viewer: any, C: any): Promise<void> {
  if (!viewer || viewer.isDestroyed()) return;

  const terrain = createWorldTerrainSync(C);
  if (terrain) {
    if (viewer.scene?.setTerrain) {
      await Promise.resolve(viewer.scene.setTerrain(terrain));
    } else if (terrain.provider) {
      viewer.terrainProvider = terrain.provider;
      if (terrain.provider.readyPromise) {
        await Promise.resolve(terrain.provider.readyPromise);
      }
    }
    return;
  }

  if (C.CesiumTerrainProvider?.fromIonAssetId) {
    const provider = await C.CesiumTerrainProvider.fromIonAssetId(1, {
      requestWaterMask: true,
      requestVertexNormals: true,
    });
    if (!viewer.isDestroyed()) {
      if (viewer.scene?.setTerrain && C.Terrain?.fromWorldTerrain) {
        await Promise.resolve(viewer.scene.setTerrain(C.Terrain.fromWorldTerrain({
          requestWaterMask: true,
          requestVertexNormals: true,
        })));
      } else {
        viewer.terrainProvider = provider;
        if (provider.readyPromise) await Promise.resolve(provider.readyPromise);
      }
    }
    return;
  }

  if (C.createWorldTerrainAsync) {
    const provider = await C.createWorldTerrainAsync({
      requestWaterMask: true,
      requestVertexNormals: true,
    });
    if (!viewer.isDestroyed()) {
      viewer.terrainProvider = provider;
      if (provider.readyPromise) await Promise.resolve(provider.readyPromise);
    }
  }
}

export function terrainProviderHasWaterMask(viewer: any): boolean {
  const tp = viewer?.scene?.terrain?.provider ?? viewer?.terrainProvider;
  return tp?.hasWaterMask === true;
}
