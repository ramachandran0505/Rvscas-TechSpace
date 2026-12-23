import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import { useFetch, fmtDate } from '../api';
import { COLLEGE, DEPT, LOCATION } from './Common';
import { Icons, LogoMark } from './Icons';
import { CommandPalette } from './CommandPalette';
import { BetaNavButton } from './BetaAnnouncement';

import { start, finish } from '../schedule';

const NAV_ITEMS = [
  { to: '/', label: 'Home', Icon: Icons.Home, nav: true, group: 'Explore', footerLabel: 'Home' },
  { to: '/projects', label: 'Projects', Icon: Icons.Folder, nav: true, group: 'Explore', footerLabel: 'Student Projects' },
  { to: '/events', label: 'Events', Icon: Icons.Calendar, nav: true, group: 'Explore', footerLabel: 'Events & Hackathons' },
  { to: '/achievements', label: 'Achievements', Icon: Icons.Trophy, nav: true, group: 'Explore', footerLabel: 'Achievements' },
  { to: '/submit-idea', label: 'Submit Idea', Icon: Icons.Lightbulb, nav: true, cta: true, group: 'Explore', footerLabel: 'Submit / Track Idea' },
  { to: '/apps', label: 'Play Store Apps', Icon: Icons.Smartphone, group: 'Explore', footerLabel: 'Google Play Apps' },
  { to: '/learning', label: 'Learning Hub', Icon: Icons.GraduationCap, group: 'Explore', footerLabel:'Learning Hub' },
  { to: '/journey', label: 'Department Journey', Icon: Icons.Calendar, group: 'Community', footerLabel:'Department Journey' },
  { to: '/students', label: 'Student developers', Icon: Icons.Users, group: 'Community', footerLabel: 'Student developers' },
  { to: '/faculty', label: 'Faculty Mentors', Icon: Icons.Users, group: 'Community', footerLabel: 'Faculty Mentors' },
  { to: '/alumni', label: 'Alumni Corner', Icon: Icons.GraduationCap, group: 'Community', footerLabel: 'Alumni Stories' },
  { to: '/feedback', label: 'Student Feedback', Icon: Icons.MessageSquare, group: 'Community', footerLabel: 'Student Feedback' },
  { to: '/contact', label: 'Contact & Campus', Icon: Icons.MapPin, group: 'Community', footerLabel: 'Contact & Location' },
  { to: '/admin', label: 'Admin Portal', Icon: Icons.Shield, group: 'Staff', footerLabel: 'Admin Portal', hideInDrawer: true },
  { to: '/privacy', label: 'Privacy & Terms', Icon: Icons.Lock, group: 'Staff', footerLabel: 'Privacy & Terms (Cookie-free)', hideInDrawer: true },
];

function Announcement({ data }) {
  const [paused, setPaused] = useState(false);

  const [today, setToday] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setToday(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const upcoming = (data || [])
    .filter((e) => finish(e) > today)
    .sort((a, b) => start(a) - start(b))
    .slice(0, 4);

  if (!upcoming.length) return null;
  return (
    <div className="announce" role="region" aria-label="Upcoming announcements">
      <button type="button" className="ticker-toggle" onClick={() => setPaused(v => !v)}>
        {paused ? 'Resume' : 'Pause'}
      </button>
      <div className={paused ? "ticker-window is-paused" : "ticker-window"}>
      <div className="track">
        {upcoming.map((e) => (
          <Link key={e._id} to="/events" className="announce-item">
            <b>EVENT:</b>
            <span>{e.title} · {fmtDate(e.date)}</span>
          </Link>
        ))}
      </div>
      </div>
    </div>
  );
}

function Header({ theme, toggleTheme, onOpenSearch }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const drawerRef = useRef(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = drawerRef.current;
    const focusables = () => panel?.querySelectorAll('a[href], button:not([disabled])');
    const first = focusables()?.[0];
    first?.focus?.();

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (e.key === 'Tab' && panel) {
        const list = Array.from(focusables() || []);
        if (!list.length) return;
        const head = list[0];
        const tail = list[list.length - 1];
        if (e.shiftKey && document.activeElement === head) {
          e.preventDefault();
          tail.focus();
        } else if (!e.shiftKey && document.activeElement === tail) {
          e.preventDefault();
          head.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [open]);

  const topNavItems = NAV_ITEMS.filter((item) => item.nav && !item.cta);
  const ctaItem = NAV_ITEMS.find((item) => item.cta);
  const drawerItems = NAV_ITEMS.filter((item) => !item.hideInDrawer && !item.cta);

  return (
    <>
      <header className={`header${scrolled ? ' scrolled' : ''}`}>
        <div className="container bar">
          <Link to="/" className="brand">
            <LogoMark size={38} />
            <span className="brand-text">
              <span><span className="brand-prefix">RVSCAS </span>Tech Space</span>
              <small>{DEPT}</small>
            </span>
          </Link>

          <nav className="nav-desktop" aria-label="Main navigation">
            {topNavItems.map(({ to, label }) => (
              <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn header-search-btn"
              onClick={onOpenSearch}
              aria-label="Open global search (Ctrl+K)"
              title="Search (Ctrl+K)"
            >
              <Icons.Search size={17} />
              <span className="search-trigger-label">Search</span>
              <kbd className="kbd">⌘K</kbd>
            </button>

            {ctaItem && (
              <NavLink
                to={ctaItem.to}
                className={({ isActive }) => `btn amber small header-cta${isActive ? ' nav-cta-active' : ''}`}
                aria-label={ctaItem.label}
              >
                <ctaItem.Icon size={16} />
                <span className="cta-text-full">{ctaItem.label}</span>
              </NavLink>
            )}

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Icons.Sun size={18} /> : <Icons.Moon size={18} />}
            </button>

            <BetaNavButton />

            <button
              type="button"
              className={`icon-btn menu-btn${open ? ' is-open' : ''}`}
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={open}
              aria-controls="mobile-drawer"
            >
              <span className="menu-bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div id="mobile-drawer" ref={drawerRef} className="drawer" role="dialog" aria-modal="true" aria-label="Site navigation">
            <div className="drawer-head">
              <span className="row" style={{ gap: 8, fontWeight: 800 }}>
                <LogoMark size={28} /> Tech Space
              </span>
              <button type="button" className="btn small secondary drawer-close-btn" onClick={() => setOpen(false)} aria-label="Close navigation menu">
                <Icons.Close size={18} />
              </button>
            </div>
            <nav className="drawer-nav" aria-label="Mobile navigation">
              {drawerItems.map(({ to, label, Icon }, idx) => (
                <NavLink key={to} to={to} end={to === '/'} style={{ '--i': idx }} className={({ isActive }) => (isActive ? 'active' : '')}>
                  <Icon size={18} /> {label}
                </NavLink>
              ))}
            </nav>
            <div className="drawer-foot">
              <button
                type="button"
                className="btn secondary"
                onClick={() => {
                  setOpen(false);
                  onOpenSearch();
                }}
              >
                <Icons.Search size={18} /> Search Tech Space
              </button>
              {ctaItem && (
                <Link to={ctaItem.to} className="btn amber">
                  <ctaItem.Icon size={18} /> {ctaItem.label}
                </Link>
              )}
              <button type="button" className="btn secondary" onClick={toggleTheme}>
                {theme === 'dark' ? <Icons.Sun size={18} /> : <Icons.Moon size={18} />}
                {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Footer() {
  const explore = NAV_ITEMS.filter((i) => i.group === 'Explore');
  const community = NAV_ITEMS.filter((i) => i.group === 'Community');
  const staff = NAV_ITEMS.filter((i) => i.group === 'Staff');

  return (
    <footer className="footer">
      <div className="footer-accent" aria-hidden="true" />
      <div className="container">
        <div className="cols">
          <div className="footer-brand-col">
            <div className="footer-brand-head">
              <LogoMark size={46} />
              <div>
                <h2 className="footer-title">RVSCAS Tech Space</h2>
                <span className="footer-sub">{DEPT}</span>
              </div>
            </div>
            <p className="footer-desc">
              Official student innovation hub of {COLLEGE}. Learn, build, and turn campus ideas into real software.
            </p>
            <div className="footer-meta">
              <span className="footer-loc">
                <Icons.MapPin size={14} aria-hidden="true" /> {LOCATION} – 641402
              </span>
              <a
                href="https://mcatechspace.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-site-pill"
              >
                <Icons.Globe size={13} aria-hidden="true" />
                mcatechspace.in
                <Icons.ExternalLink size={12} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="footer-col">
            <h2>Explore</h2>
            <ul className="footer-links">
              {explore.map((i) => (
                <li key={i.to}><Link to={i.to}>{i.footerLabel}</Link></li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h2>Community</h2>
            <ul className="footer-links">
              {community.map((i) => (
                <li key={i.to}><Link to={i.to}>{i.footerLabel}</Link></li>
              ))}
            </ul>
          </div>

          <div className="footer-col footer-col-staff">
            <h2>Staff &amp; Legal</h2>
            <ul className="footer-links">
              {staff.map((i) => (
                <li key={i.to}><Link to={i.to}>{i.footerLabel}</Link></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="copy">
          <span>© {new Date().getFullYear()} {DEPT} · {COLLEGE}</span>
          <span className="footer-badge">Built by MCA Students · Cookie-free</span>
        </div>
      </div>
    </footer>
  );
}

function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!show) return null;
  return (
    <button
      type="button"
      className="back-top"
      onClick={() => {
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      }}
      aria-label="Back to top"
      title="Back to top"
    >
      <Icons.ArrowUp size={20} />
    </button>
  );
}

export function PublicLayout({ theme, toggleTheme }) {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');
  const events = useFetch('/events', false, { skip: isAdmin });
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      {!isAdmin && <Announcement data={events.data} />}
      <Header theme={theme} toggleTheme={toggleTheme} onOpenSearch={() => setPaletteOpen(true)} />
      <main id="main" tabIndex={-1}>
        <div key={pathname} className="page-enter">
          <Outlet context={{ events }} />
        </div>
      </main>
      {!isAdmin && <Footer />}
      <BackToTop />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
