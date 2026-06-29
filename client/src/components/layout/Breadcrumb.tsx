import { useVenueStore } from "../../store/venueStore";
import { navigateToAerial } from "../../ue5/dashboardNavigation";

/** Dubai › Cluster › Landmark breadcrumb for the UE5 dashboard widget. */
export function Breadcrumb() {
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const activeLandmark = useVenueStore((s) => s.activeLandmark);
  const setActiveLandmark = useVenueStore((s) => s.setActiveLandmark);

  const backToDubai = () => navigateToAerial();
  const backToCluster = () => setActiveLandmark(null);

  const sep = <span style={{ margin: "0 8px", color: "rgba(255,255,255,0.25)", fontSize: 10 }}>›</span>;
  const crumb = (label: string, onClick: () => void) => (
    <span
      onClick={onClick}
      style={{ cursor: "pointer", color: "#8b949e", whiteSpace: "nowrap", transition: "color 0.2s" }}
      onMouseEnter={(e) => (e.currentTarget.style.color = "#fff")}
      onMouseLeave={(e) => (e.currentTarget.style.color = "#8b949e")}
    >
      {label}
    </span>
  );
  const current = (label: string) => (
    <span style={{ color: "#00D4AA", whiteSpace: "nowrap" }}>{label}</span>
  );

  return (
    <div
      className="glass-panel pointer-events-auto"
      style={{
        display: "flex",
        alignItems: "center",
        padding: "6px 14px",
        fontSize: 12,
        fontFamily: "Poppins, system-ui, sans-serif",
        color: "#8b949e",
        whiteSpace: "nowrap",
      }}
    >
      {activeCluster ? crumb("Dubai", backToDubai) : current("Dubai")}
      {activeCluster && sep}
      {activeCluster && (activeLandmark ? crumb(activeCluster, backToCluster) : current(activeCluster))}
      {activeLandmark && sep}
      {activeLandmark && current(activeLandmark.name)}
    </div>
  );
}
