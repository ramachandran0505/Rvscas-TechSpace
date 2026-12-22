import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { PageHero } from '../components/Common';
import { Seo } from '../components/Seo';

export default function WebsiteFeedback() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const fields = new FormData(e.currentTarget);
    const message = fields.get('message').trim();
    if (message.length < 10) return setError('Please enter at least 10 characters.');
    setBusy(true);
    setError('');
    try {
      await api('/website-feedback', { method: 'POST', body: { category: fields.get('category'), message } });
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return <>
    <Seo title="Website Feedback" path="/website-feedback" description="Send a private suggestion about the MCA Tech Space website." />
    <PageHero title="Website Feedback" subtitle="What worked well? What could we improve?" />
    <div className="container section" style={{maxWidth:660}}>
      {sent ? <div role="status" className="panel stack">
        <h2>Thanks for helping us improve.</h2>
        <p>Your message was sent privately to the site administrators.</p>
        <Link to="/">Return home</Link>
      </div> : <form onSubmit={submit} className="panel stack">
        <h2>Send a private suggestion</h2>
        <p>Only site administrators can read this. Please leave out personal information and passwords.</p>
        <div className="field"><label htmlFor="topic">Topic</label>
          <select id="topic" name="category" required>
            {['Design','Mobile experience','Bug report','Feature request','Other'].map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="suggestion">Your message</label>
          <textarea id="suggestion" name="message" rows={6} required minLength={10} maxLength={1000}
            aria-describedby="note" placeholder="Which page were you on? What happened?" />
          <small id="note">10–1,000 characters</small>
        </div>
        {error && <div role="alert" className="alert err">{error}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send suggestion'}</button>
      </form>}
      <p style={{marginTop:20}}>Want to share your learning experience? <Link to="/feedback">Write a department review</Link></p>
    </div>
  </>;
}
