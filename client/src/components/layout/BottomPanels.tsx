import { useMemo, useState } from "react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  AreaChart, Area, XAxis, YAxis,
} from "recharts";
import { useVenueStore } from "../../store/venueStore";
import { CATEGORY_COLORS, fmtShort } from "../../types";

const sumRecords = (records: Record<string, number>[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const rec of records) for (const [k, v] of Object.entries(rec)) out[k] = (out[k] ?? 0) + v;
  return out;
};

const PANEL_IDS = ["nationality", "category", "hourly", "rankings"] as const;
type PanelId = typeof PANEL_IDS[number];
const PANEL_LABELS: Record<PanelId, string> = {
  nationality: "By Nationality",
  category: "By Category",
  hourly: "Consumption",
  rankings: "Rankings",
};

const NAT_BAR = "#3B82F6";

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

/** Collapsible analytics drawer — hidden by default, revealed per-panel. */
export function BottomPanels({ onExpandChange }: { onExpandChange?: (expanded: boolean) => void }) {
  const venues = useVenueStore((s) => s.venues);
  const [open, setOpen] = useState<Set<PanelId>>(new Set());

  const { natTotals, catTotals, hourly, total } = useMemo(() => {
    const natTotals = sumRecords(venues.map((v) => v.nationality_breakdown));
    const catTotals = sumRecords(venues.map((v) => v.category_breakdown));
    const hourly = Array.from({ length: 24 }, (_, h) =>
      venues.reduce((a, v) => a + (v.hourly_spend[h] ?? 0), 0)
    );
    const total = Object.values(catTotals).reduce((a, b) => a + b, 0) || 1;
    return { natTotals, catTotals, hourly, total };
  }, [venues]);

  const natSorted = Object.entries(natTotals).sort((a, b) => b[1] - a[1]);
  const catSorted = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  const catData = catSorted.map(([name, value]) => ({ name, value }));

  const toggle = (id: PanelId) =>
    setOpen((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      onExpandChange?.(next.size > 0);
      return next;
    });

  const anyOpen = open.size > 0;

  return (
    <div
      className="pointer-events-auto"
      style={{ position: "absolute", left: 20, right: 20, bottom: 16, zIndex: 10 }}
    >
      {/* expanded panels row */}
      {anyOpen && (
        <div className="mb-2 flex gap-3">
          {open.has("nationality") && (
            <div className="glass-panel min-w-0 flex-1 p-3">
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white">
                By Nationality <span className="font-normal normal-case text-gray-500">(share of spend)</span>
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
          )}

          {open.has("category") && (
            <div className="glass-panel min-w-0 flex-1 p-3">
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white">
                By Category <span className="font-normal normal-case text-gray-500">(share of spend)</span>
              </h3>
              <div className="flex h-[180px] items-center gap-2">
                <div className="h-full w-1/2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={catData} dataKey="value" innerRadius={38} outerRadius={64} paddingAngle={2} strokeWidth={0}>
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
          )}

          {open.has("hourly") && (
            <div className="glass-panel min-w-0 flex-[1.5] p-3">
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white">
                Consumption Pattern <span className="font-normal normal-case text-gray-500">(AED, hourly)</span>
              </h3>
              <div className="h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourly.map((spend, hour) => ({ hour, spend }))} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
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
            </div>
          )}

          {open.has("rankings") && (
            <div className="glass-panel min-w-0 flex-[1.2] p-3">
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white">
                Top Rankings <span className="font-normal normal-case text-gray-500">(share of spend)</span>
              </h3>
              <div className="flex gap-4">
                <ol className="w-1/2 space-y-1.5 text-[11px]">
                  <li className="text-[9px] uppercase tracking-wider text-gray-500 mb-1">Nationalities</li>
                  {natSorted.slice(0, 5).map(([n, v], i) => (
                    <li key={n} className="flex items-center gap-2">
                      <span className="w-4 text-center font-bold text-blue-400">{i + 1}</span>
                      <span className="flex-1 truncate text-gray-300">{n}</span>
                      <span className="font-medium text-gray-200">{((v / total) * 100).toFixed(1)}%</span>
                    </li>
                  ))}
                </ol>
                <div className="w-1/2">
                  <div className="text-[9px] uppercase tracking-wider text-gray-500 mb-1">Categories</div>
                  {catSorted.map(([name, v]) => (
                    <HBar key={name} label={name} pct={(v / total) * 100} right={`${((v / total) * 100).toFixed(1)}%`} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* tab bar */}
      <div className="flex items-center justify-center gap-2">
        {PANEL_IDS.map((id) => (
          <button
            key={id}
            onClick={() => toggle(id)}
            className={`glass-panel flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-all hover:bg-white/10 ${
              open.has(id)
                ? "border border-blue-400/50 text-blue-300"
                : "text-gray-400"
            }`}
          >
            {PANEL_LABELS[id]}
            <span className="text-[10px]">{open.has(id) ? "▼" : "▲"}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
