// Generates data/transactions.json — synthetic but deterministic (seeded PRNG).
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const venues = JSON.parse(readFileSync(join(root, "data", "venues.geojson"), "utf8"))
  .features.map((f) => ({ id: f.properties.id, type: f.properties.type, cluster: f.properties.cluster }));

// mulberry32 — deterministic
let s = 0xd1ba1;
const rand = () => {
  s |= 0; s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pickWeighted = (entries) => {
  const total = entries.reduce((a, [, w]) => a + w, 0);
  let r = rand() * total;
  for (const [v, w] of entries) { r -= w; if (r <= 0) return v; }
  return entries[entries.length - 1][0];
};

const NATIONALITIES = [
  ["India", 16], ["Saudi Arabia", 12], ["United Kingdom", 10], ["China", 9], ["Russia", 8],
  ["Germany", 7], ["United States", 7], ["France", 6], ["Oman", 5], ["Kuwait", 5],
  ["Pakistan", 4], ["Italy", 4], ["Egypt", 3], ["Jordan", 2], ["Philippines", 2],
];
const SCHEMES = [["Visa", 45], ["Mastercard", 30], ["UnionPay", 14], ["Amex", 11]];

// venues attract traffic unevenly
const VENUE_WEIGHTS = {
  "dt-01": 16, "dt-02": 11, "dt-03": 4, "dt-04": 6, "dt-05": 5, "dt-06": 3, "dt-07": 4,
  "mar-01": 9, "mar-02": 5, "mar-03": 6, "mar-04": 7, "mar-05": 2, "mar-06": 3,
  "bd-01": 5, "bd-02": 4, "bd-03": 4, "bd-04": 6, "bd-05": 3, "bd-06": 2,
};

// category mix per venue type — malls and hotels host multi-category spend
const CATEGORY_MIX = {
  Shopping: [["Shopping", 65], ["Restaurants", 25], ["Pharmacies", 5], ["Attractions", 5]],
  Attractions: [["Attractions", 80], ["Restaurants", 15], ["Shopping", 5]],
  Hotels: [["Hotels", 70], ["Restaurants", 25], ["Transport", 5]],
  Restaurants: [["Restaurants", 100]],
  Transport: [["Transport", 90], ["Shopping", 10]],
  Pharmacies: [["Pharmacies", 95], ["Shopping", 5]],
};

// AED ticket ranges per category [min, mode-ish spread]
const AMOUNTS = {
  Restaurants: [60, 600], Shopping: [40, 2500], Hotels: [350, 4500],
  Attractions: [80, 900], Transport: [5, 120], Pharmacies: [15, 350],
};

// hourly demand curve per category (24 weights)
const HOURS = {
  Restaurants: [1,1,0,0,0,0,1,2,4,5,5,6,9,10,7,5,5,6,9,12,13,11,7,3],
  Shopping:    [1,0,0,0,0,0,0,1,2,4,7,9,10,10,9,9,10,11,12,12,11,9,5,2],
  Hotels:      [3,2,2,1,1,1,2,4,6,7,6,5,6,6,5,5,6,7,8,8,7,6,5,4],
  Attractions: [0,0,0,0,0,0,1,2,5,8,10,10,9,8,8,8,9,10,11,10,8,5,2,1],
  Transport:   [2,1,1,1,1,2,5,9,11,9,7,6,6,6,6,7,9,11,10,8,6,5,4,3],
  Pharmacies:  [1,0,0,0,0,0,1,3,5,7,8,8,7,7,7,7,8,9,9,8,6,4,2,1],
};

const N = 1500;
const start = Date.UTC(2026, 4, 11); // 2026-05-11, 30-day window
const txs = [];
for (let i = 0; i < N; i++) {
  const venue = pickWeighted(Object.entries(VENUE_WEIGHTS).map(([id, w]) => [venues.find((v) => v.id === id), w]));
  const category = pickWeighted(CATEGORY_MIX[venue.type]);
  const hour = Number(pickWeighted(HOURS[category].map((w, h) => [String(h), w])));
  const [lo, spread] = AMOUNTS[category];
  const amount = Math.round((lo + Math.pow(rand(), 2.2) * spread) * 100) / 100;
  const day = Math.floor(rand() * 30);
  txs.push({
    id: `tx-${String(i + 1).padStart(5, "0")}`,
    date: new Date(start + day * 86400000).toISOString().slice(0, 10),
    hour,
    nationality: pickWeighted(NATIONALITIES),
    category,
    venue_id: venue.id,
    amount_aed: amount,
    card_scheme: pickWeighted(SCHEMES),
    contactless: rand() < 0.72,
  });
}

writeFileSync(join(root, "data", "transactions.json"), JSON.stringify(txs, null, 1));
console.log(`Wrote ${txs.length} transactions to data/transactions.json`);
