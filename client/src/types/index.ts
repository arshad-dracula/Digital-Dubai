export type DayMode = "all" | "weekday" | "weekend";

export interface FilterState {
  nationalities: string[]; // empty = all
  categories: string[]; // empty = all
  schemes: string[]; // card schemes, empty = all
  hour_min: number; // 0
  hour_max: number; // 23
  sort_by: "total_spend" | "tx_count";
  day_mode: DayMode; // all | weekday | weekend
  date_start: string | null; // ISO yyyy-mm-dd, null = full reference period
  date_end: string | null;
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
  hourly_spend: number[]; // 24-element array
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

export interface GlobalSummary {
  total_spend: number;
  avg_ticket: number;
  tx_count: number;
  top_nationality: string;
}

export interface LayerToggles {
  heatmap: boolean;
  columns: boolean;
  flags: boolean;
  metro: boolean;
  /** Category 3D bar charts beside landmarks in cluster view. */
  bars3d: boolean;
}

export const NATIONALITIES = [
  "India", "Saudi Arabia", "United Kingdom", "China", "Russia",
  "Germany", "United States", "France", "Oman", "Kuwait",
  "Pakistan", "Italy", "Egypt", "Jordan", "Philippines",
] as const;

export const CATEGORIES = [
  "Restaurants", "Shopping", "Hotels", "Attractions", "Transport", "Entertainment",
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Restaurants: "#F5A623",
  Shopping: "#1565C0",
  Hotels: "#00897B",
  Attractions: "#8E24AA",
  Transport: "#E65100",
  Entertainment: "#7C3AED",
};

export const SCHEMES = ["Visa", "Mastercard", "Amex", "UnionPay"] as const;

export const SCHEME_COLORS: Record<string, string> = {
  Visa: "#3B82F6",
  Mastercard: "#EF4444",
  Amex: "#14B8A6",
  UnionPay: "#A855F7",
};

export const CLUSTER_CAMERA: Record<string, { lng: number; lat: number; altitude: number; heading?: number }> = {
  "Downtown Dubai": { lng: 55.2744, lat: 25.210, altitude: 5500, heading: 0 },
  "Dubai Marina":   { lng: 55.137,  lat: 25.069, altitude: 3000, heading: 0 },
};

/** Hero imagery for cluster right-panel headers (served from /public). */
export const CLUSTER_IMAGES: Record<string, string> = {
  "Downtown Dubai": "/images/clusters/downtown-dubai.jpg",
  "Dubai Marina": "/images/clusters/dubai-marina.jpg",
};

export const DUBAI_OVERVIEW = { lng: 55.20, lat: 24.92, altitude: 38000, heading: 0, pitch: -60 };

/**
 * Cesium Ion 3D tileset assets per cluster. Downtown Dubai loads both its
 * dedicated tileset (4627304) and the extended Bur Dubai area (4572582).
 * Dubai Marina uses 4559039.
 */
export const CLUSTER_TILESETS: Record<string, number | number[] | null> = {
  "Downtown Dubai": [4627304, 4572582],
  "Dubai Marina": 4559039,
};

/**
 * Cluster area outlines on the aerial map. `fallback` is the canonical polygon
 * shape; osmQuery is kept for reference / future tooling only.
 */
export const CLUSTER_AREAS: Array<{
  displayName: string;
  cluster: string;
  color: string;
  osmQuery: string;
  /** OSM relation id — fetched via Nominatim lookup (more reliable than search). */
  osmRelationId?: number;
  fallback: [number, number][];
  hideLabel?: boolean;
}> = [
  {
    displayName: "Downtown Dubai",
    cluster: "Downtown Dubai",
    color: "#42A5F5",
    osmQuery: "Downtown Dubai, Dubai, UAE",
    fallback: [
      [55.240, 25.184],
      [55.259, 25.167],
      [55.292, 25.162],
      [55.318, 25.170],
      [55.336, 25.186],
      [55.340, 25.212],
      [55.331, 25.237],
      [55.313, 25.248],
      [55.280, 25.250],
      [55.258, 25.240],
      [55.246, 25.226],
      [55.240, 25.207],
    ],
  },
  {
    displayName: "Dubai Marina",
    cluster: "Dubai Marina",
    color: "#66BB6A",
    osmQuery: "Dubai Marina, Dubai, UAE",
    osmRelationId: 11912728,
    fallback: [
      [55.116, 25.063],
      [55.132, 25.060],
      [55.146, 25.063],
      [55.157, 25.070],
      [55.161, 25.079],
      [55.158, 25.091],
      [55.148, 25.100],
      [55.133, 25.104],
      [55.118, 25.102],
      [55.108, 25.096],
      [55.105, 25.085],
      [55.108, 25.073],
    ],
  },
];

export const fmtAED = (n: number): string =>
  n >= 1_000_000
    ? `AED ${(n / 1_000_000).toFixed(2)}M`
    : n >= 1_000
      ? `AED ${(n / 1_000).toFixed(1)}K`
      : `AED ${n.toFixed(0)}`;

/** "28.4M AED" style used across the dark dashboard. */
export const fmtShort = (n: number): string =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M AED`
    : n >= 1_000
      ? `${(n / 1_000).toFixed(1)}K AED`
      : `${n.toFixed(0)} AED`;
