import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useFetch } from '../api';
import { day, finish, start, timed } from '../schedule';
import { Loader, Reveal, safeUrl } from './Common';
import { Icons } from './Icons';
import './CampusUpdates.css';

const month = new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'UTC' });
const yearMonth = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

function Feed({ query, label, title, path, empty, children }) {
  return (
    <section className="campus-feed" aria-label={title}>
      <span className="section-overline">{label}</span>
      <h2>{title}</h2>
      <Loader loading={query.loading} error={query.error} onRetry={query.reload} count={1}>
        {children.length ? <ul>{children}</ul> : <p className="muted">{empty}</p>}
      </Loader>
      <Link className="campus-more" to={path}>View all {path.slice(1)} <Icons.ArrowRight size={16} /></Link>
    </section>
  );
}

export default function CampusUpdates() {
  const { events } = useOutletContext();
  const awards = useFetch('/achievements');
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const upcoming = (events.data || []).filter(e => finish(e) > now)
    .sort((a,b) => start(a) - start(b)).slice(0,3);
  const recent = (awards.data || []).slice(0,3);

  return <div className="container section">
    <Reveal>
      <div className="campus-feeds">
        <Feed query={events} label="Campus calendar" title="Upcoming events" path="/events"
          empty="No events scheduled yet. Browse past workshops and talks.">
          {upcoming.map(e => (
            <li key={e._id}>
              <time dateTime={day(e)} className="campus-date">
                <strong>{day(e).slice(-2)}</strong>{month.format(new Date(e.date))}
                <small>{day(e).slice(0,4)}</small>
              </time>
              <div>
                <h3>{e.title}</h3>
                <p>{timed(e) ? e.startTime + '–' + e.endTime + ' IST' : 'Time to be announced'}{e.venue && ' · ' + e.venue}</p>
                {e.capacity > 0 && <Link className="campus-register" to="/events">
                  {e.registered >= e.capacity ? 'Fully booked' : Date.parse(e.closesAt) <= now ? 'Registration closed' : 'Registration details →'}
                </Link>}
                {safeUrl(e.registrationUrl) && start(e) > now &&
                  <a className="campus-register" href={safeUrl(e.registrationUrl)} target="_blank" rel="noopener noreferrer"
                    aria-label={'Register for ' + e.title + ' (opens in new tab)'}>Register ↗</a>}
              </div>
            </li>
          ))}
        </Feed>
        <Feed query={awards} label="Recognition" title="Recent achievements" path="/achievements"
          empty="New awards and student milestones will appear here.">
          {recent.map(a => (
            <li key={a._id}>
              <span className="campus-medal" aria-hidden="true"><Icons.Trophy size={23} /></span>
              <div>
                <p>{[a.category, Number.isFinite(Date.parse(a.date)) && yearMonth.format(new Date(a.date))].filter(Boolean).join(' · ')}</p>
                <h3>{a.title}</h3>
                {!!a.winners?.length && <p>{a.winners.join(', ')}</p>}
              </div>
            </li>
          ))}
        </Feed>
      </div>
    </Reveal>
  </div>;
}
