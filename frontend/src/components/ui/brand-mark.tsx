import Link from 'next/link';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link aria-label="PunchIQ home" className={`brand-mark${compact ? ' brand-mark-compact' : ''}`} href="/dashboard">
      <span className="brand-symbol">P<span /></span>
      {!compact && <span className="brand-word">punch<span>IQ</span></span>}
    </Link>
  );
}
