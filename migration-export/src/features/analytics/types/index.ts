/** Analytics types only — no map/camera/Cesium constants. */

export type DayMode = "all" | "weekday" | "weekend";

export interface FilterState {
  nationalities: string[];
  categories: string[];
  schemes: string[];
  hour_min: number;
  hour_max: number;
  sort_by: "total_spend" | "tx_count";
  day_mode: DayMode;
  date_start: string | null;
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

/** Panel hero images — paths relative to target app /public. */
export const CLUSTER_IMAGES: Record<string, string> = {
  "Downtown Dubai": "/images/clusters/downtown-dubai.jpg",
  "Dubai Marina": "/images/clusters/dubai-marina.jpg",
};

export const fmtAED = (n: number): string =>
  n >= 1_000_000
    ? `AED ${(n / 1_000_000).toFixed(2)}M`
    : n >= 1_000
      ? `AED ${(n / 1_000).toFixed(1)}K`
      : `AED ${n.toFixed(0)}`;

export const fmtShort = (n: number): string =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M AED`
    : n >= 1_000
      ? `${(n / 1_000).toFixed(1)}K AED`
      : `${n.toFixed(0)} AED`;
