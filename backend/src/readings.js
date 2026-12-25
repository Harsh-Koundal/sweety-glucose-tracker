import { Router } from "express";
import { z } from "zod";
import { ReadingSlot } from "@prisma/client";
import { db, fail, send, today } from "./core.js";
export const date = z.iso
  .date()
  .refine((v) => v >= "0001-01-01", "Invalid year.")
  .refine((v) => v <= today(), "Date cannot be in the future.");
const range = "Value must be between 40 and 600 mg/dl.";
const schema = z.strictObject({
  date,
  slot: z.enum(ReadingSlot),
  value: z
    .number({
      error: (i) =>
        i.input === undefined ? "Please enter a glucose value." : range,
    })
    .int(range)
    .min(40, range)
    .max(600, range),
});
export const iso = (d) => d.toISOString().slice(0, 10);
export const present = (r) => ({
  id: r.id,
  date: iso(r.date),
  slot: r.slot,
  value: r.value,
});
const labels = {
  MORNING_FASTING: "Morning (fasting)",
  AFTER_BREAKFAST: "After breakfast",
  AFTER_LUNCH: "After lunch",
  AFTER_DINNER: "After dinner",
};
const missing = () => fail(404, "Reading not found.");
function key(req) {
  return { userId: req.user.id, id: z.uuid().parse(req.params.id) };
}
async function find(req) {
  const item = await db.glucoseReading.findUnique({ where: key(req) });
  if (!item) missing();
  return present(item);
}
async function save(req, res) {
  const current = req.params.id ? await find(req) : null;
  const input = current ? schema.partial().parse(req.body) : req.body;
  const parsed = schema.parse(
    current
      ? {
          date: current.date,
          slot: current.slot,
          value: current.value,
          ...input,
        }
      : input,
  );
  const data = { ...parsed, userId: req.user.id, date: new Date(parsed.date) };
  const duplicate = () =>
    fail(
      409,
      "You already have " +
        (data.slot === "MORNING_FASTING" ? "a " : "an ") +
        labels[data.slot] +
        " reading for this date.",
    );
  const occupied = await db.glucoseReading.findMany({
    where: {
      userId: data.userId,
      date: data.date,
      ...(current && { id: { not: current.id } }),
    },
    select: { slot: true },
  });
  if (occupied.length >= 4) fail(409, "You can add only 4 readings per day.");
  if (occupied.some((r) => r.slot === data.slot)) duplicate();
  try {
    const saved = current
      ? await db.glucoseReading.update({ where: key(req), data })
      : await db.glucoseReading.create({ data });
    send(res, present(saved), current ? 200 : 201);
  } catch (e) {
    if (e.code === "P2002") duplicate();
    if (e.code === "P2025") missing();
    throw e;
  }
}
export const readings = Router();
readings.post("/", save);
readings.patch("/:id", save);
readings.get("/:id", async (req, res) => send(res, await find(req)));
readings.delete("/:id", async (req, res) => {
  if (!(await db.glucoseReading.deleteMany({ where: key(req) })).count)
    missing();
  res.sendStatus(204);
});
readings.get("/", async (req, res) => {
  const {
    date: day,
    page,
    limit,
    startDate,
    endDate,
  } = z
    .strictObject({
      date: date.optional(),
      page: z.coerce.number().int().min(1).max(1000000).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      startDate: date.optional(),
      endDate: date.optional(),
    })
    .parse(req.query);
  if ((day && (startDate || endDate)) || startDate > endDate)
    fail(400, "Invalid date range.");
  const where = {
    userId: req.user.id,
    date: day
      ? new Date(day)
      : {
          gte: startDate && new Date(startDate),
          lte: endDate && new Date(endDate),
        },
  };
  const [total, rows] = await db.$transaction(
    [
      db.glucoseReading.count({ where }),
      db.glucoseReading.findMany({
        where,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: [{ date: "desc" }, { slot: "asc" }],
      }),
    ],
    { isolationLevel: "RepeatableRead" },
  );
  const totalPages = Math.ceil(total / limit);
  res.json({
    success: true,
    data: rows.map(present),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  });
});
