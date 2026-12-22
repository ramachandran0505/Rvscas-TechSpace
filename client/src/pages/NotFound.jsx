import { Link } from 'react-router-dom';
import { Icons } from '../components/Icons';
import { Seo } from '../components/Seo';

export default function NotFound() {
  return (
    <>
      <Seo title="Page Not Found" path="/" noindex description="The requested page could not be found on RVSCAS Tech Space." />
      <div className="container section">
        <div className="empty-box" style={{ maxWidth: 540, marginInline: 'auto' }}>
          <div className="empty-ico"><Icons.AlertCircle size={28} /></div>
          <span className="tag amber" style={{ marginBottom: 10 }}>404 · Not Found</span>
          <h1 style={{ fontSize: 'var(--text-2xl)' }}>We could not find that page</h1>
          <p className="muted">
            The link may have moved or the URL might have a typo. Try heading back home or browsing student projects.
          </p>
          <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
            <Link to="/" className="btn">Back to Home</Link>
            <Link to="/projects" className="btn secondary">Browse Projects</Link>
          </div>
        </div>
      </div>
    </>
  );
}
