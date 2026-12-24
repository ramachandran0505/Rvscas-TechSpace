import { MonthlySpotlight } from '../components/MonthlySpotlight';
import CampusUpdates from '../components/CampusUpdates';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../api';
import { AppIcon, COLLEGE, DEPT, LOCATION, Empty, Loader, Reveal, safeUrl, Stars, Tags, Thumb, Avatar } from '../components/Common';
import { Icons } from '../components/Icons';
import RotatingText from '../components/RotatingText';
import { Seo } from '../components/Seo';
import { BetaAnnouncementCard } from '../components/BetaAnnouncement';
import { DigitalConstellation, TiltCard, WordReveal, useMagnetic } from '../components/DigitalCampusMotion';

const HERO_PHRASES = [
  'Real-World Solutions',
  'Digital Innovation',
  "Tomorrow's Technology",
  'Digital Experiences',
  'Innovation That Matters',
];

const QUICK_ACCESS = [
  {
    to: '/students',
    title: 'Student developers',
    text: 'Meet the teams and explore their individual portfolios.',
    Icon: Icons.Code,
  },
  {
    to: '/faculty',
    title: 'Faculty Mentors',
    text: 'Connect with professors guiding software labs and research.',
    Icon: Icons.Users,
  },
  {
    to: '/alumni',
    title: 'Alumni Stories',
    text: 'Follow where RVSCAS graduates build software in industry.',
    Icon: Icons.GraduationCap,
  },
  {
    to: '/feedback',
    title: 'Student Reviews',
    text: 'Read peer feedback on campus learning and project mentoring.',
    Icon: Icons.MessageSquare,
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Submit Idea',
    text: 'Pitch the problem, proposed solution, and preferred tech stack to receive a trackable Idea ID.',
    Icon: Icons.Lightbulb,
  },
  {
    step: '02',
    title: 'Faculty Review',
    text: 'Department mentors review feasibility, update status, and leave actionable feedback in your tracker.',
    Icon: Icons.Shield,
  },
  {
    step: '03',
    title: 'Build with a Mentor',
    text: 'Collaborate in computing labs and iterate on your prototype with dedicated MCA faculty guidance.',
    Icon: Icons.Code,
  },
  {
    step: '04',
    title: 'Showcase on Tech Space',
    text: 'Publish your finished project or Google Play app to inspire peers, alumni, and recruiters.',
    Icon: Icons.Sparkles,
  },
];

const FAQS = [
  {
    q: 'Who can submit a project idea on Tech Space?',
    a: 'Any student of the Department of MCA at RVS College of Arts and Science can submit an idea—individual or team—for mini projects, major projects, or hackathons.',
  },
  {
    q: 'How do I track my submitted idea?',
    a: 'After submitting the form on the Submit Idea page, you receive a unique Idea ID. Enter that ID along with your email in the tracker on the same page to see live status updates and faculty notes.',
  },
  {
    q: 'Can external visitors view student projects and apps?',
    a: 'Yes! Public visitors, recruiters, and alumni can browse featured projects, Google Play apps, upcoming events, achievements, and faculty mentors without logging in.',
  },
  {
    q: 'How do faculty mentors review ideas?',
    a: 'Department faculty review submissions in the Admin portal, update status (Under Review, Approved, In Progress, Completed), and leave actionable guidance visible in the student tracker.',
  },
];

function AnimatedCounter({ value }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return undefined;
    const target = Number(value);
    if (!Number.isFinite(target)) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || target === 0) {
      setDisplay(target);
      return undefined;
    }
    let start = null;
    let raf = 0;
    const dur = 700;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min(1, (ts - start) / dur);
      setDisplay(Math.round(target * (1 - (1 - p) * (1 - p))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, visible]);

  return <b ref={ref}>{value === null || value === undefined ? '–' : display}</b>;
}

export default function Home() {
  const stats = useFetch('/stats');
  const featured = useFetch('/projects?featured=true');
  const apps = useFetch('/apps');
  const feedback = useFetch('/feedback');

  const [heroPaused, setHeroPaused] = useState(false);
  const trackRef = useRef(null);
  const heroVisualRef = useRef(null);
  const heroRafRef = useRef(0);
  const magneticHeroBtn = useMagnetic(0.16);

  useEffect(() => () => {
    if (heroRafRef.current) window.cancelAnimationFrame(heroRafRef.current);
  }, []);

  const onHeroPointerMove = (e) => {
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const el = heroVisualRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    if (heroRafRef.current) window.cancelAnimationFrame(heroRafRef.current);
    heroRafRef.current = window.requestAnimationFrame(() => {
      el.style.setProperty('--px', `${(nx * 14).toFixed(1)}px`);
      el.style.setProperty('--py', `${(ny * 10).toFixed(1)}px`);
      el.style.setProperty('--prx', `${(-ny * 5).toFixed(2)}deg`);
      el.style.setProperty('--pry', `${(nx * 6).toFixed(2)}deg`);
    });
  };

  const onHeroPointerLeave = () => {
    const el = heroVisualRef.current;
    if (!el) return;
    if (heroRafRef.current) window.cancelAnimationFrame(heroRafRef.current);
    el.style.setProperty('--px', '0px');
    el.style.setProperty('--py', '0px');
    el.style.setProperty('--prx', '0deg');
    el.style.setProperty('--pry', '0deg');
  };

  const s = stats.data;
  const featuredList = featured.data || [];
  const appsList = apps.data || [];
  const reviews = feedback.data?.items || [];

  const jsonLd = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: `RVSCAS Tech Space — ${DEPT}`,
    parentOrganization: COLLEGE,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Sulur',
      addressRegion: 'Tamil Nadu',
      addressCountry: 'IN',
      streetAddress: 'Trichy Road, Sulur, Coimbatore',
    },
    url: window.location.origin + import.meta.env.BASE_URL,
  }), []);

  const scrollReviews = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(260, el.clientWidth * 0.85);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * step, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <>
      <Seo
        path="/"
        description={`RVSCAS Tech Space is the official innovation portal of the ${DEPT}, ${COLLEGE}, ${LOCATION}.`}
        jsonLd={jsonLd}
      />

      <section className="hero" onPointerMove={onHeroPointerMove} onPointerLeave={onHeroPointerLeave}>
        <div className="hero-grid" aria-hidden="true" />
        <DigitalConstellation />
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">
              <Icons.Code size={14} /> Think · Engineer · Ship
            </span>
            <h1
              onMouseEnter={() => setHeroPaused(true)}
              onMouseLeave={() => setHeroPaused(false)}
              onFocus={() => setHeroPaused(true)}
              onBlur={() => setHeroPaused(false)}
            >
              <WordReveal text="Turning Student Ideas Into" />{' '}
              <RotatingText words={HERO_PHRASES} interval={3000} paused={heroPaused} />
            </h1>
            <p className="hero-lead">
              From lab prototypes to live releases—discover full-stack systems,{' '}
              <span className="hero-lead-accent">Google Play apps</span>, and applied research crafted in our postgraduate computing labs.
            </p>

            <div className="hero-actions">
              <Link
                to="/projects"
                ref={magneticHeroBtn.ref}
                onPointerMove={magneticHeroBtn.onPointerMove}
                onPointerLeave={magneticHeroBtn.onPointerLeave}
                className="btn amber btn-magnetic"
              >
                Explore Projects <Icons.ArrowRight size={17} />
              </Link>
              <Link to="/submit-idea" className="btn ghost on-dark">
                <Icons.Lightbulb size={17} /> Submit Your Idea
              </Link>
            </div>

            <div className="hero-trust">
              <span className="hero-highlight">
                <Icons.Award size={14} /> Built by MCA Students
              </span>
              <span>{COLLEGE} · {LOCATION}</span>
            </div>
          </div>

          <div ref={heroVisualRef} className="hero-visual">
            <div className="hero-visual-glow" aria-hidden="true" />
            <img
              src={import.meta.env.BASE_URL + 'hero-globe.webp'}
              alt="3D isometric Tech Space globe illustration with glowing amber core, UI windows, and connected AI network nodes"
              width={1024}
              height={764}
              decoding="async"
              fetchpriority="high"
            />
          </div>
        </div>
      </section>

      <BetaAnnouncementCard />

      <div className="metrics-band">
        <div className="container">
          <nav className="stats-pillars" aria-label="Portal statistics">
            {[
              ['projects', 'Projects', Icons.Folder, '/projects', false],
              ['apps', 'Published Apps', Icons.Smartphone, '/apps', true],
              ['events', 'Events', Icons.Calendar, '/events', false],
              ['awards', 'Achievements', Icons.Trophy, '/achievements', false],
              ['alumni', 'Alumni Stories', Icons.GraduationCap, '/alumni', false],
            ].map(([k, label, Icon, to, live], idx) => (
              <Link
                key={k}
                to={to}
                className={`stat${live ? ' stat-featured' : ''}`}
                style={{ '--stagger': `${idx * 55}ms` }}
              >
                <div className="stat-ico" aria-hidden="true"><Icon size={18} /></div>
                <div className="pillar-meta">
                  <div className="stat-num-row">
                    <AnimatedCounter value={s ? s[k] : null} />
                    {live && <span className="live-dot" title="Live on Google Play" aria-hidden="true" />}
                  </div>
                  <span className="pillar-label">{label}</span>
                </div>
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <MonthlySpotlight choice={s?.spotlight} />
      <section className="section home-projects">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <div>
                <span className="section-overline">Student showcase</span>
                <h2 className="section-title">Featured Student Projects</h2>
                <p className="section-sub">See what each team built, which tools they used and how to try their work.</p>
              </div>
              <Link to="/projects" className="btn small secondary">View all projects <Icons.ArrowRight size={15} /></Link>
            </div>
            <Loader loading={featured.loading} error={featured.error} onRetry={featured.reload} count={3}>
              {!featuredList.length ? (
                <Empty
                  title="No featured projects yet"
                  text="Browse the complete project archive or pitch a new project concept."
                  action={<Link to="/projects" className="btn">Explore Projects</Link>}
                />
              ) : (
                <div className="grid">
                  {featuredList.slice(0, 3).map((p, i) => (
                    <TiltCard
                      as={Link}
                      to={`/projects/${p._id}`}
                      key={p._id}
                      className="card hover"
                      style={{ color: 'inherit', textDecoration: 'none', '--stagger': `${i * 65}ms` }}
                    >
                      <Thumb text={p.title} src={p.image} i={i} alt={p.title} />
                      <div className="body">
                        <div className="row" style={{ gap: 6 }}>
                          <span className="tag amber">{p.category}</span>
                          <span className="tag">{p.type}</span>
                        </div>
                        <h3>{p.title}</h3>
                        {p.team?.length > 0 && (
                          <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                            Developed by <b>{p.team.join(', ')}</b>
                          </p>
                        )}
                        <p className="muted">{p.description?.length > 96 ? `${p.description.slice(0, 96)}…` : p.description}</p>
                        <div style={{ marginTop: 'auto' }}>
                          <Tags items={(p.techStack || []).slice(0, 4)} />
                          <span className="project-open">View project <Icons.ArrowRight size={16} /></span>
                        </div>
                      </div>
                    </TiltCard>
                  ))}
                </div>
              )}
            </Loader>
          </Reveal>
        </div>
      </section>

      {(apps.loading || apps.error || appsList.length > 0) && (
        <section className="section alt home-apps">
          <div className="container">
            <Reveal>
              <div className="section-head">
                <div>
                  <span className="section-overline">Published apps</span>
                  <h2 className="section-title">Student apps on Google Play</h2>
                  <p className="section-sub">
                    Meet the developers and try their Android apps.
                  </p>
                </div>
                <Link to="/apps" className="btn amber">
                  View All Apps {appsList.length ? `(${appsList.length})` : ''} <Icons.ArrowRight size={16} />
                </Link>
              </div>

              <Loader loading={apps.loading} error={apps.error} onRetry={apps.reload} count={3}>
                <div className="grid">
                  {appsList.slice(0, 3).map((a, i) => (
                    <article className="card hover" key={a._id}>
                      <div className="body">
                        <div className="row nowrap" style={{ alignItems: 'center' }}>
                          <AppIcon app={a} i={i} />
                          <div style={{ minWidth: 0 }}>
                            <h3>{a.name}</h3>
                            {a.tagline && <span className="muted" style={{ fontSize: '0.88rem' }}>{a.tagline}</span>}
                          </div>
                        </div>

                        <div className="row" style={{ gap: 6 }}>
                          {Number(a.rating) > 0 ? (
                            <span className="tag amber"><Stars value={a.rating} /> {a.rating}</span>
                          ) : (
                            safeUrl(a.playStoreUrl) ? <span className="tag ok">Google Play</span> : null
                          )}
                          {a.downloads && <span className="tag">{a.downloads}</span>}
                        </div>

                        {a.developers?.length > 0 && (
                          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                            Developed by <b>{a.developers.join(', ')}</b>
                          </p>
                        )}

                        {(safeUrl(a.playStoreUrl) || safeUrl(a.demoUrl)) && (
                          <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                            <a className="btn small" href={safeUrl(a.playStoreUrl) || safeUrl(a.demoUrl)} target="_blank" rel="noopener noreferrer">
                              <Icons.Smartphone size={15} /> {safeUrl(a.playStoreUrl) ? 'Get on Google Play' : 'View demo'} <Icons.ExternalLink size={13} />
                            </a>
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </Loader>
            </Reveal>
          </div>
        </section>
      )}

      <CampusUpdates />

      <section className="section alt">
        <div className="container">
          <Reveal direction="left">
            <div className="section-head">
              <div>
                <span className="section-overline">MCA community</span>
                <h2 className="section-title">Explore the department</h2>
                <p className="section-sub">
                  Explore student portfolios, meet mentors and find resources for your next project.
                </p>
              </div>
              <div className="row">
                <Link to="/learning" className="btn"><Icons.GraduationCap size={18} /> Learning Hub</Link>
                <Link to="/journey" className="btn secondary">Department Journey <Icons.ArrowRight size={16} /></Link>
              </div>
            </div>
            <div className="quick-grid">
              {QUICK_ACCESS.map(({ to, title, text, Icon }, idx) => (
                <Link
                  key={to}
                  to={to}
                  className="card hover quick-card"
                  style={{ '--stagger': `${idx * 70}ms` }}
                >
                  <div className="body quick-body">
                    <div className="quick-head">
                      <div className="ico-badge quick-ico" aria-hidden="true"><Icon size={20} /></div>
                      <span className="quick-arrow" aria-hidden="true"><Icons.ArrowRight size={17} /></span>
                    </div>
                    <h3>{title}</h3>
                    <p className="muted quick-desc">{text}</p>
                  </div>
                </Link>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal direction="left">
            <div className="section-head">
              <div>
                <span className="section-overline">Department Overview</span>
                <h2 className="section-title">About the Department</h2>
                <p className="section-sub">A hub for software engineering, applied research, and student-led innovation.</p>
              </div>
            </div>
            <div className="bento-dept">
              <div className="panel dept-feature">
                <h3 style={{ fontSize: 'var(--text-xl)', marginBottom: 10 }}>Learning by building together</h3>
                <p>
                  The {DEPT} at {COLLEGE} brings students and faculty together to build full-stack applications, AI systems, IoT prototypes and Android apps.
                </p>
                <div className="row" style={{ marginTop: 'auto' }}>
                  <Link to="/faculty" className="btn">Meet our faculty <Icons.ArrowRight size={16} /></Link>
                  <Link to="/contact" className="btn secondary">Visit campus</Link>
                </div>
              </div>
              <div className="vm">
                <div className="vm-card vm-accent-primary">
                  <div className="ico-badge"><Icons.Eye size={22} /></div>
                  <div>
                    <h3>Our Vision</h3>
                    <p className="muted" style={{ margin: 0 }}>To be a leading centre for technology and practical innovation in computer applications.</p>
                  </div>
                </div>
                <div className="vm-card vm-accent-amber">
                  <div className="ico-badge"><Icons.Target size={22} /></div>
                  <div>
                    <h3>Our Mission</h3>
                    <p className="muted" style={{ margin: 0 }}>To educate, mentor, and empower students to build reliable solutions that matter.</p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal direction="left">
            <div className="section-head">
              <div>
                <span className="section-overline">Workflow</span>
                <h2 className="section-title">How It Works</h2>
                <p className="section-sub">From classroom spark to mentored software in four steps.</p>
              </div>
            </div>
            <div className="steps-grid">
              {HOW_IT_WORKS.map(({ step, title, text, Icon }) => (
                <article className="step-card" key={step}>
                  <div className="row between" style={{ marginBottom: 14 }}>
                    <span className="step-code">STEP {step}</span>
                    <div className="ico-badge"><Icon size={19} /></div>
                  </div>
                  <h3>{title}</h3>
                  <p className="muted" style={{ margin: 0 }}>{text}</p>
                </article>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section alt home-reviews">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <div>
                <span className="section-overline">Testimonials</span>
                <h2 className="section-title">What Students Say</h2>
                <p className="section-sub">
                  Average rating {feedback.data?.average || '–'} / 5 from {feedback.data?.count || 0} approved reviews.
                </p>
              </div>
              <div className="row" style={{ gap: 8 }}>
                {reviews.length > 1 && (
                  <div className="reviews-nav-btns">
                    <button type="button" className="btn small secondary" onClick={() => scrollReviews(-1)} aria-label="Scroll reviews left">
                      <Icons.ChevronLeft size={16} />
                    </button>
                    <button type="button" className="btn small secondary" onClick={() => scrollReviews(1)} aria-label="Scroll reviews right">
                      <Icons.ChevronRight size={16} />
                    </button>
                  </div>
                )}
                <Link to="/feedback" className="btn small ghost">Share feedback</Link>
              </div>
            </div>
            <Loader loading={feedback.loading} error={feedback.error} onRetry={feedback.reload} count={3}>
              {!reviews.length ? (
                <Empty title="No reviews published yet" text="Be the first student to share feedback!" action={<Link to="/feedback" className="btn">Give Feedback</Link>} />
              ) : (
                <div
                  ref={trackRef}
                  className="reviews-track"
                  role="region"
                  aria-label="Student testimonials"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') scrollReviews(1);
                    else if (e.key === 'ArrowLeft') scrollReviews(-1);
                  }}
                >
                  {reviews.slice(0, 3).map((f) => (
                    <article className="card review-slide" key={f._id}>
                      <div className="body">
                        <Stars value={f.rating} />
                        <blockquote>“{f.message}”</blockquote>
                        <div className="row nowrap" style={{ marginTop: 'auto' }}>
                          <Avatar name={f.name} />
                          <div style={{ minWidth: 0 }}>
                            <b>{f.name}</b>
                            <div className="muted" style={{ fontSize: '0.85rem' }}>{f.batch || 'MCA Student'}</div>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </Loader>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal direction="left">
            <div className="section-head">
              <div>
                <span className="section-overline">Answers</span>
                <h2 className="section-title">Frequently Asked Questions</h2>
                <p className="section-sub">Quick answers about projects, idea tracking, and mentoring.</p>
              </div>
            </div>
            <div className="accordion" style={{ maxWidth: 860 }}>
              {FAQS.map((item, idx) => (
                <details className="acc-item" key={item.q} open={idx === 0}>
                  <summary className="acc-summary">
                    <span>{item.q}</span>
                    <Icons.ChevronDown size={18} className="acc-chevron" />
                  </summary>
                  <div className="acc-panel">{item.a}</div>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <Reveal>
            <div className="cta-band">
              <div>
                <span className="eyebrow" style={{ marginBottom: 12 }}><Icons.Lightbulb size={14} /> Start Building</span>
                <h2 style={{ color: '#fff', fontSize: 'var(--text-2xl)', marginBottom: 8 }}>
                  Have an idea? Turn it into your next MCA project.
                </h2>
                <p style={{ color: '#f2e0e0', margin: 0 }}>
                  Submit your concept in under two minutes, track faculty review online, and build with our mentors.
                </p>
              </div>
              <div className="row">
                <Link to="/submit-idea" className="btn amber">
                  <Icons.Lightbulb size={17} /> Submit Your Idea
                </Link>
                <Link to="/apps" className="btn ghost on-dark">
                  <Icons.Smartphone size={17} /> Play Store Apps
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
