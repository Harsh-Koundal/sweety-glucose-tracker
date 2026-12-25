import "dotenv/config";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";
export const env = z
  .object({
    DATABASE_URL: z.url().regex(/^postgres(ql)?:/),
    REDIS_URL: z
      .url()
      .regex(/^rediss?:/)
      .optional(),
    JWT_SECRET: z.string().min(32),
    JWT_EXPIRES_IN: z
      .string()
      .regex(/^[1-9]\d*[smhd]$/)
      .default("1d"),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    CLIENT_URL: z.url().default("http://localhost:5173"),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    APP_TIMEZONE: z.string().default("Asia/Kolkata"),
  })
  .parse(process.env);
const calendar = new Intl.DateTimeFormat("sv-SE", {
  timeZone: env.APP_TIMEZONE,
});
export const today = () => calendar.format(new Date());
export const db = new PrismaClient();
export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}
export const send = (res, data, status = 200) =>
  res.status(status).json({ success: true, data });
