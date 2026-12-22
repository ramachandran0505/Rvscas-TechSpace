import { useFetch } from '../api';
import { AppIcon, Empty, Loader, PageHero, safeUrl, Stars } from '../components/Common';
import { Icons } from '../components/Icons';
import { Seo } from '../components/Seo';

export default function Apps() {
  const { data, loading, error, reload } = useFetch('/apps');
  return (
    <>
      <Seo
        title="Google Play Apps"
        path="/apps"
        description="Mobile applications designed and published on Google Play by MCA students at RVSCAS."
      />
      <PageHero
        title="Google Play Applications"
        subtitle="Mobile apps designed, built, and published by our MCA student developers."
      />
      <div className="container section">
        <Loader loading={loading} error={error} onRetry={reload}>
          {!data?.length ? (
            <Empty title="No apps published yet" text="Student mobile apps will appear here once published." />
          ) : (
            <>
              <h2 className="sr-only">Published Applications</h2>
              <div className="grid">
              {data.map((a, i) => (
                <article className="card hover" key={a._id}>
                  <div className="body">
                    <div className="row nowrap" style={{ alignItems: 'center' }}>
                      <AppIcon app={a} i={i} />
                      <div style={{ minWidth: 0 }}>
                        <h3>{a.name}</h3>
                        {a.tagline && <span className="muted" style={{ fontSize: '0.88rem' }}>{a.tagline}</span>}
                      </div>
                    </div>
                    {a.description && <p>{a.description}</p>}
                    <div className="row" style={{ gap: 8 }}>
                      <Stars value={a.rating} />
                      <b>{a.rating ?? 0}</b>
                      {a.downloads && <span className="tag amber">{a.downloads} downloads</span>}
                    </div>
                    {a.developers?.length > 0 && (
                      <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                        Developed by {a.developers.join(', ')}
                      </p>
                    )}
                    <div className="row" style={{ marginTop: 'auto', paddingTop: 6 }}>
                      {safeUrl(a.playStoreUrl) && (
                        <a className="btn small" href={safeUrl(a.playStoreUrl)} target="_blank" rel="noopener noreferrer">
                          <Icons.Smartphone size={15} /> Google Play <Icons.ExternalLink size={13} />
                        </a>
                      )}
                      {safeUrl(a.demoUrl) && (
                        <a className="btn small secondary" href={safeUrl(a.demoUrl)} target="_blank" rel="noopener noreferrer">
                          Demo <Icons.ExternalLink size={13} />
                        </a>
                      )}
                    </div>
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
