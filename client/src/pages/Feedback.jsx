import { useState } from 'react';
import { api, useFetch } from '../api';
import { Avatar, Empty, Loader, PageHero, Stars } from '../components/Common';
import { Icons } from '../components/Icons';
import { Seo } from '../components/Seo';
import { useToast } from '../components/Toast';

export default function Feedback() {
  const { data, loading, error, reload } = useFetch('/feedback');
  const { toast } = useToast();
  const [form, setForm] = useState({ name: '', batch: '', rating: '', message: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => {
    setForm((prev) => ({ ...prev, [k]: e.target.value }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.rating) next.rating = 'Choose a rating.';
    if (!form.name.trim()) next.name = 'Please enter your name.';
    if (!form.message.trim() || form.message.trim().length < 10) {
      next.message = 'Please share at least 10 characters of feedback.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy || !validate()) return;
    setBusy(true);
    setStatus({ type: '', text: '' });
    try {
      await api('/feedback', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          batch: form.batch.trim(),
          rating: Number(form.rating),
          message: form.message.trim(),
        },
      });
      setStatus({ type: 'ok', text: 'Thank you! Your feedback has been submitted and will appear once approved by faculty.' });
      toast('Feedback submitted!', 'ok');
      setForm({ name: '', batch: '', rating: '', message: '' });
      setErrors({});
    } catch (err) {
      setStatus({ type: 'err', text: err.message });
      toast(err.message, 'err');
    }
    setBusy(false);
  };

  return (
    <>
      <Seo
        title="Student Feedback"
        path="/feedback"
        description="Read verified student reviews and share your feedback about the Department of MCA at RVSCAS."
      />
      <PageHero
        title="Student Feedback"
        subtitle="Real perspectives from our students. Help us improve and inspire future batches."
      />
      <div className="container section">
        <div className="row" style={{marginBottom:20, flexWrap:'wrap'}}>
          <button className="btn" onClick={() => document.getElementById('review-form')?.focus()}>Write a review</button>
          <a className="btn secondary" href={import.meta.env.BASE_URL + 'website-feedback'}>Private website suggestion</a>
        </div>
        <div className="grid-two">
          <div>
            <div className="panel center" style={{ marginBottom: 20 }}>
              <div style={{ fontSize: '2.6rem', fontWeight: 800, lineHeight: 1.1 }}>{data?.average || '–'}</div>
              <div style={{ marginBlock: 8 }}><Stars value={data?.average || 0} /></div>
              <p className="muted" style={{ margin: 0 }}>Based on {data?.count || 0} approved reviews</p>
            </div>

            <Loader loading={loading} error={error} onRetry={reload} count={3}>
              {!data?.items?.length ? (
                <Empty title="No reviews published yet" text="Be the first to share your experience using the form." />
              ) : (
                <div className="stack">
                  {data.items.map((f) => (
                    <article className="card" key={f._id}>
                      <div className="body">
                        <Stars value={f.rating} />
                        <p style={{ fontStyle: 'italic', margin: 0 }}>“{f.message}”</p>
                        <div className="row nowrap">
                          <Avatar name={f.name} />
                          <div>
                            <b>{f.name}</b>
                            <div className="muted" style={{ fontSize: '0.85rem' }}>{f.batch || 'MCA Student'}</div>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </Loader>
          </div>

          <form id="review-form" tabIndex={-1} aria-label="Department review" style={{scrollMarginTop:'calc(var(--header-h) + 1rem)'}} className="panel" onSubmit={submit} noValidate>
            <h2>Share Your Feedback</h2>
            <p className="muted">If approved, your name, batch, rating and review will appear publicly.</p>
            {status.text && (
              <div className={`alert ${status.type}`} role="status" aria-live="polite">
                {status.type === 'ok' ? <Icons.Check size={18} /> : <Icons.AlertCircle size={18} />}
                <span>{status.text}</span>
              </div>
            )}

            <div className="field">
              <label htmlFor="fn">Your name *</label>
              <input
                id="fn"
                required
                maxLength={100}
                autoComplete="name"
                enterKeyHint="next"
                value={form.name}
                onChange={set('name')}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'fn-err' : undefined}
              />
              {errors.name && <div id="fn-err" className="field-err">{errors.name}</div>}
            </div>

            <div className="grid2">
              <div className="field">
                <label htmlFor="fb">Batch</label>
                <input
                  id="fb"
                  placeholder="MCA 2025-27"
                  maxLength={50}
                  enterKeyHint="next"
                  value={form.batch}
                  onChange={set('batch')}
                />
              </div>
              <div className="field">
                <label htmlFor="fr">Rating *</label>
                <select id="fr" required aria-invalid={!!errors.rating} aria-describedby={errors.rating ? 'rating-error' : undefined} value={form.rating} onChange={set('rating')}>
                  <option value="" disabled>Select rating</option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} {n === 1 ? 'Star' : 'Stars'}</option>
                  ))}
                </select>
                {errors.rating && <div className="field-err" id="rating-error" role="alert">{errors.rating}</div>}
              </div>
            </div>

            <div className="field">
              <label htmlFor="fm">Your feedback *</label>
              <textarea
                id="fm"
                required
                maxLength={1000}
                value={form.message}
                onChange={set('message')}
                aria-invalid={!!errors.message}
                aria-describedby={errors.message ? 'fm-err fm-count' : 'fm-count'}
              />
              <div className="field-meta">
                <span>{errors.message ? <span id="fm-err" className="field-err">{errors.message}</span> : 'Minimum 10 characters'}</span>
                <span id="fm-count">{form.message.length}/1000</span>
              </div>
            </div>

            <button type="submit" className="btn" disabled={busy} style={{ width: '100%' }}>
              {busy ? <><Icons.Spinner size={17} /> Submitting…</> : 'Submit Feedback'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
