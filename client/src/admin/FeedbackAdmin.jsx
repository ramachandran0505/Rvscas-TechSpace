import { useMemo, useState } from 'react';
import { api, useFetch, fmtDate } from '../api';
import { Empty, Loader, Stars } from '../components/Common';
import { Icons } from '../components/Icons';
import { useToast } from '../components/Toast';

export default function FeedbackAdmin() {
  const { toast, confirm } = useToast();
  const { data, loading, error, reload } = useFetch('/admin/feedback', true);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data || []).filter((f) => {
      if (filter === 'pending' && f.approved) return false;
      if (filter === 'published' && !f.approved) return false;
      if (!term) return true;
      return `${f.name} ${f.batch || ''} ${f.message}`.toLowerCase().includes(term);
    });
  }, [data, filter, q]);

  const act = async (fn, successMsg) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      toast(successMsg, 'ok');
      reload();
    } catch (e) {
      toast(e.message, 'err');
    }
    setBusy(false);
  };

  const setApproved = (f, approved) =>
    act(() => api(`/feedback/${f._id}`, { method: 'PATCH', body: { approved }, auth: true }), approved ? 'Feedback approved' : 'Feedback hidden');

  const remove = async (f) => {
    const ok = await confirm({ title: 'Delete feedback', message: `Delete feedback from ${f.name}?`, confirmLabel: 'Delete' });
    if (!ok) return;
    await act(async () => {
      await api(`/feedback/${f._id}`, { method: 'DELETE', auth: true });
      setSelectedIds((p) => p.filter((x) => x !== f._id));
    }, 'Feedback deleted');
  };

  const bulkApprove = async () => {
    if (!selectedIds.length) return;
    const count = selectedIds.length;
    await act(async () => {
      await Promise.all(selectedIds.map((id) => api(`/feedback/${id}`, { method: 'PATCH', body: { approved: true }, auth: true })));
      setSelectedIds([]);
    }, `Approved ${count} reviews`);
  };

  const bulkDelete = async () => {
    if (!selectedIds.length) return;
    const count = selectedIds.length;
    const ok = await confirm({ title: 'Delete selected feedback', message: `Delete ${count} selected reviews permanently?`, confirmLabel: 'Delete all' });
    if (!ok) return;
    await act(async () => {
      await Promise.all(selectedIds.map((id) => api(`/feedback/${id}`, { method: 'DELETE', auth: true })));
      setSelectedIds([]);
    }, `Deleted ${count} reviews`);
  };

  const toggleRow = (id) => setSelectedIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const allChecked = rows.length > 0 && rows.every((r) => selectedIds.includes(r._id));

  return (
    <>
      <div className="row between" style={{ marginBottom: 14 }}>
        <div>
          <h1 style={{ margin: 0 }}>Feedback Moderation</h1>
          <p className="muted" style={{ margin: 0 }}>New feedback stays hidden until you approve it.</p>
        </div>
        {selectedIds.length > 0 && (
          <div className="row">
            <button type="button" className="btn small" disabled={busy} onClick={bulkApprove}>Approve ({selectedIds.length})</button>
            <button type="button" className="btn small danger" disabled={busy} onClick={bulkDelete}><Icons.Trash size={15} /> Delete ({selectedIds.length})</button>
          </div>
        )}
      </div>

      <div className="field" style={{ maxWidth: 400 }}>
        <label htmlFor="fb-q" className="sr-only">Search feedback</label>
        <input id="fb-q" type="search" placeholder="Search by student name, batch, or text…" value={q} onChange={(e) => { setQ(e.target.value); setSelectedIds([]); }} />
      </div>

      <div className="filters" role="group" aria-label="Filter feedback status">
        {[['all', 'All'], ['pending', 'Pending'], ['published', 'Published']].map(([k, lbl]) => (
          <button key={k} type="button" className={`chip${filter === k ? ' on' : ''}`} onClick={() => { setFilter(k); setSelectedIds([]); }}>{lbl}</button>
        ))}
      </div>

      <Loader loading={loading} error={error} onRetry={() => { setSelectedIds([]); reload(); }} variant="table">
        {!rows.length ? (
          <Empty title="No feedback entries" text="No feedback matches this filter." />
        ) : (
          <div className="table-wrap resp-table">
            <table>
              <thead>
                <tr>
                  <th><input type="checkbox" aria-label="Select all feedback" checked={allChecked} onChange={(e) => setSelectedIds(e.target.checked ? rows.map((r) => r._id) : [])} /></th>
                  <th>Student</th>
                  <th>Rating</th>
                  <th>Message</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((f) => (
                  <tr key={f._id}>
                    <td data-label="Select"><input type="checkbox" aria-label={`Select feedback from ${f.name}`} checked={selectedIds.includes(f._id)} onChange={() => toggleRow(f._id)} /></td>
                    <td data-label="Student"><b>{f.name}</b><br /><span className="muted">{f.batch || 'MCA'}</span></td>
                    <td data-label="Rating"><Stars value={f.rating} /></td>
                    <td data-label="Message" style={{ maxWidth: 340 }}>{f.message}</td>
                    <td data-label="Date">{fmtDate(f.createdAt)}</td>
                    <td data-label="Status"><span className={`tag ${f.approved ? 'ok' : 'amber'}`}>{f.approved ? 'Published' : 'Pending'}</span></td>
                    <td data-label="Actions">
                      <div className="row" style={{ gap: 6 }}>
                        <button type="button" className="btn small" disabled={busy} onClick={() => setApproved(f, !f.approved)}>
                          {f.approved ? 'Hide' : 'Approve'}
                        </button>
                        <button type="button" className="btn small danger" disabled={busy} onClick={() => remove(f)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Loader>
    </>
  );
}
