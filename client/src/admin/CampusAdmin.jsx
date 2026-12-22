import { useState } from 'react';
import { useFetch, api } from '../api';
import { Loader } from '../components/Common';

function Selection({ month, projects }) {
  const path = '/admin/monthly/' + month;
  const { data, loading, error, reload } = useFetch(path, true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const choice = data?.choice;
  async function save(body) {
    if (busy || (!body && !window.confirm('Remove this month’s selection?'))) return;
    setBusy(true);
    setStatus('');
    try {
      await api(path, { method: body ? 'PUT' : 'DELETE', auth:true, body });
      setStatus(body ? 'Selection saved.' : 'Selection removed.');
      reload();
    } catch (err) { setStatus(err.message); }
    finally { setBusy(false); }
  }
  return <>
    <Loader loading={loading} error={error} onRetry={reload} count={1}>
      <form className="stack" onSubmit={e => { e.preventDefault(); save(Object.fromEntries(new FormData(e.currentTarget))); }}>
        <label className="field">Project
          <select name="project" required defaultValue={choice?.project?._id || ''}>
            <option value="">Choose a student project</option>
            {projects.map(p => <option key={p._id} value={p._id}>{p.title} · {p.batch || p.team?.join(', ')}</option>)}
          </select>
        </label>
        <label className="field">Why was it selected?
          <textarea name="reason" maxLength={240} required defaultValue={choice?.reason || ''} />
        </label>
        <div className="row">
          <button className="btn" disabled={busy}>Save selection</button>
          {choice && <button className="btn secondary" disabled={busy} type="button" onClick={() => save()}>Remove</button>}
        </div>
      </form>
    </Loader>
    <div role="status">{status}</div>
  </>;
}

function Roster({ id }) {
  const {data,loading,error,reload} = useFetch('/admin/roster/' + id,true);
  return <Loader loading={loading} error={error} onRetry={reload} count={1}>
    <div className="stack">
      {!data?.length && <p>No registrations yet.</p>}
      {data?.map(r => <div key={r.email} style={{overflowWrap:'anywhere'}}><b>{r.name}</b><br/>{r.email}</div>)}
    </div>
  </Loader>;
}

export default function CampusAdmin() {
  const [month,setMonth] = useState(() => new Date(Date.now()+330*60000).toISOString().slice(0,7));
  const [selected,setSelected] = useState('');
  const projects = useFetch('/projects');
  const events = useFetch('/events');
  const active = (events.data || []).filter(e => e.capacity);
  return <div className="stack">
    <h1>Recognition & registrations</h1>
    <section className="panel stack">
      <h2>Project of the Month</h2>
      <p>One project appears on the homepage each month, using Indian Standard Time.</p>
      <label className="field">Award month<input type="month" min="2000-01" max="2099-12" value={month} onChange={e => setMonth(e.target.value)} /></label>
      <Loader loading={projects.loading} error={projects.error} onRetry={projects.reload} count={1}>
        {/^20\d\d-(0[1-9]|1[0-2])$/.test(month) && <Selection key={month} month={month} projects={projects.data || []} />}
      </Loader>
    </section>
    <section className="panel stack">
      <h2>Event registrations</h2>
      <p>Set a capacity and deadline in Events to enable booking. Deleting an event also removes its attendance list.</p>
      <button className="btn secondary" onClick={() => {setSelected('');events.reload();}}>Refresh counts</button>
      <Loader loading={events.loading} error={events.error} onRetry={events.reload} count={1}>
        {!active.length && <p>No events with internal registration.</p>}
        {active.map(e => <div className="stack" key={e._id}>
          <h3>{e.title}</h3>
          <span>{e.registered || 0} / {e.capacity} registered · {e.capacity - (e.registered || 0)} left</span>
          <progress max={e.capacity} value={e.registered || 0} aria-label={e.title + ' registrations'} style={{width:'100%'}} />
          <button className="btn secondary" aria-expanded={selected===e._id} onClick={() => setSelected(selected===e._id ? '' : e._id)}>{selected===e._id ? 'Hide' : 'View'} participants</button>
          {selected===e._id && <Roster id={selected}/>}
        </div>)}
      </Loader>
    </section>
  </div>;
}
