'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BrandMark } from '@/components/ui/brand-mark';
import { Icon, type IconName } from '@/components/ui/icon';

const navItems: { href: string; label: string; icon: IconName }[] = [
  { href: '/dashboard', label: 'Overview', icon: 'grid' },
  { href: '/academy', label: 'Academy', icon: 'book' },
  { href: '/ai-coach', label: 'AI Coach', icon: 'sparkles' },
  { href: '/stance-lab', label: 'Stance Lab', icon: 'activity' },
  { href: '/progress', label: 'Progress', icon: 'chart' },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="app-shell">
      {menuOpen && <button aria-label="Close navigation" className="mobile-backdrop" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar${menuOpen ? ' sidebar-open' : ''}`}>
        <div className="sidebar-brand"><BrandMark /></div>
        <span className="sidebar-label">YOUR TRAINING</span>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return <Link aria-current={active ? 'page' : undefined} className={`nav-link${active ? ' nav-link-active' : ''}`} href={item.href} key={item.href} onClick={() => setMenuOpen(false)}><Icon name={item.icon} size={18} /><span>{item.label}</span>{item.label === 'AI Coach' && <span className="nav-new">NEW</span>}</Link>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-quote"><span className="quote-mark">“</span><p>Champions keep playing until they get it right.</p><span className="quote-author">— Billie Jean King</span></div>
          <Link className={`profile-link${pathname === '/profile' ? ' profile-link-active' : ''}`} href="/profile" onClick={() => setMenuOpen(false)}><span className="mini-avatar">JD</span><span className="profile-link-copy"><strong>Jordan Davis</strong><small>Boxer in progress</small></span><Icon name="chevronRight" size={16} /></Link>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar"><button aria-label={menuOpen ? 'Close menu' : 'Open menu'} className="mobile-menu-button" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <Icon name="x" /> : <Icon name="grid" />}</button><div className="breadcrumb"><span>My training</span><Icon name="chevronRight" size={14} /><strong>{navItems.find((item) => item.href === pathname)?.label ?? 'Profile'}</strong></div><div className="topbar-right"><span className="topbar-date">PUNCHIQ MEMBER</span><span className="topbar-divider" /><Link aria-label="Your profile" className="topbar-avatar" href="/profile">JD</Link></div></header>
        <main className="main-content">{children}</main>
        <footer className="app-footer"><span>© 2026 PunchIQ</span><span>Keep your guard up. Keep showing up.</span></footer>
      </div>
    </div>
  );
}
