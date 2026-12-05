import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeading } from '@/components/shared/page-heading';
import { Icon, type IconName } from '@/components/ui/icon';

export const metadata: Metadata = { title: 'Dashboard' };

const stats: { label: string; value: string; detail: string; icon: IconName; tone: 'lime' | 'blue' | 'orange' }[] = [
  { label: 'Training sessions', value: '12', detail: '+3 this week', icon: 'activity', tone: 'lime' },
  { label: 'Training time', value: '8.5h', detail: 'This month', icon: 'clock', tone: 'blue' },
  { label: 'Current streak', value: '6 days', detail: 'Your best: 12 days', icon: 'flame', tone: 'orange' },
];

export default function DashboardPage() {
  return (
    <div className="page-stack">
      <PageHeading eyebrow="YOUR TRAINING TODAY" title="Ready to get to work?" description="Every round is a chance to get sharper. Here’s your training at a glance." />

      <section className="hero-card">
        <div className="hero-copy">
          <span className="eyebrow eyebrow-dark">TODAY’S FOCUS</span>
          <h2>Make every jab count.</h2>
          <p>Build a fast, reliable jab with a focused 25-minute session.</p>
          <Link className="button button-dark" href="/academy">View training plan <Icon name="arrowRight" size={16} /></Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-glove">P</div>
          <span className="hero-round">ROUND<br /><strong>01</strong></span>
        </div>
        <div className="hero-tag"><span className="status-dot" /> 25 MIN · TECHNIQUE</div>
      </section>

      <section className="stats-grid" aria-label="Training statistics">
        {stats.map((stat) => (
          <article className="stat-card" key={stat.label}>
            <span className={`stat-icon icon-${stat.tone}`}><Icon name={stat.icon} size={19} /></span>
            <div className="stat-body"><span className="muted-label">{stat.label}</span><strong>{stat.value}</strong><span className="stat-detail">{stat.detail}</span></div>
            <Icon className="stat-arrow" name="arrowUpRight" size={17} />
          </article>
        ))}
      </section>

      <div className="dashboard-columns">
        <section className="panel training-panel">
          <div className="section-heading"><div><span className="eyebrow">KEEP THE MOMENTUM</span><h2>This week</h2></div><Link className="text-link" href="/progress">See progress <Icon name="arrowRight" size={14} /></Link></div>
          <div className="week-chart" aria-label="Training sessions this week: Monday 2, Tuesday 3, Wednesday 1, Thursday 4, Friday 2, Saturday 0, Sunday 0">
            {[['M', 42, true], ['T', 62, true], ['W', 30, true], ['T', 78, true], ['F', 47, true], ['S', 12, false], ['S', 12, false]].map(([day, height, active], index) => (
              <div className={`chart-day${active ? ' chart-day-done' : ''}`} key={`${day}-${index}`}><div className="chart-track"><span style={{ height: `${height}%` }} /></div><span className="chart-label">{day}</span></div>
            ))}
          </div>
          <div className="chart-foot"><span><span className="legend-dot" /> Session minutes</span><strong>4 <small>/ 5 sessions goal</small></strong></div>
        </section>

        <section className="panel next-panel">
          <div className="section-heading"><div><span className="eyebrow">UP NEXT</span><h2>Keep learning</h2></div><Link className="icon-link" href="/academy" aria-label="Browse academy"><Icon name="arrowUpRight" size={18} /></Link></div>
          <div className="course-preview">
            <div className="course-art course-art-coral"><span>01</span><div className="course-lines" /></div>
            <div className="course-copy"><span className="course-kind">FUNDAMENTALS · 12 MIN</span><h3>Footwork that flows</h3><div className="progress-line"><span style={{ width: '64%' }} /></div><span className="course-progress">64% complete</span></div>
          </div>
          <Link href="/academy" className="button button-outline button-wide">Continue learning <Icon name="arrowRight" size={16} /></Link>
        </section>
      </div>

      <section className="coach-banner">
        <div className="coach-avatar"><Icon name="sparkles" size={22} /></div>
        <div className="coach-banner-copy"><span className="eyebrow">YOUR CORNER, ANYTIME</span><h3>Got a question about your training?</h3><p>Talk it through with your AI coach and find your next move.</p></div>
        <Link href="/ai-coach" className="button button-dark">Ask your coach <Icon name="arrowRight" size={16} /></Link>
      </section>
    </div>
  );
}
