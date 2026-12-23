import { useState } from 'react';
import { useFetch } from '../api';
import { PageHero, Empty, Loader } from '../components/Common';
import { Icons } from '../components/Icons';
import { Seo } from '../components/Seo';
import './Learning.css';

const key = 'rvscas.learning.saved.v1';
function safeHost(link) {
  try { return new URL(link).hostname; } catch { return ''; }
}
function readSaved() {
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(ids)) return new Set(ids.filter(id => typeof id === 'string'));
  } catch { /* Storage may be disabled. */ }
  return new Set();
}

export default function LearningHub() {
  const {data,loading,error,reload} = useFetch('/learning');
  const [saved,setSaved] = useState(readSaved);
  const [temporary,setTemporary] = useState(false);
  const [onlySaved,setOnlySaved] = useState(false);
  const [q,setQ] = useState('');
  const [filters,setFilters] = useState({});
  const [limit,setLimit] = useState(9);
  const items = data || [];
  const savedCount = items.filter(item=>saved.has(item._id)).length;
  const matches = items.filter(item =>
    (!onlySaved || saved.has(item._id)) &&
    Object.entries(filters).every(([k,v]) => !v || v === item[k]) &&
    [item.title,item.description,item.category,item.level,item.format].join(' ').toLowerCase().includes(q.trim().toLowerCase())
  );
  function toggle(id) {
    const next = new Set(saved);
    if(next.has(id)) next.delete(id);
    else next.add(id);
    setSaved(next);
    try { localStorage.setItem(key,JSON.stringify([...next])); setTemporary(false); }
    catch { setTemporary(true); }
  }
  function clear() {
    setFilters({}); setQ(''); setOnlySaved(false); setLimit(9);
  }
  return <>
    <Seo title="Learning Hub" path="/learning" description="Browse learning resources selected by the MCA department."/>
    <PageHero title="Learning Hub" subtitle="Find a guide, practise a skill or prepare for your next interview."/>
    <div className="container section stack study">
      <div className="study-tools">
        <label className="field">Search<input type="search" value={q} placeholder="Try React or SQL" onChange={e=>{setQ(e.target.value);setLimit(9);}}/></label>
        {[['category','Topic'],['level','Level'],['format','Format']].map(([name,label])=>
          <label className="field" key={name}>{label}
            <select value={filters[name] || ''} onChange={e=>{setFilters({...filters,[name]:e.target.value});setLimit(9);}}>
              <option value="">Any {label.toLowerCase()}</option>
              {[...new Set(items.map(x=>x[name]))].sort().map(v=><option key={v}>{v}</option>)}
            </select>
          </label>
        )}
      </div>
      <div className="row between">
        <button type="button" className={'btn small '+(onlySaved?'amber':'secondary')} aria-pressed={onlySaved}
          onClick={()=>{setOnlySaved(!onlySaved);setLimit(9);}}>Saved on this device ({savedCount})</button>
        <button className="btn small secondary" onClick={clear}>Clear filters</button>
      </div>
      {temporary && <p role="status">Storage unavailable. Bookmarks will last only while this page is open.</p>}
      <Loader loading={loading} error={error} onRetry={reload} count={3}>
        {!items.length ? <Empty title="Resources are being prepared" text="Approved guides and practice material will appear here."/> :
          <>
            <span className="muted" role="status">{matches.length} {matches.length===1?'resource':'resources'}</span>
            {!matches.length && <Empty title={onlySaved && !savedCount?'No bookmarks yet':'No matching resources'} text={onlySaved && !savedCount?'Choose Save on a resource to keep it here.':'Try another keyword or clear the filters.'}/>}
            <div className="study-list">
              {matches.slice(0,limit).map(r=><article key={r._id} className="panel study-card">
                <div className="row between"><span className="tag amber">{r.category}</span><small>{r.format} · {r.level}</small></div>
                <h2>{r.title}</h2>
                <p>{r.description}</p>
                <small className="muted">{safeHost(r.link)}</small>
                <div className="row between">
                  <a className="btn small" href={r.link} target="_blank" rel="noopener noreferrer" aria-label={'Open resource: '+r.title+' (opens in a new tab)'}>Open resource <Icons.ExternalLink size={14}/></a>
                  <button className="btn small secondary" aria-pressed={saved.has(r._id)} aria-label={(saved.has(r._id)?'Saved ':'Save ')+r.title} onClick={()=>toggle(r._id)}>{saved.has(r._id)?'Saved ✓':'Save'}</button>
                </div>
              </article>)}
            </div>
            {limit < matches.length && <button className="btn secondary" onClick={()=>setLimit(limit+9)}>Show more resources</button>}
          </>}
      </Loader>
    </div>
  </>;
}
