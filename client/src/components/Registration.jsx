import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Registration({ event }) {
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(null);
  const deadline = Date.parse(event.closesAt);
  const open = deadline > now && done === null && event.registered < event.capacity;
  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [open]);
  const seconds = Math.ceil((deadline - now) / 1000);
  const remaining = done ?? event.capacity - event.registered;
  async function register(e) {
    e.preventDefault();
    if (!open || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const body = Object.fromEntries(new FormData(e.currentTarget));
      const result = await api('/events/' + event._id + '/register', { method:'POST', body });
      setDone(result.remaining);
    } catch (err) {
      setMessage(err.message);
    } finally { setBusy(false); }
  }
  return <div className="stack">
    <strong>{remaining} of {event.capacity} seats left</strong>
    {done !== null ? <p role="status">Your seat is confirmed.</p> : open ? <>
      <small>Closes {event.deadline.replace('T',' ')} IST · {Math.floor(seconds/86400)}d {Math.floor(seconds/3600)%24}h {Math.floor(seconds/60)%60}m {seconds%60}s</small>
      <details>
        <summary style={{cursor:'pointer',fontWeight:700,paddingBlock:12}}>Reserve a seat</summary>
        <form className="stack" onSubmit={register}>
          <label className="field">Name<input name="name" autoComplete="name" maxLength={100} required /></label>
          <label className="field">Email<input name="email" type="email" autoComplete="email" maxLength={150} required /></label>
          <small>Administrators use your name and email for this event’s attendance list.</small>
          <button className="btn" disabled={busy}>{busy ? 'Registering…' : 'Confirm registration'}</button>
        </form>
      </details>
    </> : <span>{remaining === 0 ? 'Fully booked' : 'Registration closed'}</span>}
    {message && <p role="alert">{message}</p>}
  </div>;
}
