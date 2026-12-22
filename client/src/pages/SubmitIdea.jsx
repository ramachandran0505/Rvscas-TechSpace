import { useState } from 'react';
import { api } from '../api';
import { PageHero, splitList } from '../components/Common';
import { Icons } from '../components/Icons';
import { Seo } from '../components/Seo';
import { useToast } from '../components/Toast';

const DOMAINS = ['Web', 'Mobile', 'AI/ML', 'IoT', 'Cloud', 'Cybersecurity', 'Data Science', 'Blockchain', 'Other'];
const FLOW = ['Submitted', 'Under Review', 'Approved', 'In Progress', 'Completed'];

const empty = {
  title: '',
  problem: '',
  solution: '',
  domain: 'Web',
  techStack: '',
  submittedBy: '',
  email: '',
  batch: '',
};

export default function SubmitIdea() {
  const { toast } = useToast();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [created, setCreated] = useState(null);

  const [track, setTrack] = useState({ id: '', email: '' });
  const [trackBusy, setTrackBusy] = useState(false);
  const [tracked, setTracked] = useState(null);
  const [trackErr, setTrackErr] = useState('');

  const set = (k) => (e) => {
    setForm((prev) => ({ ...prev, [k]: e.target.value }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.title.trim() || form.title.trim().length < 4) next.title = 'Enter a descriptive title (at least 4 characters).';
    if (!form.problem.trim() || form.problem.trim().length < 15) next.problem = 'Describe the problem in at least 15 characters.';
    if (!form.submittedBy.trim()) next.submittedBy = 'Please enter your full name.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address so you can track status.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy || !validate()) return;
    setBusy(true);
    setMsg('');
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        problem: form.problem.trim(),
        solution: form.solution.trim(),
        submittedBy: form.submittedBy.trim(),
        email: form.email.trim(),
        batch: form.batch.trim(),
        techStack: splitList(form.techStack),
      };
      const res = await api('/ideas', {
        method: 'POST',
        body: payload,
      });
      setCreated({ id: res.id, email: payload.email, title: payload.title });
      setTrack({ id: res.id, email: payload.email });
      setForm(empty);
      setErrors({});
      toast('Idea submitted! Save your Idea ID.', 'ok');
    } catch (err) {
      setMsg(err.message);
      toast(err.message, 'err');
    }
    setBusy(false);
  };

  const copyId = async () => {
    if (!created?.id) return;
    try {
      await navigator.clipboard.writeText(created.id);
      toast('Idea ID copied to clipboard!', 'ok');
    } catch {
      toast('Could not copy automatically—please select and copy the ID.', 'err');
    }
  };

  const doTrack = async (e) => {
    e.preventDefault();
    if (trackBusy) return;
    setTracked(null);
    setTrackErr('');
    const cleanId = track.id.trim();
    const cleanEmail = track.email.trim();
    if (!cleanId || !cleanEmail) {
      setTrackErr('Enter both your Idea ID and the email used during submission.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setTrackErr('Enter a valid email address.');
      return;
    }
    setTrackBusy(true);
    try {
      const data = await api(`/ideas/track/${encodeURIComponent(cleanId)}?email=${encodeURIComponent(cleanEmail)}`);
      setTracked(data);
    } catch (err) {
      setTrackErr(err.message);
    }
    setTrackBusy(false);
  };

  return (
    <>
      <Seo
        title="Submit & Track Idea"
        path="/submit-idea"
        description="Pitch a project idea to the Department of MCA at RVSCAS and track faculty review status online."
      />
      <PageHero
        title="Submit & Track Your Idea"
        subtitle="Share a real-world problem and your proposed solution. Faculty mentors will review and guide you."
      />
      <div className="container section">
        <div className="grid-two">
          <div>
            {created ? (
              <div className="panel">
                <div className="alert ok" role="status" aria-live="polite">
                  <Icons.Check size={20} />
                  <div>
                    <b>Idea submitted successfully!</b>
                    <div style={{ fontSize: '0.88rem' }}>{created.title}</div>
                  </div>
                </div>
                <p>Save this Idea ID to check faculty review progress anytime:</p>
                <div className="panel" style={{ background: 'var(--surface-2)', padding: 14, marginBottom: 14 }}>
                  <div className="row between">
                    <code style={{ fontSize: '1.05rem', userSelect: 'all', wordBreak: 'break-all' }}>{created.id}</code>
                    <button type="button" className="btn small amber" onClick={copyId}>
                      <Icons.Copy size={15} /> Copy Idea ID
                    </button>
                  </div>
                </div>
                <p className="muted">
                  We pre-filled the tracker on this page with your ID and email (<b>{created.email}</b>).
                </p>
                <div className="row">
                  <button type="button" className="btn" onClick={() => setCreated(null)}>
                    Submit another idea
                  </button>
                </div>
              </div>
            ) : (
              <form className="panel" onSubmit={submit} noValidate>
                <h2>New Project Idea</h2>
                <p className="muted">Fields marked with * are required.</p>
                {msg && (
                  <div className="alert err" role="alert">
                    <Icons.AlertCircle size={18} />
                    <span>{msg}</span>
                  </div>
                )}

                <div className="field">
                  <label htmlFor="t">Idea title *</label>
                  <input
                    id="t"
                    required
                    maxLength={150}
                    enterKeyHint="next"
                    placeholder="e.g., Campus Bus Live Tracker"
                    value={form.title}
                    onChange={set('title')}
                    aria-invalid={!!errors.title}
                    aria-describedby={errors.title ? 't-err t-count' : 't-count'}
                  />
                  <div className="field-meta">
                    <span>{errors.title && <span id="t-err" className="field-err">{errors.title}</span>}</span>
                    <span id="t-count">{form.title.length}/150</span>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="p">Problem it solves *</label>
                  <textarea
                    id="p"
                    required
                    maxLength={3000}
                    placeholder="Describe who faces this problem and why it matters…"
                    value={form.problem}
                    onChange={set('problem')}
                    aria-invalid={!!errors.problem}
                    aria-describedby={errors.problem ? 'p-err p-count' : 'p-count'}
                  />
                  <div className="field-meta">
                    <span>{errors.problem && <span id="p-err" className="field-err">{errors.problem}</span>}</span>
                    <span id="p-count">{form.problem.length}/3000</span>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="s">Your proposed solution</label>
                  <textarea
                    id="s"
                    maxLength={3000}
                    placeholder="Outline the features, workflow, or architecture…"
                    value={form.solution}
                    onChange={set('solution')}
                    aria-describedby="s-count"
                  />
                  <div className="field-meta">
                    <span>Optional but helpful for faster approval</span>
                    <span id="s-count">{form.solution.length}/3000</span>
                  </div>
                </div>

                <div className="grid2">
                  <div className="field">
                    <label htmlFor="d">Domain</label>
                    <select id="d" value={form.domain} onChange={set('domain')}>
                      {DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="ts">Tech stack</label>
                    <input
                      id="ts"
                      placeholder="React, Node, MongoDB"
                      enterKeyHint="next"
                      value={form.techStack}
                      onChange={set('techStack')}
                    />
                    <div className="hint">Comma separated</div>
                  </div>
                </div>

                <div className="grid2">
                  <div className="field">
                    <label htmlFor="n">Your name *</label>
                    <input
                      id="n"
                      required
                      maxLength={100}
                      autoComplete="name"
                      enterKeyHint="next"
                      value={form.submittedBy}
                      onChange={set('submittedBy')}
                      aria-invalid={!!errors.submittedBy}
                      aria-describedby={errors.submittedBy ? 'n-err' : undefined}
                    />
                    {errors.submittedBy && <div id="n-err" className="field-err">{errors.submittedBy}</div>}
                  </div>
                  <div className="field">
                    <label htmlFor="e">Email *</label>
                    <input
                      id="e"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      enterKeyHint="next"
                      required
                      maxLength={150}
                      value={form.email}
                      onChange={set('email')}
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? 'e-err' : undefined}
                    />
                    {errors.email && <div id="e-err" className="field-err">{errors.email}</div>}
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="b">Batch</label>
                  <input
                    id="b"
                    placeholder="MCA 2025-27"
                    enterKeyHint="done"
                    value={form.batch}
                    onChange={set('batch')}
                  />
                </div>

                <button type="submit" className="btn" disabled={busy} style={{ width: '100%' }}>
                  {busy ? <><Icons.Spinner size={17} /> Submitting Idea…</> : <><Icons.Lightbulb size={17} /> Submit Idea</>}
                </button>
              </form>
            )}
          </div>

          <div className="panel">
            <h2>Track Your Idea</h2>
            <p className="muted">Enter your Idea ID and the email you submitted with to check current review status.</p>
            <form onSubmit={doTrack} noValidate>
              <div className="field">
                <label htmlFor="ti">Idea ID</label>
                <input
                  id="ti"
                  required
                  placeholder="Paste your 24-character Idea ID"
                  enterKeyHint="next"
                  aria-invalid={!!trackErr}
                  aria-describedby={trackErr ? 'track-err' : undefined}
                  value={track.id}
                  onChange={(e) => setTrack({ ...track, id: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="te">Email used</label>
                <input
                  id="te"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  enterKeyHint="search"
                  required
                  aria-invalid={!!trackErr}
                  aria-describedby={trackErr ? 'track-err' : undefined}
                  value={track.email}
                  onChange={(e) => setTrack({ ...track, email: e.target.value })}
                />
              </div>
              <button type="submit" className="btn secondary" disabled={trackBusy} style={{ width: '100%' }}>
                {trackBusy ? <><Icons.Spinner size={16} /> Checking…</> : 'Check Status'}
              </button>
            </form>

            {trackErr && (
              <div id="track-err" className="alert err" style={{ marginTop: 16, marginBottom: 0 }} role="alert">
                <Icons.AlertCircle size={18} />
                <span>{trackErr}</span>
              </div>
            )}

            {tracked && (
              <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }} aria-live="polite">
                <h3 style={{ marginBottom: 8 }}>{tracked.title}</h3>
                {tracked.status === 'Rejected' ? (
                  <span className="tag err">Status: Not Approved / Rejected</span>
                ) : (
                  <div className="timeline" role="list" aria-label="Idea progress stages">
                    {FLOW.map((s, i) => {
                      const done = FLOW.indexOf(tracked.status) >= i;
                      return (
                        <span key={s} role="listitem" className={`step${done ? ' done' : ''}`}>
                          {done && <Icons.Check size={13} />} {s}
                        </span>
                      );
                    })}
                  </div>
                )}
                {tracked.adminNote && (
                  <div className="alert info" style={{ marginTop: 12, marginBottom: 0 }}>
                    <Icons.Info size={18} />
                    <div><b>Faculty note:</b> {tracked.adminNote}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
