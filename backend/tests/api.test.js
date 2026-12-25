import request from "supertest";
import { app } from "../src/app.js";
import { db, env } from "../src/core.js";
if (
  env.NODE_ENV !== "test" ||
  new URL(env.DATABASE_URL).pathname !== "/sweety_test"
)
  throw Error("Use sweety_test");
const client = () => request.agent(app).set("X-Sweety", "1");
const a = client(),
  b = client();
const credentials = {
  email: crypto.randomUUID() + "@example.org",
  password: crypto.randomUUID(),
};
const register = { ...credentials, name: "Test" };
afterAll(() => db.$disconnect());
test("protected", () => a.get("/api/auth/me").expect(401));
test("CSRF", () => request(app).post("/api/auth/logout").expect(403));
test("invalid registration", () =>
  a.post("/api/auth/register").send({}).expect(400));
test("register", async () => {
  const r = await a.post("/api/auth/register").send(register).expect(201);
  expect(r.body.data.passwordHash).toBeUndefined();
  expect(
    (await db.user.findUnique({ where: { email: credentials.email } }))
      .passwordHash,
  ).toMatch(/^\$2/);
});
test("duplicate", () =>
  a
    .post("/api/auth/register")
    .send({ ...register, email: register.email.toUpperCase() })
    .expect(409));
test("bad login", () =>
  a
    .post("/api/auth/login")
    .send({ ...credentials, password: "incorrect" })
    .expect(401));
test("login and logout", async () => {
  for (const agent of [a, b]) {
    const data =
      agent === a
        ? credentials
        : { ...credentials, email: crypto.randomUUID() + "@example.org" };
    if (agent === b)
      await agent
        .post("/api/auth/register")
        .send({ ...data, name: "Other" })
        .expect(201);
    await agent.post("/api/auth/login").send(data).expect(200);
    await agent.get("/api/auth/me").expect(200);
    await agent.post("/api/auth/logout").expect(204);
    await agent.get("/api/auth/me").expect(401);
    await agent.post("/api/auth/login").send(data).expect(200);
  }
});
