# Sweety – Blood Glucose Tracker

Sweety is a personal glucose diary for recording up to four readings per day. It supports registration, login, editing, deletion with confirmation, paginated history, date selection, daily summaries, month-to-date summaries and previous-month reports. Interactive charts show observed readings in order. Daily bars compare recorded values across time slots. Monthly and month-to-date bars show each slot’s mean rounded to one decimal place, excluding missing readings. Bars start at zero and scale to the largest displayed value. Select a calendar day to see its readings. Each dot represents one entry. Sweety does not provide medical advice.

## Run with Docker

Install Docker with Compose v2 and OpenSSL. From a fresh checkout, generate local secrets once. Keep the same database password when reusing the volume.

```sh
umask 077
test -e .env || printf 'POSTGRES_PASSWORD=%s\nJWT_SECRET=%s\n' "$(openssl rand -hex 24)" "$(openssl rand -hex 32)" > .env
docker compose up --build
```

Visit http://localhost:8080 using localhost for the cookie origin. In another terminal run the following checks and optional development seed.

```sh
docker compose ps
curl -fsS http://localhost:8080/api/health
docker compose exec backend ../node_modules/.bin/prisma migrate status
docker compose exec -e DEMO_PASSWORD='SweetyDemo@123' backend npm run seed
```

Sign in with **demo@sweety.example** and **SweetyDemo@123** for local evaluation only. These public demo credentials are unsuitable for deployment. Use fictional data only. The seed verifies the existing account password, fills sample slots relative to today and skips duplicates. On the first day of a month only today is available in the current month.

Compose serves the React build through Nginx and proxies /api to Express. Only the loopback HTTP port is published. PostgreSQL 16 uses a named volume. Redis 7 has persistence disabled. The backend runs migrations before starting. Use `docker compose stop` to stop without deleting data.

## Local development

Use Node 22.12+ (22 LTS), npm 10+, PostgreSQL 16 and an account allowed to create development databases. The commands below assume local PostgreSQL peer authentication for createdb. For TCP connections set DATABASE_URL to a valid connection URI for your local role.

```sh
npm ci
createdb sweety_dev
createdb sweety_test
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
openssl rand -hex 32
```

Put the generated secret in backend/.env as JWT_SECRET and set DATABASE_URL, for example `postgresql://localhost:5432/sweety_dev` with appropriate local authentication. Then run from the repository root.

```sh
(cd backend && npx prisma generate && npx prisma migrate deploy)
DEMO_PASSWORD='SweetyDemo@123' npm run seed -w backend
npm start -w backend
# Second terminal
npm run dev -w frontend
```

Open http://localhost:5173. Use http://localhost:5000/api/health to check the API and database.

### Configuration

| Variable | Location and purpose |
|---|---|
| POSTGRES_PASSWORD | Required by Compose for database initialization and connection. Use URL-safe hex. |
| DATABASE_URL | Required by backend and Prisma. Compose supplies its internal URL. |
| JWT_SECRET | Required in Compose or backend. Use 32 random bytes encoded as hex. Rotation invalidates sessions. |
| JWT_EXPIRES_IN | Optional backend or Compose token lifetime, defaults to 1d. Use s, m, h or d. |
| NODE_ENV | Backend defaults to development. Production enables Secure cookies and disables demo seeding. Tests require test. |
| CLIENT_URL | Backend trusted browser origin, default http://localhost:5173. Compose uses http://localhost:8080. |
| PORT | Backend listen port, defaults to 5000. Keep aligned with proxy and client. |
| APP_TIMEZONE | Backend or Compose IANA timezone for today, defaults to Asia/Kolkata. |
| REDIS_URL | Optional backend Redis connection, e.g. redis://localhost:6379. Omit to bypass caching. Compose supplies the internal URL. |
| DEMO_PASSWORD | Required only for the development seed. Supply at execution time. |
| VITE_API_BASE_URL | Public frontend build setting, defaults to http://localhost:5000/api. Docker uses /api. Rebuild after changes. |

## Verification

Use a separate, disposable PostgreSQL cluster or local test database. The integration suite requires a database named sweety_test and creates unique accounts. It leaves test data in that database. An optional isolated Redis instance enables direct cache assertions.

```sh
export DATABASE_URL=postgresql://localhost:5432/sweety_test
export JWT_SECRET=$(openssl rand -hex 32)
(cd backend && npx prisma migrate deploy)
NODE_ENV=test npm test
npm run lint
npm run build
```

Jest and Supertest exercise Express against PostgreSQL, including concurrent duplicates and ownership checks. Vitest and React Testing Library check forms, charts and empty results. Use `npm test -w frontend` or `NODE_ENV=test npm test -w backend` for one suite.

## Architecture and data

- frontend/src contains Vite, React Router, Axios, React Hook Form, Tailwind, Lucide, Sonner and Recharts. The browser uses HTTP-only SameSite Strict cookies. Writes require a custom header and origin validation.
- backend/src separates the Express application from startup, with Zod validation, Helmet, CORS, authentication throttling, bcrypt (cost 12), signed JWTs, ownership checks and shared error handling. See the [API contract](docs/API.md).
- backend/prisma contains migrations and the seed. User has a UUID, name, unique normalized email, password hash, report version and timestamps. GlucoseReading has a UUID, owner foreign key, DATE, slot enum, integer value and timestamps. The user/date index supports range queries. Unique user/date/slot plus four enum members enforce the daily limit. SQL enforces 40–600 mg/dL inclusive.
- Calendar dates use YYYY-MM-DD with UTC date-only serialization. Monthly means the previous calendar month. Month to date includes the selected day. Empty statistics are null. Averages use equal weight per reading, rounded to one decimal.
- Bonus features include bounded pagination, lazy-loaded trend charts, Docker Compose and optional Redis caching. A PostgreSQL trigger increments the owner's version in the write transaction. Cache keys include user, version, type and selected date. Superseded results expire within 120 seconds. Redis failures fall back to PostgreSQL.

## Operations and limitations

Back up the database before upgrades. Apply migrations in order before serving updated code. The second migration adds a column and trigger and requires a table lock. Check migration status and health before use. For recovery roll back application code while retaining additive schema changes or restore a tested backup to a separate database. Avoid resetting persistent volumes.

This is a local evaluation stack. Before hosting, configure HTTPS, production cookies, an exact client origin, trusted proxy settings, restricted database roles, protected Redis networking, backups and a data retention policy. The proxy shares a rate limit across local clients. Logout clears the browser cookie. A copied JWT remains valid until expiry. Future improvements include server-side session revocation, password recovery, export and more browser automation.
