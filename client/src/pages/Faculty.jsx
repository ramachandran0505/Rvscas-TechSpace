import { useMemo, useState } from 'react';
import { useFetch } from '../api';
import { Empty, Loader, PageHero } from '../components/Common';
import { Icons } from '../components/Icons';
import { Seo } from '../components/Seo';

export default function Faculty() {
  const { data, loading, error, reload } = useFetch('/faculty');
  const [q, setQ] = useState('');

  const items = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return data || [];
    return (data || []).filter((f) =>
      `${f.name} ${f.designation || ''} ${f.qualification || ''} ${f.specialization || ''} ${f.email || ''}`.toLowerCase().includes(term)
    );
  }, [data, q]);

  return (
    <>
      <Seo
        title="Faculty & Mentors"
        path="/faculty"
        description="Meet the Department of MCA faculty mentors guiding student projects and research at RVSCAS."
      />
      <PageHero
        title="Faculty & Mentors"
        subtitle="Experienced mentors guiding student projects, research, and technical clubs."
      />
      <div className="container section">
        <div className="row between" style={{ marginBottom: 16 }}>
          <div className="field" style={{ maxWidth: 420, width: '100%', marginBottom: 0 }}>
            <label htmlFor="fac-search" className="sr-only">Search faculty</label>
            <input
              id="fac-search"
              type="search"
              inputMode="search"
              enterKeyHint="search"
              placeholder="Filter by name, designation, or specialization…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          {!loading && data && (
            <p className="muted" style={{ margin: 0 }} aria-live="polite">
              Showing {items.length} of {data.length} faculty {data.length === 1 ? 'member' : 'members'}
            </p>
          )}
        </div>

        <Loader loading={loading} error={error} onRetry={reload} variant="table">
          {!items.length ? (
            <Empty title="No faculty found" text="Try a different search keyword." />
          ) : (
            <div className="table-wrap resp-table faculty-table">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Designation</th>
                    <th>Qualification</th>
                    <th>Specialization</th>
                    <th>Contact</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((f) => (
                    <tr key={f._id}>
                      <td data-label="Name"><b>{f.name}</b></td>
                      <td data-label="Designation">{f.designation || '—'}</td>
                      <td data-label="Qualification">{f.qualification || '—'}</td>
                      <td data-label="Specialization">{f.specialization || '—'}</td>
                      <td data-label="Contact">
                        {f.email || f.phone ? (
                          <div className="faculty-contact">
                            {f.email?.trim() && (
                              <a href={`mailto:${f.email.trim()}`}>
                                <Icons.Mail size={14} /> <span>{f.email.trim()}</span>
                              </a>
                            )}
                            {f.phone?.trim() && (
                              <a href={`tel:${f.phone.trim()}`}>
                                <Icons.Phone size={14} /> <span>{f.phone.trim()}</span>
                              </a>
                            )}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Loader>
      </div>
    </>
  );
}
