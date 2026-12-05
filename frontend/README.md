# PunchIQ Web

Next.js frontend starter for the PunchIQ boxing-coach application.

## Requirements

- Node.js 20.11 or newer
- npm

## Getting started

```powershell
cd frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3001`. The frontend runs on port 3001 so it can be used
alongside the NestJS API on port 3000.

Set `NEXT_PUBLIC_API_URL` in `.env.local` to the API base URL. API service
helpers are in `src/services`. Auth and coach forms are wired to their service
helpers, but those API endpoints still need to be implemented in the backend.
Dashboard metrics, athlete details, and academy lessons are illustrative
starter content until they are connected to persistent API data.

## Routes

- `/login` and `/register` — authentication screens
- `/dashboard` — training overview
- `/academy` — training library
- `/ai-coach` — coaching workspace
- `/progress` — athlete progress
- `/profile` — athlete profile

## Useful commands

```powershell
npm run dev
npm run build
npm run lint
npm run typecheck
```
