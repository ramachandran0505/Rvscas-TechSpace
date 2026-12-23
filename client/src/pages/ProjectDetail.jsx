import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../api';
import { Breadcrumbs, Empty, Loader, safeUrl, Tags, Thumb } from '../components/Common';
import { Icons } from '../components/Icons';
import { Seo } from '../components/Seo';
import { useToast } from '../components/Toast';

export default function ProjectDetail() {
  const { id } = useParams();
  const { data: p, loading, error, reload } = useFetch(`/projects/${id}`);
  const validObjectId = /^[0-9a-f]{24}$/i.test(id || '');
  const developers = useFetch(validObjectId ? '/students?project=' + encodeURIComponent(id) : null, false, { skip: !validObjectId });
  const related = useFetch(p?.category ? `/projects?category=${encodeURIComponent(p.category)}` : null, false, { skip: !p?.category });
  const { toast } = useToast();

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: p?.title || 'RVSCAS Tech Space Project', url });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast('Project link copied to clipboard!', 'ok');
    } catch {
      toast('Could not copy link. Copy the address bar URL.', 'err');
    }
  };

  const relatedList = (related.data || []).filter((item) => item._id !== id).slice(0, 3);

  return (
    <>
      <Seo
        title={p?.title || 'Project Details'}
        path={`/projects/${id}`}
        description={p?.description?.slice(0, 155) || 'Student project details on RVSCAS Tech Space.'}
      />

      <div className="container section">
        <Breadcrumbs
          inline
          items={[
            { label: 'Projects', to: '/projects' },
            { label: p?.title || 'Project Details' },
          ]}
        />

        <Loader loading={loading} error={error} onRetry={reload} count={1}>
          {!p ? (
            <Empty
              title="Project not found"
              text="This project may have been removed or the URL is incorrect."
              action={<Link to="/projects" className="btn">Back to Projects</Link>}
            />
          ) : (
            <>
              <div className="grid-two">
                <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
                  <Thumb text={p.title} src={p.image} i={0} alt={p.title} />
                  <div style={{ padding: 'clamp(18px, 3vw, 28px)' }}>
                    <div className="row between" style={{ marginBottom: 12 }}>
                      <div className="row" style={{ gap: 6 }}>
                        <span className="tag amber">{p.category}</span>
                        <span className="tag">{p.type} Project</span>
                        {p.batch && <span className="tag">Batch {p.batch}</span>}
                        {p.featured && <span className="tag ok">Featured</span>}
                      </div>
                      <button type="button" className="btn small secondary" onClick={share}>
                        <Icons.Share size={15} /> Share
                      </button>
                    </div>

                    <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 12 }}>{p.title}</h1>
                    <p style={{ fontSize: '1.05rem', lineHeight: 1.7 }}>{p.description}</p>

                    <div className="row" style={{ marginTop: 20 }}>
                      {safeUrl(p.githubUrl) && (
                        <a className="btn" href={safeUrl(p.githubUrl)} target="_blank" rel="noopener noreferrer">
                          <Icons.Code size={16} /> View Source on GitHub <Icons.ExternalLink size={14} />
                        </a>
                      )}
                      {safeUrl(p.demoUrl) && (
                        <a className="btn amber" href={safeUrl(p.demoUrl)} target="_blank" rel="noopener noreferrer">
                          Live Demo <Icons.ExternalLink size={14} />
                        </a>
                      )}
                      <Link to="/projects" className="btn secondary">
                        <Icons.ChevronLeft size={16} /> All Projects
                      </Link>
                    </div>
                  </div>
                </div>

                <aside className="stack">
                  <div className="panel">
                    <h2>Tech Stack</h2>
                    {p.techStack?.length ? <Tags items={p.techStack} amber /> : <p className="muted">Not specified.</p>}
                  </div>
                  <div className="panel">
                    {developers.data?.length > 0 && <div className="stack" style={{ marginBottom: 16 }}>
                      <h2>Student portfolios</h2>
                      {developers.data.map(d => <Link key={d._id} to={'/students/'+d.slug}>{d.name} · {d.batch} →</Link>)}
                    </div>}
                    <h2>Team &amp; Mentorship</h2>
                    <p style={{ marginBottom: 8 }}>
                      <b>Team members:</b><br />
                      <span className="muted">{p.team?.length ? p.team.join(', ') : 'Individual / unlisted'}</span>
                    </p>
                    <p style={{ margin: 0 }}>
                      <b>Faculty guide:</b><br />
                      <span className="muted">{p.guide || 'Department of MCA'}</span>
                    </p>
                  </div>
                  <div className="panel">
                    <h3>Inspired to build something?</h3>
                    <p className="muted">Pitch your own project idea and get matched with a faculty mentor.</p>
                    <Link to="/submit-idea" className="btn amber" style={{ width: '100%' }}>
                      <Icons.Lightbulb size={16} /> Submit Your Idea
                    </Link>
                  </div>
                </aside>
              </div>

              {relatedList.length > 0 && (
                <section style={{ marginTop: 48 }}>
                  <h2 className="section-title">Related {p.category} Projects</h2>
                  <p className="section-sub" style={{ marginBottom: 20 }}>More student builds in the same domain.</p>
                  <div className="grid">
                    {relatedList.map((rel, i) => (
                      <Link to={`/projects/${rel._id}`} key={rel._id} className="card hover" style={{ color: 'inherit', textDecoration: 'none' }}>
                        <Thumb text={rel.title} src={rel.image} i={i + 1} alt={rel.title} />
                        <div className="body">
                          <span className="tag amber" style={{ alignSelf: 'flex-start' }}>{rel.category}</span>
                          <h3>{rel.title}</h3>
                          <p className="muted">{rel.description?.slice(0, 88)}…</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </Loader>
      </div>
    </>
  );
}
