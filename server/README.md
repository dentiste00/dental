# DentalPro Server (Express + Prisma + Neon + Clerk + S3)

This server provides a secure REST API for the DentalPro app. It replaces direct Supabase calls with a robust backend designed for data durability, security, and maintainability.

## Stack
- Express (TypeScript)
- Prisma (Neon Postgres)
- Clerk (authentication)
- AWS S3 (patient documents via presigned uploads)
- Helmet, CORS, Pino logging, Zod validation

## Prerequisites
- Node.js 18+
- A Neon Postgres database (staging/prod)
- Clerk application (keys)
- AWS S3 bucket + credentials

## Setup

1. Copy env
```
cp .env.example .env
```
Fill the following variables in `.env`:
- `DATABASE_URL`: Neon connection string (use `sslmode=require`)
- `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`: from Clerk dashboard
- `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
- `S3_BUCKET`: S3 bucket name for patient documents
- Optional `S3_PUBLIC_BASE`: CDN base (e.g., CloudFront) to derive public URLs

2. Install dependencies
```
npm install
```

3. Generate Prisma client
```
npx prisma generate
```

4. Database schema
- For empty DB (local test), you can deploy the Prisma schema:
```
npx prisma migrate deploy
```
- For real data, import your existing schema and data into Neon (recommended). Prisma can still introspect & generate client.

5. Run the server
```
npm run dev
```
Server runs at `http://localhost:4000`.

Health check:
```
curl http://localhost:4000/api/health
```

## API Overview
- `GET /api/health` — health probe
- `GET /api/patients?search=...`
- `GET /api/patients/:id`
- `POST /api/patients`
- `PUT /api/patients/:id`
- `DELETE /api/patients/:id`

- `GET /api/appointments?patientId=...`
- `POST /api/appointments`
- `PUT /api/appointments/:id`
- `DELETE /api/appointments/:id`

- `GET /api/treatments?patientId=...`
- `POST /api/treatments`
- `PUT /api/treatments/:id`
- `DELETE /api/treatments/:id`

- `GET /api/payments?patientId=...`
- `POST /api/payments`
- `PUT /api/payments/:id`
- `DELETE /api/payments/:id`

- `GET /api/documents?patientId=...`
- `POST /api/documents` (create record after upload)
- `DELETE /api/documents/:id?key=...` (optional S3 delete)

- `GET /api/uploads/presign?patientId=...&filename=...&contentType=image/png` — returns `{ url, key, publicUrl }`

All endpoints require authentication via Clerk; the middleware verifies session and attaches `userId`.

## Security & Durability
- Use Neon PITR and backups. Run nightly `pg_dump` to S3 and weekly restore tests.
- Enforce strict schema constraints and consider soft-deletes for critical tables.
- Helmet, CORS, JSON size limits, logging enabled by default.

## Frontend Integration (outline)
- Replace direct Supabase calls with `fetch('/api/...')` from the React app.
- For file uploads:
  1) `GET /api/uploads/presign` to get a presigned `url` and `key`.
  2) `PUT` the file directly to S3 using the presigned `url`.
  3) `POST /api/documents` with metadata and `document_url` (built from `S3_PUBLIC_BASE/key` or signed URL pattern).

## Scripts
- `npm run dev` — start server in dev
- `npm run build` — compile to `dist/`
- `npm start` — run compiled server
- `npm run prisma:generate` — generate prisma client
- `npm run prisma:migrate` — apply migrations (deploy)
- `npm run prisma:studio` — Prisma Studio browser UI

## Notes
- Ensure Clerk is added to the frontend and requests include the session so the API can authenticate them.
- The Prisma schema should be updated to match your exact production schema after importing from Supabase.
