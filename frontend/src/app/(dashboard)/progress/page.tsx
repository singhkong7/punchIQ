import type { Metadata } from 'next';
import { PageHeading } from '@/components/shared/page-heading';
import { Icon } from '@/components/ui/icon';

export const metadata: Metadata = { title: 'Progress' };

const sessions = [
  { day: 'MON', date: '02', title: 'Jab mechanics', details: 'Technique · 24 min', score: '8.4', color: 'lime' },
  { day: 'SAT', date: '29', title: 'Footwork & angles', details: 'Movement · 32 min', score: '8.1', color: 'coral' },
  { day: 'THU', date: '27', title: 'Heavy bag rounds', details: 'Conditioning · 35 min', score: '7.8', color: 'blue' },
];

export default function ProgressPage() {
  return (
    <div className="page-stack">
      <PageHeading eyebrow="THE WORK ADDS UP" title="Your progress." description="Small improvements. Consistent rounds. Take a look at how far you’ve come." />
      <section className="progress-summary">
        <div><span className="eyebrow">TRAINING TIME</span><strong>8.5 <small>hrs</small></strong><span className="summary-change"><Icon name="arrowUpRight" size={14} /> 18% vs. last month</span></div>
        <div className="summary-divider" />
        <div><span className="eyebrow">SESSIONS</span><strong>12</strong><span className="summary-caption">You’re building a rhythm</span></div>
        <div className="summary-divider" />
        <div><span className="eyebrow">CONSISTENCY</span><strong>6 <small>days</small></strong><span className="summary-caption">Your current streak</span></div>
      </section>
      <section className="panel progress-chart-panel">
        <div className="section-heading"><div><span className="eyebrow">SHOWING UP</span><h2>Weekly training</h2></div><span className="select-pill">This week <Icon name="chevronDown" size={14} /></span></div>
        <div className="bar-chart">
          {[['M', 64], ['T', 83], ['W', 48], ['T', 96], ['F', 70], ['S', 24], ['S', 12]].map(([day, height], index) => <div className="bar-chart-day" key={`${day}-${index}`}><span className="bar-value">{index < 5 ? `${Math.round(Number(height) / 4)}m` : ''}</span><div className="bar-chart-track"><span style={{ height: `${height}%` }} /></div><span className="chart-label">{day}</span></div>)}
        </div>
        <div className="chart-foot"><span><span className="legend-dot" /> Training minutes</span><strong>178 <small>min total</small></strong></div>
      </section>
      <section className="panel sessions-panel"><div className="section-heading"><div><span className="eyebrow">RECENT WORK</span><h2>Session history</h2></div><span className="muted-label">LAST 3 SESSIONS</span></div>
        <div className="session-list">{sessions.map((session) => <article className="session-row" key={session.title}><div className="session-date"><span>{session.day}</span><strong>{session.date}</strong></div><div className={`session-mark session-mark-${session.color}`}><Icon name="activity" size={18} /></div><div className="session-info"><h3>{session.title}</h3><span>{session.details}</span></div><div className="session-score"><span>SESSION SCORE</span><strong>{session.score}<small>/10</small></strong></div><Icon className="session-chevron" name="chevronRight" size={17} /></article>)}</div>
      </section>
    </div>
  );
}
