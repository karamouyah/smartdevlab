# Deploying SmartDevLab (Vercel + Render/Railway + Neon PostgreSQL)

## Architecture Note
- **Frontend (`frontend/`)**: React + Vite SPA — deploys directly to **Vercel**.
- **Database**: **Neon Serverless PostgreSQL**.
- **Backend (`backend/`)**: Spring Boot 4.2 (Java 21) with `@Scheduled` background jobs (`SlotStartJob`, `OverduePenaltyJob`) — deploy using `backend/Dockerfile` on **Render**, **Railway**, **Koyeb**, or **Fly.io** (Vercel does not run persistent Java servers).

---

## 1. Create & Populate Your Neon Database

### Option A — Automatic Schema & Demo Data (Easiest)
When the Spring Boot backend starts with `SPRING_PROFILES_ACTIVE=postgres` pointing at an empty Neon database:
1. Hibernate (`ddl-auto: update`) creates all 8 PostgreSQL tables automatically.
2. `DataInitializer` detects `users` is empty and automatically seeds all 5 demo accounts, 5 OS images, 10 hardware resources, compute sessions, telemetry logs, locker QR loans, and quota transactions.

### Option B — Manual SQL Schema or `pg_dump` Transfer
If you want to pre-create tables in Neon's **SQL Editor** or migrate an existing local PostgreSQL database:
1. Run `infra/schema.sql` in the Neon SQL Editor (or via `psql "$NEON_DATABASE_URL" -f infra/schema.sql`).
2. To transfer existing data from a local PostgreSQL DB to Neon:
   ```powershell
   # 1. Export local database (data + schema)
   pg_dump -h localhost -U smartdevlab -d smartdevlab --no-owner --no-acl -f smartdevlab_dump.sql

   # 2. Import into Neon using your Neon connection string
   psql "postgresql://<user>:<password>@<neon-host>/neondb?sslmode=require" -f smartdevlab_dump.sql
   ```

---

## 2. Deploy the Spring Boot Backend (Render / Railway / Koyeb)
1. Connect `https://github.com/karamouyah/smartdevlab` and set **Root Directory** to `backend` (uses `backend/Dockerfile`).
2. Set these Environment Variables:
   - `SPRING_PROFILES_ACTIVE` = `postgres`
   - `SPRING_DATASOURCE_URL` = `jdbc:postgresql://<neon-host>/neondb?sslmode=require`
   - `SPRING_DATASOURCE_USERNAME` = `<your-neon-user>`
   - `SPRING_DATASOURCE_PASSWORD` = `<your-neon-password>`
   - `JWT_SECRET` = `<long-random-32+-char-secret>`
   - `CORS_ALLOWED_ORIGINS` = `https://<your-vercel-app>.vercel.app,https://*.vercel.app`
3. Deploy and copy your backend URL (e.g. `https://smartdevlab-api.onrender.com`).

---

## 3. Deploy the React Frontend to Vercel
1. In Vercel, import `karamouyah/smartdevlab` (or run `vercel --prod` inside `frontend/`).
2. Set **Root Directory** to `frontend` (Framework: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Add Environment Variable:
   - `VITE_API_URL` = `https://<your-deployed-backend-url>`
4. Deploy! (`frontend/vercel.json` handles React Router rewrites automatically.)
