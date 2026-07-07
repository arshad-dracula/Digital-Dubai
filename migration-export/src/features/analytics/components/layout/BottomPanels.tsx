import { useMemo, useState, useRef, useEffect } from "react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  AreaChart, Area, XAxis, YAxis,
} from "recharts";
import { useVenueStore } from "../../store/venueStore";
import { useFilterStore } from "../../store/filterStore";
import { useScenarioStore } from "../../store/scenarioStore";
import { temporalFraction } from "../../data/mockData";
import { CATEGORY_COLORS, CATEGORIES, NATIONALITIES, SCHEMES, fmtShort } from "../../types";
import { RangeCalendar } from "./RangeCalendar";
import { PinLayerIcon, HeatmapLayerIcon, MetroLayerIcon, Bars3DLayerIcon } from "./LayerIcons";

// Reference month day counts (UAE leisure weekend = Fri/Sat/Sun).
const WEEKDAY_DAYS = (30 * 4) / 7;
const WEEKEND_DAYS = (30 * 3) / 7;
const fmtHour = (h: number) => `${String(h).padStart(2, "0")}:00`;

// Reserved bottom px reported to App so the side panels end above this region.
const H_COLLAPSED = 56;   // just the expand handle
const H_BAR = 68;         // filter bar only (global view)
const H_CHARTS = 312;     // charts strip + bar (cluster view)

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
    <div className="flex items-center gap-2 py-0.5 text-[11px]">
      <span className="w-20 truncate text-gray-300">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, pct)}%`, background: NAT_BAR }} />
      </div>
      <span className="w-14 text-right font-medium text-gray-200">{right}</span>
    </div>
  );
}

/** A bottom-bar pill that opens a popover panel ABOVE it (controlled). */
function FilterPill({
  id,
  label,
  active,
  openId,
  setOpenId,
  children,
}: {
  id: string;
  label: string;
  active: boolean;
  openId: string | null;
  setOpenId: (v: string | null) => void;
  children: () => React.ReactNode;
}) {
  const open = openId === id;
  return (
    <div className="relative shrink-0" data-filterpill>
      <button
        onClick={() => setOpenId(open ? null : id)}
        className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
          active
            ? "bg-[#00D4AA] text-gray-900"
            : open
            ? "border border-[#00D4AA]/50 bg-[#00D4AA]/10 text-[#00D4AA]"
            : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10 hover:text-gray-100"
        }`}
      >
        {label}
        <span className="text-[9px] opacity-70">{open ? "▾" : "▴"}</span>
      </button>
      {open && (
        <div className="glass-panel filter-pop absolute bottom-full left-1/2 z-40 mb-2 w-56 -translate-x-1/2 p-2 shadow-2xl">
          {children()}
        </div>
      )}
    </div>
  );
}

function CheckList({
  options,
  selected,
  onToggle,
  onSelectAll,
  onClear,
  dots,
}: {
  options: readonly string[];
  selected: string[];
  onToggle: (v: string) => void;
  onSelectAll: () => void;
  onClear: () => void;
  dots?: Record<string, string>;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between border-b border-white/10 px-1 pb-1.5">
        <button onClick={onSelectAll} className="text-[10px] font-semibold text-[#00D4AA] hover:underline">
          Select all
        </button>
        <button onClick={onClear} className="text-[10px] font-semibold text-gray-400 hover:text-gray-200">
          Clear
        </button>
      </div>
      <div className="max-h-52 overflow-y-auto">
        {options.map((o) => (
          <label key={o} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs text-gray-200 hover:bg-white/5">
            <input type="checkbox" checked={selected.includes(o)} onChange={() => onToggle(o)} className="accent-[#00D4AA]" />
            {dots?.[o] && <span className="h-2 w-2 rounded-full" style={{ background: dots[o] }} />}
            {o}
          </label>
        ))}
      </div>
    </div>
  );
}

export function BottomPanels({ onHeightChange }: { onHeightChange?: (px: number) => void }) {
  const allVenues = useVenueStore((s) => s.venues);
  const activeCluster = useVenueStore((s) => s.activeCluster);
  const activeLandmark = useVenueStore((s) => s.activeLandmark);
  const {
    filters, layers, toggleLayer,
    toggleNationality, clearNationalities, setNationalities,
    toggleCategory, clearCategories, setCategories,
    toggleScheme, clearSchemes, setSchemes,
    setHourRange, setDateRange, clearAllFilters,
  } = useFilterStore();

  // Charts are always cluster-scoped — the whole point is per-cluster insight.
  const venues = activeCluster ? allVenues.filter((v) => v.cluster === activeCluster) : allVenues;

  // Live scenario projection: when a what-if is playing, the charts grow with
  // the projected month and the chosen sector's share rises.
  const projFactor = useScenarioStore((s) => s.projFactor);
  const projSector = useScenarioStore((s) => s.sector);
  const projecting = projFactor > 1.0001;

  // Master collapse for the whole bottom section (filters + charts).
  const [panelOpen, setPanelOpen] = useState(true);
  // Which filter popover is open — charts hide while one is expanded.
  const [openFilter, setOpenFilter] = useState<string | null>(null);

  // Charts only render in a cluster view, when the section is open and no
  // filter popover is expanded.
  const chartsVisible = panelOpen && !!activeCluster && !openFilter;

  // Report reserved bottom px so the side panels end above this region.
  const reserved = !panelOpen ? H_COLLAPSED : activeCluster ? H_CHARTS : H_BAR;
  useEffect(() => { onHeightChange?.(reserved); }, [reserved, onHeightChange]);

  // Close the open filter popover when clicking outside any pill.
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest?.("[data-filterpill]")) setOpenFilter(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  // Local hour-range slider state, debounced before dispatching to the store.
  const [range, setRange] = useState<[number, number]>([filters.hour_min, filters.hour_max]);
  useEffect(() => { setRange([filters.hour_min, filters.hour_max]); }, [filters.hour_min, filters.hour_max]);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setHourRange(range[0], range[1]), 200);
    return () => clearTimeout(debounceRef.current);
  }, [range, setHourRange]);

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

  const hourLabel =
    filters.hour_min === 0 && filters.hour_max === 23
      ? "Hours"
      : `${fmtHour(filters.hour_min)}–${fmtHour(filters.hour_max)}`;
  const dateLabel = filters.date_start
    ? `${filters.date_start}${filters.date_end ? ` → ${filters.date_end}` : "…"}`
    : "Date";

  const anyFilterActive =
    filters.nationalities.length > 0 ||
    filters.categories.length > 0 ||
    filters.schemes.length > 0 ||
    !!filters.date_start ||
    filters.hour_min !== 0 ||
    filters.hour_max !== 23;

  return (
    <div
      className="pointer-events-auto"
      style={{ position: "absolute", left: 20, right: 20, bottom: 16, zIndex: 10 }}
    >
      {/* per-cluster analytics — hidden in global view and while a filter is open */}
      {chartsVisible && (
        <div className="filter-pop mx-auto mb-2 flex w-fit gap-3">
          {/* By Nationality */}
          <div className="glass-panel w-[228px] p-2.5">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white">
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

          {/* By Category */}
          <div className="glass-panel w-[250px] p-2.5">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white">
              By Category <span className="font-normal normal-case text-gray-500">({activeCluster})</span>
            </h3>
            <div className="flex h-[96px] items-center gap-2">
              <div className="h-full w-1/2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={catData} dataKey="value" innerRadius={22} outerRadius={38} paddingAngle={2} strokeWidth={0}>
                      {catData.map((d) => <Cell key={d.name} fill={CATEGORY_COLORS[d.name] ?? "#607D8B"} />)}
                    </Pie>
                    <Tooltip
                      formatter={(v: number) => fmtShort(v)}
                      contentStyle={{ background: "#0b1226", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 11 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-1/2 space-y-1 text-[11px]">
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

          {/* Consumption */}
          <div className="glass-panel w-[330px] p-2.5">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-white">
                Consumption{" "}
                <span className="font-normal normal-case text-gray-500">
                  {consTitle ? `(${consTitle})` : "(AED, hourly)"}
                </span>
              </h3>
              <span className="rounded-full border border-[#00D4AA]/40 bg-[#00D4AA]/10 px-2 py-0.5 text-[10px] font-semibold text-[#00D4AA]">
                Peak {fmtHour(consPeak.hour)} · {(consPeak.windowShare * 100).toFixed(0)}% in ±1h
              </span>
            </div>
            <div className="h-[64px]">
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
            <div className="mt-2 border-t border-white/10 pt-2">
              <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
                Weekday vs Weekend <span className="font-normal normal-case text-gray-600">(avg / day)</span>
              </div>
              {([
                ["Weekday", weekday.total, weekday.total / WEEKDAY_DAYS, "#60A5FA"],
                ["Weekend", weekend.total, weekend.total / WEEKEND_DAYS, "#00D4AA"],
              ] as const).map(([label, tot, perDay, color]) => {
                const maxPerDay = Math.max(weekday.total / WEEKDAY_DAYS, weekend.total / WEEKEND_DAYS) || 1;
                return (
                  <div key={label} className="flex items-center gap-2 py-0.5 text-[11px]">
                    <span className="w-14 text-gray-300">{label}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
                      <div className="h-full rounded-full" style={{ width: `${(perDay / maxPerDay) * 100}%`, background: color }} />
                    </div>
                    <span className="w-24 text-right font-medium text-gray-200">
                      {fmtShort(tot)} <span className="text-gray-500">· {fmtShort(perDay)}/d</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── compact, centered control bar ── */}
      {panelOpen ? (
        <div className="glass-panel mx-auto flex w-fit items-center gap-2.5 rounded-2xl px-3 py-2">
          {/* layer toggles */}
          <div className="flex shrink-0 items-center gap-1 border-r border-white/10 pr-2">
            <button
              onClick={() => toggleLayer("flags")}
              title="Landmark pins"
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                layers.flags ? "bg-[#00D4AA]/20 text-[#00D4AA]" : "text-gray-600 hover:bg-white/5 hover:text-gray-400"
              }`}
            >
              <PinLayerIcon />
            </button>
            <button
              onClick={() => toggleLayer("heatmap")}
              title="Heatmap overlay"
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                layers.heatmap ? "bg-[#00D4AA]/20 text-[#00D4AA]" : "text-gray-600 hover:bg-white/5 hover:text-gray-400"
              }`}
            >
              <HeatmapLayerIcon />
            </button>
            <button
              onClick={() => toggleLayer("metro")}
              title="Dubai Metro lines"
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                layers.metro ? "bg-[#00D4AA]/20 text-[#00D4AA]" : "text-gray-600 hover:bg-white/5 hover:text-gray-400"
              }`}
            >
              <MetroLayerIcon />
            </button>
            {activeCluster && (
              <button
                onClick={() => toggleLayer("bars3d")}
                title="3D category bar graphs"
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                  layers.bars3d ? "bg-[#00D4AA]/20 text-[#00D4AA]" : "text-gray-600 hover:bg-white/5 hover:text-gray-400"
                }`}
              >
                <Bars3DLayerIcon />
              </button>
            )}
          </div>

          {/* filter pills */}
          <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wider text-gray-500">Filters</span>
          <FilterPill id="nat" label={filters.nationalities.length ? `Nationality · ${filters.nationalities.length}` : "Nationality"} active={filters.nationalities.length > 0} openId={openFilter} setOpenId={setOpenFilter}>
            {() => <CheckList options={NATIONALITIES} selected={filters.nationalities} onToggle={toggleNationality} onSelectAll={() => setNationalities([...NATIONALITIES])} onClear={clearNationalities} />}
          </FilterPill>
          <FilterPill id="cat" label={filters.categories.length ? `Category · ${filters.categories.length}` : "Category"} active={filters.categories.length > 0} openId={openFilter} setOpenId={setOpenFilter}>
            {() => <CheckList options={CATEGORIES} selected={filters.categories} onToggle={toggleCategory} onSelectAll={() => setCategories([...CATEGORIES])} onClear={clearCategories} dots={CATEGORY_COLORS} />}
          </FilterPill>
          <FilterPill id="pay" label={filters.schemes.length ? `Payment · ${filters.schemes.length}` : "Payment"} active={filters.schemes.length > 0} openId={openFilter} setOpenId={setOpenFilter}>
            {() => <CheckList options={SCHEMES} selected={filters.schemes} onToggle={toggleScheme} onSelectAll={() => setSchemes([...SCHEMES])} onClear={clearSchemes} />}
          </FilterPill>
          <FilterPill id="date" label={dateLabel} active={!!filters.date_start} openId={openFilter} setOpenId={setOpenFilter}>
            {() => (
              <div>
                {(filters.date_start || filters.date_end) && (
                  <button onClick={() => setDateRange(null, null)} className="mb-1.5 w-full rounded px-2 py-1 text-left text-[11px] text-[#00D4AA] hover:bg-white/5">
                    Clear dates
                  </button>
                )}
                <RangeCalendar start={filters.date_start} end={filters.date_end} onChange={setDateRange} />
              </div>
            )}
          </FilterPill>
          <FilterPill id="hours" label={hourLabel} active={filters.hour_min !== 0 || filters.hour_max !== 23} openId={openFilter} setOpenId={setOpenFilter}>
            {() => (
              <div className="space-y-2.5 p-1">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px]">
                    <span className="text-gray-500">From</span>
                    <span className="font-semibold text-[#00D4AA]">{fmtHour(range[0])}</span>
                  </div>
                  <input type="range" min={0} max={23} value={range[0]}
                    onChange={(e) => setRange([Math.min(Number(e.target.value), range[1]), range[1]])}
                    className="w-full accent-[#00D4AA]" />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px]">
                    <span className="text-gray-500">To</span>
                    <span className="font-semibold text-[#00D4AA]">{fmtHour(range[1])}</span>
                  </div>
                  <input type="range" min={0} max={23} value={range[1]}
                    onChange={(e) => setRange([range[0], Math.max(Number(e.target.value), range[0])])}
                    className="w-full accent-[#00D4AA]" />
                </div>
              </div>
            )}
          </FilterPill>

          {/* clear all */}
          {anyFilterActive && (
            <button
              onClick={clearAllFilters}
              className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-gray-300 hover:bg-white/10 hover:text-white"
            >
              ✕ Clear all
            </button>
          )}

          {/* collapse whole section */}
          <button
            onClick={() => setPanelOpen(false)}
            title="Hide filters & charts"
            className="shrink-0 flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            ▾
          </button>
        </div>
      ) : (
        // collapsed: a single up-arrow handle that expands the section
        <button
          onClick={() => setPanelOpen(true)}
          title="Show filters & charts"
          className="glass-panel mx-auto flex w-fit items-center gap-1.5 rounded-full px-4 py-1.5 text-[11px] font-semibold text-[#00D4AA] hover:bg-white/10"
        >
          ▴ Filters{activeCluster ? " & Charts" : ""}
        </button>
      )}
    </div>
  );
}
