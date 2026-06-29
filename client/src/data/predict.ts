// ============================================================
// Predictive "what-if" model — built on two established methods:
//
//  • Huff gravity model (Huff, 1964) — a new venue's share of latent
//    demand for its sector is a function of its attractiveness relative to
//    the existing supply (with diminishing returns as supply grows).
//  • Bass diffusion model (Bass, 1969) — captured demand ramps in over time
//    via innovation (p) + imitation (q) coefficients, not instantly.
//
// Latent demand for a sector is estimated from complementary "anchor" demand
// already present in the cluster (e.g. attraction footfall pulls dining),
// scaled by a metro-accessibility footfall multiplier. Transparent and
// defensible at a scenario-planning level — clearly a projection.
// ============================================================

import type { AggregatedVenue } from "../types";
import { clusterMetro } from "./metroStubs";

export const SECTORS = ["Restaurants", "Shopping", "Hotels", "Attractions", "Entertainment"] as const;
export type Sector = typeof SECTORS[number];

// Benefit to an ADDED sector (row) drawn from the demand of an EXISTING
// anchor sector (col) — the Huff "attractiveness" weighting.
const PAIR: Record<Sector, Partial<Record<Sector, number>>> = {
  Restaurants:   { Attractions: 0.95, Shopping: 0.7, Hotels: 0.65, Entertainment: 0.6 },
  Shopping:      { Attractions: 0.7, Hotels: 0.55, Entertainment: 0.5, Restaurants: 0.45 },
  Hotels:        { Attractions: 0.85, Shopping: 0.5, Entertainment: 0.45, Restaurants: 0.4 },
  Attractions:   { Hotels: 0.5, Shopping: 0.45, Entertainment: 0.5, Restaurants: 0.35 },
  Entertainment: { Attractions: 0.8, Restaurants: 0.6, Hotels: 0.5, Shopping: 0.45 },
};

// Bass diffusion coefficients (typical consumer-adoption values).
const BASS_P = 0.04; // innovation
const BASS_Q = 0.45; // imitation
const MONTH_GROWTH = 0.012; // baseline organic growth ~1.2%/mo
const A_PER_VENUE = 0.6;    // Huff attractiveness contributed per added venue

/** Bass cumulative adoption fraction at month t (0..1). */
function bass(t: number): number {
  if (t <= 0) return 0;
  const e = Math.exp(-(BASS_P + BASS_Q) * t);
  return (1 - e) / (1 + (BASS_Q / BASS_P) * e);
}
/** Public adoption-ramp accessor (0..1) for driving live layers during playback. */
export const adoptionRamp = (months: number) => bass(months);

export interface ClusterProfile {
  cluster: string;
  totalSpend: number;
  totalTx: number;
  avgTicket: number;
  venueCount: number;
  shares: Record<string, number>;
  catSpend: Record<string, number>;
  metro: { stations: number; access: number; note: string };
}

export function buildProfile(cluster: string, venues: AggregatedVenue[]): ClusterProfile {
  const catSpend: Record<string, number> = {};
  let totalSpend = 0;
  let totalTx = 0;
  for (const v of venues) {
    totalTx += v.tx_count;
    for (const [k, val] of Object.entries(v.category_breakdown)) {
      catSpend[k] = (catSpend[k] ?? 0) + val;
      totalSpend += val;
    }
  }
  const shares: Record<string, number> = {};
  for (const s of SECTORS) shares[s] = totalSpend ? (catSpend[s] ?? 0) / totalSpend : 0;
  return {
    cluster, totalSpend, totalTx,
    avgTicket: totalTx ? totalSpend / totalTx : 0,
    venueCount: venues.length,
    shares, catSpend,
    metro: clusterMetro(cluster),
  };
}

export interface SectorOpportunity {
  sector: Sector;
  demand: number;      // Huff complementary demand pull (0–1-ish)
  supply: number;      // current spend share
  opportunity: number; // unmet demand (demand − supply), metro-adjusted
  capture: number;     // normalized 0–1
}

export function opportunityScores(p: ClusterProfile): SectorOpportunity[] {
  const metroAdj = 0.85 + 0.3 * p.metro.access;
  const scored = SECTORS.map<SectorOpportunity>((s) => {
    let demand = 0;
    for (const [e, w] of Object.entries(PAIR[s])) demand += (p.shares[e] ?? 0) * (w as number);
    const supply = p.shares[s] ?? 0;
    const opportunity = Math.max(0, demand - supply) * metroAdj;
    return { sector: s, demand, supply, opportunity, capture: 0 };
  });
  const maxOpp = Math.max(...scored.map((o) => o.opportunity), 1e-6);
  for (const o of scored) o.capture = Math.min(1, o.opportunity / maxOpp);
  return scored.sort((a, b) => b.opportunity - a.opportunity);
}

export interface SimPoint { month: number; baselineTx: number; scenarioTx: number; baselineSpend: number; scenarioSpend: number; }

export interface SimResult {
  series: SimPoint[];
  txUpliftPct: number;
  spendUpliftPct: number;
  addedTx: number;
  addedSpend: number;
  capture: number;
  metroMultiplier: number;
  /** Projection factor (scenario tx / baseline-at-M0) at a given month — used to scale live layers. */
  factorAt: (month: number) => number;
}

/** Huff market-share capture for `count` venues against existing supply of the sector. */
function huffShare(p: ClusterProfile, sector: Sector, count: number): number {
  const scores = opportunityScores(p);
  const unmet = scores.find((s) => s.sector === sector)?.opportunity ?? 0;
  const addedAttract = count * A_PER_VENUE;
  // existing competing attractiveness ∝ current share of the sector
  const existing = 0.5 + (p.shares[sector] ?? 0) * 4;
  const share = addedAttract / (addedAttract + existing); // 0..1, diminishing returns
  return Math.max(0, unmet) * share; // fraction of cluster spend newly captured at full ramp
}

export function simulate(p: ClusterProfile, sector: Sector, count: number, months: number): SimResult {
  const metroMultiplier = 0.85 + 0.3 * p.metro.access;
  const capturedShareFull = huffShare(p, sector, count) * metroMultiplier;
  const addedTxFull = p.totalTx * capturedShareFull;
  const addedSpendFull = p.totalSpend * capturedShareFull * sectorTicketMult(sector);

  const series: SimPoint[] = [];
  const horizon = Math.max(months, 1);
  for (let m = 0; m <= horizon; m++) {
    const organic = Math.pow(1 + MONTH_GROWTH, m);
    const ramp = bass(m);
    const baselineTx = p.totalTx * organic;
    const baselineSpend = p.totalSpend * organic;
    series.push({
      month: m,
      baselineTx, baselineSpend,
      scenarioTx: baselineTx + addedTxFull * ramp,
      scenarioSpend: baselineSpend + addedSpendFull * ramp,
    });
  }
  const last = series[series.length - 1];
  const factorAt = (m: number) => {
    const organic = Math.pow(1 + MONTH_GROWTH, m);
    return p.totalTx ? (p.totalTx * organic + addedTxFull * bass(m)) / p.totalTx : 1;
  };
  return {
    series,
    txUpliftPct: last.baselineTx ? (last.scenarioTx - last.baselineTx) / last.baselineTx * 100 : 0,
    spendUpliftPct: last.baselineSpend ? (last.scenarioSpend - last.baselineSpend) / last.baselineSpend * 100 : 0,
    addedTx: last.scenarioTx - last.baselineTx,
    addedSpend: last.scenarioSpend - last.baselineSpend,
    capture: capturedShareFull,
    metroMultiplier,
    factorAt,
  };
}

function sectorTicketMult(s: Sector): number {
  return { Restaurants: 0.7, Shopping: 1.0, Hotels: 1.8, Attractions: 0.9, Entertainment: 0.85 }[s];
}

export function recommendationText(p: ClusterProfile, scores: SectorOpportunity[]): { sector: Sector; text: string } {
  const top = scores[0];
  const sectorShare = top.supply * 100;
  const driver = Object.entries(PAIR[top.sector]).sort((a, b) => (b[1] as number) - (a[1] as number))[0]?.[0] ?? "Attractions";
  const text =
    `${p.cluster} is anchored by strong ${driver.toLowerCase()} demand (${((p.shares[driver] ?? 0) * 100).toFixed(0)}% of spend) ` +
    `while only ${sectorShare.toFixed(0)}% flows to ${top.sector.toLowerCase()} — an under-served pairing. ` +
    `A Huff market-share estimate shows new ${top.sector.toLowerCase()} would capture visitors who currently spend elsewhere` +
    (p.metro.stations ? `, amplified by ${p.metro.stations} metro station${p.metro.stations > 1 ? "s" : ""} feeding footfall.` : ".");
  return { sector: top.sector, text };
}

/** Convert a 0-based month offset to a label, anchored at Jan 2026. */
export function monthLabel(m: number): string {
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const idx = (0 + m) % 12;
  const year = 2026 + Math.floor((0 + m) / 12);
  return `${MONTHS[idx]} ${year}`;
}

export const fmtPct = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
