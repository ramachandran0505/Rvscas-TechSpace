import { useState } from 'react';
import { useFetch } from '../api';
import { PageHero, Loader, Empty, Reveal } from '../components/Common';
import { Seo } from '../components/Seo';
import './Learning.css';

const dateLabel = new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

export default function Journey() {
  const {data,loading,error,reload} = useFetch('/journey');
  const [year,setYear] = useState('');
  const [category,setCategory] = useState('');
  const items = data || [];
  const years = [...new Set(items.map(item=>item.date.slice(0,4)))].sort().reverse();
  const categories = [...new Set(items.map(item=>item.category))].sort();
  const matches = items.filter(item=>(!category || item.category===category) && item.date.startsWith(year));
  const groups = new Map();
  for (const item of matches) {
    const key = item.date.slice(0,4);
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(item);
  }
  return <>
    <Seo title="Department Journey" path="/journey" description="Explore the MCA department timeline of workshops, launches and research milestones."/>
    <PageHero title="Department Journey" subtitle="Explore the projects, events and achievements that shaped our MCA community."/>
    <div className="container section stack study journey">
      <Loader loading={loading} error={error} onRetry={reload} count={2}>
        {!items.length ? <Empty title="Our timeline is being prepared" text="Published department milestones will appear here."/> : <>
          <div className="journey-tools">
            <label className="field">Year<select value={year} onChange={e=>setYear(e.target.value)}>
              <option value="">All years</option>{years.map(y=><option key={y}>{y}</option>)}
            </select></label>
            <label className="field">Category<select value={category} onChange={e=>setCategory(e.target.value)}>
              <option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}
            </select></label>
            <button className="btn secondary" onClick={()=>{setYear('');setCategory('');}}>Reset</button>
          </div>
          <span className="muted" role="status">{matches.length} {matches.length===1?'milestone':'milestones'} · Newest first</span>
          {!matches.length && <Empty title="No milestones for these filters" text="Choose another year or reset the filters."/>}
          {[...groups].map(([key,entries])=><section className="journey-group" key={key}>
            <h2>{key}</h2>
            <ol>{entries.map(item=><li key={item._id}>
              <Reveal>
                <article className="panel">
                  <div className="row"><time dateTime={item.date.slice(0,10)}>{dateLabel.format(new Date(item.date))}</time><span className="tag amber">{item.category}</span></div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  {item.link && <a href={item.link} target="_blank" rel="noopener noreferrer" aria-label={'Read more about '+item.title}>Read more ↗</a>}
                </article>
              </Reveal>
            </li>)}</ol>
          </section>)}
        </>}
      </Loader>
    </div>
  </>;
}
