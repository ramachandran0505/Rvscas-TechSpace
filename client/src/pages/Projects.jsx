import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useFetch } from '../api';
import { Empty, Loader, PageHero, safeUrl, Tags, Thumb } from '../components/Common';
import { Icons } from '../components/Icons';
import { Seo } from '../components/Seo';
import { TiltCard } from '../components/DigitalCampusMotion';

const CATS = ['All', 'Web', 'Mobile', 'AI/ML', 'IoT', 'Cloud', 'Cybersecurity', 'Data Science', 'Blockchain', 'Other'];
const PAGE_SIZE = 6;

export default function Projects() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('category') || 'All';
  const initialType = searchParams.get('type') || '';
  const initialQ = searchParams.get('q') || '';
  const initialSort = searchParams.get('sort') || 'featured';

  const [q, setQ] = useState(initialQ);
  const [query, setQuery] = useState(initialQ);
  const [category, setCategory] = useState(CATS.includes(initialCat) ? initialCat : 'All');
  const [type, setType] = useState(initialType);
  const [sort, setSort] = useState(initialSort);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 280);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (category !== 'All') next.set('category', category);
    if (type) next.set('type', type);
    if (query) next.set('q', query);
    if (sort !== 'featured') next.set('sort', sort);
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
    setVisibleCount(PAGE_SIZE);
  }, [category, type, query, sort, searchParams, setSearchParams]);

  const apiParams = new URLSearchParams();
  if (category !== 'All') apiParams.set('category', category);
  if (type) apiParams.set('type', type);
  if (query) apiParams.set('q', query);

  const { data, loading, error, reload } = useFetch(`/projects?${apiParams}`);

  const sorted = useMemo(() => {
    const list = [...(data || [])];
    if (sort === 'newest') {
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } else if (sort === 'title') {
      list.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), undefined, { numeric: true }));
    }
    return list;
  }, [data, sort]);

  const shown = sorted.slice(0, visibleCount);
  const hasFilters = category !== 'All' || !!type || !!query || sort !== 'featured';

  const clearAll = () => {
    setQ('');
    setQuery('');
    setCategory('All');
    setType('');
    setSort('featured');
  };

  return (
    <>
      <Seo
        title="Student Projects"
        path="/projects"
        description="Browse mini and major software projects built by MCA students at RVS College of Arts and Science."
      />
      <PageHero
        title="Student Projects"
        subtitle="Mini and major projects built by MCA students across web, mobile, AI/ML, IoT, and cloud."
      />
      <div className="container section">
        <div className="filter-toggle-mobile">
          <button
            type="button"
            className="btn small secondary"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((v) => !v)}
          >
            <Icons.Sliders size={16} /> {filtersOpen ? 'Hide Filters' : 'Filters & Sort'}
          </button>
          {hasFilters && (
            <button type="button" className="btn small ghost" onClick={clearAll}>Reset</button>
          )}
        </div>

        <div className={`filter-panel-mobile${filtersOpen ? ' open' : ''}`}>
          <div className="toolbar">
            <input
              type="search"
              inputMode="search"
              enterKeyHint="search"
              placeholder="Search by title, tech stack, or keyword…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search projects"
            />
            <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by project type">
              <option value="">All types (Mini & Major)</option>
              <option value="Mini">Mini Projects</option>
              <option value="Major">Major Projects</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort projects">
              <option value="featured">Sort: Featured first</option>
              <option value="newest">Sort: Newest</option>
              <option value="title">Sort: A–Z</option>
            </select>
          </div>

          <div className="filters" role="group" aria-label="Category filter">
            {CATS.map((c) => (
              <button
                key={c}
                type="button"
                className={`chip${category === c ? ' on' : ''}`}
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="row between" style={{ marginBottom: 16 }}>
          <p className="muted" style={{ margin: 0 }} aria-live="polite">
            {loading ? 'Searching projects…' : `Showing ${shown.length} of ${sorted.length} project${sorted.length === 1 ? '' : 's'}`}
          </p>
          {hasFilters && (
            <button type="button" className="btn small secondary" onClick={clearAll}>Clear filters</button>
          )}
        </div>

        <Loader loading={loading} error={error} onRetry={reload}>
          {!sorted.length ? (
            <Empty
              title="No matching projects"
              text="Try clearing one of your filters or searching a different technology."
              action={<button type="button" className="btn" onClick={clearAll}>Show all projects</button>}
            />
          ) : (
            <>
              <div className="grid">
                {shown.map((p, i) => (
                  <TiltCard className="card hover" key={p._id} style={{ '--stagger': `${(i % 6) * 55}ms` }}>
                    <Thumb text={p.title} src={p.image} i={i} alt={p.title} />
                    <div className="body">
                      <div className="row" style={{ gap: 6 }}>
                        <span className="tag amber">{p.category}</span>
                        <span className="tag">{p.type}</span>
                        {p.featured && <span className="tag ok">Featured</span>}
                      </div>
                      <h3>{p.title}</h3>
                      {p.team?.length > 0 && (
                        <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                          Developed by <b>{p.team.join(', ')}</b>
                        </p>
                      )}
                      <p className="muted">
                        {p.description?.length > 105 ? `${p.description.slice(0, 105)}…` : p.description}
                      </p>
                      <Tags items={(p.techStack || []).slice(0, 4)} />
                      <div className="row" style={{ marginTop: 'auto', paddingTop: 6 }}>
                        <Link to={`/projects/${p._id}`} className="btn small">
                          View Details <Icons.ArrowRight size={15} />
                        </Link>
                        {safeUrl(p.demoUrl) && (
                          <a className="btn small secondary" href={safeUrl(p.demoUrl)} target="_blank" rel="noopener noreferrer">
                            Live Demo <Icons.ExternalLink size={13} />
                          </a>
                        )}
                      </div>
                    </div>
                  </TiltCard>
                ))}
              </div>

              {visibleCount < sorted.length && (
                <div className="center" style={{ marginTop: 28 }}>
                  <button
                    type="button"
                    className="btn secondary"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  >
                    Load more projects ({sorted.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </Loader>
      </div>
    </>
  );
}
