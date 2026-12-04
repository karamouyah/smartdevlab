# SmartDevLab Platform

Full-stack implementation of the **SmartDevLab** hardware-sharing platform built with **Spring Boot (Java)**, **React + TypeScript**, and **PostgreSQL**.

## Project Layout
- `backend/` — Spring Boot REST API, JWT security, reservation/quota freeze engine, container orchestrator & monitoring adapters, smart locker loan service, and scheduled automation jobs.
- `frontend/` — React + TypeScript SPA (Student Portal, Smart Locker Kiosk, Technician/Admin Supervision Console).
- `infra/` — PostgreSQL `schema.sql` and `docker-compose.yml`.

## Running Locally

### 1. Backend (Spring Boot)
Quick start with built-in PostgreSQL-mode H2 dev database:
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Or run against local **PostgreSQL** (`infra/schema.sql` or Hibernate auto-DDL):
```powershell
cd backend
$env:SPRING_PROFILES_ACTIVE="postgres"
$env:SPRING_DATASOURCE_URL="jdbc:postgresql://localhost:5432/smartdevlab"
$env:SPRING_DATASOURCE_USERNAME="smartdevlab"
$env:SPRING_DATASOURCE_PASSWORD="smartdevlab_dev_password"
.\mvnw.cmd spring-boot:run
```

Run tests:
```powershell
cd backend
.\mvnw.cmd test
```

### 2. Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run build
npm run dev
```

Open `http://localhost:5173`.

### Demo Accounts
- **Student:** `student@smartdevlab.edu` / `student123`
- **Final-Year Student:** `pfe@smartdevlab.edu` / `student123`
- **Technician / Admin:** `admin@smartdevlab.edu` / `admin123`
