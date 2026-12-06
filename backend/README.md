# PunchIQ API

NestJS backend starter for the PunchIQ boxing-coach application.

## Requirements

- Node.js 20.11 or newer in the 20.x line, or Node.js 22 or newer
- npm

## Getting started

```powershell
cd backend
if (-not (Test-Path ..\.env)) { Copy-Item ..\.env.example ..\.env }
# Set FRONTEND_URL in the root .env file.
npm install
npm run start:dev
```

The API listens on port `3000` by default. Set `PORT` and `FRONTEND_URL` in the
root `.env` file. This is the same environment file used by the frontend.

## Endpoints

- `GET /api/v1/health` — basic liveness check
- `GET /docs` — Swagger API documentation

## Project layout

- `src/auth` — authentication module scaffold
- `src/academy` — training academy module scaffold
- `src/ai-coach` — AI coach module scaffold
- `src/progress` — athlete progress module scaffold
- `src/profile` — athlete profile module scaffold
- `src/health` — liveness endpoint

Feature modules currently contain only NestJS module, controller, and service
scaffolding. Authentication, database access, AI integrations, and feature
endpoints still need application-specific implementation.

## Useful commands

```powershell
npm run start:dev
npm run build
npm test
npm run test:e2e
```
