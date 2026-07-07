import type { Landmark } from "./landmarks";

export interface Review {
  author: string;
  flag: string;
  country: string;
  rating: number; // 1–5
  date: string; // relative, e.g. "2 weeks ago"
  text: string;
}

// Deterministic PRNG so a landmark always yields the same reviews.
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const AUTHORS = [
  ["Aarav S.", "🇮🇳", "India"], ["Fatima A.", "🇸🇦", "Saudi Arabia"],
  ["James W.", "🇬🇧", "United Kingdom"], ["Mei L.", "🇨🇳", "China"],
  ["Dmitry K.", "🇷🇺", "Russia"], ["Lukas M.", "🇩🇪", "Germany"],
  ["Sarah J.", "🇺🇸", "United States"], ["Camille D.", "🇫🇷", "France"],
  ["Omar H.", "🇪🇬", "Egypt"], ["Priya R.", "🇮🇳", "India"],
  ["Sofia G.", "🇮🇹", "Italy"], ["Ahmed B.", "🇯🇴", "Jordan"],
  ["Maria S.", "🇵🇭", "Philippines"], ["Hassan M.", "🇵🇰", "Pakistan"],
] as const;

const DATES = ["3 days ago", "1 week ago", "2 weeks ago", "3 weeks ago", "Last month", "2 months ago", "3 months ago"];

const TEXT: Record<number, string[]> = {
  5: [
    "Absolutely stunning — a must-visit in Dubai. Worth every dirham.",
    "World-class experience, exceeded all expectations. Highly recommend.",
    "Breathtaking views and impeccable service. We'll be back!",
    "One of the highlights of our trip. Spotless and well organised.",
  ],
  4: [
    "Great spot, well worth the visit. Just a little crowded at peak times.",
    "Really enjoyed it — fantastic atmosphere and friendly staff.",
    "Lovely place to spend an afternoon. Would happily come again.",
    "Very nice overall. Parking was the only minor hassle.",
  ],
  3: [
    "Decent experience but a bit overpriced for what you get.",
    "It was okay — nothing extraordinary, but pleasant enough.",
    "Average visit. Expected a little more for the hype.",
    "Fine for a quick stop, though it got busy fast.",
  ],
};

/**
 * Generate a stable set of user reviews for a landmark, seeded from its id so
 * the list is consistent across renders. Ratings cluster around the venue's
 * star rating. Returns 9 reviews (3 pages of 3).
 */
export function getReviews(landmark: Landmark): Review[] {
  const rng = mulberry32(hash(landmark.id));
  const count = 9;
  const out: Review[] = [];
  const usedAuthors = new Set<number>();
  for (let i = 0; i < count; i++) {
    let ai = Math.floor(rng() * AUTHORS.length);
    // avoid immediate repeats where possible
    for (let g = 0; g < 4 && usedAuthors.has(ai); g++) ai = Math.floor(rng() * AUTHORS.length);
    usedAuthors.add(ai);
    const [author, flag, country] = AUTHORS[ai];

    // rating near the venue's star rating (±1), clamped 3–5
    const base = Math.round(landmark.starRating);
    const jitter = rng() < 0.6 ? 0 : rng() < 0.5 ? -1 : 1;
    const rating = Math.max(3, Math.min(5, base + jitter));

    const pool = TEXT[rating] ?? TEXT[4];
    const text = pool[Math.floor(rng() * pool.length)];
    const date = DATES[Math.floor(rng() * DATES.length)];
    out.push({ author, flag, country, rating, date, text });
  }
  return out;
}
