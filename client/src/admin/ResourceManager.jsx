import { useEffect, useMemo, useState } from 'react';
import { api, useFetch } from '../api';
import { Empty, Loader, Modal, splitList } from '../components/Common';
import { Icons, ResourceIcon } from '../components/Icons';
import { useToast } from '../components/Toast';

const PAGE_SIZE = 8;

const toForm = (fields, doc) => {
  const f = {};
  for (const fld of fields) {
    let v = doc?.[fld.name];
    if (fld.type === 'list') v = (v || []).join(', ');
    else if (fld.type === 'date') v = v ? String(v).slice(0, 10) : '';
    else if (fld.type === 'checkbox') v = !!v;
    else if (v === undefined || v === null) v = fld.type === 'select' ? fld.options[0] : '';
    f[fld.name] = v;
  }
  return f;
};

const toBody = (fields, form) => {
  const b = {};
  for (const fld of fields) {
    const v = form[fld.name];
    if (fld.type === 'list') b[fld.name] = splitList(v);
    else if (fld.type === 'number') b[fld.name] = v === '' ? null : Number(v);
    else if (fld.type === 'time' || fld.type === 'date') b[fld.name] = v || null;
    else if (typeof v === 'string') b[fld.name] = v.trim();
    else b[fld.name] = v;
  }
  return b;
};

function Field({ fld, value, err, onChange }) {
  const id = `f-${fld.name}`;
  const errId = `${id}-err`;
  const hintId = `${id}-hint`;
  const describedBy = [err ? errId : null, fld.hint ? hintId : null].filter(Boolean).join(' ') || undefined;
  const [imgErr, setImgErr] = useState(false);

  if (fld.type === 'checkbox') {
    return (
      <div className="field">
        <label className="row" style={{ gap: 8, margin: 0, cursor: 'pointer' }}>
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          <span>{fld.label}</span>
        </label>
      </div>
    );
  }
  return (
    <div className="field">
      <label htmlFor={id}>{fld.label}{fld.required && ' *'}</label>
      {fld.type === 'textarea' ? (
        <textarea id={id} required={fld.required} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!err} aria-describedby={describedBy} />
      ) : fld.type === 'select' ? (
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-describedby={describedBy}>{fld.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
      ) : (
        <input
          id={id}
          type={fld.type === 'list' ? 'text' : fld.type || 'text'}
          required={fld.required}
          placeholder={fld.placeholder}
          step={fld.step}
          min={fld.min}
          max={fld.max}
          value={value}
          aria-invalid={!!err}
          aria-describedby={describedBy}
          onChange={(e) => { setImgErr(false); onChange(e.target.value); }}
        />
      )}
      {err && <div id={errId} className="field-err">{err}</div>}
      {fld.hint && <div id={hintId} className="hint">{fld.hint}</div>}
      {fld.previewImage && value && !imgErr && (
        <img src={value} alt={`${fld.label} preview`} className="img-preview" onError={() => setImgErr(true)} />
      )}
    </div>
  );
}

export default function ResourceManager({ cfg }) {
  const { toast, confirm } = useToast();
  const { data, loading, error, reload } = useFetch(cfg.moderated ? `/admin/${cfg.path}` : `/${cfg.path}`, !!cfg.moderated);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [initialForm, setInitialForm] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const [q, setQ] = useState('');
  const [sortBy, setSortBy] = useState({ key: '', dir: 1 });
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);

  const col = (c) => (typeof c === 'string' ? { key: c, label: c } : { label: c.key, ...c });

  const open = (doc) => {
    const initial = toForm(cfg.fields, doc);
    setEditing(doc || 'new');
    setForm(initial);
    setInitialForm(initial);
    setFieldErrors({});
    setErr('');
  };

  const closeModal = async () => {
    const dirty = JSON.stringify(form) !== JSON.stringify(initialForm);
    if (dirty) {
      const ok = await confirm({ title: 'Unsaved changes', message: 'Discard changes to this form?', confirmLabel: 'Discard' });
      if (!ok) return;
    }
    setEditing(null);
  };

  const validate = () => {
    const next = {};
    for (const f of cfg.fields) {
      if (f.required && !String(form[f.name] || '').trim()) {
        next[f.name] = `${f.label} is required.`;
      }
      if (f.type === 'number' && form[f.name] !== '' && form[f.name] !== undefined && form[f.name] !== null) {
        const n = Number(form[f.name]);
        if (!Number.isFinite(n)) next[f.name] = `${f.label} must be a valid number.`;
        else if (f.min !== undefined && n < f.min) next[f.name] = `${f.label} must be at least ${f.min}.`;
        else if (f.max !== undefined && n > f.max) next[f.name] = `${f.label} must be at most ${f.max}.`;
      }
      if (cfg.moderated && f.type === 'url' && form[f.name]) {
        try {
          const url = new URL(form[f.name].trim());
          if (url.protocol !== 'https:' || url.username || url.password) next[f.name] = 'Use a public HTTPS link.';
        } catch { next[f.name] = 'Enter a valid HTTPS link.'; }
      }
      if (f.type === 'url' && form[f.name] && !/^(https?:\/\/[^\s]+|\/[^\s]*)$/i.test(String(form[f.name]).trim())) {
        next[f.name] = 'URL must start with http://, https://, or / with no spaces.';
      }
      if (f.type === 'email' && form[f.name] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form[f.name]).trim())) {
        next[f.name] = 'Enter a valid email address.';
      }
      if (f.type === 'tel' && form[f.name] && !/^[+\d\s()-]{6,25}$/.test(String(form[f.name]).trim())) {
        next[f.name] = 'Enter a valid phone number.';
      }
    }
    if (cfg.path === 'events' && (form.startTime || form.endTime)) {
      if (!form.startTime) next.startTime = 'Enter the start time.';
      if (!form.endTime || form.endTime <= form.startTime) next.endTime = 'Choose a later time on the same day.';
    }
    if (cfg.path === 'events') {
      if (form.capacity && form.registrationUrl) next.registrationUrl = 'Choose an external link or internal seats.';
      if (form.capacity && !form.deadline) next.deadline = 'Enter a deadline in IST.';
      if (!form.capacity && form.deadline) next.capacity = 'Enter seat capacity.';
      if (form.capacity && !Number.isInteger(Number(form.capacity))) next.capacity = 'Enter a whole number.';
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async (e) => {
    e.preventDefault();
    if (busy || !validate()) return;
    setBusy(true);
    setErr('');
    try {
      const body = toBody(cfg.fields, form);
      if (editing === 'new') {
        await api(`/${cfg.path}`, { method: 'POST', body, auth: true });
        toast(`${cfg.title} item created`, 'ok');
      } else {
        await api(`/${cfg.path}/${editing._id}`, { method: 'PUT', body, auth: true });
        toast(`${cfg.title} item updated`, 'ok');
      }
      setEditing(null);
      reload();
    } catch (e2) {
      setErr(e2.message);
    }
    setBusy(false);
  };

  const remove = async (doc) => {
    const ok = await confirm({ title: 'Delete item', message: cfg.path === 'events' ? 'Permanently delete this event and its participant list?' : 'Delete this item permanently?', confirmLabel: 'Delete' });
    if (!ok) return;
    try {
      await api(`/${cfg.path}/${doc._id}`, { method: 'DELETE', auth: true });
      setSelectedIds((p) => p.filter((x) => x !== doc._id));
      toast('Item deleted', 'ok');
      reload();
    } catch (e2) {
      toast(e2.message, 'err');
    }
  };

  const bulkDelete = async () => {
    if (!selectedIds.length) return;
    const ok = await confirm({ title: 'Delete selected items', message: `Delete ${selectedIds.length} selected items permanently?${cfg.path === "events" ? " Participant lists will also be deleted." : ""}`, confirmLabel: 'Delete all' });
    if (!ok) return;
    try {
      await Promise.all(selectedIds.map((id) => api(`/${cfg.path}/${id}`, { method: 'DELETE', auth: true })));
      toast(`Deleted ${selectedIds.length} items`, 'ok');
      setSelectedIds([]);
      reload();
    } catch (e2) {
      toast(e2.message, 'err');
    }
  };

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = (data || []).filter((row) =>
      !term || JSON.stringify(row).toLowerCase().includes(term)
    );
    if (sortBy.key) {
      list.sort((a, b) => {
        const av = a[sortBy.key];
        const bv = b[sortBy.key];
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sortBy.dir;
        return String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true }) * sortBy.dir;
      });
    }
    return list;
  }, [data, q, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const curPage = Math.min(page, totalPages);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);
  const pageRows = filtered.slice((curPage - 1) * PAGE_SIZE, curPage * PAGE_SIZE);

  const groupedFields = useMemo(() => {
    const map = new Map();
    for (const f of cfg.fields) {
      const g = f.group || 'Details';
      if (!map.has(g)) map.set(g, []);
      map.get(g).push(f);
    }
    return Array.from(map.entries());
  }, [cfg.fields]);

  const toggleRow = (id) => setSelectedIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const allChecked = pageRows.length > 0 && pageRows.every((r) => selectedIds.includes(r._id));

  return (
    <>
      <div className="row between" style={{ marginBottom: 16 }}>
        <div className="row" style={{ gap: 10 }}>
          <div className="ico-badge"><ResourceIcon name={cfg.icon} size={22} /></div>
          <h1 style={{ margin: 0 }}>{cfg.title}</h1>
        </div>
        <div className="row">
          {selectedIds.length > 0 && (
            <button type="button" className="btn small danger" onClick={bulkDelete}>
              <Icons.Trash size={15} /> Delete ({selectedIds.length})
            </button>
          )}
          <button type="button" className="btn" onClick={() => open()}>
            <Icons.Plus size={16} /> Add new
          </button>
        </div>
      </div>

      <div className="field" style={{ maxWidth: 400 }}>
        <label htmlFor={`search-${cfg.path}`} className="sr-only">Search {cfg.title}</label>
        <input
          id={`search-${cfg.path}`}
          type="search"
          placeholder={`Search ${cfg.title.toLowerCase()}…`}
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); setSelectedIds([]); }}
        />
      </div>

      <Loader loading={loading} error={error} onRetry={() => { setSelectedIds([]); reload(); }} variant="table">
        {!filtered.length ? (
          <Empty
            title={`No ${cfg.title.toLowerCase()} found`}
            text="Add a new item or clear your search query."
            action={<button type="button" className="btn" onClick={() => open()}><Icons.Plus size={16} /> Add new</button>}
          />
        ) : (
          <>
            <div className="table-wrap resp-table">
              <table>
                <thead>
                  <tr>
                    <th><input type="checkbox" aria-label="Select page items" checked={allChecked} onChange={(e) => setSelectedIds(e.target.checked ? pageRows.map((r) => r._id) : [])} /></th>
                    {cfg.columns.map((c) => {
                      const cc = col(c);
                      return (
                        <th key={cc.key} aria-sort={sortBy.key === cc.key ? (sortBy.dir === 1 ? 'ascending' : 'descending') : 'none'}>
                          <button type="button" className="sort-btn" onClick={() => setSortBy((s) => (s.key === cc.key ? { key: cc.key, dir: -s.dir } : { key: cc.key, dir: 1 }))}>
                            {cc.label}
                          </button>
                        </th>
                      );
                    })}
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((d) => (
                    <tr key={d._id}>
                      <td data-label="Select"><input type="checkbox" aria-label={`Select ${d.title || d.name || 'item'}`} checked={selectedIds.includes(d._id)} onChange={() => toggleRow(d._id)} /></td>
                      {cfg.columns.map((c) => {
                        const cc = col(c);
                        const v = d[cc.key];
                        return <td key={cc.key} data-label={cc.label}>{cc.fmt ? cc.fmt(v) : String(v ?? '')}</td>;
                      })}
                      <td data-label="Actions">
                        <div className="row" style={{ gap: 6 }}>
                          <button type="button" className="btn small secondary" onClick={() => open(d)}>
                            <Icons.Edit size={14} /> Edit
                          </button>
                          <button type="button" className="btn small danger" onClick={() => remove(d)}>
                            <Icons.Trash size={14} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="row between" style={{ marginTop: 16 }}>
                <span className="muted" style={{ fontSize: '0.88rem' }}>Page {curPage} of {totalPages} ({filtered.length} total)</span>
                <div className="row" style={{ gap: 8 }}>
                  <button type="button" className="btn small secondary" disabled={curPage <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
                  <button type="button" className="btn small secondary" disabled={curPage >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </Loader>

      {editing && (
        <Modal
          onClose={closeModal}
          label={`${editing === 'new' ? 'Add' : 'Edit'} · ${cfg.title}`}
          footer={
            <>
              <button type="button" className="btn secondary" onClick={closeModal} disabled={busy}>Cancel</button>
              <button type="submit" form={`res-form-${cfg.path}`} className="btn" disabled={busy}>
                {busy ? 'Saving…' : 'Save'}
              </button>
            </>
          }
        >
          <form id={`res-form-${cfg.path}`} onSubmit={save} noValidate>
            {err && <div className="alert err" role="alert">{err}</div>}
            {groupedFields.map(([groupName, flds]) => (
              <fieldset key={groupName} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 14, marginBottom: 14 }}>
                <legend style={{ paddingInline: 8, fontWeight: 700, fontSize: '0.85rem', color: 'var(--muted)' }}>{groupName}</legend>
                {flds.map((f) => (
                  <Field
                    key={f.name}
                    fld={f}
                    value={form[f.name]}
                    err={fieldErrors[f.name]}
                    onChange={(v) => {
                      setForm((prev) => ({ ...prev, [f.name]: v }));
                      if (fieldErrors[f.name]) setFieldErrors((prev) => ({ ...prev, [f.name]: '' }));
                    }}
                  />
                ))}
              </fieldset>
            ))}
          </form>
        </Modal>
      )}
    </>
  );
}
