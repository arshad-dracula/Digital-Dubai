import { useEffect, useRef } from "react";
import { useCesiumViewer, flyToCluster } from "../../hooks/useCesiumViewer";
import { useVenueStore } from "../../store/venueStore";
import { useDebugStore } from "../../store/debugStore";
import { HeatmapLayer } from "./HeatmapLayer";
import { LandmarkMarkers } from "./LandmarkMarkers";
import { AreaOutlines } from "./AreaOutlines";
import { ClusterTilesets } from "./ClusterTilesets";
import { DebugPanel } from "./DebugPanel";
import { CloudLayer } from "./CloudLayer";
import { CesiumErrorBoundary } from "./CesiumErrorBoundary";

/**
 * Owns the full-viewport Cesium scene. Aerial overview shows area outlines;
 * clicking one zooms in, streams the cluster's Gaussian splat tileset, and
 * hides the globe imagery so splat gaps show dark instead of satellite.
 */
export function CesiumViewer({ topOffset = 170 }: { topOffset?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewer = useCesiumViewer(containerRef);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const activeVenue = useVenueStore((s) => s.activeVenue);
  const clusterCameras = useDebugStore((s) => s.clusterCameras);
  const overviewCam = useDebugStore((s) => s.overviewCam);

  // fly to cluster / overview on selection change
  useEffect(() => {
    if (!viewer || activeVenue) return;
    const C = window.Cesium;
    // Always release any lookAt constraint before flying. Otherwise flyTo
    // animates within the previous local reference frame and swings the
    // camera out to a globe view en route to the destination.
    try { viewer.camera.lookAtTransform(C.Matrix4.IDENTITY); } catch {}
    const target = activeCluster ? clusterCameras[activeCluster] : overviewCam;
    // Overview: free orbit (no lookAt lock) so the camera stays at the tuned
    // aerial position. Clusters: lock orbit pivot on the zone.
    if (target) flyToCluster(viewer, target.lng, target.lat, target.altitude, target.heading ?? 0, target.pitch ?? -55, !!activeCluster);
  }, [viewer, activeCluster]);  // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div ref={containerRef} style={{ position: "absolute", inset: 0 }} />
      {viewer && (
        <CesiumErrorBoundary>
          <AreaOutlines viewer={viewer} />
          <ClusterTilesets viewer={viewer} />
          <HeatmapLayer viewer={viewer} />
          <LandmarkMarkers viewer={viewer} />
          <CloudLayer viewer={viewer} />
          <DebugPanel viewer={viewer} />
        </CesiumErrorBoundary>
      )}
    </>
  );
}
