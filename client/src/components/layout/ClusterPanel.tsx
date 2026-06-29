import { useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useVenueStore } from "../../store/venueStore";
import { useScenarioStore } from "../../store/scenarioStore";
import { LANDMARKS } from "../../data/landmarks";
import { CATEGORY_COLORS, fmtShort } from "../../types";

const fmtAED = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : String(n);

const sumRecords = (records: Record<string, number>[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const rec of records) for (const [k, v] of Object.entries(rec)) out[k] = (out[k] ?? 0) + v;
  return out;
};

function StarRow({ rating }: { rating: number }) {
  const full = Math.round(rating);
  return (
    <span className="text-[12px] leading-none text-amber-400">
      {"★".repeat(full)}<span className="text-gray-600">{"★".repeat(5 - full)}</span>
      <span className="ml-1.5 text-[12px] font-bold text-white">{rating.toFixed(1)}</span>
    </span>
  );
}

/**
 * Cluster-level right panel — shown when a zone is selected but no landmark.
 * Tab 1: cluster overview (spend, categories, nationalities). Tab 2: details
 * of the cluster's most popular venue, with a jump to its full landmark panel.
 */
export function ClusterPanel({
  cluster,
  onClose,
  topOffset = 170,
  bottomOffset = 56,
  side = "right",
}: {
  cluster: string;
  onClose: () => void;
  topOffset?: number;
  bottomOffset?: number;
  side?: "left" | "right";
}) {
  const clusters = useVenueStore((s) => s.clusters);
  const setActiveLandmark = useVenueStore((s) => s.setActiveLandmark);
  const openScenario = useScenarioStore((s) => s.setOpen);
  const [tab, setTab] = useState<"overview" | "top">("overview");

  const summary = clusters.find((c) => c.cluster === cluster);
  const venueCount = summary?.venues.length ?? 0;
  const clusterLandmarks = LANDMARKS.filter((l) => l.cluster === cluster).sort((a, b) => b.totalSpend - a.totalSpend);
  const top = clusterLandmarks[0];

  const catTotals = summary ? sumRecords(summary.venues.map((v) => v.category_breakdown)) : {};
  const catSorted = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  const catData = catSorted.map(([name, value]) => ({ name, value }));
  const catTotal = catSorted.reduce((a, [, v]) => a + v, 0) || 1;

  const natTotals = summary ? sumRecords(summary.venues.map((v) => v.nationality_breakdown)) : {};
  const natSorted = Object.entries(natTotals).sort((a, b) => b[1] - a[1]);
  const natTotal = natSorted.reduce((a, [, v]) => a + v, 0) || 1;

  return (
    <aside
      className="glass-panel pointer-events-auto flex flex-col overflow-hidden"
      style={{ position: "absolute", top: topOffset, [side]: 20, bottom: bottomOffset + 8, width: 320, zIndex: 20, transition: "top 0.3s ease, bottom 0.3s ease" }}
    >
      {/* header */}
      <div className="relative shrink-0 border-b border-white/10 p-3.5 pr-10">
        <button onClick={onClose} className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-sm text-gray-300 hover:bg-white/20 hover:text-white" aria-label="Close">✕</button>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Cluster · {venueCount} venues</div>
        <h2 className="text-lg font-bold leading-tight text-white">{cluster}</h2>
        <button
          onClick={() => openScenario(true)}
          className="mt-2 w-full rounded-lg border border-[#00D4AA]/50 bg-[#00D4AA]/10 py-1.5 text-[11px] font-semibold text-[#00D4AA] transition-colors hover:bg-[#00D4AA]/20"
        >
          🔮 Scenario Planner — predict growth
        </button>
      </div>

      {/* tabs */}
      <div className="flex shrink-0 border-b border-white/10">
        {([["overview", "Cluster Overview"], ["top", "Most Popular Venue"]] as const).map(([t, label]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 text-[11px] font-semibold uppercase tracking-wider transition-colors ${
              tab === t ? "border-b-2 border-[#00D4AA] text-[#00D4AA]" : "text-gray-500 hover:text-gray-300"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="overflow-y-auto p-3.5">
        {tab === "overview" ? (
          <>
            {/* KPI row */}
            <div className="grid grid-cols-3 gap-2 border-b border-white/10 pb-3">
              <div>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Total Spend</div>
                <div className="text-base font-bold text-white">AED {fmtAED(summary?.total_spend ?? 0)}</div>
              </div>
              <div>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Transactions</div>
                <div className="text-base font-bold text-white">{(summary?.tx_count ?? 0).toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Avg Ticket</div>
                <div className="text-base font-bold text-white">AED {Math.round(summary?.avg_ticket ?? 0)}</div>
              </div>
            </div>

            {/* Category breakdown */}
            <div className="mt-3">
              <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Spend by Category</h4>
              <div className="flex items-center gap-2">
                <div className="h-28 w-28 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={catData} dataKey="value" innerRadius={28} outerRadius={48} paddingAngle={2} strokeWidth={0}>
                        {catData.map((d) => <Cell key={d.name} fill={CATEGORY_COLORS[d.name] ?? "#607D8B"} />)}
                      </Pie>
                      <Tooltip formatter={(v: number) => fmtShort(v)} contentStyle={{ background: "#0b1226", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="flex-1 space-y-1 text-[11px]">
                  {catSorted.map(([name, v]) => (
                    <li key={name} className="flex items-center gap-1.5">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: CATEGORY_COLORS[name] ?? "#607D8B" }} />
                      <span className="flex-1 truncate text-gray-300">{name}</span>
                      <span className="font-medium text-gray-200">{((v / catTotal) * 100).toFixed(0)}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Top nationalities */}
            <div className="mt-3 border-t border-white/10 pt-3">
              <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Top Visitor Nationalities</h4>
              {natSorted.slice(0, 5).map(([country, v]) => (
                <div key={country} className="flex items-center gap-2 py-0.5 text-[11px]">
                  <span className="w-24 truncate text-gray-300">{country}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-[#00D4AA]" style={{ width: `${(v / natTotal) * 100}%` }} />
                  </div>
                  <span className="w-10 text-right font-medium text-gray-200">{((v / natTotal) * 100).toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            {top ? (
              <>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Most popular in {cluster}</div>
                <h3 className="mt-0.5 text-base font-bold leading-tight text-white">{top.name}</h3>
                <div className="mt-1 flex items-center justify-between">
                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-gray-300">{top.category}</span>
                  <StarRow rating={top.starRating} />
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 border-y border-white/10 py-3">
                  <div>
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Total Spend</div>
                    <div className="text-base font-bold text-white">AED {fmtAED(top.totalSpend)}</div>
                  </div>
                  <div>
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Transactions</div>
                    <div className="text-base font-bold text-white">{top.txCount.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">Avg / Visit</div>
                    <div className="text-base font-bold text-white">AED {Math.round(top.totalSpend / top.txCount).toLocaleString()}</div>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 text-[11px]">
                  <div className="flex justify-between"><span className="text-gray-400">Top Payment</span><span className="font-medium text-gray-200">{top.topPayment}</span></div>
                  <div className="flex justify-between"><span className="text-gray-400">Top Nationality</span><span className="font-medium text-gray-200">{top.nationalityBreakdown[0]?.flag} {top.topNationality}</span></div>
                  <div className="flex justify-between"><span className="text-gray-400">Contactless</span><span className="font-medium text-gray-200">{top.contactlessPct.toFixed(0)}%</span></div>
                  <div className="flex justify-between"><span className="text-gray-400">Reviews</span><span className="font-medium text-gray-200">{top.reviewCount.toLocaleString()}</span></div>
                </div>

                <button
                  onClick={() => setActiveLandmark(top)}
                  className="mt-4 w-full rounded-lg bg-[#00D4AA] py-2 text-[12px] font-semibold text-gray-900 transition-opacity hover:opacity-90"
                >
                  View full details →
                </button>

                {clusterLandmarks.length > 1 && (
                  <div className="mt-4 border-t border-white/10 pt-3">
                    <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Other Top Venues</h4>
                    {clusterLandmarks.slice(1, 5).map((l, i) => (
                      <button
                        key={l.id}
                        onClick={() => setActiveLandmark(l)}
                        className="flex w-full items-center gap-2 rounded px-1 py-1 text-left text-[11px] hover:bg-white/5"
                      >
                        <span className="w-4 text-center font-bold text-[#00D4AA]">{i + 2}</span>
                        <span className="flex-1 truncate text-gray-300">{l.name}</span>
                        <span className="font-medium text-gray-200">AED {fmtAED(l.totalSpend)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="py-8 text-center text-[12px] text-gray-500">No venue data for this cluster.</div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
