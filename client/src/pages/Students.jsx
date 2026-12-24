import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../api';
import { Empty, Loader, PageHero, Tags, safeUrl } from '../components/Common';
import { Seo } from '../components/Seo';
import './Students.css';

function Portrait({ student }) {
  const [failed, setFailed] = useState(false);
  return student.photo && !failed
    ? <img className="dev-face" src={student.photo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
    : <span className="dev-face" aria-hidden="true">{student.name.split(/\s+/).slice(0,2).map(w => w[0]).join('').toUpperCase()}</span>;
}

function Directory() {
  const {data,loading,error,reload} = useFetch('/students');
  const [query,setQuery] = useState('');
  const [batch,setBatch] = useState('');
  const students = data || [];
  const batches = [...new Set(students.map(s => s.batch))].sort().reverse();
  const matches = students.filter(s => (!batch || s.batch === batch) &&
    [s.name,s.headline,...s.skills].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <Seo title="Student developers" path="/students" description="Explore MCA student portfolios by skill and batch." />
    <PageHero title="Student developers" subtitle="Meet the people behind our MCA projects and published apps." />
    <div className="container section stack">
      <div className="dev-filters">
        <label className="field">Find a developer<input type="search" placeholder="Search by name, role or skill" value={query} onChange={e => setQuery(e.target.value)} /></label>
        <label className="field">Batch<select value={batch} onChange={e => setBatch(e.target.value)}>
          <option value="">All batches</option>{batches.map(b => <option key={b}>{b}</option>)}
        </select></label>
      </div>
      <Loader loading={loading} error={error} onRetry={reload}>
        <span role="status" className="muted">{matches.length} {matches.length === 1 ? 'profile' : 'profiles'}</span>
        {!students.length ? <Empty title="No published profiles yet" text="Check back as students share their portfolios." /> :
          !matches.length ? <Empty title="No matching profiles" text="Try another skill or batch." action={<button className="btn" onClick={() => {setQuery('');setBatch('');}}>Clear filters</button>}/> :
          <div className="grid">{matches.map(s => <Link key={s._id} className="panel dev-card" to={'/students/'+s.slug}>
            <Portrait student={s}/><small>{s.batch}</small>
            <h2>{s.name}</h2><p>{s.headline}</p><Tags items={s.skills.slice(0,4)}/>
            <strong>View portfolio →</strong>
          </Link>)}</div>}
      </Loader>
    </div>
  </>;
}

function Profile({slug}) {
  const {data:s,loading,error,reload} = useFetch('/students/'+encodeURIComponent(slug));
  const [notice,setNotice] = useState('');
  async function copy() {
    const url = window.location.origin + import.meta.env.BASE_URL + 'students/' + slug;
    try { await navigator.clipboard.writeText(url); setNotice('Profile link copied.'); }
    catch { setNotice(url); }
  }
  return <article className="container section stack dev-profile">
    <Seo title={s?.name || 'Student portfolio'} path={'/students/'+slug} description={s?.headline} noindex={!s}/>
    <Link to="/students">← All student developers</Link>
    <Loader loading={loading} error={error} onRetry={reload}>
      {s && <>
        <div className="dev-header">
          <Portrait student={s}/>
          <div><span>{s.batch}</span><h1>{s.name}</h1><p>{s.headline}</p></div>
          <button type="button" className="btn amber" onClick={copy}>Copy profile link</button>
        </div>
        {notice && <span role="status">{notice}</span>}
        <div className="dev-work">
          <section className="panel stack">
            <h2>About me</h2><p style={{whiteSpace:'pre-line'}}>{s.bio}</p>
            {!!s.skills.length && <><h3>Skills</h3><Tags items={s.skills}/></>}
            <div className="row">{[['GitHub',s.github],['LinkedIn',s.linkedin],['Portfolio',s.portfolio]].map(([label,url]) =>
              url && <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}</div>
          </section>
          <div className="stack">
            {!!s.projects.length && <section className="panel stack"><h2>Projects</h2>{s.projects.map(p =>
              <Link key={p._id} to={'/projects/'+p._id}>{p.title} →</Link>)}</section>}
            {!!s.apps.length && <section className="panel stack"><h2>Published apps</h2>{s.apps.map(a =>
              <a key={a._id} href={safeUrl(a.playStoreUrl) || safeUrl(a.demoUrl) || import.meta.env.BASE_URL + 'apps'} target="_blank" rel="noopener noreferrer">{a.name} ↗</a>)}</section>}
            {!!s.achievements.length && <section className="panel stack"><h2>Achievements</h2>{s.achievements.map(a =>
              <div key={a._id}><small className="muted">{a.category}</small><h3>{a.title}</h3></div>)}</section>}
          </div>
        </div>
      </>}
    </Loader>
  </article>;
}

export default function Students() {
  const {slug} = useParams();
  return slug ? <Profile key={slug} slug={slug}/> : <Directory/>;
}
