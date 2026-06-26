import { useVenueStore } from "../../store/venueStore";

/**
 * Globe › Dubai › Cluster breadcrumb. Parent levels are clickable to fly
 * back out; the current level is highlighted teal and inert.
 */
export function Breadcrumb() {
  const phase = useVenueStore((s) => s.phase);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const setActiveCluster = useVenueStore((s) => s.setActiveCluster);
  const setPhase = useVenueStore((s) => s.setPhase);
  const setAppReady = useVenueStore((s) => s.setAppReady);

  // Nothing to show while still on the globe entry scene.
  if (phase !== "aerial") return null;

  // Flip back to the globe phase; GlobeEntry flies the camera out, restores
  // globe lighting, and re-drops the marker.
  const backToGlobe = () => {
    setActiveCluster(null);
    setAppReady(false);
    setPhase("globe");
  };
  const backToDubai = () => setActiveCluster(null);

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
      {crumb("Globe", backToGlobe)}
      {sep}
      {activeCluster ? crumb("Dubai", backToDubai) : current("Dubai")}
      {activeCluster && sep}
      {activeCluster && current(activeCluster)}
    </div>
  );
}
