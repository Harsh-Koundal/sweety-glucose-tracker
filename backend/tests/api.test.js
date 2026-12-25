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
const url = "/api/readings";
const base = { date: "2024-02-29", slot: "AFTER_LUNCH", value: 145 };
const add = (data, status = 201) =>
  a
    .post(url)
    .send({ ...base, ...data })
    .expect(status);
test.each([undefined, null, "145", 39, 601, 40.2])("reject value %p", (value) =>
  add({ value }, 400),
);
test.each([
  { slot: "LUNCH" },
  { date: "2023-02-29" },
  { date: "9999-01-01" },
  { date: null },
  { userId: "other" },
])("reject %p", (data) => add(data, 400));
let path;
test("concurrent create", async () => {
  const responses = await Promise.all([1, 2].map(() => a.post(url).send(base)));
  expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
  path = url + "/" + responses.find((r) => r.status === 201).body.data.id;
});
test("duplicate", async () =>
  expect((await add({}, 409)).body.message).toContain("After lunch"));
test("ownership", async () => {
  for (const method of ["get", "patch", "delete"])
    await b[method](path).send({}).expect(404);
  await a.get(path).expect(200);
});
test("limits and ordering", async () => {
  await add({ slot: "AFTER_DINNER", value: 600 });
  await add({ slot: "MORNING_FASTING", value: 40 });
  await add({ slot: "AFTER_BREAKFAST", value: 144 });
  expect((await add({}, 409)).body.message).toContain("only 4");
  expect(
    (await a.get(url).query({ date: base.date })).body.data.map((r) => r.value),
  ).toEqual([40, 144, 145, 600]);
});
test("update and delete", async () => {
  await a.patch(path).send({ slot: "AFTER_DINNER" }).expect(409);
  await a.patch(path).send({ date: "9999-01-01" }).expect(400);
  await a.patch(path).send({ value: 149 }).expect(200);
  await a
    .patch(path)
    .send({ date: "2024-03-01", slot: "AFTER_DINNER" })
    .expect(200);
  await a.delete(path).expect(204);
  await a.get(path).expect(404);
});
