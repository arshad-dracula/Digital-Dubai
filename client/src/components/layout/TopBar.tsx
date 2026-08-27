import { useState } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useFilterStore } from "../../store/filterStore";
import { useScenarioStore } from "../../store/scenarioStore";
import { useUIStore } from "../../store/uiStore";
import { LANDMARKS, getLandmarkCategories } from "../../data/landmarks";
import { fmtShort } from "../../types";
import { Breadcrumb } from "./Breadcrumb";
import logoUrl from "../../assets/propvrlogo.svg?url";
import { PulseArrowButton } from "./PulseArrowButton";

function KpiCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className="glass-panel shrink-0 px-2.5 py-1 text-center">
      <div className="text-[8px] font-semibold uppercase tracking-wider text-gray-400">{label}</div>
      <div className="mt-0.5 truncate text-xs font-bold leading-tight text-white">{value}</div>
      {sub && (
        <div className={`truncate text-[9px] font-medium ${accent ? "kpi-accent" : "text-gray-400"}`}>
          {sub}
        </div>
      )}
    </div>
  );
}

function TopBarButton({
  label,
  active,
  onClick,
  icon,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
        active
          ? "border-[#00C292]/50 bg-[#00C292]/10 text-[#00C292]"
          : "border-white/10 bg-white/5 text-gray-200 hover:bg-white/10 hover:text-white"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

const LayersIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 2L2 7l10 5 10-5-10-5z" />
    <path d="M2 17l10 5 10-5" />
    <path d="M2 12l10 5 10-5" />
  </svg>
);

const FilterIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M4 6h16M7 12h10M10 18h4" />
  </svg>
);

export function TopBar({ onExpandChange }: { onExpandChange?: (expanded: boolean) => void }) {
  const summary = useVenueStore((s) => s.summary);
  const venues = useVenueStore((s) => s.venues);
  const clusters = useVenueStore((s) => s.clusters);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const categoryFilter = useFilterStore((s) => s.filters.categories);
  const filterPanelOpen = useUIStore((s) => s.filterPanelOpen);
  const layersPanelOpen = useUIStore((s) => s.layersPanelOpen);
  const toggleFilterPanel = useUIStore((s) => s.toggleFilterPanel);
  const toggleLayersPanel = useUIStore((s) => s.toggleLayersPanel);
  const projFactor = useScenarioStore((s) => s.projFactor);
  const [kpiOpen, setKpiOpen] = useState(true);

  const toggleKpi = () => {
    const next = !kpiOpen;
    setKpiOpen(next);
    onExpandChange?.(next);
  };

  const clusterSummary = activeCluster
    ? clusters.find((c) => c.cluster === activeCluster) ?? null
    : null;

  const pf = activeCluster ? projFactor : 1;
  const totalSpend = (clusterSummary?.total_spend ?? summary?.total_spend ?? 0) * pf;
  const txCount = Math.round((clusterSummary?.tx_count ?? summary?.tx_count ?? 0) * pf);
  const avgTicket = clusterSummary?.avg_ticket ?? summary?.avg_ticket ?? 0;
  const topNat = clusterSummary?.top_nationality ?? summary?.top_nationality ?? "—";

  const clusterLandmarks = activeCluster
    ? LANDMARKS.filter(
        (l) =>
          l.cluster === activeCluster &&
          (categoryFilter.length === 0 ||
            getLandmarkCategories(l).some((c) => categoryFilter.includes(c)))
      ).sort((a, b) => b.totalSpend - a.totalSpend)
    : [];
  const topVenueGlobal = venues[0];
  const topVenueName = activeCluster
    ? (clusterLandmarks[0]?.name ?? "—")
    : (topVenueGlobal?.name ?? "—");
  const topVenueSpend = activeCluster
    ? (clusterLandmarks[0]?.totalSpend ?? 0)
    : (topVenueGlobal?.total_spend ?? 0);

  const topNatShare =
    !activeCluster && summary && totalSpend
      ? venues.reduce((a, v) => a + (v.nationality_breakdown[summary.top_nationality] ?? 0), 0) / totalSpend
      : null;

  const showKpis = !!activeCluster && kpiOpen;

  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 10 }} className="pointer-events-none">
      {/* heading (left) + controls (right) — no opaque bar: this widget floats over the UE5 render */}
      <header className="pointer-events-none flex items-start justify-between gap-4 px-5 pt-3">
        <div className="glass-panel pointer-events-auto flex min-w-0 items-center gap-3 px-4 py-2.5">
          <img src={logoUrl} alt="PropVR" height={20} style={{ height: 20, display: "block", flexShrink: 0 }} />
          <span className="truncate text-sm font-medium text-gray-300">
            Digital Dubai Data Visualization
          </span>
        </div>
        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <TopBarButton
            label="Layers"
            active={layersPanelOpen}
            onClick={toggleLayersPanel}
            icon={<LayersIcon />}
          />
          <TopBarButton
            label="Filter"
            active={filterPanelOpen}
            onClick={toggleFilterPanel}
            icon={<FilterIcon />}
          />
        </div>
      </header>

      {/* breadcrumb — left, content-width only */}
      <div className="pointer-events-none w-fit px-5 pt-2">
        <Breadcrumb />
      </div>

      {/* KPI expand / collapse — pulsing arrow when hidden */}
      {activeCluster && (
        <div
          className="pointer-events-none absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-1.5"
          style={{ top: 50, zIndex: 11 }}
        >
          <PulseArrowButton
            direction={kpiOpen ? "up" : "down"}
            pulse={!kpiOpen}
            onClick={toggleKpi}
            title={kpiOpen ? "Hide KPIs" : "Show KPIs"}
            size={30}
          />
          {showKpis && (
            <div className="pointer-events-auto flex flex-wrap justify-center gap-2">
              <KpiCard
                label={`${activeCluster} Spend`}
                value={fmtShort(totalSpend).replace(" AED", "")}
                sub="cluster total"
              />
              <KpiCard
                label="Transactions"
                value={txCount.toLocaleString()}
                sub={`avg AED ${Math.round(avgTicket)}`}
              />
              <KpiCard
                label="Top Nationality"
                value={topNat}
                sub={
                  topNatShare != null
                    ? `${fmtShort(totalSpend * topNatShare)} (${(topNatShare * 100).toFixed(1)}%)`
                    : "in cluster"
                }
                accent
              />
              <KpiCard
                label="Top Location"
                value={topVenueName}
                sub={
                  topVenueSpend && totalSpend
                    ? `${fmtShort(topVenueSpend)} (${((topVenueSpend / totalSpend) * 100).toFixed(1)}%)`
                    : undefined
                }
                accent
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
