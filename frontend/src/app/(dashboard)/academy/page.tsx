import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeading } from '@/components/shared/page-heading';
import { Icon } from '@/components/ui/icon';

export const metadata: Metadata = { title: 'Academy' };

const courses = [
  { title: 'Footwork that flows', category: 'FUNDAMENTALS', duration: '12 min', level: 'Beginner', color: 'coral', progress: 64, number: '01' },
  { title: 'Own your jab', category: 'PUNCHING', duration: '18 min', level: 'All levels', color: 'lime', progress: 0, number: '02' },
  { title: 'Slip, roll, reset', category: 'DEFENSE', duration: '22 min', level: 'Intermediate', color: 'blue', progress: 0, number: '03' },
  { title: 'Find your range', category: 'RING IQ', duration: '15 min', level: 'All levels', color: 'purple', progress: 0, number: '04' },
];

export default function AcademyPage() {
  return (
    <div className="page-stack">
      <PageHeading eyebrow="THE PUNCHIQ ACADEMY" title="Build your craft." description="Good boxing is built one detail at a time. Find your next lesson." />
      <section className="academy-callout"><div><span className="eyebrow eyebrow-dark">A GOOD PLACE TO START</span><h2>The fundamentals series</h2><p>Four short lessons. A stronger foundation. Your pace.</p></div><Link href="/ai-coach" className="button button-dark">Get a recommendation <Icon name="arrowRight" size={16} /></Link></section>
      <div className="filter-row"><div className="filter-chips"><button className="filter-chip filter-chip-active">All lessons</button><button className="filter-chip">Fundamentals</button><button className="filter-chip">Punching</button><button className="filter-chip">Defense</button><button className="filter-chip">Ring IQ</button></div><span className="muted-label">4 LESSONS</span></div>
      <div className="academy-grid">
        {courses.map((course) => (
          <article className="academy-card" key={course.title}>
            <div className={`academy-art academy-art-${course.color}`}><span className="academy-number">{course.number}</span><div className="academy-shape" /><span className="academy-play"><Icon name="play" size={16} /></span></div>
            <div className="academy-card-content"><div className="course-meta"><span>{course.category}</span><span>{course.duration}</span></div><h2>{course.title}</h2><div className="academy-card-foot"><span className="level-label">{course.level}</span>{course.progress > 0 ? <span className="progress-label">{course.progress}% complete</span> : <span className="start-label">Start lesson <Icon name="arrowRight" size={14} /></span>}</div>{course.progress > 0 && <div className="progress-line"><span style={{ width: `${course.progress}%` }} /></div>}</div>
          </article>
        ))}
      </div>
      <div className="empty-note"><Icon name="sparkles" size={18} /><span>New lessons are on the way. Keep showing up.</span></div>
    </div>
  );
}
