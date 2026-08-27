import { useEffect, useMemo } from "react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { useVenueStore } from "../../store/venueStore";
import { useScenarioStore } from "../../store/scenarioStore";
import {
  SECTORS, buildProfile, opportunityScores, simulate, recommendationText, monthLabel, adoptionRamp, fmtPct, type Sector,
} from "../../data/predict";
import { fmtShort, CATEGORY_COLORS } from "../../types";

export function ScenarioPanel({
  cluster,
  topOffset = 116,
  bottomOffset = 56,
  side = "right",
}: {
  cluster: string;
  topOffset?: number;
  bottomOffset?: number;
  side?: "left" | "right";
}) {
  const allVenues = useVenueStore((s) => s.venues);
  const {
    sector, months, playing, hypotheticalCount,
    setOpen, setSector, setMonths, setPlaying, setHypotheticalCount, setProjFactor, setSimProgress,
  } = useScenarioStore();

  const venues = useMemo(() => allVenues.filter((v) => v.cluster === cluster), [allVenues, cluster]);
  const profile = useMemo(() => buildProfile(cluster, venues), [cluster, venues]);
  const scores = useMemo(() => opportunityScores(profile), [profile]);
  const rec = useMemo(() => recommendationText(profile, scores), [profile, scores]);

  // No 3D scene to drop pins on here — the venue count is a manual stepper;
  // UE5 emits a bind event on change so its own scene can react/visualize.
  const count = hypotheticalCount;

  const sim = useMemo(() => simulate(profile, sector, count, Math.max(months, 1)), [profile, sector, count, months]);

  // Publish the live projection factor so the heatmap + landmark hover react
  // to the current month. Reset to 1 on unmount.
  useEffect(() => {
    setProjFactor(count > 0 ? sim.factorAt(months) : 1);
    setSimProgress(count > 0 ? adoptionRamp(months) : 0);
  }, [sim, months, count, setProjFactor, setSimProgress]);
  useEffect(() => () => { setProjFactor(1); setSimProgress(0); }, [setProjFactor, setSimProgress]);

  // Play: sweep the month 0 → 12, then stop.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      const m = useScenarioStore.getState().months;
      if (m >= 12) { setPlaying(false); return; }
      setMonths(m + 1);
    }, 650);
    return () => clearInterval(id);
  }, [playing, setMonths, setPlaying]);

  const chartData = sim.series.map((p) => ({
    month: monthLabel(p.month).split(" ")[0],
    Baseline: Math.round(p.baselineTx),
    Scenario: Math.round(p.scenarioTx),
  }));

  return (
    <aside
      className="glass-panel pointer-events-auto flex flex-col overflow-hidden"
      style={{ position: "absolute", top: topOffset, [side]: 20, bottom: bottomOffset + 8, width: 340, zIndex: 25, transition: "top 0.3s ease, bottom 0.3s ease" }}
    >
      <div className="relative shrink-0 border-b border-white/10 p-3.5 pr-10">
        <button onClick={() => setOpen(false)} className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-sm text-gray-300 hover:bg-white/20 hover:text-white" aria-label="Close">✕</button>
        <div className="text-[9px] font-semibold uppercase tracking-wider text-[#00D4AA]">Scenario Planner · {cluster}</div>
        <h2 className="text-base font-bold leading-tight text-white">What-if Predictive Analysis</h2>
        <p className="mt-0.5 text-[10px] text-gray-500">Huff gravity + Bass diffusion projection</p>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5">
        {/* sector selector */}
        <div>
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">New venue type</div>
          <div className="flex flex-wrap gap-1.5">
            {SECTORS.map((s) => (
              <button
                key={s}
                onClick={() => setSector(s as Sector)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  sector === s ? "bg-[#00D4AA] text-gray-900" : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            Hypothetical {sector.toLowerCase()} venues
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setHypotheticalCount(count - 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-lg text-white hover:bg-white/10"
              aria-label="Decrease venue count"
            >
              −
            </button>
            <span className="min-w-[2rem] text-center text-xl font-bold text-white">{count}</span>
            <button
              type="button"
              onClick={() => setHypotheticalCount(count + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-lg text-white hover:bg-white/10"
              aria-label="Increase venue count"
            >
              +
            </button>
          </div>
          <div className="mt-1.5 text-center text-[11px] text-gray-400">
            {count > 0
              ? <>Projecting <span className="font-bold text-white">{count}</span> new {sector.toLowerCase()} in {cluster}</>
              : <>Set count above zero to project scenario impact</>}
          </div>
        </div>

        {/* month / play */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            <span>Projection month</span>
            <span className="text-[#00D4AA]">{monthLabel(months)}{months > 0 ? ` · +${months}mo` : " · now"}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { if (!playing && months >= 12) setMonths(0); setPlaying(!playing); }}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#00D4AA] text-gray-900 hover:opacity-90"
              title={playing ? "Pause" : "Play projection"}
            >
              {playing ? "⏸" : "▶"}
            </button>
            <input type="range" min={0} max={12} value={months}
              onChange={(e) => { setPlaying(false); setMonths(Number(e.target.value)); }}
              className="w-full accent-[#00D4AA]" />
          </div>
        </div>

        {/* uplift summary at the current month */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-[#00D4AA]/30 bg-[#00D4AA]/10 p-2.5">
            <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-300">Transactions</div>
            <div className="text-lg font-bold text-[#00D4AA]">{fmtPct(sim.txUpliftPct)}</div>
            <div className="text-[10px] text-gray-400">+{Math.round(sim.addedTx).toLocaleString()} tx / mo</div>
          </div>
          <div className="rounded-lg border border-[#00D4AA]/30 bg-[#00D4AA]/10 p-2.5">
            <div className="text-[9px] font-semibold uppercase tracking-wider text-gray-300">Spend</div>
            <div className="text-lg font-bold text-[#00D4AA]">{fmtPct(sim.spendUpliftPct)}</div>
            <div className="text-[10px] text-gray-400">+{fmtShort(sim.addedSpend)} / mo</div>
          </div>
        </div>

        {/* projection chart */}
        <div className="mt-3 h-[150px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ left: 0, right: 6, top: 6, bottom: 0 }}>
              <defs>
                <linearGradient id="sc" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00D4AA" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#00D4AA" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tick={{ fontSize: 9, fill: "#6B7280" }} tickLine={false} axisLine={{ stroke: "rgba(255,255,255,0.1)" }} interval={1} />
              <YAxis tick={{ fontSize: 9, fill: "#6B7280" }} tickLine={false} axisLine={false} width={36}
                tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}K` : String(v)} />
              <Tooltip formatter={(v: number) => v.toLocaleString()} contentStyle={{ background: "#0b1226", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 11 }} />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <Area type="monotone" dataKey="Baseline" stroke="#6B7280" strokeWidth={1.5} fill="transparent" dot={false} />
              <Area type="monotone" dataKey="Scenario" stroke="#00D4AA" strokeWidth={2} fill="url(#sc)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* recommendation */}
        <div className="mt-3 rounded-lg border border-white/10 bg-white/5 p-3">
          <div className="mb-1.5 flex items-center gap-1.5">
            <span className="text-sm">💡</span>
            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-[#00D4AA]">Recommendation</h4>
          </div>
          <p className="text-[11px] leading-snug text-gray-300">
            <span className="font-bold text-white">Introduce {rec.sector}.</span> {rec.text}
          </p>
          {sector !== rec.sector && (
            <button onClick={() => setSector(rec.sector)} className="mt-2 text-[10px] font-semibold text-[#00D4AA] hover:underline">
              Switch to {rec.sector} →
            </button>
          )}
        </div>

        {/* opportunity ranking */}
        <div className="mt-3">
          <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Sector opportunity (under-served demand)</h4>
          {scores.map((o) => (
            <div key={o.sector} className="flex items-center gap-2 py-0.5 text-[11px]">
              <span className="w-24 truncate text-gray-300">{o.sector}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
                <div className="h-full rounded-full" style={{ width: `${o.capture * 100}%`, background: CATEGORY_COLORS[o.sector] ?? "#00D4AA" }} />
              </div>
              <span className="w-9 text-right font-medium text-gray-200">{(o.capture * 100).toFixed(0)}</span>
            </div>
          ))}
        </div>

        {/* metro + location factors */}
        <div className="mt-3 rounded-lg border border-white/10 bg-white/5 p-2.5 text-[10px] text-gray-400">
          <div>
            🚇 Metro access uses live distance to Red/Green lines
            {count > 0
              ? <> · avg ×{sim.locationMultiplier.toFixed(2)} location multiplier</>
              : <> · cluster baseline ×{sim.metroMultiplier.toFixed(2)}</>}
          </div>
          <div className="mt-1 text-gray-500">{profile.metro.note}</div>
        </div>
      </div>
    </aside>
  );
}
