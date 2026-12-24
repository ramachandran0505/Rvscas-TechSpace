import StudentAdmin from './StudentAdmin';
import CampusAdmin from './CampusAdmin';
import { useEffect, useRef, useState } from 'react';
import { Routes, Route, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api, getToken, setToken } from '../api';
import { Icons, ResourceIcon } from '../components/Icons';
import { Seo } from '../components/Seo';
import { useToast } from '../components/Toast';
import Dashboard from './Dashboard';
import { lazy, Suspense } from 'react';
import ResourceManager from './ResourceManager';
import IdeasAdmin from './IdeasAdmin';
import Suggestions from './Suggestions';
import FeedbackAdmin from './FeedbackAdmin';
import { RESOURCES } from './resources';

const Analytics = lazy(() => import("./Analytics"));

function Login({ onLogin, expired }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const cleanEmail = form.email.trim();
    if (!cleanEmail || !form.password) {
      setErr('Please enter both your email and password.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErr('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const res = await api('/auth/login', { method: 'POST', body: { email: cleanEmail, password: form.password } });
      setToken(res.token);
      toast('Signed in to Admin Portal', 'ok');
      onLogin();
    } catch (e2) {
      setErr(e2.message);
    }
    setBusy(false);
  };

  return (
    <div className="container">
      <Seo title="Admin Login" path="/admin" description="Department staff sign-in for RVSCAS Tech Space." />
      <form className="panel login-box" onSubmit={submit} noValidate>
        <div className="row" style={{ gap: 10, marginBottom: 8 }}>
          <div className="ico-badge"><Icons.Lock size={20} /></div>
          <div>
            <h1 style={{ fontSize: '1.35rem', margin: 0 }}>Admin Login</h1>
            <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>Department of MCA staff portal</p>
          </div>
        </div>

        {expired && (
          <div className="alert info" role="alert">
            <Icons.Info size={18} />
            <span>Your session expired. Please log in again to return to your work.</span>
          </div>
        )}

        {err && (
          <div id="login-err" className="alert err" role="alert">
            <Icons.AlertCircle size={18} />
            <span>{err}</span>
          </div>
        )}

        <div className="field">
          <label htmlFor="ae">Staff email</label>
          <input
            id="ae"
            type="email"
            inputMode="email"
            required
            autoComplete="username"
            enterKeyHint="next"
            aria-invalid={!!err}
            aria-describedby={err ? 'login-err' : undefined}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="ap">Password</label>
          <div className="input-group">
            <input
              id="ap"
              type={showPw ? 'text' : 'password'}
              required
              autoComplete="current-password"
              enterKeyHint="done"
              aria-invalid={!!err}
              aria-describedby={err ? 'login-err' : undefined}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <button
              type="button"
              className="input-addon-btn"
              onClick={() => setShowPw((s) => !s)}
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <Icons.EyeOff size={18} /> : <Icons.Eye size={18} />}
            </button>
          </div>
        </div>

        <button type="submit" className="btn" disabled={busy} style={{ width: '100%' }}>
          {busy ? <><Icons.Spinner size={17} /> Signing in…</> : 'Sign in'}
        </button>
      </form>
    </div>
  );
}

function AdminMenuLinks({ onNavigate, onLogout }) {
  return (
    <>
      <NavLink end to="/admin" onClick={onNavigate}><Icons.BarChart size={18} /> Dashboard</NavLink>
      <NavLink to="/admin/analytics" onClick={onNavigate}><Icons.BarChart size={18} /> Analytics</NavLink>
      <NavLink to="/admin/ideas" onClick={onNavigate}><Icons.Lightbulb size={18} /> Ideas</NavLink>
      {RESOURCES.map((r) => (
        <NavLink key={r.path} to={`/admin/${r.path}`} onClick={onNavigate}>
          <ResourceIcon name={r.icon} size={18} /> {r.title}
        </NavLink>
      ))}
      <NavLink to="/admin/students" onClick={onNavigate}><Icons.Users size={18} /> Student profiles</NavLink>
      <NavLink to="/admin/campus" onClick={onNavigate}><Icons.Trophy size={18} /> Awards & seats</NavLink>
      <NavLink to="/admin/suggestions" onClick={onNavigate}><Icons.MessageSquare size={18} /> Website suggestions</NavLink>
      <NavLink to="/admin/feedback" onClick={onNavigate}><Icons.MessageSquare size={18} /> Feedback</NavLink>
      <button type="button" className="side-link" onClick={onLogout}>
        <Icons.LogOut size={18} /> Logout
      </button>
    </>
  );
}

export default function AdminRoutes() {
  const [authed, setAuthed] = useState(!!getToken());
  const [expired, setExpired] = useState(false);
  const [returnTo, setReturnTo] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const out = (ev) => {
      setAuthed(false);
      setExpired(!!ev?.detail?.expired);
      setReturnTo(window.location.pathname.slice(import.meta.env.BASE_URL.length - 1) + window.location.search);
    };
    window.addEventListener('ds-logout', out);
    return () => window.removeEventListener('ds-logout', out);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = drawerRef.current;
    const focusables = () => panel?.querySelectorAll('a[href], button:not([disabled])');
    focusables()?.[0]?.focus?.();

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        return;
      }
      if (e.key === 'Tab' && panel) {
        const list = Array.from(focusables() || []);
        if (!list.length) return;
        if (e.shiftKey && document.activeElement === list[0]) {
          e.preventDefault();
          list[list.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === list[list.length - 1]) {
          e.preventDefault();
          list[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [drawerOpen]);

  if (!authed) {
    return (
      <Login
        expired={expired}
        onLogin={() => {
          setAuthed(true);
          setExpired(false);
          if (returnTo && returnTo.startsWith('/admin')) {
            navigate(returnTo, { replace: true });
            setReturnTo('');
          }
        }}
      />
    );
  }

  const logout = () => {
    setToken(null);
    setAuthed(false);
    setExpired(false);
    navigate('/admin');
  };

  return (
    <div className="admin-wrap">
      <Seo title="Admin Portal" path={location.pathname} description="Manage RVSCAS Tech Space content." />
      <aside className="admin-side desktop-only" aria-label="Admin menu">
        <AdminMenuLinks onLogout={logout} />
      </aside>

      <div className="admin-main">
        <div className="admin-mobile-bar">
          <button type="button" className="btn small secondary" onClick={() => setDrawerOpen(true)} aria-expanded={drawerOpen}>
            <Icons.Menu size={17} /> Admin Menu
          </button>
          <button type="button" className="btn small ghost" onClick={logout}>
            <Icons.LogOut size={16} /> Logout
          </button>
        </div>

        {drawerOpen && (
          <div className="drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setDrawerOpen(false)}>
            <div ref={drawerRef} className="drawer" role="dialog" aria-modal="true" aria-label="Admin navigation">
              <div className="drawer-head">
                <b>Admin Navigation</b>
                <button type="button" className="btn small secondary" onClick={() => setDrawerOpen(false)} aria-label="Close admin menu">
                  <Icons.Close size={17} />
                </button>
              </div>
              <nav className="admin-side" style={{ position: 'static', height: 'auto', borderRight: 0, padding: 0 }}>
                <AdminMenuLinks onNavigate={() => setDrawerOpen(false)} onLogout={logout} />
              </nav>
            </div>
          </div>
        )}

        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="analytics" element={<Suspense fallback={<p role="status">Loading analytics…</p>}><Analytics /></Suspense>} />
          <Route path="ideas" element={<IdeasAdmin />} />
          <Route path="students" element={<StudentAdmin />} />
          <Route path="campus" element={<CampusAdmin />} />
          <Route path="suggestions" element={<Suggestions />} />
          <Route path="feedback" element={<FeedbackAdmin />} />
          {RESOURCES.map((r) => <Route key={r.path} path={r.path} element={<ResourceManager key={r.path} cfg={r} />} />)}
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </div>
    </div>
  );
}
