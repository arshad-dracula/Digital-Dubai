import "dotenv/config";
import { Redis } from "ioredis";
import { createHash } from "node:crypto";

const TTL_SECONDS = 60;

const redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  retryStrategy: (times) => (times > 3 ? null : 500),
});

let available = true;
redis.on("error", () => {
  available = false; // fail open — serve uncached rather than 500
});
redis.on("ready", () => {
  available = true;
});
redis.connect().catch(() => {
  available = false;
});

export const cacheKey = (route: string, params: unknown): string =>
  `spend:${route}:${createHash("md5").update(JSON.stringify(params)).digest("hex")}`;

/** Cache each unique filter combination for 60 seconds. */
export async function getOrCompute<T>(key: string, compute: () => Promise<T>): Promise<T> {
  if (available) {
    try {
      const hit = await redis.get(key);
      if (hit) return JSON.parse(hit) as T;
    } catch {
      /* fall through to compute */
    }
  }
  const value = await compute();
  if (available) {
    redis.set(key, JSON.stringify(value), "EX", TTL_SECONDS).catch(() => {});
  }
  return value;
}
