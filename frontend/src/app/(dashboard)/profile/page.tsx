import type { Metadata } from 'next';
import { PageHeading } from '@/components/shared/page-heading';
import { Icon } from '@/components/ui/icon';

export const metadata: Metadata = { title: 'Profile' };

const details = [['Experience', 'Beginner'], ['Stance', 'Orthodox'], ['Training goal', 'Build fundamentals'], ['Member since', 'December 2026']];

export default function ProfilePage() {
  return <div className="page-stack"><PageHeading eyebrow="YOUR CORNER" title="Your profile." description="A little about you helps make every session more personal." /><section className="profile-card"><div className="profile-top"><div className="profile-avatar">JD</div><div className="profile-identity"><h2>Jordan Davis</h2><span>Boxer in progress <span className="profile-dot">·</span> Member since 2026</span></div><button className="button button-outline button-small" type="button"><Icon name="edit" size={15} /> Edit profile</button></div><div className="profile-details">{details.map(([label, value]) => <div className="profile-detail" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></section><section className="profile-tip"><div className="tip-icon"><Icon name="sparkles" size={20} /></div><div><span className="eyebrow">A NOTE FROM YOUR CORNER</span><h3>Progress isn’t always a personal best.</h3><p>Some days, showing up is the win. Keep stacking those days.</p></div></section></div>;
}
