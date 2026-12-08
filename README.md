# ORION — AI-Driven Building Digital Twin

An AI-powered **Digital Twin** platform for intelligent building management, real-time telemetry monitoring, and predictive maintenance (Second-Year Engineering EDI Project).

ORION centralizes security, energy, emergency response, workforce attendance, smart parking, complaint triage, waste management, and equipment health diagnostics into a unified dark-mode command center.

---

## Key Features

- **Executive Dashboard (`DashboardView`)** — Building health overview, real-time Supabase energy & solar KPIs, and actionable AI insights.
- **Interactive 3D Digital Twin (`DigitalTwinView`)** — Multi-floor 3D building visualization built with **Three.js**, featuring status-coded floor slabs (Normal / Warning / Critical), auto-rotation controls, and per-floor telemetry inspection.
- **Electricity & Solar Monitoring (`EnergyView`)** — Live integration with **Supabase** (`energy_readings` table) displaying hourly, weekly, and Solar vs. Grid analytics (`recharts`) along with tariff cost estimation.
- **CCTV Monitoring (`CCTVView`)** — Multi-camera surveillance feeds with COCO-architecture object detection metrics (people, cars, motorcycles, trucks, bicycles) and filterable detection logs.
- **Fire & Emergency (`EmergencyView`)** — Emergency status indicators, active incident tracking, fire-safety equipment inspection schedules, and incident cost charts.
- **Predictive Maintenance (`MaintenanceView`)** — Equipment health scoring and failure risk diagnostics driven by vibration and thermal telemetry.
- **Smart Parking (`ParkingView`)** — Live 100-slot parking deck map (including dedicated EV charging slots) with status filtering and vehicle entry/exit logs.
- **Workers Attendance (`AttendanceView`)** — Biometric access monitoring, department/search filtering, and weekly attendance trend visualization.
- **Complaints Management (`ComplaintsView`)** — Resident/facility issue tracker with interactive AI complaint categorization and priority scoring.
- **Waste Management (`WasteView`)** — Waste composition breakdown, bin capacity tracking, and sample waste-sorting classification.
- **Analytics & Reports (`AnalyticsView`)** — Cross-module reporting with configurable timeframes and CSV/PDF export workflows.
- **ORION AI Copilot (`OrionBot`)** — Floating conversational assistant for querying electricity usage, floor energy leaders, worker attendance, pending complaints, equipment health, and parking availability.
- **Role-Based Portal (`LoginView`)** — Supports `Administrator`, `Facility Manager`, `Security`, and `Resident` access profiles.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite |
| **Styling** | Tailwind CSS, `clsx`, `tailwind-merge` |
| **3D Visualization** | Three.js (`three`) |
| **Charts & Icons** | Recharts, Lucide React |
| **Backend / Telemetry** | Supabase (`@supabase/supabase-js`) |
| **State & Tooling** | Immer, Oxlint |

---

## Project Structure

```text
orion/
├── public/                 # Static icons and favicon
├── src/
│   ├── assets/             # Image and SVG assets
│   ├── components/
│   │   ├── common/         # Badge, KPICard, Modal, OrionBot
│   │   └── layout/         # Header, Sidebar
│   ├── data/               # Mock telemetry datasets (mockData.ts)
│   ├── lib/                # Supabase client configuration (supabase.ts)
│   ├── types/              # TypeScript domain interfaces (index.ts)
│   ├── views/              # Feature views (Dashboard, DigitalTwin, Energy, etc.)
│   ├── App.tsx             # Root application & view router
│   └── main.tsx            # Entry point
├── index.html              # HTML shell
├── package.json            # Dependencies & scripts
├── tailwind.config.js      # Tailwind configuration
└── vite.config.ts          # Vite configuration
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- A **Supabase** project with an `energy_readings` table (required at startup by `src/lib/supabase.ts`)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the project root with your Supabase credentials:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

> **Note:** Both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are required; the app throws a configuration error on load if either variable is missing.

### 3. Run the Development Server

```bash
npm run dev
```

---

## Temporary Demo Login (Local Testing Only)

To test **Admin**, **Manager**, **Security**, and **Resident** without using your personal Supabase account password:

1. **Apply Database Schema & Demo Seeds** in your Supabase SQL Editor:
   - `supabase/migrations/001_rbac_multi_tower.sql`
   - `supabase/seed.sql`
2. **Create the 4 Demo Auth Users** in **Supabase Dashboard → Authentication → Users** using the demo emails configured in `.env.local` (e.g. `demo.admin@orion.local`, `demo.manager@orion.local`, `demo.security@orion.local`, `demo.resident@orion.local`).
3. **Assign Roles & Tower/Wing Scopes** by running `supabase/seed_demo_users.sql` in the Supabase SQL Editor.
4. **Configure `.env.local`** (see `.env.example` for variable names; `.env.local` is ignored by Git):
   - Set `VITE_ENABLE_DEMO_LOGIN=true`
   - Set `VITE_DEMO_<ROLE>_EMAIL` and `VITE_DEMO_<ROLE>_PASSWORD` for each role.
5. **Sign In:** Open `/login/admin`, `/login/manager`, `/login/security`, or `/login/resident` and click **Sign in as Demo &lt;Role&gt;** under the **"Demo login — local testing only"** banner.

> **Production Safety:** `isDemoLoginEnabled()` in `src/lib/demoAuth.ts` checks `import.meta.env.DEV && !import.meta.env.PROD`, so demo login fails closed and is completely disabled in production builds.

### Removing Temporary Demo Accounts
1. Set `VITE_ENABLE_DEMO_LOGIN=false` (or remove the `VITE_DEMO_*` lines from `.env.local`).
2. Run the cleanup query at the bottom of `supabase/seed_demo_users.sql` in Supabase to delete the demo users from `auth.users`.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server with HMR |
| `npm run build` | Type-check with `tsc -b` and build for production |
| `npm run lint` | Run `oxlint` across the codebase |
| `npm run preview` | Preview the production build locally |
