# MediQueue – Smart Hospital Rush Management System

**Less waiting. Smarter flow. Better care.**

MediQueue is a full-stack hospital queue and patient-flow management web application built with **React + Vite + Tailwind CSS**, **Node.js + Express + Socket.IO**, and **MySQL 8**. It connects patients, receptionists, doctors, and hospital administrators in real time with digital tokens, explainable waiting-time estimates, staff-verified priority controls, crowd heatmaps, transparent statistical rush forecasting, and an Emergency Nearby Hospital Finder.

> **Safety Notice:** MediQueue is an operational queue-management and information platform — **not** a medical diagnosis or automated clinical-triage tool. For life-threatening emergencies, contact India's emergency helpline **112** or local emergency services immediately. Do not delay emergency care while searching for a hospital.

---

## Features by Role

| Role | Capabilities |
| :--- | :--- |
| **Patient** | Register/login, browse departments & doctors, book appointments with live slots, request walk-in tokens (where enabled), track live token position & explainable wait-time range, real-time Socket.IO alerts, appointment history, profile editor, Emergency Nearby Hospital Finder |
| **Receptionist** | Search/register walk-in patients, issue atomic digital tokens, check patients in, call/complete/cancel/no-show/re-queue visits, apply staff-verified priority overrides (mandatory reason + audit log), view live department crowd status |
| **Doctor** | View assigned appointments and department queue, toggle availability (`available`, `busy`, `on_break`, `offline`), call next patient, start & complete consultations, automatically recalculate department wait estimates |
| **Administrator** | Live KPI & Recharts analytics dashboard, crowd heatmap, transparent statistical hourly rush forecast, human-in-the-loop staffing prompts, no-show analysis, department CRUD (hours/thresholds/walk-in rules), staff/user account management, searchable paginated audit logs |

---

## Tech Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 3, React Router DOM 6, Axios, Lucide React, Recharts 2, Socket.IO Client, Leaflet / React-Leaflet
- **Backend:** Node.js (ES Modules), Express 4, Socket.IO 4, MySQL2, bcryptjs, jsonwebtoken (JWT), Zod, Helmet, CORS, express-rate-limit
- **Database:** MySQL 8 (InnoDB, 12 normalized tables, foreign keys, unique constraints, indexes, row-level locking via `SELECT ... FOR UPDATE`)
- **Emergency Lookup:** Google Places API (New) when `GOOGLE_PLACES_API_KEY` is configured, with automatic fallback to free OpenStreetMap Overpass API + Nominatim geocoding

---

## Project Structure

```text
Klymb-Hackathon/
├── backend/
│   ├── sql/001_schema.sql          # Full MySQL 8 schema (12 tables)
│   ├── src/
│   │   ├── config/                 # env, cors, mysql2 pool
│   │   ├── controllers/            # Route handlers
│   │   ├── middleware/             # JWT auth, RBAC authorize, Zod validate, rateLimit, errorHandler
│   │   ├── routes/                 # REST API route modules
│   │   ├── scripts/                # migrate.js & seed.js
│   │   ├── services/               # Business logic, transactions, analytics, emergency API
│   │   ├── socket/                 # JWT-authenticated Socket.IO rooms & emitters
│   │   ├── utils/                  # ApiError, asyncHandler, Haversine geo helpers
│   │   ├── validators/             # Zod request schemas
│   │   ├── app.js                  # Express app & security middleware
│   │   └── server.js               # HTTP + Socket.IO entrypoint
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/             # Reusable UI kit, navigation, Emergency & Staff modals
│   │   ├── context/                # ThemeContext (Light/Dark/System), AuthContext, SocketContext, ToastContext
│   │   ├── hooks/                  # useGeolocation, useQueueUpdates
│   │   ├── layouts/                # PublicLayout, AuthLayout, DashboardLayout
│   │   ├── pages/                  # public, patient, receptionist, doctor, admin, shared
│   │   ├── routes/                 # AppRoutes & ProtectedRoute
│   │   ├── services/               # Centralized Axios client & domain API services
│   │   └── utils/                  # Constants & date/time/wait formatters
│   ├── .env.example
│   └── package.json
└── docs/
    └── API.md                      # Complete REST API & Socket.IO reference
```

---

## Database ER Diagram

```mermaid
erDiagram
  users ||--o| patients : has
  users ||--o| doctors : has
  users ||--o| receptionists : has
  departments ||--o{ doctors : employs
  departments ||--o{ receptionists : staffs
  departments ||--o{ appointments : hosts
  departments ||--o{ visits : tracks
  departments ||--o{ token_counters : sequences
  departments ||--o{ queue_tokens : queues
  patients ||--o{ appointments : books
  patients ||--o{ visits : attends
  patients ||--o{ queue_tokens : holds
  doctors ||--o{ appointments : assigned
  doctors ||--o{ visits : handles
  doctors ||--o{ queue_tokens : serves
  appointments ||--o| visits : converts_to
  visits ||--|| queue_tokens : issues
  queue_tokens ||--o{ queue_events : logs
  queue_tokens ||--o{ notifications : triggers
  users ||--o{ notifications : receives
  users ||--o{ audit_logs : performs
```

---

## Getting Started (Step-by-Step)

### Prerequisites
- **Node.js** 18+ (tested with v24)
- **MySQL 8** (MySQL Community Server + Workbench, or XAMPP)
- **Git**

### 1. Install Dependencies

Open a terminal inside `Klymb-Hackathon`:

```powershell
# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment Variables

Copy the example files and fill in your local values:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Edit `backend/.env`:
- `DB_HOST=127.0.0.1`
- `DB_PORT=3306`
- `DB_USER=root`
- `DB_PASSWORD=<your_mysql_password>`
- `DB_NAME=mediqueue_db`
- `JWT_SECRET=<random_string_at_least_32_characters>`
- `GOOGLE_PLACES_API_KEY=` *(optional — leave blank to use free OpenStreetMap Overpass API)*

### 3. Run Database Migration & Seed

Start MySQL first, then run:

```powershell
cd backend
npm run db:migrate
npm run db:seed
```

### 4. Start Backend & Frontend (2 Terminals)

```powershell
# Terminal 1 — Express API + Socket.IO (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — React + Vite UI (http://localhost:5173)
cd frontend
npm run dev
```

Visit `http://localhost:5173` (or `http://localhost:5173/design-system` for the Light/Dark/System UI library preview).

---

## Seeded Demo Accounts (Local Testing Only)

Change or remove these accounts before any real deployment.

| Role | Email | Password |
| :--- | :--- | :--- |
| Administrator | `admin@mediqueue.demo` | `Admin@1234` |
| Doctor (General Medicine) | `ananya.sharma@mediqueue.demo` | `Doctor@1234` |
| Doctor (Cardiology) | `rohan.mehta@mediqueue.demo` | `Doctor@1234` |
| Receptionist | `reception@mediqueue.demo` | `Reception@1234` |
| Patient | `patient@mediqueue.demo` | `Patient@1234` |

---

## Theme System (Light / Dark / System)

- Uses semantic CSS custom properties (`#F5F8FA` / `#FFFFFF` / `#0D9488` light; `#0B1220` / `#151F30` / `#2DD4BF` dark).
- Persists preference in `localStorage` under `mediqueue-theme`.
- Inline `<script>` in `frontend/index.html` prevents white flashing on page load.
- Listens live to `prefers-color-scheme: dark` when **System** mode is active.
- Recharts charts and Leaflet map tiles automatically adapt to the active theme.

---

## Security Highlights

- Passwords hashed with `bcryptjs` (cost factor 10).
- Stateless `Authorization: Bearer <JWT>` authentication (avoids cookie CSRF surface) with production startup check requiring a strong `JWT_SECRET`.
- Strict RBAC middleware (`authorize(...)`) on every protected API route and matching `ProtectedRoute` guards in React.
- Zod validation on request bodies, query strings, and URL parameters.
- Parameterized `mysql2` queries to prevent SQL injection.
- `helmet` security headers, explicit CORS allowlist, JSON body size cap (`1mb`), and rate limiting on `/api` + auth/emergency endpoints.
- Concurrency-safe token generation using `SELECT ... FOR UPDATE` row locking on `token_counters` inside a MySQL transaction.
- Authenticated Socket.IO handshakes with least-privilege rooms (`user:<id>`, `dept:<id>`, `role:admin`).
- Staff-only priority overrides require a written reason and are permanently logged in `queue_events` and `audit_logs`.
- Emergency location lookup processes coordinates strictly in memory — never stored in MySQL.

---

## 90-Second Project Demonstration Script

Use demo accounts only — never display real patient information.

1. **Register / Book (Patient Tab):** Log in as `patient@mediqueue.demo` → open **Book Appointment** → select General Medicine & a slot → show the generated unique token (e.g., `GEN-001`) and explainable wait-time range on **My Tokens**.
2. **Real-Time Check-In (Receptionist Tab):** Open a second browser tab, log in as `reception@mediqueue.demo` → check in `GEN-001` → show the Patient tab update instantly via Socket.IO without refreshing.
3. **Consultation & Recalculation (Doctor Tab):** Log in as `ananya.sharma@mediqueue.demo` → click **Call** / **Start Consultation** → show live wait estimates and notifications update.
4. **Staff Priority Override (Receptionist):** Open Priority Override on a waiting token, enter a required reason, and save — note that it requires authorized staff and is permanently audited.
5. **Emergency Help:** Open `/emergency`, showcase the mandatory **112 helpline banner**, search by GPS or manual city name, and show the distance-sorted Leaflet map + Google Maps Directions link.
6. **Admin Intelligence & Audit Trail:** Log in as `admin@mediqueue.demo` → tour `/admin` (KPIs + Recharts), `/admin/crowd` (heatmap + statistical rush forecast + staff suggestions + no-show rates), `/admin/departments`, `/admin/users`, and `/admin/audit-logs` (inspect the logged priority override).

---

## Deployment Checklist

1. **Database:** Provision a managed MySQL 8 instance (e.g., Railway, Aiven, PlanetScale-compatible MySQL, AWS RDS). Run `npm run db:migrate`.
2. **Backend (Render / Railway / VPS):**
   - Set `NODE_ENV=production`, `PORT`, `CLIENT_ORIGIN=https://your-frontend-domain`, `DB_*`, strong `JWT_SECRET` (≥ 32 chars), and optional `GOOGLE_PLACES_API_KEY`.
   - Start command: `npm start`.
3. **Frontend (Vercel / Netlify):**
   - Set `VITE_API_URL=https://your-backend-domain/api` and `VITE_SOCKET_URL=https://your-backend-domain`.
   - Build command: `npm run build`, output directory: `dist`.
4. **Verify:** Check `GET /api/health` returns `database.connected: true`, test login across roles, Socket.IO connection indicator, theme persistence, and `/emergency` lookup.

---

## API Documentation

See [docs/API.md](./docs/API.md) for the complete REST API and Socket.IO event reference.
