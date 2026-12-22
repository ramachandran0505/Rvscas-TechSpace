import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icons } from './Icons';

export const COLLEGE = 'RVS College of Arts and Science';
export const DEPT = 'Department of MCA';
export const LOCATION = 'Sulur, Coimbatore';

export function Breadcrumbs({ items = [], inline = false }) {
  if (!items.length) return null;
  return (
    <nav className={`breadcrumbs${inline ? ' inline' : ''}`} aria-label="Breadcrumb">
      <Link to="/">Home</Link>
      {items.map((item, idx) => {
        const last = idx === items.length - 1;
        return (
          <span key={item.label} className="row" style={{ gap: 6 }}>
            <span aria-hidden="true">/</span>
            {last || !item.to ? (
              <span aria-current={last ? 'page' : undefined}>{item.label}</span>
            ) : (
              <Link to={item.to}>{item.label}</Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function PageHero({ title, subtitle, crumbs }) {
  return (
    <div className="page-hero">
      <div className="container">
        <Breadcrumbs items={crumbs || [{ label: title }]} />
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </div>
  );
}

export function CardSkeleton({ count = 6 }) {
  return (
    <div className="grid" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, i) => (
        <div className="card" key={i}>
          <div className="skeleton" style={{ aspectRatio: '16 / 9', borderRadius: 0 }} />
          <div className="body">
            <div className="skeleton" style={{ height: 14, width: '40%' }} />
            <div className="skeleton" style={{ height: 20, width: '78%' }} />
            <div className="skeleton" style={{ height: 42, width: '100%' }} />
            <div className="skeleton" style={{ height: 24, width: '55%' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function TableSkeleton({ rows = 5 }) {
  return (
    <div className="panel" aria-busy="true" aria-label="Loading table">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 36, marginBottom: i === rows - 1 ? 0 : 10 }} />
      ))}
    </div>
  );
}

export function Loader({ loading, error, onRetry, variant = 'cards', count = 6, children }) {
  if (loading) {
    return (
      <div role="status">
        <span className="sr-only">Loading content, please wait…</span>
        {variant === 'table' ? <TableSkeleton rows={count} /> : <CardSkeleton count={count} />}
      </div>
    );
  }
  if (error) {
    return (
      <div className="empty-box" role="alert">
        <div className="empty-ico"><Icons.AlertCircle size={26} /></div>
        <h3>Could not load data</h3>
        <p className="muted" style={{ maxWidth: 460, marginInline: 'auto' }}>{error}</p>
        {onRetry && (
          <button type="button" className="btn" onClick={onRetry}>
            <Icons.Refresh size={16} /> Try again
          </button>
        )}
      </div>
    );
  }
  return children;
}

export function Empty({ title = 'Nothing here yet', text = 'Check back soon or adjust your filters.', action }) {
  return (
    <div className="empty-box">
      <div className="empty-ico"><Icons.Sparkles size={24} /></div>
      <h3>{title}</h3>
      <p className="muted" style={{ maxWidth: 420, marginInline: 'auto' }}>{text}</p>
      {action}
    </div>
  );
}

export function Tags({ items = [], amber }) {
  if (!items?.length) return null;
  return (
    <div className="tags">
      {items.map((t) => <span key={t} className={`tag${amber ? ' amber' : ''}`}>{t}</span>)}
    </div>
  );
}

export function Stars({ value = 0 }) {
  const num = Number(value) || 0;
  const full = Math.round(num);
  return (
    <span className="stars" role="img" aria-label={`${num} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => <Icons.Star key={n} filled={n <= full} size={16} />)}
    </span>
  );
}

export function Thumb({ text, src, i = 0, alt = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);
  const initials = (text || '?').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <div className="thumb-box">
      {src && !failed ? (
        <img src={src} alt={alt || text || ''} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <div className={`thumb c${i % 5}`} aria-hidden="true">{initials}</div>
      )}
    </div>
  );
}

export function Avatar({ name, src }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);
  const letter = (name || '?').trim()[0]?.toUpperCase() || '?';
  return (
    <div className="avatar" aria-hidden="true">
      {src && !failed ? (
        <img src={src} alt={name || ''} width={48} height={48} loading="lazy" decoding="async" onError={() => setFailed(true)} />
      ) : letter}
    </div>
  );
}

function optimizeAppIconUrl(url) {
  if (!url) return url;
  if (/play-lh\.googleusercontent\.com/i.test(url)) {
    return url.replace(/=w\d+-h\d+(-[a-z]+)?$/i, '=w128-h128-rw');
  }
  return url;
}

export function AppIcon({ app, i = 0 }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [app?.icon]);
  const src = optimizeAppIconUrl(app?.icon);
  return (
    <div className="app-icon-box" aria-hidden="true">
      {src && !failed ? (
        <img src={src} alt="" width={60} height={60} loading="lazy" decoding="async" onError={() => setFailed(true)} />
      ) : (
        <div className={`thumb c${i % 5}`} style={{ fontSize: '1.5rem' }}>
          {(app?.name || '?')[0].toUpperCase()}
        </div>
      )}
    </div>
  );
}

export function Modal({ onClose, children, footer, label }) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const focusables = () => panel?.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
    const first = focusables()?.[0];
    first?.focus?.();

    const onKey = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && panel) {
        const list = Array.from(focusables() || []);
        if (!list.length) return;
        const head = list[0];
        const tail = list[list.length - 1];
        if (e.shiftKey && document.activeElement === head) {
          e.preventDefault();
          tail.focus();
        } else if (!e.shiftKey && document.activeElement === tail) {
          e.preventDefault();
          head.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, []);

  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panelRef} className="modal" role="dialog" aria-modal="true" aria-label={label}>
        <div className="modal-head">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{label}</h2>
          <button type="button" className="btn small secondary" onClick={onClose} aria-label="Close dialog">
            <Icons.Close size={16} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Reveal({ children, className = '', direction = 'up' }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShown(true);
      return undefined;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          obs.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: '100px 0px' }
    );
    obs.observe(el);
    const fallback = setTimeout(() => setShown(true), 650);
    return () => {
      clearTimeout(fallback);
      obs.disconnect();
    };
  }, []);

  return <div ref={ref} className={`reveal reveal-${direction}${shown ? ' in' : ''} ${className}`}>{children}</div>;
}

export const splitList = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

export const safeUrl = (u) => {
  const s = String(u || '').trim();
  return /^(https?:\/\/|\/)/i.test(s) ? s : '';
};
