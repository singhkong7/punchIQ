# PunchIQ Web

Next.js frontend starter for the PunchIQ boxing-coach application.

## Requirements

- Node.js 20.11 or newer
- npm

## Getting started

```powershell
cd frontend
if (-not (Test-Path ..\.env)) { Copy-Item ..\.env.example ..\.env }
# Set the URL values in the root .env file.
npm install
npm run dev
```

Open `http://localhost:3001`. The frontend runs on port 3001 so it can be used
alongside the NestJS API on port 3000.

Set `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_MEDIAPIPE_WASM_URL`, and
`NEXT_PUBLIC_MEDIAPIPE_MODEL_URL` in the root `.env` file. API service helpers
are in `src/services`. Auth and coach forms are wired to their service
helpers, but those API endpoints still need to be implemented in the backend.
`NEXT_PUBLIC_*` values are public browser configuration and cannot be hidden
from users; do not put credentials in them. The stance analyzer reads the
MediaPipe URLs from a no-cache runtime config route, which reloads the root
`.env` during development.
Pose landmark interpretation and boxing readout generation are reusable exports
in `src/utils/pose-analysis.ts`; the stance analyzer component handles media
selection and MediaPipe sampling, then delegates pose analysis to that module.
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
