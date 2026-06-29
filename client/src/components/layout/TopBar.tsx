import { useState } from "react";
import { useVenueStore } from "../../store/venueStore";
import { useFilterStore } from "../../store/filterStore";
import { useScenarioStore } from "../../store/scenarioStore";
import { LANDMARKS, getLandmarkCategories } from "../../data/landmarks";
import { fmtShort } from "../../types";
import { Breadcrumb } from "./Breadcrumb";
import logoUrl from "../../assets/propvrlogo.svg?url";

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
    <div className="glass-panel shrink-0 px-3.5 py-1.5 text-center">
      <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">{label}</div>
      <div className="mt-0.5 truncate text-[15px] font-bold leading-tight text-white">{value}</div>
      {sub && (
        <div className={`truncate text-[10px] font-medium ${accent ? "kpi-accent" : "text-gray-400"}`}>
          {sub}
        </div>
      )}
    </div>
  );
}

export function TopBar({ onExpandChange }: { onExpandChange?: (expanded: boolean) => void }) {
  const summary = useVenueStore((s) => s.summary);
  const venues = useVenueStore((s) => s.venues);
  const clusters = useVenueStore((s) => s.clusters);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const categoryFilter = useFilterStore((s) => s.filters.categories);
  const projFactor = useScenarioStore((s) => s.projFactor);
  const [kpiOpen, setKpiOpen] = useState(true);

  const toggleKpi = () => {
    const next = !kpiOpen;
    setKpiOpen(next);
    onExpandChange?.(next);
  };

  // Cluster-aware KPI values
  const clusterSummary = activeCluster
    ? clusters.find((c) => c.cluster === activeCluster) ?? null
    : null;

  // Scale by the live scenario projection (1 when none) so KPIs grow with playback.
  const pf = activeCluster ? projFactor : 1;
  const totalSpend = (clusterSummary?.total_spend ?? summary?.total_spend ?? 0) * pf;
  const txCount = Math.round((clusterSummary?.tx_count ?? summary?.tx_count ?? 0) * pf);
  const avgTicket = clusterSummary?.avg_ticket ?? summary?.avg_ticket ?? 0;
  const topNat = clusterSummary?.top_nationality ?? summary?.top_nationality ?? "—";

  // Top venue: in cluster or globally — respects the active category filter.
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
      {/* heading (left) + controls (right) */}
      <header className="flex items-start justify-between gap-4 px-5 pt-3">
        <div className="glass-panel pointer-events-auto px-4 py-2.5">
          <div className="mb-1.5">
            <img src={logoUrl} alt="PropVR" height={22} style={{ height: 22, display: "block" }} />
          </div>
          <h1 className="whitespace-nowrap text-2xl font-bold tracking-tight text-[#00D4AA]">Digital Dubai Data visualization</h1>
        </div>
        <div className="pointer-events-auto flex items-center gap-2" style={{ marginRight: 92 }}>
          <span className="glass-panel px-3 py-1.5 text-xs font-medium text-gray-200">
            📅 Jan 2026
          </span>
          {activeCluster && (
            <button
              onClick={toggleKpi}
              className={`glass-panel flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all hover:bg-white/10 ${
                kpiOpen ? "border border-[#00D4AA]/50 text-[#00D4AA]" : "text-gray-400"
              }`}
              title={kpiOpen ? "Hide KPI cards" : "Show KPI cards"}
            >
              KPIs <span className="text-[10px]">{kpiOpen ? "▼" : "▲"}</span>
            </button>
          )}
        </div>
      </header>

      {/* page-centered: breadcrumb stacked above the KPI cards */}
      <div className="pointer-events-none absolute left-1/2 top-3 flex -translate-x-1/2 flex-col items-center gap-2">
        <Breadcrumb />
        {showKpis && (
          <div className="pointer-events-auto flex gap-2.5">
            <KpiCard
              label={`${activeCluster} Spend`}
              value={fmtShort(totalSpend).replace(" AED", "")}
              sub="cluster total"
            />
            <KpiCard
              label="Transaction Count"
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
    </div>
  );
}
