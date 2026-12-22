import { useState } from 'react';
import { useFetch, fmtDate } from '../api';
import { Empty, Loader, PageHero, Thumb } from '../components/Common';
import { Icons } from '../components/Icons';
import { Seo } from '../components/Seo';

const CATS = ['All', 'Hackathon', 'Publication', 'Certification', 'Award', 'Other'];

const ICON_MAP = {
  Hackathon: Icons.Trophy,
  Publication: Icons.Code,
  Certification: Icons.GraduationCap,
  Award: Icons.Award,
  Other: Icons.Sparkles,
};

export default function Achievements() {
  const { data, loading, error, reload } = useFetch('/achievements');
  const [cat, setCat] = useState('All');

  const items = (data || []).filter((a) => cat === 'All' || a.category === cat);

  return (
    <>
      <Seo
        title="Achievements & Awards"
        path="/achievements"
        description="Celebrating hackathon wins, publications, certifications, and awards by RVSCAS MCA students and faculty."
      />
      <PageHero
        title="Achievements & Awards"
        subtitle="Celebrating hackathon wins, research publications, certifications, and honors."
      />
      <div className="container section">
        <div className="filters" role="group" aria-label="Filter achievements by category">
          {CATS.map((c) => (
            <button
              key={c}
              type="button"
              className={`chip${cat === c ? ' on' : ''}`}
              aria-pressed={cat === c}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <Loader loading={loading} error={error} onRetry={reload}>
          {!items.length ? (
            <Empty title="No achievements found" text="Try selecting another category." />
          ) : (
            <>
              <h2 className="sr-only">Recognized Achievements</h2>
              <div className="grid">
                {items.map((a) => {
                  const Icon = ICON_MAP[a.category] || Icons.Award;
                  return (
                    <article className="card hover achievement-card" key={a._id}>
                      {a.image && <Thumb src={a.image} alt={a.title} />}
                      <div className="body">
                      <div className="row between">
                        <div className="ico-badge"><Icon size={22} /></div>
                        <span className="tag amber">{a.category}</span>
                      </div>
                      <h3>{a.title}</h3>
                      {a.description && <p className="muted">{a.description}</p>}
                      {a.winners?.length > 0 && (
                        <p style={{ margin: 0 }}>
                          <b>Recognized:</b> {a.winners.join(', ')}
                        </p>
                      )}
                      {a.date && (
                        <span className="muted" style={{ marginTop: 'auto', fontSize: '0.85rem' }}>
                          {fmtDate(a.date, { month: 'long', year: 'numeric' })}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
              </div>
            </>
          )}
        </Loader>
      </div>
    </>
  );
}
