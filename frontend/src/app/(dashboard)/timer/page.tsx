import type { Metadata } from 'next';
import { PageHeading } from '@/components/shared/page-heading';
import { RoundTimer } from '@/features/round-timer/round-timer';

export const metadata: Metadata = { title: 'Round Timer' };

export default function RoundTimerPage() {
  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="SET YOUR PACE"
        title="Round timer."
        description="Build your session, then let the bell keep every round and rest on track."
      />
      <RoundTimer />
    </div>
  );
}
