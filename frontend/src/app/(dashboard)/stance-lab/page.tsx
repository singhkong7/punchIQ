import type { Metadata } from 'next';
import { PageHeading } from '@/components/shared/page-heading';
import { StanceAnalyzer } from '@/features/stance-lab/stance-analyzer';

export const metadata: Metadata = { title: 'Stance Lab' };

export default function StanceLabPage() {
  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="REVIEW YOUR ROUND"
        title="Find your stance."
        description="Upload a full-body photo or a short clip to get a first look at your posture and movement."
      />
      <StanceAnalyzer />
    </div>
  );
}
