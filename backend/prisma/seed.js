import bcrypt from "bcrypt";
import { ReadingSlot } from "@prisma/client";
import { db, env, today } from "../src/core.js";
import { period } from "../src/reports.js";
if (env.NODE_ENV === "production" || !process.env.DEMO_PASSWORD)
  throw Error("Provide DEMO_PASSWORD in a development or test environment.");
const email = "demo@sweety.example";
try {
  const user = await db.user.upsert({
    where: { email },
    create: {
      name: "Demo Patient",
      email,
      passwordHash: await bcrypt.hash(process.env.DEMO_PASSWORD, 12),
    },
    update: {},
  });
  if (!(await bcrypt.compare(process.env.DEMO_PASSWORD, user.passwordHash)))
    throw Error("Existing account has another password.");
  const end = today();
  const [start] = period("monthly", end);
  const data = [];
  for (
    let date = new Date(start), i = 0;
    date <= new Date(end);
    date.setUTCDate(date.getUTCDate() + 1), i++
  ) {
    const current = date.getTime() === Date.parse(end);
    if (!current && i % 3 !== 0 && date.getUTCDate() !== 1) continue;
    Object.values(ReadingSlot)
      .slice(0, current ? 3 : i % 2 ? 2 : 4)
      .forEach((slot, j) =>
        data.push({
          userId: user.id,
          date: new Date(date),
          slot,
          value: [90, 130, 145, 120][j] + ((i * 7 + j) % 22),
        }),
      );
  }
  console.info(
    "Inserted readings",
    (await db.glucoseReading.createMany({ data, skipDuplicates: true })).count,
  );
} finally {
  await db.$disconnect();
}
