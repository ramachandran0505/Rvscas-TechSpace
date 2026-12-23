import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../api';
import { Loader } from '../components/Common';
import { Icons } from '../components/Icons';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function Bars({ rows }) {
  const total = Math.max(1, rows.reduce((acc, r) => acc + r.count, 0));
  const max = Math.max(1, ...rows.map((r) => r.count));
  if (!rows.length) return <p className="muted">No data yet.</p>;
  return rows.map((r) => (
    <div className="bar-row" key={r.label}>
      <span>{r.label}</span>
      <div className="meter-track" role="progressbar" aria-valuenow={r.count} aria-valuemin={0} aria-valuemax={max} aria-label={r.label}>
        <div className="meter" style={{ width: `${(r.count / max) * 100}%` }} />
      </div>
      <b>{r.count} <span className="muted" style={{ fontWeight: 400, fontSize: '0.75rem' }}>({Math.round((r.count / total) * 100)}%)</span></b>
    </div>
  ));
}

function MonthlyChart({ monthly }) {
  const [showTable, setShowTable] = useState(false);
  const [hoverIdx, setHoverIdx] = useState(null);

  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const hit = (monthly || []).find((m) => m._id.y === d.getFullYear() && m._id.m === d.getMonth() + 1);
    return { label: `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`, short: MONTHS[d.getMonth()], count: hit ? hit.count : 0 };
  });

  const max = Math.max(1, ...months.map((m) => m.count));
  const W = 400;
  const H = 165;
  const pad = 28;
  const pts = months.map((m, i) => [pad + (i * (W - pad * 2)) / 5, H - pad - (m.count / max) * (H - pad * 2)]);
  const areaPts = `${pts[0][0]},${H - pad} ${pts.map((p) => p.join(',')).join(' ')} ${pts[pts.length - 1][0]},${H - pad}`;

  return (
    <div>
      <div className="row between" style={{ marginBottom: 12 }}>
        <h3 style={{ margin: 0 }}>Ideas per month (6m)</h3>
        <button type="button" className="btn small secondary" onClick={() => setShowTable((v) => !v)}>
          {showTable ? 'Show Chart' : 'Data Table'}
        </button>
      </div>

      {showTable ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Month</th><th>Ideas Submitted</th></tr></thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.label}><td>{m.label}</td><td><b>{m.count}</b></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} aria-label="Ideas submitted per month over the last six months" style={{ width: '100%', maxWidth: 540 }}>
          <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke="var(--border)" strokeWidth="1" />
          <polygon fill="var(--primary)" fillOpacity="0.12" points={areaPts} />
          <polyline fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={pts.map((p) => p.join(',')).join(' ')} />
          {pts.map((p, i) => (
            <g
              key={months[i].label}
              tabIndex={0}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              onFocus={() => setHoverIdx(i)}
              onBlur={() => setHoverIdx(null)}
              aria-label={`${months[i].label}: ${months[i].count} ideas`}
              style={{ cursor: 'pointer' }}
            >
              <circle
                cx={p[0]}
                cy={p[1]}
                r={hoverIdx === i ? 7 : 5}
                fill="var(--amber)"
                stroke="var(--primary)"
                strokeWidth="2.5"
              />
              <text x={p[0]} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">{months[i].short}</text>
              <text x={p[0]} y={p[1] - 11} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text)">{months[i].count}</text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { data: s, loading, error, reload } = useFetch('/admin/stats', true);

  return (
    <>
      <div className="row between" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0 }}>Dashboard</h1>
          <p className="muted" style={{ margin: 0 }}>Department of MCA innovation portal overview</p>
        </div>
        <div className="row">
          <Link to="/admin/analytics" className="btn small"><Icons.BarChart size={16} /> Analytics &amp; CSV</Link>
          <Link to="/admin/campus" className="btn small amber"><Icons.Trophy size={16} /> Monthly project & registrations</Link>
          <Link to="/admin/projects" className="btn small"><Icons.Plus size={15} /> Manage Projects</Link>
          <Link to="/admin/events" className="btn small secondary"><Icons.Calendar size={15} /> Events</Link>
          <Link to="/admin/ideas" className="btn small amber"><Icons.Lightbulb size={15} /> Review Ideas</Link>
        </div>
      </div>

      <Loader loading={loading} error={error} onRetry={reload} variant="table" count={4}>
        {s && (
          <>
            <div className="kpis">
              <Link className="kpi" to="/admin/campus" style={{color:'inherit'}}><b>{s.registrations ?? '–'}</b><small>Event registrations →</small></Link>
              <div className="kpi"><b>{s.projects}</b><small>Total Projects</small></div>
              <div className="kpi"><b>{s.apps}</b><small>Published Apps</small></div>
              <div className="kpi"><b>{s.ideas}</b><small>Ideas Received</small></div>
              <div className="kpi"><b>{s.events}</b><small>Events</small></div>
              <div className="kpi"><b>{s.awards}</b><small>Achievements</small></div>
              <div className="kpi"><b>{s.feedback}</b><small>Total Reviews</small></div>
              <Link to="/admin/ideas" className={`kpi${s.pendingIdeas ? ' alert-kpi' : ''}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                <b>{s.pendingIdeas}</b>
                <small>{s.pendingIdeas ? 'Action needed · Pending ideas →' : 'All ideas reviewed'}</small>
              </Link>
              <Link to="/admin/feedback" className={`kpi${s.pendingFeedback ? ' alert-kpi' : ''}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                <b>{s.pendingFeedback}</b>
                <small>{s.pendingFeedback ? 'Action needed · Pending feedback →' : 'All feedback moderated'}</small>
              </Link>
            </div>

            <div className="grid-two">
              <div className="panel"><MonthlyChart monthly={s.monthly} /></div>
              <div className="panel">
                <h2 style={{ marginBottom: 14, fontSize: '1.05rem' }}>Projects by category</h2>
                <Bars rows={(s.byCategory || []).map((c) => ({ label: c._id || 'Other', count: c.count }))} />
              </div>
              <div className="panel">
                <h2 style={{ marginBottom: 14, fontSize: '1.05rem' }}>Ideas by status</h2>
                <Bars rows={(s.byStatus || []).map((c) => ({ label: c._id || 'Other', count: c.count }))} />
              </div>
            </div>
          </>
        )}
      </Loader>
    </>
  );
}
