import type { AggregatedVenue } from "../types";

// Hourly spend curve — peaks at 12:00 and 20:00
const hourCurve = [
  0.2, 0.1, 0.08, 0.06, 0.07, 0.1, 0.18, 0.35,
  0.55, 0.72, 0.85, 0.92, 0.95, 0.88, 0.80, 0.78,
  0.82, 0.90, 1.0, 0.97, 0.88, 0.70, 0.50, 0.32,
];

function hourly(base: number): number[] {
  return hourCurve.map((f) => Math.round(base * f * (0.85 + Math.random() * 0.3)));
}

export const MOCK_VENUES: AggregatedVenue[] = [
  // ── Downtown Dubai ──────────────────────────────────────────────────
  {
    venue_id: "dt-001", name: "The Dubai Mall", lat: 25.1980, lng: 55.2793,
    cluster: "Downtown Dubai", total_spend: 4_820_000, tx_count: 12400,
    top_category: "Shopping",
    nationality_breakdown: { India: 1_100_000, "Saudi Arabia": 980_000, "United Kingdom": 720_000, China: 610_000, Russia: 480_000, Germany: 380_000, "United States": 290_000, France: 260_000 },
    category_breakdown: { Shopping: 2_900_000, Restaurants: 1_200_000, Attractions: 520_000, Hotels: 200_000 },
    card_scheme_breakdown: { Visa: 2_400_000, Mastercard: 1_600_000, Amex: 580_000, UnionPay: 240_000 },
    contactless_pct: 78,
    hourly_spend: hourly(200_000),
  },
  {
    venue_id: "dt-002", name: "Burj Khalifa Observation", lat: 25.1972, lng: 55.2740,
    cluster: "Downtown Dubai", total_spend: 2_150_000, tx_count: 7800,
    top_category: "Attractions",
    nationality_breakdown: { China: 540_000, India: 460_000, "United Kingdom": 380_000, Germany: 310_000, "United States": 240_000, France: 220_000 },
    category_breakdown: { Attractions: 1_600_000, Restaurants: 430_000, Shopping: 120_000 },
    card_scheme_breakdown: { Visa: 1_100_000, Mastercard: 700_000, Amex: 250_000, UnionPay: 100_000 },
    contactless_pct: 82,
    hourly_spend: hourly(90_000),
  },
  {
    venue_id: "dt-003", name: "Address Downtown Hotel", lat: 25.1914, lng: 55.2727,
    cluster: "Downtown Dubai", total_spend: 3_400_000, tx_count: 5600,
    top_category: "Hotels",
    nationality_breakdown: { "Saudi Arabia": 820_000, "United Kingdom": 640_000, India: 580_000, Russia: 490_000, "United States": 420_000, Germany: 310_000, France: 140_000 },
    category_breakdown: { Hotels: 2_200_000, Restaurants: 900_000, Shopping: 300_000 },
    card_scheme_breakdown: { Visa: 1_700_000, Mastercard: 900_000, Amex: 600_000, UnionPay: 200_000 },
    contactless_pct: 65,
    hourly_spend: hourly(142_000),
  },
  {
    venue_id: "dt-004", name: "Souk Al Bahar", lat: 25.1940, lng: 55.2755,
    cluster: "Downtown Dubai", total_spend: 890_000, tx_count: 3200,
    top_category: "Restaurants",
    nationality_breakdown: { "Saudi Arabia": 240_000, India: 200_000, "United Kingdom": 180_000, Russia: 130_000, Germany: 80_000, France: 60_000 },
    category_breakdown: { Restaurants: 650_000, Shopping: 200_000, Attractions: 40_000 },
    card_scheme_breakdown: { Visa: 450_000, Mastercard: 300_000, Amex: 90_000, UnionPay: 50_000 },
    contactless_pct: 71,
    hourly_spend: hourly(37_000),
  },
  {
    venue_id: "dt-005", name: "Dubai Fountain", lat: 25.1940, lng: 55.2735,
    cluster: "Downtown Dubai", total_spend: 460_000, tx_count: 1800,
    top_category: "Attractions",
    nationality_breakdown: { India: 120_000, China: 90_000, "United Kingdom": 80_000, "Saudi Arabia": 70_000, Germany: 60_000, France: 40_000 },
    category_breakdown: { Attractions: 340_000, Restaurants: 120_000 },
    card_scheme_breakdown: { Visa: 240_000, Mastercard: 150_000, Amex: 50_000, UnionPay: 20_000 },
    contactless_pct: 88,
    hourly_spend: hourly(19_000),
  },

  // ── Dubai Marina ────────────────────────────────────────────────────
  {
    venue_id: "ma-001", name: "Dubai Marina Mall", lat: 25.0762, lng: 55.1356,
    cluster: "Dubai Marina", total_spend: 2_960_000, tx_count: 8900,
    top_category: "Shopping",
    nationality_breakdown: { Russia: 820_000, "United Kingdom": 680_000, India: 560_000, "Saudi Arabia": 440_000, Germany: 280_000, France: 180_000 },
    category_breakdown: { Shopping: 1_800_000, Restaurants: 860_000, Attractions: 300_000 },
    card_scheme_breakdown: { Visa: 1_500_000, Mastercard: 940_000, Amex: 380_000, UnionPay: 140_000 },
    contactless_pct: 74,
    hourly_spend: hourly(123_000),
  },
  {
    venue_id: "ma-002", name: "JBR The Walk", lat: 25.0736, lng: 55.1283,
    cluster: "Dubai Marina", total_spend: 1_840_000, tx_count: 6600,
    top_category: "Restaurants",
    nationality_breakdown: { Russia: 620_000, "United Kingdom": 420_000, Germany: 280_000, France: 200_000, India: 160_000, "Saudi Arabia": 160_000 },
    category_breakdown: { Restaurants: 1_100_000, Shopping: 520_000, Attractions: 220_000 },
    card_scheme_breakdown: { Visa: 900_000, Mastercard: 620_000, Amex: 220_000, UnionPay: 100_000 },
    contactless_pct: 80,
    hourly_spend: hourly(77_000),
  },
  {
    venue_id: "ma-003", name: "Ain Dubai (Observation Wheel)", lat: 25.0829, lng: 55.1250,
    cluster: "Dubai Marina", total_spend: 1_120_000, tx_count: 4200,
    top_category: "Attractions",
    nationality_breakdown: { India: 280_000, "United Kingdom": 250_000, China: 190_000, Russia: 160_000, Germany: 140_000, "United States": 100_000 },
    category_breakdown: { Attractions: 900_000, Restaurants: 220_000 },
    card_scheme_breakdown: { Visa: 560_000, Mastercard: 380_000, Amex: 140_000, UnionPay: 40_000 },
    contactless_pct: 85,
    hourly_spend: hourly(47_000),
  },
  {
    venue_id: "ma-004", name: "Pier 7 Restaurants", lat: 25.0845, lng: 55.1416,
    cluster: "Dubai Marina", total_spend: 780_000, tx_count: 2900,
    top_category: "Restaurants",
    nationality_breakdown: { Russia: 220_000, "United Kingdom": 200_000, Germany: 130_000, India: 110_000, France: 80_000, "Saudi Arabia": 40_000 },
    category_breakdown: { Restaurants: 680_000, Attractions: 100_000 },
    card_scheme_breakdown: { Visa: 390_000, Mastercard: 270_000, Amex: 90_000, UnionPay: 30_000 },
    contactless_pct: 77,
    hourly_spend: hourly(32_500),
  },

  // ── Old Dubai (loaded with Downtown Dubai cluster) ──────────────────
  {
    venue_id: "bd-001", name: "BurJuman Mall", lat: 25.2538, lng: 55.3014,
    cluster: "Downtown Dubai", total_spend: 1_680_000, tx_count: 5800,
    top_category: "Shopping",
    nationality_breakdown: { India: 580_000, Pakistan: 360_000, Egypt: 240_000, Jordan: 200_000, Philippines: 160_000, "Saudi Arabia": 140_000 },
    category_breakdown: { Shopping: 1_200_000, Restaurants: 380_000, Entertainment: 100_000 },
    card_scheme_breakdown: { Visa: 840_000, Mastercard: 580_000, Amex: 180_000, UnionPay: 80_000 },
    contactless_pct: 69,
    hourly_spend: hourly(70_000),
  },
  {
    venue_id: "bd-002", name: "Dubai Museum & Al Fahidi", lat: 25.2638, lng: 55.2975,
    cluster: "Downtown Dubai", total_spend: 420_000, tx_count: 1900,
    top_category: "Attractions",
    nationality_breakdown: { India: 110_000, "United Kingdom": 90_000, France: 70_000, Germany: 60_000, China: 50_000, "United States": 40_000 },
    category_breakdown: { Attractions: 340_000, Shopping: 80_000 },
    card_scheme_breakdown: { Visa: 220_000, Mastercard: 140_000, Amex: 40_000, UnionPay: 20_000 },
    contactless_pct: 73,
    hourly_spend: hourly(17_500),
  },
  {
    venue_id: "bd-003", name: "Gold & Spice Souk", lat: 25.2665, lng: 55.2987,
    cluster: "Downtown Dubai", total_spend: 960_000, tx_count: 3400,
    top_category: "Shopping",
    nationality_breakdown: { India: 280_000, Pakistan: 190_000, "Saudi Arabia": 170_000, Egypt: 130_000, Jordan: 90_000, Philippines: 60_000, Oman: 40_000 },
    category_breakdown: { Shopping: 820_000, Restaurants: 140_000 },
    card_scheme_breakdown: { Visa: 480_000, Mastercard: 340_000, Amex: 90_000, UnionPay: 50_000 },
    contactless_pct: 60,
    hourly_spend: hourly(40_000),
  },
  {
    venue_id: "bd-004", name: "Creek Park & Heritage", lat: 25.2581, lng: 55.3108,
    cluster: "Downtown Dubai", total_spend: 340_000, tx_count: 1600,
    top_category: "Attractions",
    nationality_breakdown: { India: 100_000, Pakistan: 80_000, Egypt: 60_000, Philippines: 50_000, Jordan: 30_000, Oman: 20_000 },
    category_breakdown: { Attractions: 240_000, Restaurants: 100_000 },
    card_scheme_breakdown: { Visa: 170_000, Mastercard: 120_000, Amex: 30_000, UnionPay: 20_000 },
    contactless_pct: 62,
    hourly_spend: hourly(14_200),
  },
];

// Derived helpers ──────────────────────────────────────────────────────

function sumRecords(records: Record<string, number>[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const rec of records) for (const [k, v] of Object.entries(rec)) out[k] = (out[k] ?? 0) + v;
  return out;
}

function topKey(rec: Record<string, number>): string {
  return Object.entries(rec).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Unknown";
}

export function getMockSummary(venues: AggregatedVenue[]) {
  const total_spend = venues.reduce((a, v) => a + v.total_spend, 0);
  const tx_count = venues.reduce((a, v) => a + v.tx_count, 0);
  const natTotals = sumRecords(venues.map((v) => v.nationality_breakdown));
  return {
    total_spend,
    tx_count,
    avg_ticket: tx_count ? total_spend / tx_count : 0,
    top_nationality: topKey(natTotals),
  };
}

export function getMockClusters(venues: AggregatedVenue[]) {
  const clusterNames = [...new Set(venues.map((v) => v.cluster))];
  return clusterNames.map((cluster) => {
    const cvs = venues.filter((v) => v.cluster === cluster);
    const total_spend = cvs.reduce((a, v) => a + v.total_spend, 0);
    const tx_count = cvs.reduce((a, v) => a + v.tx_count, 0);
    const natTotals = sumRecords(cvs.map((v) => v.nationality_breakdown));
    const catTotals = sumRecords(cvs.map((v) => v.category_breakdown));
    return {
      cluster,
      total_spend,
      tx_count,
      avg_ticket: tx_count ? total_spend / tx_count : 0,
      top_nationality: topKey(natTotals),
      top_category: topKey(catTotals),
      venues: cvs,
    };
  });
}

// ── Temporal model ──────────────────────────────────────────────────────
// The mock totals represent a ~30-day reference month. A selected period
// (weekday/weekend mode and/or a date range) scales every venue's spend by
// the share of that reference the period covers. UAE leisure weekend is taken
// as Fri/Sat/Sun (busier) vs Mon–Thu weekdays.
const WEEKDAY_W = 1.0;
const WEEKEND_W = 1.5;
const REF_DAYS = 30;
// Σ daily weights across a representative 30-day month (4 weekdays + 3 weekend
// days per week): (4·1.0 + 3·1.5)/7 · 30.
const REF_SUM = ((4 * WEEKDAY_W + 3 * WEEKEND_W) / 7) * REF_DAYS;

const isWeekendDay = (d: Date) => {
  const k = d.getDay(); // 0 Sun … 6 Sat
  return k === 5 || k === 6 || k === 0; // Fri, Sat, Sun
};

export function temporalFraction(
  dayMode: "all" | "weekday" | "weekend" = "all",
  dateStart?: string | null,
  dateEnd?: string | null,
): number {
  // No explicit range → use the day-type share of the reference month.
  if (!dateStart && !dateEnd) {
    if (dayMode === "weekday") return (4 * WEEKDAY_W * (REF_DAYS / 7)) / REF_SUM;
    if (dayMode === "weekend") return (3 * WEEKEND_W * (REF_DAYS / 7)) / REF_SUM;
    return 1;
  }
  // Explicit range → enumerate days (capped) and sum matching weights.
  let start = new Date(dateStart ?? (dateEnd as string));
  let end = new Date(dateEnd ?? (dateStart as string));
  if (start > end) [start, end] = [end, start];
  let sum = 0;
  const cur = new Date(start);
  for (let i = 0; i <= 400 && cur <= end; i++) {
    const we = isWeekendDay(cur);
    const include = dayMode === "all" || (dayMode === "weekend" ? we : !we);
    if (include) sum += we ? WEEKEND_W : WEEKDAY_W;
    cur.setDate(cur.getDate() + 1);
  }
  return sum / REF_SUM;
}

/** Client-side filter application for mock data (mirrors server logic). */
export function applyFilters(
  venues: AggregatedVenue[],
  filters: {
    nationalities: string[]; categories: string[]; hour_min: number; hour_max: number;
    day_mode?: "all" | "weekday" | "weekend"; date_start?: string | null; date_end?: string | null;
  }
): AggregatedVenue[] {
  const timeFraction = temporalFraction(filters.day_mode, filters.date_start, filters.date_end);
  return venues
    .map((v) => {
      // hour slice: re-sum spend/count for the chosen window
      const hourSlice = v.hourly_spend.slice(filters.hour_min, filters.hour_max + 1);
      const hourFraction = hourSlice.reduce((a, b) => a + b, 0) /
        (v.hourly_spend.reduce((a, b) => a + b, 0) || 1);

      // nationality filter: keep only matching nat spend
      let natBreakdown = v.nationality_breakdown;
      if (filters.nationalities.length) {
        natBreakdown = Object.fromEntries(
          Object.entries(v.nationality_breakdown).filter(([n]) => filters.nationalities.includes(n))
        );
        if (!Object.keys(natBreakdown).length) return null;
      }
      const natFraction = filters.nationalities.length
        ? Object.values(natBreakdown).reduce((a, b) => a + b, 0) / (v.total_spend || 1)
        : 1;

      // category filter
      if (filters.categories.length && !filters.categories.includes(v.top_category)) return null;

      const scaleFactor = hourFraction * natFraction * timeFraction;
      return {
        ...v,
        nationality_breakdown: Object.fromEntries(
          Object.entries(natBreakdown).map(([k, val]) => [k, Math.round(val * hourFraction * timeFraction)])
        ),
        category_breakdown: Object.fromEntries(
          Object.entries(v.category_breakdown).map(([k, val]) => [k, Math.round(val * scaleFactor)])
        ),
        total_spend: Math.round(v.total_spend * scaleFactor),
        tx_count: Math.round(v.tx_count * scaleFactor),
        hourly_spend: v.hourly_spend.map((s, i) =>
          i >= filters.hour_min && i <= filters.hour_max ? Math.round(s * timeFraction) : 0
        ),
      };
    })
    .filter(Boolean) as AggregatedVenue[];
}
