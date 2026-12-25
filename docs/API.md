# Sweety HTTP API

Use `http://localhost:5000/api` locally or `http://localhost:8080/api` in Compose.
Send JSON and include `X-Sweety: 1` on all writes. Browsers must use the configured client origin with credentials enabled. Keep the HTTP-only session cookie from login. Responses have `success` and either `data` or `message`, except 204 responses.

| Method and path | Access | Result |
|---|---|---|
| GET /health | Public | Database probe and today |
| POST /auth/register | Public | 201 with id, name and normalized email |
| POST /auth/login | Public | Profile with today and session cookie |
| GET /auth/me | Signed in | Profile with today |
| POST /auth/logout | Public | 204, expires cookie |
| POST /readings | Signed in | 201 with created reading |
| GET /readings | Signed in | Readings, newest days first, chronological slots, plus top-level pagination |
| GET /readings/:id | Owner | One reading |
| PATCH /readings/:id | Owner | Updated reading, accepts a subset of creation fields |
| DELETE /readings/:id | Owner | 204 |
| GET /reports/daily | Signed in | Selected date |
| GET /reports/month-to-date | Signed in | First of month through selected date |
| GET /reports/monthly | Signed in | Full preceding calendar month |

Register with `{"name":"Example","email":"example@example.org","password":"<chosen password>"}`. Omit name for login. Names must be 1–80 trimmed characters. Passwords require at least eight characters and at most 72 UTF-8 bytes. Login and registration share 30 attempts per IP per 15 minutes.

Create a reading with `{"date":"2024-02-29","slot":"AFTER_LUNCH","value":145}`. Use MORNING_FASTING, AFTER_BREAKFAST, AFTER_LUNCH or AFTER_DINNER. Patch with `{"value":135}`. The response adds a UUID id. Filter with `?date=2024-02-29` or inclusive `?startDate=2024-02-01&endDate=2024-02-29`. Page defaults to 1, limit to 20 (maximum 100). The pagination object includes page, limit, total, totalPages, hasNextPage and hasPreviousPage.

Reports require a date, e.g. `GET /api/reports/monthly?date=2024-03-15`.

```json
{"success":true,"data":{"type":"monthly","startDate":"2024-02-01","endDate":"2024-02-29","highest":null,"lowest":null,"average":null,"count":0,"readings":[]}}
```

Successful responses default to 200. Invalid dates, future dates, invalid UUIDs, missing fields, unsupported slots and noninteger or out-of-range values return 400. For example, `{"success":false,"message":"Value must be between 40 and 600 mg/dl."}`. Missing or expired sessions and invalid credentials return 401. Invalid write origin or header returns 403. Missing or inaccessible readings return 404. Duplicate email, duplicate slot and full days return 409. Oversized requests return 413, throttled requests 429 and unexpected failures 500.
