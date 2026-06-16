// In-memory aggregation fallback: serves the exact same response shapes as
// the PostGIS path, computed from data/*.json. Used automatically when the
// database is unreachable (dev machines without Postgres) so the dashboard
// stays demonstrable. The SQL path remains the source of truth.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { AggregatedVenue, ClusterSummary, Filters } from "./aggregation.js";

interface Tx {
  id: string;
  date: string;
  hour: number;
  nationality: string;
  category: string;
  venue_id: string;
  amount_aed: number;
  card_scheme: string;
  contactless: boolean;
}

interface VenueRow {
  id: string;
  name: string;
  cluster: string;
  lat: number;
  lng: number;
}

const dataDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "data");

let txs: Tx[] | null = null;
let venuesById: Map<string, VenueRow> | null = null;

const load = () => {
  if (txs && venuesById) return { txs, venuesById };
  txs = JSON.parse(readFileSync(join(dataDir, "transactions.json"), "utf8")) as Tx[];
  const geo = JSON.parse(readFileSync(join(dataDir, "venues.geojson"), "utf8"));
  venuesById = new Map(
    geo.features.map((f: any) => [
      f.properties.id,
      {
        id: f.properties.id,
        name: f.properties.name,
        cluster: f.properties.cluster,
        lng: f.geometry.coordinates[0],
        lat: f.geometry.coordinates[1],
      },
    ])
  );
  return { txs, venuesById: venuesById! };
};

const round2 = (n: number) => Math.round(n * 100) / 100;
const topKey = (rec: Record<string, number>) =>
  Object.entries(rec).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";

const matching = (f: Filters, opts?: { cluster?: string; venueId?: string }): Tx[] => {
  const { txs, venuesById } = load();
  return txs.filter((t) => {
    if (t.hour < f.hour_min || t.hour > f.hour_max) return false;
    if (f.nationalities.length && !f.nationalities.includes(t.nationality)) return false;
    if (f.categories.length && !f.categories.includes(t.category)) return false;
    if (f.schemes.length && !f.schemes.includes(t.card_scheme)) return false;
    const venue = venuesById.get(t.venue_id);
    if (!venue) return false;
    if (opts?.cluster && venue.cluster !== opts.cluster) return false;
    if (opts?.venueId && venue.id !== opts.venueId) return false;
    return true;
  });
};

export function aggregateVenuesMem(
  filters: Filters,
  opts?: { cluster?: string; venueId?: string; sortBy?: "total_spend" | "tx_count" }
): AggregatedVenue[] {
  const { venuesById } = load();
  const rows = matching(filters, opts);

  const byVenue = new Map<string, Tx[]>();
  for (const t of rows) byVenue.set(t.venue_id, [...(byVenue.get(t.venue_id) ?? []), t]);

  const result = [...byVenue.entries()].map(([venueId, list]): AggregatedVenue => {
    const v = venuesById.get(venueId)!;
    const breakdown = (key: (t: Tx) => string) => {
      const rec: Record<string, number> = {};
      for (const t of list) rec[key(t)] = round2((rec[key(t)] ?? 0) + t.amount_aed);
      return rec;
    };
    const catBreakdown = breakdown((t) => t.category);
    const hourly = Array.from({ length: 24 }, () => 0);
    for (const t of list) hourly[t.hour] = round2(hourly[t.hour] + t.amount_aed);
    return {
      venue_id: venueId,
      name: v.name,
      lat: v.lat,
      lng: v.lng,
      cluster: v.cluster,
      total_spend: round2(list.reduce((a, t) => a + t.amount_aed, 0)),
      tx_count: list.length,
      top_category: topKey(catBreakdown),
      nationality_breakdown: breakdown((t) => t.nationality),
      category_breakdown: catBreakdown,
      card_scheme_breakdown: breakdown((t) => t.card_scheme),
      contactless_pct: round2((list.filter((t) => t.contactless).length / list.length) * 100),
      hourly_spend: hourly,
    };
  });

  const sortBy = opts?.sortBy ?? "total_spend";
  result.sort((a, b) => b[sortBy] - a[sortBy]);
  return result;
}

export function summarizeMem(filters: Filters) {
  const rows = matching(filters);
  const total = rows.reduce((a, t) => a + t.amount_aed, 0);
  const byNat: Record<string, number> = {};
  for (const t of rows) byNat[t.nationality] = (byNat[t.nationality] ?? 0) + t.amount_aed;
  return {
    total_spend: round2(total),
    avg_ticket: rows.length ? round2(total / rows.length) : 0,
    tx_count: rows.length,
    top_nationality: topKey(byNat),
  };
}

export function clusterSummariesMem(filters: Filters): ClusterSummary[] {
  const venues = aggregateVenuesMem(filters);
  const groups = new Map<string, AggregatedVenue[]>();
  for (const v of venues) groups.set(v.cluster, [...(groups.get(v.cluster) ?? []), v]);
  return [...groups.entries()].map(([cluster, vs]) => {
    const sum = (key: "nationality_breakdown" | "category_breakdown") => {
      const out: Record<string, number> = {};
      for (const v of vs) for (const [k, s] of Object.entries(v[key])) out[k] = (out[k] ?? 0) + s;
      return out;
    };
    const total = vs.reduce((a, v) => a + v.total_spend, 0);
    const count = vs.reduce((a, v) => a + v.tx_count, 0);
    return {
      cluster,
      total_spend: round2(total),
      tx_count: count,
      avg_ticket: count ? round2(total / count) : 0,
      top_nationality: topKey(sum("nationality_breakdown")),
      top_category: topKey(sum("category_breakdown")),
      venues: vs,
    };
  });
}
