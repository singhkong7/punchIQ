import { apiRequest } from './api';
import type { CoachResponse } from '@/types/coach';

export const analysisService = {
  askCoach(prompt: string): Promise<CoachResponse> {
    return apiRequest<CoachResponse>('/ai-coach/ask', {
      method: 'POST',
      body: JSON.stringify({ prompt }),
    });
  },
};
