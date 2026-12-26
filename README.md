# SafeRoute 44

SafeRoute 44 brings NH-44 Jammu–Srinagar corridor status, route alerts, weather advisories, and official helplines into one place. Users can explore route segments on a map, view live corridor reports, and create an account to access protected features.

Route reports are generated with Google Vertex AI and Search grounding, then stored in PostgreSQL. The backend reuses recent reports and enforces a 20-minute corridor-wide AI refresh cooldown.

## Features

- Live NH-44 status, advisories, weather summary, and alerts
- Route explorer with waypoint selection and an interactive map
- Report timestamps based on when the backend saved the report
- Account registration, sign-in, protected profile and dashboard, and session refresh
- PostgreSQL-backed report snapshots and alert history
- AI refresh cooldown and database locking to avoid duplicate calls

## Project structure

```text
backend/    Express API, PostgreSQL access, authentication, and AI reports
frontend/   Next.js web application
```

## Requirements

- Node.js 22 or later
- npm
- PostgreSQL
- A Google Cloud project with Vertex AI enabled and credentials available to the backend

## Configuration

Create `backend/.env`:

```env
DATABASE_STRING=postgresql://USER:PASSWORD@HOST:5432/DATABASE
JWT_ACCESS_TOKEN_SECRET=replace-with-a-long-random-secret
JWT_REFRESH_TOKEN_SECRET=replace-with-a-different-long-random-secret
GOOGLE_CLOUD_PROJECT=your-google-cloud-project-id
GOOGLE_APPLICATION_CREDENTIALS=/absolute/path/to/google-cloud-credentials.json
CLIENT_URL=http://localhost:3000
```

The Google credentials file must be kept private and must not be committed. Configure Google Application Default Credentials in your environment if you do not use a credentials file.

Create `frontend/.env.local`:

```env
API_URL=http://localhost:2122
```

`API_URL` is used by the Next.js rewrite and session proxy to reach the backend. The backend listens on port `2122`; the frontend development server defaults to port `3000`.

## Getting started

1. Create a PostgreSQL database and configure both environment files above.
2. Install backend dependencies and initialize the database:

   ```bash
   cd backend
   npm install
   npm run db:migrate
   ```

   The migration creates the account and route-report tables and seeds the NH-44 corridor and waypoints.

3. In a second terminal, install and start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. In a third terminal, start the backend:

   ```bash
   cd backend
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Pages

- `/` — corridor overview and sector breakdown
- `/navigate` — route selection, route alerts, and map
- `/register` and `/login` — account registration and sign-in
- `/dashboard` — protected corridor report and helplines
- `/profile` — protected account information

## API

The frontend proxies `/api/*` requests to the backend using `API_URL`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/auth/signup` | Register an account |
| `POST` | `/auth/signin` | Sign in and set session cookies |
| `GET` | `/auth/me` | Get the current signed-in user |
| `POST` | `/auth/refresh` | Rotate session and refresh cookies |
| `POST` | `/auth/logout` | Sign out and clear session cookies |
| `GET` | `/routes/route-status?from=jammu&to=srinagar` | Get the report for a route |

Route status requires an authenticated session. Add `&refresh=true` to request a fresh report when the cooldown permits; otherwise, the backend serves a recent database snapshot. Requests arriving while a report is being generated may receive HTTP `429` with a `Retry-After` header.

## Scripts

Run these from the corresponding project folder.

**Backend**

| Command | Description |
| --- | --- |
| `npm run dev` | Run the API with TypeScript watch mode |
| `npm run build` | Compile TypeScript into `dist/` |
| `npm start` | Run the compiled API |
| `npm run db:migrate` | Create tables and seed route data |
| `npm run db:reset` | Drop application tables (**destructive**) |

**Frontend**

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production application |
| `npm start` | Start the production application |
| `npm run lint` | Run ESLint |
