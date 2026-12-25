import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { z } from "zod";
import { env, db, fail, send, today } from "./core.js";
const profile = { id: true, email: true, name: true };
const credentials = z.strictObject({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(8)
    .refine((s) => Buffer.byteLength(s) <= 72, "Password exceeds 72 bytes."),
});
const options = {
  httpOnly: true,
  sameSite: "strict",
  secure: env.NODE_ENV === "production",
  path: "/",
};
export const auth = Router();
auth.use(
  ["/register", "/login"],
  rateLimit({
    windowMs: 900000,
    limit: 30,
    message: { success: false, message: "Try again in 15 minutes." },
  }),
);
auth.post("/register", async (req, res) => {
  const { password, ...data } = credentials
    .extend({ name: z.string().trim().min(1).max(80) })
    .parse(req.body);
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    send(
      res,
      await db.user.create({
        data: { ...data, passwordHash },
        select: profile,
      }),
      201,
    );
  } catch (e) {
    if (e.code === "P2002") fail(409, "Email already registered.");
    throw e;
  }
});
auth.post("/login", async (req, res) => {
  const { email, password } = credentials.parse(req.body);
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    fail(401, "Invalid email or password.");
  const token = jwt.sign({}, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN,
  });
  res.cookie("session", token, options);
  send(res, { id: user.id, email, name: user.name, today: today() });
});
auth.post("/logout", (req, res) =>
  res.clearCookie("session", options).sendStatus(204),
);
export async function protect(req, res, next) {
  let id;
  try {
    id = jwt.verify(req.cookies.session, env.JWT_SECRET, {
      algorithms: ["HS256"],
    }).sub;
  } catch {
    fail(401, "Please sign in.");
  }
  req.user = await db.user.findUnique({
    where: { id },
    select: { ...profile, reportVersion: true },
  });
  if (!req.user) fail(401, "Please sign in.");
  next();
}
auth.get("/me", protect, (req, res) =>
  send(res, {
    id: req.user.id,
    email: req.user.email,
    name: req.user.name,
    today: today(),
  }),
);
