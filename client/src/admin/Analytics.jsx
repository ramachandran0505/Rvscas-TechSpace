import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../api';
import { Loader } from '../components/Common';
import './Analytics.css';

const labels = {
  projects:'Projects added', ideas:'Ideas submitted', registrations:'Event registrations',
  reviews:'Reviews submitted', suggestions:'Website suggestions', apps:'Apps added',
  events:'Events created', achievements:'Achievements added',
};
const work = [
  ['ideas','New ideas','ideas'], ['reviews','Reviews awaiting approval','feedback'],
  ['students','Private student profiles','students'], ['learning','Learning drafts','learning'],
  ['journey','Timeline drafts','journey'],
];
const day = 86400000;
const dateKey = ms => new Date(ms).toISOString().slice(0,10);
function recent(days) {
  const now = Date.now() + 330 * 60000;
  return {from:dateKey(now-(days-1)*day),to:dateKey(now)};
}
const display = key => new Date(key+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

function exportCSV(data) {
  const rows = [['Date (IST)',...Object.values(labels)], ...data.daily.map(row =>
    [row.date,...Object.keys(labels).map(k=>row[k])])];
  const url = URL.createObjectURL(new Blob([rows.map(row=>row.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'MCA-activity-'+data.from+'-'+data.to+'.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function Trend({daily,metric}) {
  const [table,setTable] = useState(false);
  const width = daily.length <= 31 ? 1 : daily.length <= 91 ? 7 : 30;
  const groups = [];
  daily.forEach((row,i)=>{
    if (i%width===0) groups.push({from:row.date,total:0});
    const group=groups[groups.length-1];
    group.to=row.date;
    group.total+=row[metric];
  });
  const peak=Math.max(...groups.map(g=>g.total));
  const range=g=>display(g.from)+(g.from===g.to?'':' – '+display(g.to));
  return <section className="panel report-trend">
    <div className="row between">
      <h2>{labels[metric]}</h2>
      <button className="btn small secondary" aria-pressed={table} onClick={()=>setTable(!table)}>{table?'Show chart':'Daily table'}</button>
    </div>
    {table ? <div className="report-table" tabIndex={0} role="region" aria-label="Daily activity">
      <table><thead><tr><th scope="col">Date (IST)</th><th scope="col">Count</th></tr></thead>
        <tbody>{daily.map(row=><tr key={row.date}><th scope="row">{display(row.date)}</th><td>{row[metric]}</td></tr>)}</tbody>
      </table>
    </div> : peak===0 ? <p className="muted">No activity for this metric in the selected period.</p> : <>
      <p className="muted">{width===1?'Daily counts':'Totals in '+width+'-day intervals, starting on the first selected day'}</p>
      <div className="report-bars" role="img" aria-label={labels[metric]+'. Peak count '+peak+'. Open the daily table for values.'}>
        {groups.map(g=><span key={g.from} title={range(g)+' · '+g.total} className={g.total===peak?'peak':''}
          style={{height:(100*g.total/peak)+'%'}}/>)}
      </div>
      <div className="row between"><small>{display(daily[0].date)}</small><small>{display(daily[daily.length-1].date)}</small></div>
      <p>Peak · <b>{peak}</b> · {range(groups.find(g=>g.total===peak))}</p>
    </>}
  </section>;
}

function Report({from,to}) {
  const {data,loading,error,reload}=useFetch('/admin/analytics?from='+from+'&to='+to,true);
  const [metric,setMetric]=useState('registrations');
  const days=(Date.parse(to)-Date.parse(from))/day+1;
  return <Loader loading={loading} error={error} onRetry={reload} count={3}>
    {data && <>
      <div className="row between">
        <div><h2>{display(from)} – {display(to)}</h2>
          <small>Compared with {display(dateKey(Date.parse(from)-days*day))} – {display(dateKey(Date.parse(from)-day))}</small>
        </div>
        <div className="row">
          <button className="btn small secondary" onClick={reload}>Refresh</button>
          <button className="btn small amber" onClick={()=>exportCSV(data)}>Export daily CSV ↓</button>
        </div>
      </div>
      <div className="report-tiles" role="group" aria-label="Choose a metric to chart">
        {Object.entries(labels).map(([key,label])=>{
          const {current,previous}=data.totals[key];
          const delta=current-previous;
          return <button key={key} aria-pressed={metric===key} onClick={()=>setMetric(key)}>
            <span>{label}</span><b>{current}</b>
            <small>{delta===0?'No change':(delta>0?'+':'')+delta+' vs previous'}</small>
          </button>;
        })}
      </div>
      <div className="report-panels">
        <Trend daily={data.daily} metric={metric}/>
        <section className="panel">
          <h2>Review queue</h2>
          <p className="muted">Current totals across all dates</p>
          {work.map(([key,label,path])=><Link className="report-task" key={key} to={'/admin/'+path}>
            <span>{label}</span><b>{data.queue[key]} →</b>
          </Link>)}
        </section>
      </div>
      <small className="muted">Updated {new Date(data.generatedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST. Counts use creation or registration dates for records still stored. Today is a partial day.</small>
    </>}
  </Loader>;
}

export default function Analytics() {
  const [period,setPeriod]=useState(()=>recent(30));
  const [form,setForm]=useState(period);
  const [warning,setWarning]=useState('');
  function apply(range) {
    if (!range.from || !range.to || range.to<range.from || range.to>recent(1).to || Date.parse(range.to)-Date.parse(range.from)>=366*day) {
      setWarning('Choose up to 366 days ending today or earlier.'); return;
    }
    setPeriod(range); setForm(range); setWarning('');
  }
  return <div className="stack analytics">
    <div><h1>Department analytics</h1><p className="muted">Choose a time range in IST, then select a metric to see its trend.</p></div>
    <form className="panel" onSubmit={e=>{e.preventDefault();apply(form);}}>
      <div className="row">
        {[7,30,90].map(n=><button key={n} type="button" className="btn small secondary" onClick={()=>apply(recent(n))}>Last {n} days</button>)}
      </div>
      <div className="report-filter">
        {['from','to'].map(k=><label key={k} className="field">{k==='from'?'From':'To'}
          <input name={k} value={form[k]} type="date" min="2000-01-01" max={recent(1).to} required onChange={e=>setForm({...form,[k]:e.target.value})}/>
        </label>)}
        <button className="btn">Apply dates</button>
      </div>
      {warning && <p role="alert">{warning}</p>}
    </form>
    <Report key={period.from+period.to} {...period}/>
  </div>;
}
