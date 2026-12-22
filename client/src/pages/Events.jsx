import { useEffect, useMemo, useState } from 'react';
import { useFetch, fmtDate } from '../api';
import { Empty, Loader, PageHero, safeUrl, Thumb } from '../components/Common';
import { Icons } from '../components/Icons';
import { Seo } from '../components/Seo';

const EVENT_TYPES = ['All', 'Hackathon', 'Workshop', 'Guest Lecture', 'Orientation', 'Other'];

function googleCalUrl(ev) {
  const start = new Date(ev.date);
  if (!Number.isFinite(start.getTime())) return 'https://calendar.google.com/calendar/render';
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: ev.description || 'RVSCAS Tech Space Event',
    location: ev.venue || 'Department of MCA, RVSCAS, Sulur',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function NextEventCountdown({ event }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const diff = Math.max(0, new Date(event.date).getTime() - now);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);

  return (
    <div className="countdown-banner" aria-label="Next upcoming event countdown">
      <div>
        <span className="tag amber" style={{ marginBottom: 8 }}>Next Event</span>
        <h2 style={{ margin: '0 0 4px', color: '#fff' }}>{event.title}</h2>
        <p style={{ margin: 0, color: '#f0dede' }}>
          {fmtDate(event.date)} {event.venue ? `· ${event.venue}` : ''}
        </p>
      </div>
      <div className="countdown-boxes" role="timer" aria-live="off">
        {[[days, 'Days'], [hours, 'Hours'], [mins, 'Mins'], [secs, 'Secs']].map(([val, lbl]) => (
          <div className="cd-box" key={lbl}>
            <b>{String(val).padStart(2, '0')}</b>
            <span>{lbl}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function parseEventTime(dateVal) {
  if (!dateVal) return NaN;
  const t = new Date(dateVal).getTime();
  return Number.isFinite(t) ? t : NaN;
}

function EventCard({ e, upcoming }) {
  const time = parseEventTime(e.date);
  const validDate = Number.isFinite(time);
  const d = validDate ? new Date(time) : null;
  return (
    <article className="card hover">
      {e.image && <Thumb src={e.image} alt={e.title} />}
      <div className="body">
        <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
          <div className="date-badge" aria-label={validDate ? fmtDate(e.date) : 'Date TBA'}>
            <b>{validDate ? d.getDate() : 'TBA'}</b>
            <span>{validDate ? `${d.toLocaleString('en-IN', { month: 'short' })} ${d.getFullYear()}` : 'Schedule'}</span>
          </div>
          <div style={{ minWidth: 0 }}>
            <span className="tag amber">{e.type}</span>
            <h3 style={{ marginTop: 6 }}>{e.title}</h3>
            {e.venue && (
              <p className="muted row" style={{ gap: 5, margin: '4px 0 0', fontSize: '0.86rem' }}>
                <Icons.MapPin size={14} /> <span>{e.venue}</span>
              </p>
            )}
          </div>
        </div>
        {e.description && <p>{e.description}</p>}
        <div className="row" style={{ marginTop: 'auto', paddingTop: 6 }}>
          {safeUrl(e.registrationUrl) && upcoming && (
            <a className="btn small" href={safeUrl(e.registrationUrl)} target="_blank" rel="noopener noreferrer">
              Register <Icons.ExternalLink size={13} />
            </a>
          )}
          {upcoming && validDate && (
            <a className="btn small secondary" href={googleCalUrl(e)} target="_blank" rel="noopener noreferrer">
              <Icons.Calendar size={14} /> Add to Google Calendar
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Events() {
  const { data, loading, error, reload } = useFetch('/events');
  const [typeFilter, setTypeFilter] = useState('All');

  const todayMs = useMemo(() => {
    const now = new Date();
    return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  }, []);
  const filtered = useMemo(
    () => (data || []).filter((e) => typeFilter === 'All' || e.type === typeFilter),
    [data, typeFilter]
  );
  const upcoming = useMemo(
    () =>
      filtered
        .filter((e) => {
          const t = parseEventTime(e.date);
          return Number.isFinite(t) && t >= todayMs;
        })
        .sort((a, b) => parseEventTime(a.date) - parseEventTime(b.date)),
    [filtered, todayMs]
  );
  const past = useMemo(
    () =>
      filtered
        .filter((e) => {
          const t = parseEventTime(e.date);
          return !Number.isFinite(t) || t < todayMs;
        })
        .sort((a, b) => (parseEventTime(b.date) || 0) - (parseEventTime(a.date) || 0)),
    [filtered, todayMs]
  );

  const nextEvent = useMemo(() => {
    const allUpcoming = (data || [])
      .filter((e) => {
        const t = parseEventTime(e.date);
        return Number.isFinite(t) && t >= todayMs;
      })
      .sort((a, b) => parseEventTime(a.date) - parseEventTime(b.date));
    return allUpcoming[0] || null;
  }, [data, todayMs]);

  const jsonLd = useMemo(() => (
    upcoming.slice(0, 5).map((e) => ({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: e.title,
      startDate: e.date,
      description: e.description || e.title,
      location: { '@type': 'Place', name: e.venue || 'RVS College of Arts and Science, Sulur' },
    }))
  ), [upcoming]);

  return (
    <>
      <Seo
        title="Events & Hackathons"
        path="/events"
        description="Upcoming workshops, hackathons, orientations, and guest lectures by the Department of MCA at RVSCAS."
        jsonLd={jsonLd.length ? jsonLd : undefined}
      />
      <PageHero
        title="Events & Hackathons"
        subtitle="Workshops, hackathons, guest lectures, and department orientations."
      />
      <div className="container section">
        <Loader loading={loading} error={error} onRetry={reload}>
          {nextEvent && <NextEventCountdown event={nextEvent} />}

          <div className="filters" role="group" aria-label="Filter events by type">
            {EVENT_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                className={`chip${typeFilter === t ? ' on' : ''}`}
                aria-pressed={typeFilter === t}
                onClick={() => setTypeFilter(t)}
              >
                {t}
              </button>
            ))}
          </div>

          <h2 className="section-title">Upcoming Schedule</h2>
          <p className="section-sub" style={{ marginBottom: 20 }}>Mark your calendar and join our next session.</p>
          {upcoming.length ? (
            <div className="grid" style={{ marginBottom: 44 }}>
              {upcoming.map((e) => <EventCard key={e._id} e={e} upcoming />)}
            </div>
          ) : (
            <Empty title="No upcoming events in this category" text="Switch filters or check back soon for new dates." />
          )}

          {past.length > 0 && (
            <>
              <h2 className="section-title" style={{ marginTop: 32 }}>Past Events</h2>
              <div className="grid" style={{ marginTop: 16 }}>
                {past.map((e) => <EventCard key={e._id} e={e} upcoming={false} />)}
              </div>
            </>
          )}
        </Loader>
      </div>
    </>
  );
}
