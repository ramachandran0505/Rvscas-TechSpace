import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, fmtDate } from '../api';
import { Icons } from './Icons';

export function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const fetchedRef = useRef(false);
  const completedRef = useRef(false);
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const ctrl = new AbortController();
    const prev = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setQ('');
    setIdx(0);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 10);

    if (!fetchedRef.current) {
      fetchedRef.current = true;
      setLoading(true);
      Promise.all([
        api('/projects', { signal: ctrl.signal }).catch(() => []),
        api('/apps', { signal: ctrl.signal }).catch(() => []),
        api('/events', { signal: ctrl.signal }).catch(() => []),
        api('/faculty', { signal: ctrl.signal }).catch(() => []),
      ]).then(([projects, apps, events, faculty]) => {
        if (ctrl.signal.aborted) return;
        completedRef.current = true;
        const safe = (arr) => (Array.isArray(arr) ? arr : []);
        setItems([
          ...safe(projects).map((p) => ({
            id: `p-${p._id}`,
            type: 'Project',
            title: p.title,
            sub: `${p.category} · ${(p.techStack || []).slice(0, 3).join(', ')}`,
            to: `/projects/${p._id}`,
          })),
          ...safe(apps).map((a) => ({
            id: `a-${a._id}`,
            type: 'App',
            title: a.name,
            sub: a.tagline || 'Published student app',
            to: '/apps',
          })),
          ...safe(events).map((e) => ({
            id: `e-${e._id}`,
            type: 'Event',
            title: e.title,
            sub: `${e.type} · ${fmtDate(e.date)}`,
            to: '/events',
          })),
          ...safe(faculty).map((f) => ({
            id: `f-${f._id}`,
            type: 'Faculty',
            title: f.name,
            sub: f.specialization || f.designation || 'Mentor',
            to: '/faculty',
          })),
        ]);
        setLoading(false);
      });
    }

    const onKey = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const list = Array.from(
          panelRef.current.querySelectorAll('input:not([disabled]), button:not([disabled])')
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
    document.addEventListener('keydown', onKey);
    return () => {
      ctrl.abort();
      if (!completedRef.current) fetchedRef.current = false;
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prev?.focus?.();
    };
  }, [open]);

  const quick = useMemo(() => ([
    { id:'q-learning', type:'Page', title:'Learning Hub', sub:'Study guides, courses and placement practice', to:'/learning' },
    { id:'q-journey', type:'Page', title:'Department Journey', sub:'MCA milestones by year', to:'/journey' },
    { id: 'q-students', type: 'Page', title: 'Student developers', sub: 'Find portfolios by skill or batch', to: '/students' },
    { id: 'q-projects', type: 'Page', title: 'Browse All Projects', sub: 'Filter by AI/ML, Web, IoT, Mobile', to: '/projects' },
    { id: 'q-idea', type: 'Page', title: 'Submit a New Idea', sub: 'Share your project idea or track status', to: '/submit-idea' },
    { id: 'q-events', type: 'Page', title: 'Upcoming Events & Hackathons', sub: 'Workshops, orientations, guest talks', to: '/events' },
    { id: 'q-contact', type: 'Page', title: 'Contact Department of MCA', sub: 'Sulur campus location and email', to: '/contact' },
  ]), []);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [...quick, ...items.slice(0, 6)];
    return items
      .filter((x) => x.title.toLowerCase().includes(term) || x.sub.toLowerCase().includes(term) || x.type.toLowerCase().includes(term))
      .slice(0, 12);
  }, [q, items, quick]);

  const pick = (item) => {
    onClose();
    navigate(item.to);
  };

  const onInputKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[idx]) {
      e.preventDefault();
      pick(results[idx]);
    }
  };

  if (!open) return null;

  return (
    <div className="palette-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panelRef} className="palette" role="dialog" aria-modal="true" aria-label="Global search">
        <div className="palette-input-row">
          <Icons.Search size={18} />
          <input
            ref={inputRef}
            type="search"
            value={q}
            onChange={(e) => { setQ(e.target.value); setIdx(0); }}
            onKeyDown={onInputKey}
            placeholder="Search projects, apps, events, faculty…"
            aria-label="Search across Tech Space"
          />
          <button type="button" className="btn small secondary" onClick={onClose}>Esc</button>
        </div>
        <div className="palette-list" role="listbox" aria-label="Search results">
          {loading && !items.length ? (
            <p className="muted center" style={{ padding: 20 }}>Loading index…</p>
          ) : !results.length ? (
            <p className="muted center" style={{ padding: 20 }}>No matching results for “{q}”.</p>
          ) : (
            results.map((item, i) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={i === idx}
                className={`palette-item${i === idx ? ' active' : ''}`}
                onClick={() => pick(item)}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{item.title}</div>
                  <div className="muted" style={{ fontSize: '0.8rem' }}>{item.sub}</div>
                </div>
                <span className="tag amber">{item.type}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
