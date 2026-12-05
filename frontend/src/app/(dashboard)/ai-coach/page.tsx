import type { Metadata } from 'next';
import { PageHeading } from '@/components/shared/page-heading';
import { CoachWorkspace } from '@/features/ai-coach/coach-workspace';

export const metadata: Metadata = { title: 'AI Coach' };

export default function AiCoachPage() {
  return <div className="page-stack"><PageHeading eyebrow="IN YOUR CORNER" title="Meet your AI coach." description="A place to think through your training, technique, and next round." /><CoachWorkspace /></div>;
}
