import { cached, cacheKey } from "./cache.js";
import { z } from "zod";
import { db, send, fail } from "./core.js";
import { date, iso, present } from "./readings.js";
export function period(type, day) {
  const first = new Date(day.slice(0, 7) + "-01");
  if (type === "daily") return [day, day];
  if (type === "month-to-date") return [iso(first), day];
  if (day.startsWith("0001-01"))
    fail(400, "Previous month outside supported range.");
  first.setUTCDate(0);
  const end = iso(first);
  first.setUTCDate(1);
  return [iso(first), end];
}
export async function report(req, res) {
  const type = z
    .enum(["daily", "monthly", "month-to-date"])
    .parse(req.params.type);
  const { date: day } = z.strictObject({ date }).parse(req.query);
  const [startDate, endDate] = period(type, day);
  const where = {
    userId: req.user.id,
    date: { gte: new Date(startDate), lte: new Date(endDate) },
  };
  const result = await cached(cacheKey(req.user, type, day), async () => {
    const [stats, rows] = await db.$transaction(
      [
        db.glucoseReading.aggregate({
          where,
          _min: { value: true },
          _max: { value: true },
          _avg: { value: true },
          _count: true,
        }),
        db.glucoseReading.findMany({
          where,
          orderBy: [{ date: "asc" }, { slot: "asc" }],
        }),
      ],
      { isolationLevel: "RepeatableRead" },
    );
    return {
      type,
      startDate,
      endDate,
      count: stats._count,
      highest: stats._max.value,
      lowest: stats._min.value,
      average: stats._count ? Math.round(stats._avg.value * 10) / 10 : null,
      readings: rows.map(present),
    };
  });
  send(res, result);
}
