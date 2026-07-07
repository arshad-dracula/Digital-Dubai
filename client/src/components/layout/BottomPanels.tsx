import { useMemo, useState, useEffect } from "react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  AreaChart, Area, XAxis, YAxis,
} from "recharts";
import { useVenueStore } from "../../store/venueStore";
import { useScenarioStore } from "../../store/scenarioStore";
import { temporalFraction } from "../../data/mockData";
import { CATEGORY_COLORS, fmtShort } from "../../types";

// Reference month day counts (UAE leisure weekend = Fri/Sat/Sun).
const WEEKDAY_DAYS = (30 * 4) / 7;
const WEEKEND_DAYS = (30 * 3) / 7;
const fmtHour = (h: number) => `${String(h).padStart(2, "0")}:00`;

// Reserved bottom px reported to App so the side panels end above this region.
const H_COLLAPSED = 44;
const H_CHARTS = 248;

const sumRecords = (records: Record<string, number>[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const rec of records) for (const [k, v] of Object.entries(rec)) out[k] = (out[k] ?? 0) + v;
  return out;
};

const NAT_BAR = "#3B82F6";

// Per-category daily demand peaks (hours) → a synthesised 24h spend curve for a
// landmark, so the Consumption panel reacts with a category-appropriate shape.
const CAT_PEAKS: Record<string, number[]> = {
  Restaurants: [13, 20.5], Shopping: [17, 20], Hotels: [9, 20],
  Attractions: [11, 15], Entertainment: [20.5, 22], Transport: [8, 18],
};
function landmarkHourlyCurve(category: string, totalSpend: number): number[] {
  const peaks = CAT_PEAKS[category] ?? [13, 19];
  const raw = Array.from({ length: 24 }, (_, h) =>
    peaks.reduce((a, p) => a + Math.exp(-((h - p) ** 2) / (2 * 2.3 * 2.3)), 0.05)
  );
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map((v) => (v / sum) * totalSpend);
}

function HBar({ label, pct, right }: { label: string; pct: number; right: string }) {
  return (
    <div className="flex items-center gap-1.5 py-0.5 text-[10px]">
      <span className="w-16 truncate text-gray-300">{label}</span>
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/5">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, pct)}%`, background: NAT_BAR }} />
      </div>
      <span className="w-12 text-right font-medium text-gray-200">{right}</span>
    </div>
  );
}

export function BottomPanels({ onHeightChange }: { onHeightChange?: (px: number) => void }) {
  const allVenues = useVenueStore((s) => s.venues);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const activeLandmark = useVenueStore((s) => s.activeLandmark);

  // Charts are always cluster-scoped — the whole point is per-cluster insight.
  const venues = activeCluster ? allVenues.filter((v) => v.cluster === activeCluster) : allVenues;

  // Live scenario projection: when a what-if is playing, the charts grow with
  // the projected month and the chosen sector's share rises.
  const projFactor = useScenarioStore((s) => s.projFactor);
  const projSector = useScenarioStore((s) => s.sector);
  const projecting = projFactor > 1.0001;

  const [panelOpen, setPanelOpen] = useState(true);

  const chartsVisible = panelOpen && !!activeCluster;

  const reserved = !panelOpen ? H_COLLAPSED : activeCluster ? H_CHARTS : H_COLLAPSED;
  useEffect(() => { onHeightChange?.(reserved); }, [reserved, onHeightChange]);

  const { natTotals, catTotals, hourly, total, peak, weekday, weekend } = useMemo(() => {
    const natTotals = sumRecords(venues.map((v) => v.nationality_breakdown));
    const catTotals = sumRecords(venues.map((v) => v.category_breakdown));
    const hourly = Array.from({ length: 24 }, (_, h) =>
      venues.reduce((a, v) => a + (v.hourly_spend[h] ?? 0), 0)
    );

    // Apply the live projection: scale absolute volumes by the month factor and
    // attribute the incremental spend to the proposed sector (its share grows).
    if (projecting) {
      const base = Object.values(catTotals).reduce((a, b) => a + b, 0);
      const added = base * (projFactor - 1);
      catTotals[projSector] = (catTotals[projSector] ?? 0) + added;
      for (const k of Object.keys(natTotals)) natTotals[k] *= projFactor;
      for (let h = 0; h < 24; h++) hourly[h] *= projFactor;
    }
    const total = Object.values(catTotals).reduce((a, b) => a + b, 0) || 1;

    let peakH = 0;
    for (let h = 1; h < 24; h++) if (hourly[h] > hourly[peakH]) peakH = h;
    const hourlyTotal = hourly.reduce((a, b) => a + b, 0) || 1;
    const windowShare = [peakH - 1, peakH, peakH + 1]
      .filter((h) => h >= 0 && h < 24)
      .reduce((a, h) => a + hourly[h], 0) / hourlyTotal;
    const peak = { hour: peakH, value: hourly[peakH], windowShare };

    const spendTotal = venues.reduce((a, v) => a + v.total_spend, 0) * (projecting ? projFactor : 1);
    const weekday = { total: spendTotal * temporalFraction("weekday") };
    const weekend = { total: spendTotal * temporalFraction("weekend") };
    return { natTotals, catTotals, hourly, total, peak, weekday, weekend };
  }, [venues, projecting, projFactor, projSector]);

  const natSorted = Object.entries(natTotals).sort((a, b) => b[1] - a[1]);
  const catSorted = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  const catData = catSorted.map(([name, value]) => ({ name, value }));

  // Consumption panel reacts to a selected landmark — show its category-shaped
  // hourly curve instead of the cluster aggregate.
  const { consHourly, consPeak, consTitle } = useMemo(() => {
    const series = activeLandmark
      ? landmarkHourlyCurve(activeLandmark.category, activeLandmark.totalSpend)
      : hourly;
    let pk = 0;
    for (let h = 1; h < 24; h++) if (series[h] > series[pk]) pk = h;
    const tot = series.reduce((a, b) => a + b, 0) || 1;
    const win = [pk - 1, pk, pk + 1].filter((h) => h >= 0 && h < 24).reduce((a, h) => a + series[h], 0) / tot;
    return {
      consHourly: series,
      consPeak: { hour: pk, windowShare: win },
      consTitle: activeLandmark ? activeLandmark.name : null,
    };
  }, [activeLandmark, hourly]);

  return (
    <div
      className="pointer-events-auto"
      style={{ position: "absolute", left: 20, right: 20, bottom: 12, zIndex: 10 }}
    >
      {chartsVisible && (
        <div className="filter-pop mx-auto mb-2 flex w-fit gap-2">
          <div className="glass-panel w-[190px] p-2">
            <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-white">
              By Nationality <span className="font-normal normal-case text-gray-500">({activeCluster})</span>
            </h3>
            {natSorted.slice(0, 6).map(([n, v]) => (
              <HBar key={n} label={n} pct={(v / total) * 100} right={`${((v / total) * 100).toFixed(1)}%`} />
            ))}
            {natSorted.length > 6 && (
              <HBar
                label="Others"
                pct={(natSorted.slice(6).reduce((a, [, v]) => a + v, 0) / total) * 100}
                right={`${((natSorted.slice(6).reduce((a, [, v]) => a + v, 0) / total) * 100).toFixed(1)}%`}
              />
            )}
          </div>

          <div className="glass-panel w-[210px] p-2">
            <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-white">
              By Category <span className="font-normal normal-case text-gray-500">({activeCluster})</span>
            </h3>
            <div className="flex h-[72px] items-center gap-1.5">
              <div className="h-full w-1/2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={catData} dataKey="value" innerRadius={16} outerRadius={28} paddingAngle={2} strokeWidth={0}>
                      {catData.map((d) => <Cell key={d.name} fill={CATEGORY_COLORS[d.name] ?? "#607D8B"} />)}
                    </Pie>
                    <Tooltip
                      formatter={(v: number) => fmtShort(v)}
                      contentStyle={{ background: "#0b1226", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 11 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-1/2 space-y-0.5 text-[10px]">
                {catSorted.map(([name, v]) => (
                  <li key={name} className="flex items-center gap-1.5">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: CATEGORY_COLORS[name] ?? "#607D8B" }} />
                    <span className="flex-1 truncate text-gray-300">{name}</span>
                    <span className="font-medium text-gray-200">{((v / total) * 100).toFixed(1)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="glass-panel w-[260px] p-2">
            <div className="mb-1.5 flex items-center justify-between">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-white">
                Consumption{" "}
                <span className="font-normal normal-case text-gray-500">
                  {consTitle ? `(${consTitle})` : "(AED, hourly)"}
                </span>
              </h3>
              <span className="rounded-full border border-[#00D4AA]/40 bg-[#00D4AA]/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#00D4AA]">
                Peak {fmtHour(consPeak.hour)} · {(consPeak.windowShare * 100).toFixed(0)}%
              </span>
            </div>
            <div className="h-[48px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={consHourly.map((spend, hour) => ({ hour, spend }))} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cf" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="hour" tick={{ fontSize: 10, fill: "#6B7280" }} tickLine={false} axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
                    ticks={[0, 3, 6, 9, 12, 15, 18, 21, 23]} tickFormatter={(h) => String(h).padStart(2, "0")} />
                  <YAxis tick={{ fontSize: 10, fill: "#6B7280" }} tickLine={false} axisLine={false} width={40}
                    tickFormatter={(v) => v >= 1_000 ? `${(v / 1_000).toFixed(0)}K` : String(v)} />
                  <Tooltip formatter={(v: number) => fmtShort(v)} labelFormatter={(h) => `${String(h).padStart(2, "0")}:00`}
                    contentStyle={{ background: "#0b1226", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 11 }} />
                  <Area type="monotone" dataKey="spend" stroke="#60A5FA" strokeWidth={2} fill="url(#cf)" dot={{ r: 2, fill: "#60A5FA" }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-1.5 border-t border-white/10 pt-1.5">
              <div className="mb-0.5 text-[8px] font-semibold uppercase tracking-wider text-gray-400">
                Weekday vs Weekend <span className="font-normal normal-case text-gray-600">(avg / day)</span>
              </div>
              {([
                ["Weekday", weekday.total, weekday.total / WEEKDAY_DAYS, "#60A5FA"],
                ["Weekend", weekend.total, weekend.total / WEEKEND_DAYS, "#00D4AA"],
              ] as const).map(([label, tot, perDay, color]) => {
                const maxPerDay = Math.max(weekday.total / WEEKDAY_DAYS, weekend.total / WEEKEND_DAYS) || 1;
                return (
                  <div key={label} className="flex items-center gap-1.5 py-0.5 text-[10px]">
                    <span className="w-12 text-gray-300">{label}</span>
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/5">
                      <div className="h-full rounded-full" style={{ width: `${(perDay / maxPerDay) * 100}%`, background: color }} />
                    </div>
                    <span className="w-20 text-right font-medium text-gray-200">
                      {fmtShort(tot)} <span className="text-gray-500">· {fmtShort(perDay)}/d</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {panelOpen ? (
        activeCluster ? (
          <button
            onClick={() => setPanelOpen(false)}
            title="Hide charts"
            className="glass-panel mx-auto flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold text-gray-400 hover:bg-white/10 hover:text-white"
          >
            ▾ Hide charts
          </button>
        ) : null
      ) : (
        activeCluster && (
          <button
            onClick={() => setPanelOpen(true)}
            title="Show charts"
            className="glass-panel mx-auto flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold text-[#00D4AA] hover:bg-white/10"
          >
            ▴ Charts
          </button>
        )
      )}
    </div>
  );
}
