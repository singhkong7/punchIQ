import { resolve } from 'node:path';

export const BACKEND_CONFIG = {
  envFilePath: resolve(__dirname, '..', '..', '.env'),
  frontendUrlEnv: 'FRONTEND_URL',
  portEnv: 'PORT',
  defaultPort: 3000,
  apiPrefix: 'api/v1',
  swaggerPath: 'docs',
  swaggerTitle: 'PunchIQ API',
  swaggerDescription: 'API for the PunchIQ boxing-coach application',
  swaggerVersion: '0.1.0',
} as const;

export const BACKEND_MESSAGES = {
  invalidPort: 'PORT must be an integer between 1 and 65535',
  missingFrontendUrl: 'FRONTEND_URL must be set to the frontend origin in the shared .env file.',
} as const;
