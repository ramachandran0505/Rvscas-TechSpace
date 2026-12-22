import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useFetch } from '../api';
import { Loader } from '../components/Common';

const base = '/admin/students';
const fields = [
  ['name','Full name',100],['slug','Profile URL ending (example: ananya-k)',60],
  ['batch','Batch',40],['headline','Role or headline',90],['skills','Skills, comma separated',820],
  ['photo','Photo URL',500],['github','GitHub URL',300],['linkedin','LinkedIn URL',300],['portfolio','Portfolio URL',500]
];

function Work({kind,ids}) {
  const {data,loading,error,reload} = useFetch('/'+kind);
  const missing = ids.filter(id => !data?.some(row => row._id===id));
  return <fieldset style={{minWidth:0,border:'1px solid var(--border)',borderRadius:12}}>
    <legend style={{textTransform:'capitalize'}}>{kind}</legend>
    <Loader loading={loading} error={error} onRetry={reload} count={1}>
      {!loading && !error && <input type="hidden" name="loaded" value={kind}/>}
      {!data?.length && <p>No records available.</p>}
      <div style={{maxHeight:200,overflow:'auto'}}>
        {data?.map(item => <label className="row" style={{minHeight:44,overflowWrap:'anywhere'}} key={item._id}>
          <input type="checkbox" name={kind} value={item._id} defaultChecked={ids.includes(item._id)}/>
          {item.title || item.name} {item.batch}
        </label>)}
      </div>
      {!!missing.length && !loading && <p role="alert">Saving will unlink {missing.length} unavailable records. Check the list before saving.</p>}
    </Loader>
  </fieldset>;
}

function Editor({student:s,run,close,busy}) {
  function save(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = Object.fromEntries(form);
    const publish = e.nativeEvent.submitter?.value === 'publish';
    run(async () => {
      if (form.getAll('loaded').length !== 3) throw new Error('Load all three lists before saving.');
      if (publish && !body.consent) throw new Error('Confirm student consent before publishing.');
      for (const k of ['projects','apps','achievements']) body[k]=form.getAll(k);
      body.skills = body.skills.split(',').map(t=>t.trim()).filter(Boolean);
      await api(base+(s._id?'/'+s._id:''), {auth:true,method:s._id?'PUT':'POST',
        body:{...body,version:s.__v,consent:!!body.consent,publish}});
    },publish?'Profile published.':'Draft saved. The profile is private.');
  }
  return <form className="panel stack" onSubmit={save}>
    <h2>{s._id?'Edit profile':'New profile'}</h2>
    <p>Get permission before adding student details. Use public HTTPS links only. Saving a draft hides a previously published profile.</p>
    <div className="grid2">{fields.map(([k,label,max],i) =>
      <label key={k} className="field">{label}{i<4?' *':''}
        <input name={k} type={i>=5?'url':'text'} maxLength={max} required={i<4} defaultValue={k==='skills'?s.skills?.join(', '):s[k]}/>
      </label>)}</div>
    <label className="field">Bio *<textarea name="bio" rows={4} required maxLength={800} defaultValue={s.bio}/></label>
    {['projects','apps','achievements'].map(k=><Work key={k} kind={k} ids={s[k] || []}/>)}
    <label className="row"><input type="checkbox" name="consent"/>I confirm the student has consented to publish this version, including the photo and links.</label>
    <div className="row">
      <button className="btn secondary" disabled={busy}>Save draft</button>
      <button className="btn" disabled={busy} value="publish">Approve & publish</button>
      <button className="btn secondary" type="button" disabled={busy} onClick={close}>Cancel</button>
    </div>
  </form>;
}

export default function StudentAdmin() {
  const {data,loading,error,reload}=useFetch(base,true);
  const [editor,setEditor]=useState(null);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  function open(s) {setStatus('');setEditor(s);window.scrollTo(0,0);}
  async function run(fn,success) {
    if (busy) return;
    setBusy(true);
    try {await fn(); setEditor(null);setStatus(success);reload();window.scrollTo(0,0);}
    catch(e){setStatus(e.message);}
    finally{setBusy(false);}
  }
  return <div className="stack">
    <h1>Student profiles</h1>
    {editor ? <Editor student={editor} run={run} busy={busy} close={()=>open(null)}/> :
      <button className="btn" onClick={()=>open({})} disabled={busy}>Add student</button>}
    {status && <p className="panel" role="status">{status}</p>}
    {!editor && <Loader loading={loading} error={error} onRetry={reload}>
      {!data?.length && <p>No profiles yet.</p>}
      {data?.map(s=><article className="panel stack" key={s._id} style={{overflowWrap:'anywhere'}}>
        <h2>{s.name} · {s.batch}</h2>
        {s.published?<Link to={'/students/'+s.slug}>Published · /students/{s.slug}</Link>:<span>Private draft</span>}
        <div className="row">
          <button className="btn secondary" disabled={busy} onClick={()=>open(s)}>Edit</button>
          {s.published && <button className="btn secondary" disabled={busy} onClick={()=>run(()=>api(base+'/'+s._id+'/withdraw',{method:'PATCH',auth:true}),'Profile hidden.')}>Unpublish</button>}
          <button className="btn danger" disabled={busy} onClick={()=>{
            if(window.confirm('Permanently delete this profile? Linked projects and awards will remain.'))
              run(()=>api(base+'/'+s._id,{method:'DELETE',auth:true}),'Profile deleted.');
          }}>Delete</button>
        </div>
      </article>)}
    </Loader>}
  </div>;
}
