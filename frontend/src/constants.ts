import type { IconName } from '@/components/ui/icon';

export const FRONTEND_CONFIG = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, '') ?? '',
} as const;

export const FRONTEND_ENV_KEYS = {
  mediaPipeWasmUrl: 'NEXT_PUBLIC_MEDIAPIPE_WASM_URL',
  mediaPipeModelUrl: 'NEXT_PUBLIC_MEDIAPIPE_MODEL_URL',
} as const;

export const STANCE_ANALYZER_CONFIG = {
  maxFileSizeBytes: 100 * 1024 * 1024,
  maxVideoDurationSeconds: 120,
  sampleIntervalMs: 60,
  minLandmarkVisibility: 0.5,
} as const;

export type BoxingSide = 'left' | 'right';

export const ARM_LANDMARK_INDICES: Record<
  BoxingSide,
  { shoulder: number; elbow: number; wrist: number }
> = {
  left: { shoulder: 11, elbow: 13, wrist: 15 },
  right: { shoulder: 12, elbow: 14, wrist: 16 },
};

export const API_MESSAGES = {
  missingApiUrl: 'NEXT_PUBLIC_API_URL is not configured in the shared .env file.',
  connectionFailed: 'Unable to reach the PunchIQ API. Check that the backend is running.',
  invalidResponse: 'The API returned an invalid response.',
  emptyResponse: 'The API returned an empty response.',
} as const;

export const DASHBOARD_NAV_ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: '/dashboard', label: 'Overview', icon: 'grid' },
  { href: '/academy', label: 'Academy', icon: 'book' },
  { href: '/ai-coach', label: 'AI Coach', icon: 'sparkles' },
  { href: '/stance-lab', label: 'Stance Lab', icon: 'activity' },
  { href: '/timer', label: 'Round Timer', icon: 'timer' },
  { href: '/progress', label: 'Progress', icon: 'chart' },
];

export const DASHBOARD_STATS: {
  label: string;
  value: string;
  detail: string;
  icon: IconName;
  tone: 'lime' | 'blue' | 'orange';
}[] = [
  { label: 'Training sessions', value: '12', detail: '+3 this week', icon: 'activity', tone: 'lime' },
  { label: 'Training time', value: '8.5h', detail: 'This month', icon: 'clock', tone: 'blue' },
  { label: 'Current streak', value: '6 days', detail: 'Your best: 12 days', icon: 'flame', tone: 'orange' },
];

export const ACADEMY_COURSES = [
  { title: 'Footwork that flows', category: 'FUNDAMENTALS', duration: '12 min', level: 'Beginner', color: 'coral', progress: 64, number: '01' },
  { title: 'Own your jab', category: 'PUNCHING', duration: '18 min', level: 'All levels', color: 'lime', progress: 0, number: '02' },
  { title: 'Slip, roll, reset', category: 'DEFENSE', duration: '22 min', level: 'Intermediate', color: 'blue', progress: 0, number: '03' },
  { title: 'Find your range', category: 'RING IQ', duration: '15 min', level: 'All levels', color: 'purple', progress: 0, number: '04' },
];

export const COACH_SUGGESTIONS = [
  'How do I improve my jab?',
  'Help me build a weekly routine',
  'What should I focus on as a beginner?',
];

export const RECENT_SESSIONS = [
  { day: 'MON', date: '02', title: 'Jab mechanics', details: 'Technique · 24 min', score: '8.4', color: 'lime' },
  { day: 'SAT', date: '29', title: 'Footwork & angles', details: 'Movement · 32 min', score: '8.1', color: 'coral' },
  { day: 'THU', date: '27', title: 'Heavy bag rounds', details: 'Conditioning · 35 min', score: '7.8', color: 'blue' },
];

export const PROFILE_DETAILS = [
  ['Experience', 'Beginner'],
  ['Stance', 'Orthodox'],
  ['Training goal', 'Build fundamentals'],
  ['Member since', 'December 2026'],
];
