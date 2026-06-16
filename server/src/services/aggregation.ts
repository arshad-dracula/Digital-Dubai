import { query } from "../db/client.js";
import { aggregateVenuesMem, summarizeMem } from "./memory.js";

let warnedFallback = false;
const memFallback = <T>(err: unknown, compute: () => T): T => {
  if (!warnedFallback) {
    warnedFallback = true;
    console.warn(
      "Postgres unreachable — serving in-memory aggregations from data/*.json. " +
        "Run `npm run seed` against a live DATABASE_URL for the PostGIS path.",
      err instanceof Error ? `(${err.message})` : ""
    );
  }
  return compute();
};

export interface Filters {
  nationalities: string[]; // empty = all
  categories: string[]; // empty = all
  schemes: string[]; // card schemes, empty = all
  hour_min: number;
  hour_max: number;
}

export interface AggregatedVenue {
  venue_id: string;
  name: string;
  lat: number;
  lng: number;
  cluster: string;
  total_spend: number;
  tx_count: number;
  top_category: string;
  nationality_breakdown: Record<string, number>;
  category_breakdown: Record<string, number>;
  card_scheme_breakdown: Record<string, number>;
  contactless_pct: number;
  hourly_spend: number[];
}

export interface ClusterSummary {
  cluster: string;
  total_spend: number;
  tx_count: number;
  avg_ticket: number;
  top_nationality: string;
  top_category: string;
  venues: AggregatedVenue[];
}

export const parseFilters = (q: Record<string, unknown>): Filters => {
  const list = (v: unknown): string[] =>
    v == null ? [] : (Array.isArray(v) ? v : String(v).split(",")).map(String).filter(Boolean);
  const num = (v: unknown, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(23, Math.max(0, n)) : fallback;
  };
  return {
    nationalities: list(q.nationality ?? q["nationality[]"]),
    categories: list(q.category ?? q["category[]"]),
    schemes: list(q.scheme ?? q["scheme[]"]),
    hour_min: num(q.hour_min, 0),
    hour_max: num(q.hour_max, 23),
  };
};

/** Builds "t.hour BETWEEN .. AND .." plus optional ANY() clauses; returns clause + params. */
const filterClause = (f: Filters, opts?: { cluster?: string; venueId?: string }) => {
  const params: unknown[] = [f.hour_min, f.hour_max];
  const clauses = [`t.hour BETWEEN $1 AND $2`];
  if (f.nationalities.length) {
    params.push(f.nationalities);
    clauses.push(`t.nationality = ANY($${params.length})`);
  }
  if (f.categories.length) {
    params.push(f.categories);
    clauses.push(`t.category = ANY($${params.length})`);
  }
  if (f.schemes.length) {
    params.push(f.schemes);
    clauses.push(`t.card_scheme = ANY($${params.length})`);
  }
  if (opts?.cluster) {
    params.push(opts.cluster);
    clauses.push(`v.cluster = $${params.length}`);
  }
  if (opts?.venueId) {
    params.push(opts.venueId);
    clauses.push(`v.id = $${params.length}`);
  }
  return { where: clauses.join(" AND "), params };
};

const topKey = (record: Record<string, number>): string =>
  Object.entries(record).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";

/**
 * Per-venue aggregation. One base rollup plus one grouped query per breakdown
 * dimension, joined in memory — all hit the same PostGIS-indexed tables.
 */
export async function aggregateVenues(
  filters: Filters,
  opts?: { cluster?: string; venueId?: string; sortBy?: "total_spend" | "tx_count" }
): Promise<AggregatedVenue[]> {
  const { where, params } = filterClause(filters, opts);
  const from = `FROM transactions t JOIN venues v ON v.id = t.venue_id WHERE ${where}`;

  let base, byNat, byCat, byScheme, byHour;
  try {
    [base, byNat, byCat, byScheme, byHour] = await Promise.all([
    query(
      `SELECT v.id, v.name, v.cluster,
              ST_Y(v.geom) AS lat, ST_X(v.geom) AS lng,
              SUM(t.amount_aed)::float AS total_spend,
              COUNT(*)::int AS tx_count,
              AVG(t.contactless::int)::float AS contactless_pct
       ${from} GROUP BY v.id`,
      params
    ),
    query(
      `SELECT v.id, t.nationality AS k, SUM(t.amount_aed)::float AS s ${from} GROUP BY v.id, t.nationality`,
      params
    ),
    query(
      `SELECT v.id, t.category AS k, SUM(t.amount_aed)::float AS s ${from} GROUP BY v.id, t.category`,
      params
    ),
    query(
      `SELECT v.id, t.card_scheme AS k, SUM(t.amount_aed)::float AS s ${from} GROUP BY v.id, t.card_scheme`,
      params
    ),
    query(
      `SELECT v.id, t.hour AS k, SUM(t.amount_aed)::float AS s ${from} GROUP BY v.id, t.hour`,
      params
    ),
    ]);
  } catch (err) {
    return memFallback(err, () => aggregateVenuesMem(filters, opts));
  }

  const breakdown = (rows: { id: string; k: string | number; s: number }[]) => {
    const map = new Map<string, Record<string, number>>();
    for (const r of rows) {
      const rec = map.get(r.id) ?? {};
      rec[String(r.k)] = Math.round(r.s * 100) / 100;
      map.set(r.id, rec);
    }
    return map;
  };
  const nat = breakdown(byNat.rows as never);
  const cat = breakdown(byCat.rows as never);
  const scheme = breakdown(byScheme.rows as never);
  const hours = breakdown(byHour.rows as never);

  const venues = base.rows.map((r): AggregatedVenue => {
    const categoryBreakdown = cat.get(r.id) ?? {};
    const hourly = Array.from({ length: 24 }, (_, h) => hours.get(r.id)?.[String(h)] ?? 0);
    return {
      venue_id: r.id,
      name: r.name,
      lat: r.lat,
      lng: r.lng,
      cluster: r.cluster,
      total_spend: Math.round(r.total_spend * 100) / 100,
      tx_count: r.tx_count,
      top_category: topKey(categoryBreakdown),
      nationality_breakdown: nat.get(r.id) ?? {},
      category_breakdown: categoryBreakdown,
      card_scheme_breakdown: scheme.get(r.id) ?? {},
      contactless_pct: Math.round(r.contactless_pct * 1000) / 10,
      hourly_spend: hourly,
    };
  });

  const sortBy = opts?.sortBy ?? "total_spend";
  venues.sort((a, b) => b[sortBy] - a[sortBy]);
  return venues;
}

export async function summarize(filters: Filters) {
  const { where, params } = filterClause(filters);
  let totals, topNat;
  try {
    [totals, topNat] = await Promise.all([
    query(
      `SELECT COALESCE(SUM(t.amount_aed), 0)::float AS total_spend,
              COUNT(*)::int AS tx_count,
              COALESCE(AVG(t.amount_aed), 0)::float AS avg_ticket
       FROM transactions t JOIN venues v ON v.id = t.venue_id WHERE ${where}`,
      params
    ),
    query(
      `SELECT t.nationality FROM transactions t JOIN venues v ON v.id = t.venue_id
       WHERE ${where} GROUP BY t.nationality ORDER BY SUM(t.amount_aed) DESC LIMIT 1`,
      params
    ),
    ]);
  } catch (err) {
    return memFallback(err, () => summarizeMem(filters));
  }
  const r = totals.rows[0];
  return {
    total_spend: Math.round(r.total_spend * 100) / 100,
    avg_ticket: Math.round(r.avg_ticket * 100) / 100,
    tx_count: r.tx_count,
    top_nationality: topNat.rows[0]?.nationality ?? "—",
  };
}

export async function clusterSummaries(filters: Filters): Promise<ClusterSummary[]> {
  const venues = await aggregateVenues(filters);
  const groups = new Map<string, AggregatedVenue[]>();
  for (const v of venues) {
    groups.set(v.cluster, [...(groups.get(v.cluster) ?? []), v]);
  }
  return [...groups.entries()].map(([cluster, vs]) => {
    const sumRecords = (key: "nationality_breakdown" | "category_breakdown") => {
      const out: Record<string, number> = {};
      for (const v of vs)
        for (const [k, s] of Object.entries(v[key])) out[k] = (out[k] ?? 0) + s;
      return out;
    };
    const total = vs.reduce((a, v) => a + v.total_spend, 0);
    const count = vs.reduce((a, v) => a + v.tx_count, 0);
    return {
      cluster,
      total_spend: Math.round(total * 100) / 100,
      tx_count: count,
      avg_ticket: count ? Math.round((total / count) * 100) / 100 : 0,
      top_nationality: topKey(sumRecords("nationality_breakdown")),
      top_category: topKey(sumRecords("category_breakdown")),
      venues: vs,
    };
  });
}
