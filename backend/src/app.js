import { report } from "./reports.js";
import { readings } from "./readings.js";
import cookies from "cookie-parser";
import { auth, protect } from "./auth.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { ZodError } from "zod";
import { db, env, send, fail, today } from "./core.js";
export const app = express();
app.use(
  helmet(),
  cors({ origin: env.CLIENT_URL, credentials: true }),
  express.json({ limit: "8kb" }),
);
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (env.NODE_ENV !== "test")
    res.on("finish", () =>
      console.info(req.method, req.route?.path ?? "-", res.statusCode),
    );
  next();
});
app.get("/api/health", async (req, res) => {
  await db.$queryRaw`SELECT 1`;
  send(res, { today: today() });
});
app.use("/api", cookies(), (req, res, next) => {
  if (
    !["GET", "HEAD"].includes(req.method) &&
    (req.get("X-Sweety") !== "1" ||
      (req.get("Origin") && req.get("Origin") !== env.CLIENT_URL))
  )
    fail(403, "Request blocked.");
  next();
});
app.use("/api/auth", auth);
app.use("/api", protect);
app.get("/api/reports/:type", report);
app.use("/api/readings", readings);
app.use(() => fail(404, "Not found."));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const invalid = error instanceof ZodError;
  const status = invalid
    ? 400
    : error.status >= 400 && error.status < 500
      ? error.status
      : 500;
  if (status === 500) console.error("Request failed", error.name);
  res.status(status).json({
    success: false,
    message: invalid
      ? error.issues[0].message
      : error.type
        ? "Invalid request body."
        : status === 500
          ? "Unexpected server error."
          : error.message,
  });
});
