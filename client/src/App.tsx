import { useEffect } from "react";
import { TopBar } from "./components/layout/TopBar";
import { LandmarkPanel } from "./components/layout/LandmarkPanel";
import { LandmarkListPanel } from "./components/layout/LandmarkListPanel";
import { ClusterPanel } from "./components/layout/ClusterPanel";
import { ScenarioPanel } from "./components/layout/ScenarioPanel";
import { BottomPanels } from "./components/layout/BottomPanels";
import { FilterSidebar } from "./components/layout/FilterSidebar";
import { LayersMenu } from "./components/layout/LayersMenu";
import { useSpendData } from "./hooks/useSpendData";
import { useVenueStore } from "./store/venueStore";
import { useUIStore } from "./store/uiStore";
import { useScenarioStore } from "./store/scenarioStore";

// Layout constants (px)
const HEADER_H = 96; // top bar + left breadcrumb row
const PANEL_GAP = 12;

export default function App() {
  useSpendData();
  const activeLandmark = useVenueStore((s) => s.activeLandmark);
  const setActiveLandmark = useVenueStore((s) => s.setActiveLandmark);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const setActiveCluster = useVenueStore((s) => s.setActiveCluster);
  const appReady = useVenueStore((s) => s.appReady);
  const glassOpacity = useUIStore((s) => s.glassOpacity);
  const layout = useUIStore((s) => s.layout);
  const scenarioOpen = useScenarioStore((s) => s.open);
  const filterPanelOpen = useUIStore((s) => s.filterPanelOpen);
  const layersPanelOpen = useUIStore((s) => s.layersPanelOpen);
  const rightMenuOpen = filterPanelOpen || layersPanelOpen;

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

  useEffect(() => {
    document.documentElement.style.setProperty("--glass", `rgba(24, 27, 33, ${glassOpacity})`);
  }, [glassOpacity]);

  return (
    // Transparent root — the 3D scene is rendered by UE5 behind this WebView;
    // this widget only draws the glass UI overlay on top of it.
    <div className="dashboard-root" style={{ position: "relative", width: "100vw", height: "100vh" }}>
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
      </div>
    </div>
  );
}
