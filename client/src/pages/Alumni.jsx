import { useMemo, useState } from 'react';
import { useFetch } from '../api';
import { Avatar, Empty, Loader, PageHero, safeUrl } from '../components/Common';
import { Icons } from '../components/Icons';
import { Seo } from '../components/Seo';

export default function Alumni() {
  const { data, loading, error, reload } = useFetch('/alumni');
  const [batch, setBatch] = useState('All');

  const batches = useMemo(() => {
    const set = new Set((data || []).map((a) => a.batch).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [data]);

  const items = (data || []).filter((a) => batch === 'All' || a.batch === batch);

  return (
    <>
      <Seo
        title="Alumni Corner"
        path="/alumni"
        description="Stories and career journeys of MCA graduates from RVS College of Arts and Science."
      />
      <PageHero
        title="Alumni Corner"
        subtitle="Where our MCA graduates are engineering products and leading teams."
      />
      <div className="container section">
        {batches.length > 1 && (
          <div className="filters" role="group" aria-label="Filter alumni by batch">
            {batches.map((b) => (
              <button
                key={b}
                type="button"
                className={`chip${batch === b ? ' on' : ''}`}
                aria-pressed={batch === b}
                onClick={() => setBatch(b)}
              >
                {b === 'All' ? 'All Batches' : `Batch ${b}`}
              </button>
            ))}
          </div>
        )}

        <Loader loading={loading} error={error} onRetry={reload}>
          {!items.length ? (
            <Empty title="No alumni stories yet" text="Check back soon for graduate highlights." />
          ) : (
            <>
              <h2 className="sr-only">Alumni Stories</h2>
              <div className="grid">
              {items.map((a) => (
                <article className="card hover" key={a._id}>
                  <div className="body">
                    <div className="row nowrap">
                      <Avatar name={a.name} src={a.photo} />
                      <div style={{ minWidth: 0 }}>
                        <h3>{a.name}</h3>
                        <span className="muted" style={{ fontSize: '0.88rem' }}>
                          {a.role}{a.company ? ` · ${a.company}` : ''}
                        </span>
                      </div>
                    </div>
                    {a.batch && <span className="tag amber" style={{ alignSelf: 'flex-start' }}>Batch {a.batch}</span>}
                    {a.story && <p style={{ fontStyle: 'italic' }}>“{a.story}”</p>}
                    {safeUrl(a.linkedin) && (
                      <a
                        href={safeUrl(a.linkedin)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="row"
                        style={{ gap: 6, marginTop: 'auto', fontSize: '0.9rem' }}
                      >
                        LinkedIn Profile <Icons.ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                </article>
              ))}
              </div>
            </>
          )}
        </Loader>
      </div>
    </>
  );
}
