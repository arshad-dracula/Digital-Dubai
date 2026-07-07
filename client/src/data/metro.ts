// ============================================================
// Dubai Metro — Red Line (main + west branch), Route 2020 branch,
// and Green Line. Coordinates sourced from RTA / OpenStreetMap station
// nodes (WGS84). Shared interchange stations use identical coordinates.
// [lng, lat]
// ============================================================

export interface MetroStation { name: string; lng: number; lat: number; }
export interface MetroLine { name: string; color: string; stations: MetroStation[]; }

// Interchange / split points — single coordinate reused across lines.
const UNION: MetroStation = { name: "Union", lng: 55.31806, lat: 25.26528 };
const BURJUMAN: MetroStation = { name: "BurJuman", lng: 55.30472, lat: 25.25361 };
const JABAL_ALI: MetroStation = { name: "Jabal Ali", lng: 55.13417, lat: 25.05306 };

// Red Line main trunk — Centrepoint (NE) → Jabal Ali (split), along Sheikh Zayed Rd.
// Airport end: Centrepoint → Emirates curves NW then SW along DXB (not a sharp north hook).
const RED_MAIN: MetroStation[] = [
  { name: "Centrepoint", lng: 55.3919, lat: 25.2406 },
  { name: "Emirates", lng: 55.3672, lat: 25.2522 },
  { name: "Airport Terminal 3", lng: 55.3647, lat: 25.2472 },
  { name: "Airport Terminal 1", lng: 55.3528, lat: 25.2483 },
  { name: "GGICO", lng: 55.3395, lat: 25.2492 },
  { name: "City Centre Deira", lng: 55.3339, lat: 25.2531 },
  { name: "Al Rigga", lng: 55.3247, lat: 25.2603 },
  UNION,
  BURJUMAN,
  { name: "ADCB", lng: 55.3039, lat: 25.2472 },
  { name: "Max", lng: 55.2953, lat: 25.2372 },
  { name: "World Trade Centre", lng: 55.2886, lat: 25.2264 },
  { name: "Emirates Towers", lng: 55.2839, lat: 25.2186 },
  { name: "Financial Centre", lng: 55.2817, lat: 25.2122 },
  { name: "Burj Khalifa / Dubai Mall", lng: 55.2797, lat: 25.2031 },
  { name: "Business Bay", lng: 55.2628, lat: 25.1869 },
  { name: "Onpassive", lng: 55.2400, lat: 25.1661 },
  { name: "Equiti", lng: 55.2211, lat: 25.1439 },
  { name: "Mall of the Emirates", lng: 55.2003, lat: 25.1181 },
  { name: "Mashreq", lng: 55.1922, lat: 25.1256 },
  { name: "Al Khail", lng: 55.1717, lat: 25.1031 },
  { name: "Dubai Internet City", lng: 55.1631, lat: 25.0997 },
  { name: "Sobha Realty", lng: 55.1508, lat: 25.0772 },
  { name: "DMCC", lng: 55.1433, lat: 25.0681 },
  JABAL_ALI,
];

// Red Line west branch — Jabal Ali → UAE Exchange (continues along SZR).
const RED_WEST: MetroStation[] = [
  JABAL_ALI,
  { name: "Ibn Battuta", lng: 55.11972, lat: 25.04472 },
  { name: "Energy", lng: 55.10972, lat: 25.01222 },
  { name: "Danube", lng: 55.10306, lat: 24.99611 },
  { name: "UAE Exchange", lng: 55.08639, lat: 24.97111 },
];

// Route 2020 branch — splits south from Jabal Ali toward Expo City.
const RED_2020: MetroStation[] = [
  JABAL_ALI,
  { name: "The Gardens", lng: 55.1320, lat: 25.0450 },
  { name: "Discovery Gardens", lng: 55.1420, lat: 25.0370 },
  { name: "Al Furjan", lng: 55.1500, lat: 25.0280 },
  { name: "Jumeirah Golf Estates", lng: 55.1750, lat: 25.0245 },
  { name: "Dubai Investment Park", lng: 55.1720, lat: 24.9975 },
  { name: "Expo 2020", lng: 55.1510, lat: 24.9600 },
];

// Green Line — Etisalat by e& (NE) → Creek (S), through Deira & Bur Dubai.
const GREEN: MetroStation[] = [
  { name: "Etisalat by e&", lng: 55.3840, lat: 25.2945 },
  { name: "Al Qusais", lng: 55.3760, lat: 25.2870 },
  { name: "Dubai Airport Free Zone", lng: 55.3680, lat: 25.2940 },
  { name: "Al Nahda", lng: 55.3640, lat: 25.2965 },
  { name: "Stadium", lng: 55.3490, lat: 25.2880 },
  { name: "Al Qiyadah", lng: 55.3370, lat: 25.2790 },
  { name: "Abu Hail", lng: 55.3340, lat: 25.2820 },
  { name: "Abu Bakr Al Siddique", lng: 55.3290, lat: 25.2745 },
  { name: "Salahuddin", lng: 55.3240, lat: 25.2700 },
  UNION,
  { name: "Baniyas Square", lng: 55.3120, lat: 25.2685 },
  { name: "Gold Souq", lng: 55.3030, lat: 25.2715 },
  { name: "Al Ras", lng: 55.2975, lat: 25.2680 },
  { name: "Al Ghubaiba", lng: 55.2950, lat: 25.2600 },
  { name: "Sharaf DG", lng: 55.3030, lat: 25.2530 },
  BURJUMAN,
  { name: "Oud Metha", lng: 55.3120, lat: 25.2380 },
  { name: "Dubai Healthcare City", lng: 55.3180, lat: 25.2330 },
  { name: "Al Jadaf", lng: 55.3270, lat: 25.2250 },
  { name: "Creek", lng: 55.3340, lat: 25.2185 },
];

export const METRO_LINES: MetroLine[] = [
  { name: "Red Line", color: "#E53935", stations: RED_MAIN },
  { name: "Red Line (West)", color: "#E53935", stations: RED_WEST },
  { name: "Route 2020", color: "#E5733D", stations: RED_2020 },
  { name: "Green Line", color: "#43A047", stations: GREEN },
];

/** Unique stations for labels / lookup (deduped by name). */
export const METRO_STATIONS = (() => {
  const seen = new Set<string>();
  const out: (MetroStation & { line: string })[] = [];
  for (const line of METRO_LINES) {
    for (const s of line.stations) {
      if (seen.has(s.name)) continue;
      seen.add(s.name);
      out.push({ ...s, line: line.name });
    }
  }
  return out;
})();

/** Per-cluster metro accessibility — footfall multiplier in the predictive model. */
export const CLUSTER_METRO: Record<string, { stations: number; access: number; note: string }> = {
  "Downtown Dubai": { stations: 3, access: 1.0, note: "Burj Khalifa/Dubai Mall, Financial Centre & World Trade Centre (Red Line)" },
  "Dubai Marina": { stations: 2, access: 0.85, note: "DMCC & Sobha Realty (Red Line)" },
  "Bur Dubai": { stations: 3, access: 0.8, note: "BurJuman, Al Ghubaiba & Creek (Green Line)" },
};

export const clusterMetro = (cluster: string) =>
  CLUSTER_METRO[cluster] ?? { stations: 0, access: 0.5, note: "no direct metro service" };

const EARTH_RADIUS_KM = 6371;

/** Great-circle distance in kilometres. */
export function haversineKm(lng1: number, lat1: number, lng2: number, lat2: number): number {
  const rlat1 = (lat1 * Math.PI) / 180;
  const rlat2 = (lat2 * Math.PI) / 180;
  const dlat = rlat2 - rlat1;
  const dlng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(rlat1) * Math.cos(rlat2) * Math.sin(dlng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function distToSegmentKm(
  lng: number,
  lat: number,
  lngA: number,
  latA: number,
  lngB: number,
  latB: number,
): number {
  let min = Infinity;
  const samples = 10;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const slng = lngA + t * (lngB - lngA);
    const slat = latA + t * (latB - latA);
    min = Math.min(min, haversineKm(lng, lat, slng, slat));
  }
  return min;
}

/** Shortest distance from a point to any Dubai Metro station or line segment (km). */
export function distanceToNearestMetroKm(lng: number, lat: number): number {
  let min = Infinity;
  for (const line of METRO_LINES) {
    const { stations } = line;
    for (let i = 0; i < stations.length; i++) {
      const s = stations[i];
      min = Math.min(min, haversineKm(lng, lat, s.lng, s.lat));
      if (i > 0) {
        const prev = stations[i - 1];
        min = Math.min(min, distToSegmentKm(lng, lat, prev.lng, prev.lat, s.lng, s.lat));
      }
    }
  }
  return min;
}

const METRO_FULL_KM = 0.45;
const METRO_FADE_KM = 2.8;

/** 0.35 (far) → 1.15 (on top of a station). */
export function metroScoreAt(lng: number, lat: number): { score: number; distanceKm: number } {
  const distanceKm = distanceToNearestMetroKm(lng, lat);
  if (distanceKm <= METRO_FULL_KM) return { score: 1.15, distanceKm };
  if (distanceKm >= METRO_FADE_KM) return { score: 0.35, distanceKm };
  const t = (distanceKm - METRO_FULL_KM) / (METRO_FADE_KM - METRO_FULL_KM);
  return { score: 1.15 - t * (1.15 - 0.35), distanceKm };
}
