import "dotenv/config";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { pool } from "./client.js";
import { aggregateVenues, clusterSummaries, summarize, type Filters } from "../services/aggregation.js";
import { cacheKey, getOrCompute } from "../services/cache.js";

const dataDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "data");

interface TxRecord {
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

async function main() {
  const schema = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "schema.sql"), "utf8");
  const venuesGeo = JSON.parse(readFileSync(join(dataDir, "venues.geojson"), "utf8"));
  const txs: TxRecord[] = JSON.parse(readFileSync(join(dataDir, "transactions.json"), "utf8"));

  console.log("Creating schema…");
  await pool.query(schema);

  console.log(`Inserting ${venuesGeo.features.length} venues…`);
  for (const f of venuesGeo.features) {
    const [lng, lat] = f.geometry.coordinates;
    const p = f.properties;
    await pool.query(
      `INSERT INTO venues (id, name, type, cluster, lat, lng, rating, review_count, geom)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, ST_SetSRID(ST_MakePoint($6, $5), 4326))`,
      [p.id, p.name, p.type, p.cluster, lat, lng, p.rating, p.review_count]
    );
  }

  console.log(`Inserting ${txs.length} transactions…`);
  const BATCH = 500;
  for (let i = 0; i < txs.length; i += BATCH) {
    const chunk = txs.slice(i, i + BATCH);
    const values: unknown[] = [];
    const tuples = chunk
      .map((t, j) => {
        const o = j * 9;
        values.push(t.id, t.date, t.hour, t.nationality, t.category, t.venue_id, t.amount_aed, t.card_scheme, t.contactless);
        return `($${o + 1}, $${o + 2}, $${o + 3}, $${o + 4}, $${o + 5}, $${o + 6}, $${o + 7}, $${o + 8}, $${o + 9})`;
      })
      .join(",");
    await pool.query(
      `INSERT INTO transactions (id, date, hour, nationality, category, venue_id, amount_aed, card_scheme, contactless) VALUES ${tuples}`,
      values
    );
  }

  console.log("Warming Redis cache for default filter state…");
  const defaults: Filters = { nationalities: [], categories: [], schemes: [], hour_min: 0, hour_max: 23 };
  await Promise.all([
    getOrCompute(cacheKey("summary", defaults), () => summarize(defaults)),
    getOrCompute(cacheKey("clusters", defaults), () => clusterSummaries(defaults)),
    getOrCompute(cacheKey("venues", { filters: defaults, cluster: undefined, sortBy: "total_spend" }), () =>
      aggregateVenues(defaults, { sortBy: "total_spend" })
    ),
  ]);

  console.log("Seed complete.");
  await pool.end();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
