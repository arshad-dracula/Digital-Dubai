import { useEffect } from "react";
import { CesiumViewer } from "./components/cesium/CesiumViewer";
import { TopBar } from "./components/layout/TopBar";
import { LandmarkPanel } from "./components/layout/LandmarkPanel";
import { LandmarkListPanel } from "./components/layout/LandmarkListPanel";
import { ClusterPanel } from "./components/layout/ClusterPanel";
import { ScenarioPanel } from "./components/layout/ScenarioPanel";
import { ClusterTooltip } from "./components/layout/ClusterTooltip";
import { BottomPanels } from "./components/layout/BottomPanels";
import { FilterSidebar } from "./components/layout/FilterSidebar";
import { LayersMenu } from "./components/layout/LayersMenu";
import { useSpendData } from "./hooks/useSpendData";
import { useVenueStore } from "./store/venueStore";
import { useUIStore } from "./store/uiStore";
import { useScenarioStore } from "./store/scenarioStore";

// Layout constants (px)
const HEADER_H = 96;  // top bar + left breadcrumb row
const PANEL_GAP = 12;

export default function App() {
  useSpendData();
  const activeLandmark = useVenueStore((s) => s.activeLandmark);
  const setActiveLandmark = useVenueStore((s) => s.setActiveLandmark);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const setActiveCluster = useVenueStore((s) => s.setActiveCluster);
  const appReady = useVenueStore((s) => s.appReady);
  const phase = useVenueStore((s) => s.phase);
  const glassOpacity = useUIStore((s) => s.glassOpacity);
  const layout = useUIStore((s) => s.layout);
  const scenarioOpen = useScenarioStore((s) => s.open);
  const filterPanelOpen = useUIStore((s) => s.filterPanelOpen);
  const layersPanelOpen = useUIStore((s) => s.layersPanelOpen);
  const rightMenuOpen = filterPanelOpen || layersPanelOpen;

  // The charts/filter bar is a compact centered cluster, so the side panels
  // (at the screen edges) always extend nearly to the bottom — same as when
  // the bottom section is collapsed — rather than being shortened by it.
  const PANEL_BOTTOM = 56;

  const topOffset = HEADER_H + PANEL_GAP;
  const filterSidebarTop = 52;

  // Layout presets decide which side each panel sits on (and whether the
  // venue list is shown at all).
  const listSide: "left" | "right" = layout === "mirror" ? "right" : "left";
  const detailSide: "left" | "right" = layout === "mirror" ? "left" : "right";
  const showList = layout !== "focus";
  const hideRightPanels = (side: "left" | "right") => rightMenuOpen && side === "right";

  useEffect(() => {
    document.body.classList.toggle("app-ready", appReady);
  }, [appReady]);

  // Live UI transparency — drives the shared --glass token.
  useEffect(() => {
    document.documentElement.style.setProperty("--glass", `rgba(24, 27, 33, ${glassOpacity})`);
  }, [glassOpacity]);

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh" }}>
      <CesiumViewer topOffset={topOffset} />
      <div
        aria-hidden
        style={{
          position: "fixed", inset: 0, zIndex: 2, pointerEvents: "none",
          background:
            phase === "globe"
              ? "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.42) 100%)"
              : "radial-gradient(ellipse at center, transparent 68%, rgba(0,0,0,0.22) 100%)",
          opacity: phase === "aerial" && appReady ? 0.5 : 1,
          transition: "opacity 0.8s ease, background 0.8s ease",
        }}
      />
      <div className="app-ui">
        <TopBar />
        <FilterSidebar topOffset={filterSidebarTop} />
        <LayersMenu topOffset={filterSidebarTop} />

        {/* Left/right venue list once a cluster is selected (hidden in Focus) */}
        {activeCluster && showList && !hideRightPanels(listSide) && (
          <LandmarkListPanel
            cluster={activeCluster}
            onClose={() => setActiveCluster(null)}
            topOffset={topOffset}
            bottomOffset={PANEL_BOTTOM}
            side={listSide}
          />
        )}

        <BottomPanels />

        {/* Detail panel priority: scenario planner > landmark detail > cluster overview */}
        {!hideRightPanels(detailSide) && scenarioOpen && activeCluster ? (
          <ScenarioPanel
            cluster={activeCluster}
            topOffset={topOffset}
            bottomOffset={PANEL_BOTTOM}
            side={detailSide}
          />
        ) : !hideRightPanels(detailSide) && activeLandmark ? (
          <LandmarkPanel
            landmark={activeLandmark}
            onClose={() => setActiveLandmark(null)}
            topOffset={topOffset}
            bottomOffset={PANEL_BOTTOM}
            side={detailSide}
          />
        ) : !hideRightPanels(detailSide) && activeCluster ? (
          <ClusterPanel
            cluster={activeCluster}
            onClose={() => setActiveCluster(null)}
            topOffset={topOffset}
            bottomOffset={PANEL_BOTTOM}
            side={detailSide}
          />
        ) : null}

        {/* Cluster hover tooltip */}
        <ClusterTooltip />
      </div>
    </div>
  );
}
