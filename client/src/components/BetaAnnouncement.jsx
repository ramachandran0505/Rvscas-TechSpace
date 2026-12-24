import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icons } from './Icons';

export const BETA_SITE_URL = 'https://mcatechspace.in';
export const FEEDBACK_URL = import.meta.env.BASE_URL !== '/' ? import.meta.env.BASE_URL + 'website-feedback' : 'https://www.rvscasmcafsd2k25.in/website-feedback';

const ALLOWED_HOSTNAMES = new Set([
  'rvscasmcafsd2k25.in',
  'www.rvscasmcafsd2k25.in',
  'localhost',
  '127.0.0.1',
  '[::1]',
]);

const BLOCKED_HOSTNAMES = new Set([
  'mcatechspace.in',
  'www.mcatechspace.in',
]);

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

export function isBetaAnnouncementAllowed(hostname = window.location.hostname) {
  const host = String(hostname || '').toLowerCase();
  if (BLOCKED_HOSTNAMES.has(host)) return false;
  return ALLOWED_HOSTNAMES.has(host);
}

export function BetaNavButton() {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 68, left: 12, width: 320 });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const allowed = isBetaAnnouncementAllowed();

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        triggerRef.current?.focus?.({ preventScroll: true });
      });
    }
  }, []);

  // Close dropdown on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Compute viewport-safe coordinates so dropdown never overflows or clips
  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const headerRect = btn.closest('.header')?.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const width = Math.min(344, vw - margin * 2);
    const panelH = menuRef.current?.offsetHeight || 310;

    let left = rect.right - width;
    if (left < margin) left = margin;
    if (left + width > vw - margin) left = vw - width - margin;

    let top = Math.max(rect.bottom + 10, (headerRect?.bottom || 0) + 8);
    if (top + panelH > vh - margin && rect.top - panelH - 10 >= margin) {
      top = rect.top - panelH - 10;
    }

    setCoords({
      top: Math.round(top),
      left: Math.round(left),
      width: Math.round(width),
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePosition();
    const onResize = () => updatePosition();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, { passive: true });
    const headerEl = triggerRef.current?.closest('.header');
    const ro = typeof ResizeObserver !== 'undefined' && headerEl
      ? new ResizeObserver(onResize)
      : null;
    ro?.observe(headerEl);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize);
      ro?.disconnect();
    };
  }, [open, updatePosition]);

  // Outside click, Escape key, and keyboard focus management
  useEffect(() => {
    if (!open) return undefined;

    const raf = window.requestAnimationFrame(() => {
      const firstLink = menuRef.current?.querySelector('a[href]');
      firstLink?.focus?.({ preventScroll: true });
    });

    const onPointerDown = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      close(false);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
        return;
      }
      if (e.key === 'Tab' && menuRef.current) {
        const list = Array.from(
          menuRef.current.querySelectorAll('a[href], button:not([disabled])')
        );
        if (!list.length) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, close]);

  if (!allowed || pathname.toLowerCase().startsWith('/admin')) return null;

  const isLocal = LOCAL_HOSTNAMES.has(window.location.hostname.toLowerCase());

  const handleFeedbackClick = (e) => {
    close(false);
    if (isLocal) {
      e.preventDefault();
      navigate('/website-feedback');
    }
  };

  return (
    <div className="beta-nav-wrap">
      <button
        ref={triggerRef}
        type="button"
        className={`beta-nav-btn${open ? ' is-open' : ''}`}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls="beta-nav-dropdown"
        aria-label="Explore Beta options"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="beta-status-dot" aria-hidden="true" />
        <span className="beta-nav-label-desktop">Explore Beta</span>
        <span className="beta-nav-label-mobile">Beta</span>
        <Icons.ChevronDown size={14} className="beta-nav-chevron" />
      </button>

      {open && (
        <div
          id="beta-nav-dropdown"
          ref={menuRef}
          className="beta-dropdown"
          role="region"
          aria-label="MCA Tech Space Beta release options"
          style={{
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            width: `${coords.width}px`,
          }}
        >
          <div className="beta-dropdown-head">
            <div className="beta-card-badge">
              <span className="beta-status-dot" aria-hidden="true" />
              <span>BETA RELEASE</span>
            </div>
            <h3 className="beta-dropdown-title">Introducing MCA Tech Space</h3>
            <p className="beta-dropdown-desc">
              Explore the beta version of our new website and share your valuable suggestions to help us improve.
            </p>
          </div>

          <div className="beta-dropdown-options">
            <a
              href={BETA_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="beta-dropdown-item beta-dropdown-item-primary"
              onClick={() => close(false)}
            >
              <span className="beta-dropdown-ico" aria-hidden="true">
                <Icons.Rocket size={18} />
              </span>
              <span className="beta-dropdown-text">
                <strong>Explore Website</strong>
                <small>Discover the new MCA Tech Space.</small>
              </span>
              <Icons.ArrowUpRight size={16} className="beta-dropdown-end" aria-hidden="true" />
            </a>

            <a
              href={FEEDBACK_URL}
              className="beta-dropdown-item"
              onClick={handleFeedbackClick}
            >
              <span className="beta-dropdown-ico" aria-hidden="true">
                <Icons.MessageSquare size={18} />
              </span>
              <span className="beta-dropdown-text">
                <strong>Give Feedback</strong>
                <small>Send a private website suggestion.</small>
              </span>
              <Icons.ChevronRight size={16} className="beta-dropdown-end" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export function BetaAnnouncementCard() {
  const navigate = useNavigate();

  if (!isBetaAnnouncementAllowed()) return null;

  const isLocal = LOCAL_HOSTNAMES.has(window.location.hostname.toLowerCase());

  const handleFeedbackClick = (e) => {
    if (isLocal) {
      e.preventDefault();
      navigate('/website-feedback');
    }
  };

  return (
    <section className="beta-banner-section" aria-labelledby="beta-card-heading">
      <div className="container">
          <div className="beta-card">
            <div className="beta-card-icon" aria-hidden="true">
              <Icons.Rocket size={26} />
            </div>

            <div className="beta-card-content">
              <div className="beta-card-badge">
                <span className="beta-status-dot" aria-hidden="true" />
                <span>BETA RELEASE</span>
              </div>
              <h2 id="beta-card-heading" className="beta-card-title">
                Introducing MCA Tech Space
              </h2>
              <p className="beta-card-desc">
                Explore the beta version of our new website and share your valuable suggestions to help us improve.
              </p>
            </div>

            <div className="beta-card-actions">
              <a
                href={BETA_SITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="beta-card-btn-primary"
              >
                <span>Explore Website</span>
                <Icons.ArrowUpRight size={16} />
              </a>
              <a
                href={FEEDBACK_URL}
                onClick={handleFeedbackClick}
                className="beta-card-btn-secondary"
              >
                <Icons.MessageSquare size={16} />
                <span>Give Feedback</span>
              </a>
            </div>
          </div>
      </div>
    </section>
  );
}
