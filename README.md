# PunchIQ

PunchIQ is a boxing training application with a Next.js web frontend and a
NestJS API.

## Projects

- [Frontend](./frontend/README.md) — Next.js app on `http://localhost:3001`
- [Backend](./backend/README.md) — NestJS API on `http://localhost:3000`

Each project manages its own dependencies. Start each in a separate terminal:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Set the URL values in .env before starting the apps.
cd backend
npm install
npm run start:dev
```

```powershell
cd frontend
npm install
npm run dev
```

Both applications load URL configuration from the root `.env`. The same
configuration is used by the frontend and backend; see `.env.example` for the
required variable names.
After creating or changing `.env`, restart the frontend dev server so Next.js
can include the public configuration in its browser bundle.

`NEXT_PUBLIC_*` values are included in browser code and are visible to users.
Use them only for public service URLs, never for credentials or private keys.
