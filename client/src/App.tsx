import { useEffect } from "react";
import { TopBar } from "./components/layout/TopBar";
import { LandmarkPanel } from "./components/layout/LandmarkPanel";
import { LandmarkListPanel } from "./components/layout/LandmarkListPanel";
import { ClusterPanel } from "./components/layout/ClusterPanel";
import { ScenarioPanel } from "./components/layout/ScenarioPanel";
import { BottomPanels } from "./components/layout/BottomPanels";
import { useSpendData } from "./hooks/useSpendData";
import { useVenueStore } from "./store/venueStore";
import { useUIStore } from "./store/uiStore";
import { useScenarioStore } from "./store/scenarioStore";

const HEADER_H = 104;
const PANEL_GAP = 16;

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

  const PANEL_BOTTOM = 56;
  const topOffset = HEADER_H + PANEL_GAP;
  const listSide: "left" | "right" = layout === "mirror" ? "right" : "left";
  const detailSide: "left" | "right" = layout === "mirror" ? "left" : "right";
  const showList = layout !== "focus";

  useEffect(() => {
    document.body.classList.toggle("app-ready", appReady);
  }, [appReady]);

  useEffect(() => {
    document.documentElement.style.setProperty("--glass", `rgba(24, 27, 33, ${glassOpacity})`);
  }, [glassOpacity]);

  return (
    <div
      className="dashboard-root"
      style={{
        position: "relative",
        width: "100vw",
        height: "100vh",
        background: "var(--bg)",
      }}
    >
      <div className="app-ui">
        <TopBar />

        {activeCluster && showList && (
          <LandmarkListPanel
            cluster={activeCluster}
            onClose={() => setActiveCluster(null)}
            topOffset={topOffset}
            bottomOffset={PANEL_BOTTOM}
            side={listSide}
          />
        )}

        <BottomPanels />

        {scenarioOpen && activeCluster ? (
          <ScenarioPanel
            cluster={activeCluster}
            topOffset={topOffset}
            bottomOffset={PANEL_BOTTOM}
            side={detailSide}
          />
        ) : activeLandmark ? (
          <LandmarkPanel
            landmark={activeLandmark}
            onClose={() => setActiveLandmark(null)}
            topOffset={topOffset}
            bottomOffset={PANEL_BOTTOM}
            side={detailSide}
          />
        ) : activeCluster ? (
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
