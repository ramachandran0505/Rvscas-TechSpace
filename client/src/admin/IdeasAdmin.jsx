import { useMemo, useState } from 'react';
import { api, useFetch, fmtDate } from '../api';
import { Empty, Loader, Modal, Tags } from '../components/Common';
import { Icons } from '../components/Icons';
import { useToast } from '../components/Toast';

const STATUSES = ['Submitted', 'Under Review', 'Approved', 'In Progress', 'Completed', 'Rejected'];

export default function IdeasAdmin() {
  const { toast, confirm } = useToast();
  const [filter, setFilter] = useState('');
  const [q, setQ] = useState('');
  const [sortBy, setSortBy] = useState({ key: 'createdAt', dir: -1 });
  const [selectedIds, setSelectedIds] = useState([]);

  const { data, loading, error, reload } = useFetch(`/ideas${filter ? `?status=${encodeURIComponent(filter)}` : ''}`, true);
  const [sel, setSel] = useState(null);
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = (data || []).filter((i) =>
      !term || `${i.title} ${i.submittedBy} ${i.email} ${i.domain}`.toLowerCase().includes(term)
    );
    list.sort((a, b) => {
      const av = a[sortBy.key] || '';
      const bv = b[sortBy.key] || '';
      if (sortBy.key === 'createdAt') return (new Date(av) - new Date(bv)) * sortBy.dir;
      return String(av).localeCompare(String(bv), undefined, { numeric: true }) * sortBy.dir;
    });
    return list;
  }, [data, q, sortBy]);

  const toggleSort = (key) => {
    setSortBy((s) => (s.key === key ? { key, dir: -s.dir } : { key, dir: 1 }));
  };

  const open = (i) => {
    setSel(i);
    setStatus(i.status);
    setNote(i.adminNote || '');
    setErr('');
  };

  const closeReview = async () => {
    if (!sel) return;
    const dirty = status !== sel.status || note !== (sel.adminNote || '');
    if (dirty) {
      const ok = await confirm({ title: 'Discard unsaved changes?', message: 'You modified the status or note without saving.', confirmLabel: 'Discard' });
      if (!ok) return;
    }
    setSel(null);
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    setErr('');
    try {
      await api(`/ideas/${sel._id}`, { method: 'PATCH', body: { status, adminNote: note.trim() }, auth: true });
      toast('Idea updated', 'ok');
      setSel(null);
      reload();
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };

  const remove = async () => {
    const ok = await confirm({ title: 'Delete idea', message: `Delete "${sel.title}" permanently?`, confirmLabel: 'Delete' });
    if (!ok) return;
    setBusy(true);
    try {
      await api(`/ideas/${sel._id}`, { method: 'DELETE', auth: true });
      setSelectedIds((prev) => prev.filter((x) => x !== sel._id));
      toast('Idea deleted', 'ok');
      setSel(null);
      reload();
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };

  const bulkDelete = async () => {
    if (busy || !selectedIds.length) return;
    const ok = await confirm({ title: 'Delete selected ideas', message: `Delete ${selectedIds.length} selected ideas permanently?`, confirmLabel: 'Delete all' });
    if (!ok) return;
    setBusy(true);
    try {
      await Promise.all(selectedIds.map((id) => api(`/ideas/${id}`, { method: 'DELETE', auth: true })));
      toast(`Deleted ${selectedIds.length} ideas`, 'ok');
      setSelectedIds([]);
      reload();
    } catch (e) {
      toast(e.message, 'err');
    }
    setBusy(false);
  };

  const toggleRow = (id) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const allChecked = rows.length > 0 && rows.every((r) => selectedIds.includes(r._id));

  return (
    <>
      <div className="row between" style={{ marginBottom: 14 }}>
        <h1 style={{ margin: 0 }}>Student Ideas</h1>
        {selectedIds.length > 0 && (
          <button type="button" className="btn small danger" disabled={busy} onClick={bulkDelete}>
            <Icons.Trash size={15} /> Delete selected ({selectedIds.length})
          </button>
        )}
      </div>

      <div className="field" style={{ maxWidth: 420 }}>
        <label htmlFor="idea-q" className="sr-only">Search ideas</label>
        <input id="idea-q" type="search" placeholder="Search title, student, email, domain…" value={q} onChange={(e) => { setQ(e.target.value); setSelectedIds([]); }} />
      </div>

      <div className="filters" role="group" aria-label="Filter by status">
        <button type="button" className={`chip${!filter ? ' on' : ''}`} onClick={() => { setFilter(''); setSelectedIds([]); }}>All</button>
        {STATUSES.map((s) => (
          <button key={s} type="button" className={`chip${filter === s ? ' on' : ''}`} onClick={() => { setFilter(s); setSelectedIds([]); }}>{s}</button>
        ))}
      </div>

      <Loader loading={loading} error={error} onRetry={() => { setSelectedIds([]); reload(); }} variant="table">
        {!rows.length ? (
          <Empty title="No ideas found" text="No student ideas match the current filter." />
        ) : (
          <div className="table-wrap resp-table">
            <table>
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      aria-label="Select all ideas"
                      checked={allChecked}
                      onChange={(e) => setSelectedIds(e.target.checked ? rows.map((r) => r._id) : [])}
                    />
                  </th>
                  {[
                    ['title', 'Title'],
                    ['submittedBy', 'By'],
                    ['domain', 'Domain'],
                    ['status', 'Status'],
                    ['createdAt', 'Date'],
                  ].map(([k, lbl]) => (
                    <th key={k} aria-sort={sortBy.key === k ? (sortBy.dir === 1 ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className="sort-btn" onClick={() => toggleSort(k)}>{lbl}</button>
                    </th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i._id}>
                    <td data-label="Select">
                      <input type="checkbox" aria-label={`Select ${i.title}`} checked={selectedIds.includes(i._id)} onChange={() => toggleRow(i._id)} />
                    </td>
                    <td data-label="Title"><b>{i.title}</b></td>
                    <td data-label="Submitted By">{i.submittedBy}<br /><span className="muted">{i.email}</span></td>
                    <td data-label="Domain">{i.domain}</td>
                    <td data-label="Status"><span className={`tag ${i.status === 'Rejected' ? 'err' : i.status === 'Completed' || i.status === 'Approved' ? 'ok' : 'amber'}`}>{i.status}</span></td>
                    <td data-label="Date">{fmtDate(i.createdAt)}</td>
                    <td data-label="Actions">
                      <button type="button" className="btn small" onClick={() => open(i)}>Review</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Loader>

      {sel && (
        <Modal
          onClose={closeReview}
          label="Review Idea"
          footer={
            <>
              <button type="button" className="btn danger" onClick={remove} disabled={busy}>Delete</button>
              <button type="button" className="btn secondary" onClick={closeReview} disabled={busy}>Close</button>
              <button type="button" className="btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            </>
          }
        >
          <h2 style={{ marginBottom: 8, fontSize: '1.1rem' }}>{sel.title}</h2>
          <p><b>Problem:</b> {sel.problem}</p>
          {sel.solution && <p><b>Solution:</b> {sel.solution}</p>}
          <Tags items={sel.techStack} />
          <p className="muted" style={{ marginTop: 12 }}>
            {sel.submittedBy} · {sel.email} · {sel.batch || 'No batch'}
          </p>
          <p className="muted">Idea ID: <code>{sel._id}</code></p>
          {err && <div className="alert err" role="alert">{err}</div>}
          <div className="field">
            <label htmlFor="st">Status</label>
            <select id="st" value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="nt">Faculty note (visible to student in tracker)</label>
            <textarea id="nt" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </Modal>
      )}
    </>
  );
}
