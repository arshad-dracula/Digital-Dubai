import { useEffect, useState } from "react";
import { useVenueStore } from "../../store/venueStore";
import { fmtShort } from "../../types";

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
    <div className="glass-panel flex-1 min-w-0 px-4 py-2.5">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">{label}</div>
      <div className="mt-0.5 truncate text-xl font-bold text-white">{value}</div>
      {sub && (
        <div className={`truncate text-[11px] font-medium ${accent ? "kpi-accent" : "text-gray-400"}`}>
          {sub}
        </div>
      )}
    </div>
  );
}

export function TopBar({ onExpandChange }: { onExpandChange?: (expanded: boolean) => void }) {
  const summary = useVenueStore((s) => s.summary);
  const venues = useVenueStore((s) => s.venues);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const setActiveCluster = useVenueStore((s) => s.setActiveCluster);
  const [kpiOpen, setKpiOpen] = useState(true);

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const toggleKpi = () => {
    const next = !kpiOpen;
    setKpiOpen(next);
    onExpandChange?.(next);
  };

  const topVenue = venues[0];
  const totalSpend = summary?.total_spend ?? 0;
  const topNatShare =
    summary && totalSpend
      ? venues.reduce((a, v) => a + (v.nationality_breakdown[summary.top_nationality] ?? 0), 0) / totalSpend
      : 0;

  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 10 }} className="pointer-events-none">
      {/* title row */}
      <header className="pointer-events-auto flex items-start justify-between px-5 pt-3">
        <div>
          <div className="mb-1.5">
            <img src="/propvrlogo.svg" alt="PropVR" height={22} style={{ height: 22, display: "block" }} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Digital Dubai Data visualization</h1>
          <p className="text-xs text-gray-400">
            Real-time view of credit card transactions &amp; venue performance
            {activeCluster && (
              <>
                {" "}·{" "}
                <button onClick={() => setActiveCluster(null)} className="text-blue-400 hover:underline">
                  Dubai
                </button>{" "}
                › <span className="text-gray-200">{activeCluster}</span>
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="glass-panel px-3 py-1.5 text-xs font-medium text-gray-200">
            📅 {now.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
          </span>
          <span className="glass-panel px-3 py-1.5 text-xs font-medium text-gray-200">
            🕐 {now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
          </span>
          <span className="glass-panel px-3 py-1.5 text-[11px] text-gray-400">Live · 60s cache</span>
          {/* KPI toggle button */}
          <button
            onClick={toggleKpi}
            className={`glass-panel flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all hover:bg-white/10 ${
              kpiOpen ? "border border-blue-400/50 text-blue-300" : "text-gray-400"
            }`}
            title={kpiOpen ? "Hide KPI cards" : "Show KPI cards"}
          >
            KPIs <span className="text-[10px]">{kpiOpen ? "▼" : "▲"}</span>
          </button>
        </div>
      </header>

      {/* KPI cards row — collapsible */}
      <div
        style={{
          overflow: "hidden",
          maxHeight: kpiOpen ? 90 : 0,
          opacity: kpiOpen ? 1 : 0,
          transition: "max-height 0.3s ease, opacity 0.2s ease",
          marginLeft: 250,
          marginRight: 332,
        }}
        className="pointer-events-auto mt-2 flex gap-3"
      >
        <KpiCard
          label="Total Spend (AED)"
          value={summary ? fmtShort(totalSpend).replace(" AED", "") : "—"}
          sub="all venues in view"
        />
        <KpiCard
          label="Transaction Count"
          value={summary ? summary.tx_count.toLocaleString() : "—"}
          sub={summary ? `avg ${fmtShort(summary.avg_ticket)}` : undefined}
        />
        <KpiCard
          label="Top Nationality"
          value={summary?.top_nationality ?? "—"}
          sub={
            summary && topNatShare
              ? `${fmtShort(totalSpend * topNatShare)} (${(topNatShare * 100).toFixed(1)}%)`
              : undefined
          }
          accent
        />
        <KpiCard
          label="Top Location"
          value={topVenue?.name ?? "—"}
          sub={
            topVenue && totalSpend
              ? `${fmtShort(topVenue.total_spend)} (${((topVenue.total_spend / totalSpend) * 100).toFixed(1)}%)`
              : undefined
          }
          accent
        />
      </div>
    </div>
  );
}
