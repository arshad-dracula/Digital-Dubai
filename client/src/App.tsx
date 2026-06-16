import { useState } from "react";
import { CesiumViewer } from "./components/cesium/CesiumViewer";
import { TopBar } from "./components/layout/TopBar";
import { FilterRail } from "./components/layout/FilterRail";
import { LandmarkPanel } from "./components/layout/LandmarkPanel";
import { BottomPanels } from "./components/layout/BottomPanels";
import { useSpendData } from "./hooks/useSpendData";
import { useVenueStore } from "./store/venueStore";

// Layout constants (px)
const HEADER_H = 88;   // title + logo + subtitle row
const KPI_H = 76;      // KPI cards row + mt-2 gap
const PANEL_GAP = 16;  // breathing room below top section

export default function App() {
  useSpendData();
  const activeLandmark = useVenueStore((s) => s.activeLandmark);
  const setActiveLandmark = useVenueStore((s) => s.setActiveLandmark);

  const [bottomExpanded, setBottomExpanded] = useState(false);
  const [kpiExpanded, setKpiExpanded] = useState(true);

  const topOffset = HEADER_H + (kpiExpanded ? KPI_H : 0) + PANEL_GAP;
  const bottomOffset = bottomExpanded ? 278 : 56;

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh" }}>
      <CesiumViewer topOffset={topOffset} />
      <TopBar onExpandChange={setKpiExpanded} />
      <FilterRail topOffset={topOffset} bottomOffset={bottomOffset} />
      <BottomPanels onExpandChange={setBottomExpanded} />
      {activeLandmark && (
        <LandmarkPanel
          landmark={activeLandmark}
          onClose={() => setActiveLandmark(null)}
          topOffset={topOffset}
          bottomOffset={bottomOffset}
        />
      )}
    </div>
  );
}
