# PunchIQ

PunchIQ is a boxing training application with a Next.js web frontend and a
NestJS API.

## Projects

- [Frontend](./frontend/README.md) — Next.js app on `http://localhost:3001`
- [Backend](./backend/README.md) — NestJS API on `http://localhost:3000`

Each project manages its own dependencies. Start each in a separate terminal:

```powershell
cd backend
npm install
npm run start:dev
```

```powershell
cd frontend
npm install
npm run dev
```

The frontend API base URL can be set in `frontend/.env.local`; see
`frontend/.env.example`.
