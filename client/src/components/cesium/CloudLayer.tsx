import { useEffect, useRef } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useLightingStore } from "../../store/lightingStore";

const CLUSTER_CLOUDS: Record<string, { lng: number; lat: number; alt: number; w: number; h: number }[]> = {
  "Downtown Dubai": [
    { lng: 55.263, lat: 25.208, alt: 430, w: 1900, h: 290 },
    { lng: 55.281, lat: 25.212, alt: 390, w: 1400, h: 230 },
    { lng: 55.293, lat: 25.200, alt: 460, w: 1700, h: 270 },
    { lng: 55.270, lat: 25.193, alt: 410, w: 2100, h: 310 },
    { lng: 55.255, lat: 25.202, alt: 370, w: 1300, h: 220 },
    { lng: 55.288, lat: 25.218, alt: 490, w: 1600, h: 260 },
  ],
  "Dubai Marina": [
    { lng: 55.128, lat: 25.088, alt: 380, w: 1600, h: 250 },
    { lng: 55.145, lat: 25.083, alt: 340, w: 1300, h: 220 },
    { lng: 55.136, lat: 25.095, alt: 420, w: 1900, h: 280 },
    { lng: 55.118, lat: 25.079, alt: 360, w: 1400, h: 230 },
    { lng: 55.153, lat: 25.077, alt: 400, w: 1700, h: 250 },
  ],
};

export function CloudLayer({ viewer }: { viewer: any }) {
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const cloudsEnabled = useLightingStore((s) => s.presets[s.sceneView].clouds);
  const cloudCoverage = useLightingStore((s) => s.presets[s.sceneView].cloudCoverage);
  const cloudAlt = useLightingStore((s) => s.presets[s.sceneView].cloudAlt);
  const cloudsRef = useRef<any>(null);

  useEffect(() => {
    if (!viewer) return;
    const C = window.Cesium;

    if (cloudsRef.current) {
      if (!viewer.isDestroyed()) viewer.scene.primitives.remove(cloudsRef.current);
      cloudsRef.current = null;
    }

    if (!activeCluster || !cloudsEnabled || !C.CloudCollection) return;

    const defs = CLUSTER_CLOUDS[activeCluster];
    if (!defs) return;

    const coverage = cloudCoverage / 100;
    const altScale = cloudAlt / 1500;

    try {
      const collection = viewer.scene.primitives.add(new C.CloudCollection({ show: true }));
      for (const d of defs) {
        collection.add({
          position: C.Cartesian3.fromDegrees(d.lng, d.lat, d.alt * altScale),
          scale: new C.Cartesian2(d.w * coverage, d.h * coverage),
          maximumSize: new C.Cartesian3(28, 14, 16),
          slice: 0.38,
          brightness: 0.95,
        });
      }
      cloudsRef.current = collection;
      viewer.scene.requestRender?.();
    } catch {
      // CloudCollection may not be available in all builds
    }

    return () => {
      if (viewer && !viewer.isDestroyed() && cloudsRef.current) {
        viewer.scene.primitives.remove(cloudsRef.current);
        cloudsRef.current = null;
      }
    };
  }, [viewer, activeCluster, cloudsEnabled, cloudCoverage, cloudAlt]);

  return null;
}
