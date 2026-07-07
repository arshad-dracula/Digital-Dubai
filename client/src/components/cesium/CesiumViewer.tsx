import { useEffect, useRef } from "react";
import { useCesiumViewer } from "../../hooks/useCesiumViewer";
import { flyToClusterCam, flyToAerial } from "../../cesium/cameraControl";
import { useVenueStore } from "../../store/venueStore";
import { useDebugStore } from "../../store/debugStore";
import { HeatmapLayer } from "./HeatmapLayer";
import { LandmarkMarkers } from "./LandmarkMarkers";
import { AreaOutlines } from "./AreaOutlines";
import { ClusterTilesets } from "./ClusterTilesets";
import { DebugPanel } from "./DebugPanel";
import { CloudLayer } from "./CloudLayer";
import { GlobeEntry } from "./GlobeEntry";
import { MetroLines } from "./MetroLines";
import { ScenarioLayer } from "./ScenarioLayer";
import { LandmarkCharts3D } from "./LandmarkCharts3D";
import { Landmark3DBars } from "./Landmark3DBars";
import { LightingDebugPanel } from "./LightingDebugPanel";
import { LightingSync } from "./LightingSync";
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
  const phase = useVenueStore((s) => s.phase);
  const clusterCameras = useDebugStore((s) => s.clusterCameras);

  // Fly to cluster / aerial overview on selection change — but only once
  // we're inside the Dubai view (the GlobeEntry component owns the globe phase).
  useEffect(() => {
    if (!viewer || activeVenue || phase !== "aerial") return;
    if (activeCluster) {
      const cam = clusterCameras[activeCluster];
      if (cam) flyToClusterCam(cam);
    } else {
      flyToAerial();
    }
  }, [viewer, activeCluster, phase]);  // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div ref={containerRef} style={{ position: "absolute", inset: 0 }} />
      {viewer && (
        <CesiumErrorBoundary>
          <GlobeEntry viewer={viewer} />
          <AreaOutlines viewer={viewer} />
          <ClusterTilesets viewer={viewer} />
          <HeatmapLayer viewer={viewer} />
          <MetroLines viewer={viewer} />
          <LandmarkMarkers viewer={viewer} />
          <ScenarioLayer viewer={viewer} />
          <LandmarkCharts3D viewer={viewer} />
          <Landmark3DBars viewer={viewer} />
          <CloudLayer viewer={viewer} />
          <DebugPanel viewer={viewer} />
          <LightingSync viewer={viewer} />
          <LightingDebugPanel viewer={viewer} />
        </CesiumErrorBoundary>
      )}
    </>
  );
}
