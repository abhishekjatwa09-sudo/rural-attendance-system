# Automated Attendance System for Rural Schools (SIH25012)

An **offline-first**, full-stack school attendance platform built for rural schools with unreliable internet connectivity. Teachers can mark attendance via **QR Code scanning** or **Manual roll call** completely offline using **IndexedDB** and **Service Workers (PWA)**, and records automatically synchronize with the **Spring Boot + MySQL** backend when connectivity returns.

---

## Key Features
- **Offline-First Attendance (IndexedDB + PWA):** Cache class rosters locally, create sessions and mark attendance offline, survive page refreshes/browser restarts, track `PENDING` / `SYNCING` / `SYNCED` / `FAILED` states, and auto-sync on reconnection with idempotent server deduplication.
- **QR Code Attendance:** Auto-generated unique QR ID cards per student (`SIH25012:STU:<studentUid>`), printable individual & bulk ID cards, camera QR scanner (`html5-qrcode`), cross-class validation, and duplicate-entry prevention.
- **Role-Based Access Control:** Separate **Admin** (Principal) and **Teacher** dashboards with Spring Security + JWT + BCrypt password hashing.
- **Reports & Exports:** Daily, Monthly, Class-wise, and Student-wise attendance reports with search/filters, printable layouts, and one-click CSV export.

---

## Project Structure

```text
rural-attendance-system/
├── backend/            # Java 17 + Spring Boot 4 REST API + Dockerfile
├── frontend/           # React + Vite + Tailwind CSS + PWA + IndexedDB
├── database/
│   ├── schema.sql      # MySQL 8.0 normalized relational schema
│   └── sample-data.sql # Demo users, teachers, classes, 24 students & sessions
├── documentation/
│   └── PROJECT_DOCUMENTATION.md
├── render.yaml         # Render Blueprint (Docker backend + Static frontend)
└── README.md
```

---

## Demo Login Credentials (Local Development / Demonstration Only)

| Role | Username | Password | Scope |
|---|---|---|---|
| **Admin** | `admin` | `Admin@123` | Full school management & reports |
| **Teacher** | `ramesh.sharma` | `Teacher@123` | Class 5-A & Class 8-A |
| **Teacher** | `sunita.devi` | `Teacher@123` | Class 6-A |
| **Teacher** | `mahesh.patel` | `Teacher@123` | Class 7-A |

> **Security Note:** Never use demo credentials in production. Change passwords immediately or seed production users securely without sample data.

---

## Local Setup & Run Instructions

### 1. Database Setup (MySQL 8.0+)
Run the schema and sample data scripts in MySQL:
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/sample-data.sql
```

### 2. Backend Setup (Spring Boot)
Configure database credentials via environment variables (or copy `backend/.env.example`):
```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/rural_attendance?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
$env:JWT_SECRET="YourSuperStrongSecretKeyAtLeast32CharactersLong!"
```
Run the backend (using Maven or your IDE):
```bash
cd backend
mvn spring-boot:run
```
Backend API runs at `http://localhost:8080`. Health check: `GET http://localhost:8080/api/health`.

### 3. Frontend Setup (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173` (Vite proxies `/api` to `http://localhost:8080`).

---

## Deployment Guide: Render (Backend) + Hosted MySQL + Render/Vercel (Frontend)

### Step 1: Provision a Hosted MySQL 8 Database
Render does not host managed MySQL natively, so create a free/managed MySQL 8 database on **Aiven**, **Railway**, **TiDB Cloud**, or **Clever Cloud**, then execute:
1. `database/schema.sql`
2. `database/sample-data.sql` (for demo/evaluation)

Note your JDBC connection URL, e.g.:
```text
jdbc:mysql://<HOST>:<PORT>/<DB_NAME>?sslMode=REQUIRED&serverTimezone=UTC
```

### Step 2: Deploy Backend on Render (Docker Web Service)
Because Render does not provide a native Java/Maven runtime, `backend/Dockerfile` is pre-configured for Render:

1. Push this repository (`rural-attendance-system`) to **GitHub**.
2. Go to [Render Dashboard](https://dashboard.render.com) → **New +** → **Web Service** (or **Blueprint** using `render.yaml`).
3. Connect your GitHub repository and configure:
   - **Root Directory:** `backend`
   - **Runtime:** `Docker`
   - **Health Check Path:** `/api/health`
4. Add **Environment Variables** in Render:
   - `SPRING_PROFILES_ACTIVE` = `prod`
   - `JPA_DDL_AUTO` = `validate`
   - `APP_SEED_ENABLED` = `false`
   - `DB_URL` = `jdbc:mysql://<HOST>:<PORT>/<DB_NAME>?sslMode=REQUIRED&serverTimezone=UTC`
   - `DB_USERNAME` = `<your-db-user>`
   - `DB_PASSWORD` = `<your-db-password>`
   - `JWT_SECRET` = `<random-64-char-secret>`
   - `CORS_ALLOWED_ORIGINS` = `https://your-frontend-url.onrender.com,https://your-app.vercel.app`
5. Click **Deploy Web Service**. Wait until `GET https://<your-backend>.onrender.com/api/health` returns `{"status":"UP",...}`.

### Step 3: Deploy Frontend on Render Static Site OR Vercel

#### Option A: Render Static Site (included in `render.yaml`)
- **Root Directory:** `frontend`
- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`
- **Environment Variable:** `VITE_API_BASE_URL=https://<your-backend>.onrender.com/api`
- **Rewrite Rule:** `/*` → `/index.html` (Rewrite)

#### Option B: Vercel (`frontend/vercel.json` included)
1. Import the GitHub repo in Vercel with **Root Directory** = `frontend`.
2. Add Environment Variable: `VITE_API_BASE_URL=https://<your-backend>.onrender.com/api`.
3. Deploy! (`frontend/vercel.json` handles SPA rewrites and `sw.js` cache headers automatically.)

> **Remember:** Update `CORS_ALLOWED_ORIGINS` on your Render backend with the exact deployed frontend `https://...` URL after deploying the frontend!

---

## Testing
- **Backend Unit & Security Tests:**
  ```bash
  cd backend
  mvn test
  ```
- **Frontend Production Build Check:**
  ```bash
  cd frontend
  npm run build
  ```

See [`documentation/PROJECT_DOCUMENTATION.md`](documentation/PROJECT_DOCUMENTATION.md) for full architecture diagrams, ER/DFD/Class diagrams, API reference, and offline limitations.
