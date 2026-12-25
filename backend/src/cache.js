import Redis from "ioredis";
import { env } from "./core.js";
export const cache = env.REDIS_URL
  ? new Redis(env.REDIS_URL, {
      enableOfflineQueue: false,
      commandTimeout: 300,
      connectTimeout: 500,
      maxRetriesPerRequest: 0,
      retryStrategy: (n) => Math.min(1000 * n, 30000),
    })
  : null;
cache?.on("error", () => console.warn("Report cache unavailable"));
export const cacheKey = (user, type, day) =>
  ["sweety", user.id, user.reportVersion, type, day].join(":");
export async function cached(key, load) {
  if (cache?.status !== "ready") return load();
  try {
    const hit = await cache.get(key);
    if (hit) return JSON.parse(hit);
  } catch {
    console.warn("Cache read failed");
  }
  const result = await load();
  try {
    await cache.set(key, JSON.stringify(result), "EX", 120);
  } catch {
    console.warn("Cache write failed");
  }
  return result;
}
