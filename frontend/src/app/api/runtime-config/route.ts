import { loadEnvConfig } from '@next/env';
import { NextResponse } from 'next/server';
import { resolve } from 'node:path';
import { FRONTEND_ENV_KEYS } from '@/constants';

export const dynamic = 'force-dynamic';

export function GET() {
  if (process.env.NODE_ENV === 'development') {
    loadEnvConfig(resolve(process.cwd(), '..'), true, undefined, true);
  }

  const mediaPipeWasmUrl = process.env[FRONTEND_ENV_KEYS.mediaPipeWasmUrl]?.trim();
  const mediaPipeModelUrl = process.env[FRONTEND_ENV_KEYS.mediaPipeModelUrl]?.trim();
  if (!mediaPipeWasmUrl || !mediaPipeModelUrl) {
    return NextResponse.json(
      { message: 'Set NEXT_PUBLIC_MEDIAPIPE_WASM_URL and NEXT_PUBLIC_MEDIAPIPE_MODEL_URL in the root .env file.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  return NextResponse.json(
    { mediaPipeWasmUrl, mediaPipeModelUrl },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
