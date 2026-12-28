import {useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {BarChart,Bar,XAxis,YAxis,Tooltip,ResponsiveContainer,Cell} from 'recharts';
import './style.css';

const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'});
const secClass=k=>{
  const s=k.toLowerCase();
  if(s.includes('complete')) return 's-completed';
  if(s.includes('progress')) return 's-progress';
  if(s.includes('block')||s.includes('pending')) return 's-blockers';
  if(s.includes('next')) return 's-next';
  return '';
};
const secColor=k=>{
  const c=secClass(k);
  if(c==='s-completed') return '#14b8a6';
  if(c==='s-progress') return '#3b82f6';
  if(c==='s-blockers') return '#f59e0b';
  if(c==='s-next') return '#8b5cf6';
  return '#2a7f8f';
};
const badgeClass=st=>{
  if(!st) return 'draft';
  if(st.startsWith('awaiting')) return 'awaiting';
  return st;
};

function App(){
  const [pw,setPw]=useState(''),[days,setDays]=useState(null),[date,setDate]=useState(today());
  const [input,setInput]=useState(''),[rep,setRep]=useState(null),[msg,setMsg]=useState('');
  const [msgKind,setMsgKind]=useState(''),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false);
  const [dark,setDark]=useState(false),[mailTo,setMailTo]=useState(''),[mailCc,setMailCc]=useState(''),[senderName,setSenderName]=useState('');
  const [tab,setTab]=useState('preview'),[previewHtml,setPreviewHtml]=useState(''),[previewLoading,setPreviewLoading]=useState(false);

  const apiRoot=async(path,method='GET',body)=>{
    const r=await fetch('/api'+path,{method,headers:{'x-password':pw,'content-type':'application/json'},body:body&&JSON.stringify(body)});
    if(!r.ok) throw new Error((await r.json()).error);
    return r;
  };
  const api=(path,method='GET',body)=>apiRoot('/days'+path,method,body);
  const load=async()=>setDays(await(await api('')).json());
  const loadConfig=async()=>{const c=await(await apiRoot('/config')).json();setMailTo(v=>v||c.mailTo||'');setMailCc(v=>v||c.mailCc||'');setSenderName(v=>v||c.senderName||'')};
  const run=async(fn,ok)=>{
    setBusy(true);setMsg('Working…');setMsgKind('');
    try{await fn();setMsg(ok);setMsgKind(ok?'ok':'')}
    catch(e){setMsg(e.message);setMsgKind('err')}
    await load().catch(e=>{setMsg(e.message);setMsgKind('err')});
    setBusy(false);
  };
  const toggleTheme=()=>{const next=!dark;setDark(next);document.body.classList.toggle('dark',next)};

  const row=days?.find(d=>d.date===date), locked=row?.status==='sent';
  useEffect(()=>{setInput(row?.input||'');setDirty(false)},[date,!days]);
  useEffect(()=>{setRep(row?.report?JSON.parse(row.report):null)},[date,row?.report]);
  useEffect(()=>{
    if(!days||!row?.report||tab!=='preview') return;
    let alive=true;
    setPreviewLoading(true);
    const t=setTimeout(()=>{
      api(`/${date}/html?sender=${encodeURIComponent(senderName.trim())}`)
        .then(r=>r.text())
        .then(h=>{if(alive){setPreviewHtml(h);setPreviewLoading(false)}})
        .catch(()=>{if(alive) setPreviewLoading(false)});
    },350);
    return()=>{alive=false;clearTimeout(t)};
  },[date,row?.report,senderName,tab,!days]);
  useEffect(()=>{
    if(!dirty||busy)return;
    const t=setTimeout(()=>api('/'+date,'PUT',{input}).then(load).then(()=>setDirty(false)).catch(e=>{setMsg(e.message);setMsgKind('err')}),800);
    return()=>clearTimeout(t);
  },[input,dirty,busy]);

  if(!days) return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="brand-mark">DR</div>
        <h1>DailyReport AI</h1>
        <p className="sub">Turn daily work notes into crisp reports, PDFs, and emails.</p>
        <form className="login-form" onSubmit={e=>{e.preventDefault();run(loadConfig,'')}}>
          <input type="password" placeholder="Enter app password" value={pw} onChange={e=>setPw(e.target.value)} autoFocus/>
          <button type="submit" className="primary" disabled={busy||!pw}>{busy?'Signing in…':'Sign in'}</button>
        </form>
        {msg&&<div className={`toast ${msgKind}`}>{msg}</div>}
      </div>
    </div>
  );

  const edited=rep&&JSON.stringify(rep)!==row?.report;
  const chartData=rep?Object.entries(rep.sections).map(([name,v])=>({name,items:[].concat(v).filter(Boolean).length})).filter(x=>x.items):[];
  const file=async type=>{
    const url=URL.createObjectURL(await(await api(`/${date}/${type}?sender=${encodeURIComponent(senderName.trim())}`)).blob());
    Object.assign(document.createElement('a'),{href:url,download:`report-${date}.${type}`}).click();
  };

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-dot">DR</div>
          <div>
            <h1>DailyReport AI</h1>
            <span>Groq-powered daily reporting</span>
          </div>
        </div>
        <button className="ghost" onClick={toggleTheme}>{dark?'☀ Light mode':'🌙 Dark mode'}</button>
      </header>

      <div className="grid">
        <div className="stack">
          <section className="card">
            <div className="card-head">
              <h2>Work Notes</h2>
              <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                <input type="date" value={date} disabled={dirty||busy} onChange={e=>e.target.value&&setDate(e.target.value)}/>
                <span className={`badge ${badgeClass(row?.status)}`}>{row?.status||'no entry'}</span>
              </div>
            </div>
            <textarea rows="8" value={input} disabled={locked||busy}
              placeholder="Write one activity per line… Saved automatically."
              onChange={e=>{setInput(e.target.value);setDirty(true)}}/>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8}}>
              <span className="muted">{dirty?'Saving…':(row?.input?'Saved to local database':'Not saved yet')}</span>
              <div className="btn-row" style={{marginTop:0}}>
                <button className="primary" disabled={busy||locked||!input.trim()}
                  onClick={()=>(!rep||confirm('Replace the current report?'))&&run(async()=>{await api('/'+date,'PUT',{input});setDirty(false);await api(`/${date}/generate`,'POST')},'Report ready for review')}>
                  {busy?'Working…':(rep?'Regenerate':'Generate report')}
                </button>
                {rep&&<button className="danger" disabled={busy||row?.status==='sending'}
                  onClick={()=>confirm('Clear this entry and start a fresh report?')&&run(async()=>{await api(`/${date}/reset`,'POST');setInput('');setRep(null);setDirty(false)},'Cleared — enter new notes to generate another report')}>
                  Generate another report
                </button>}
              </div>
            </div>
            {msg&&<div role="status" className={`toast ${msgKind}`}>{msg}</div>}
          </section>

          {rep&&(
            <section className="card">
              <div className="card-head">
                <h2>Generated Report</h2>
                <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                  {edited&&<span className="badge awaiting">Unsaved edits</span>}
                  <div className="tabs">
                    <button type="button" className={`tab ${tab==='preview'?'active':''}`} onClick={()=>setTab('preview')}>Email Preview</button>
                    <button type="button" className={`tab ${tab==='edit'?'active':''}`} onClick={()=>setTab('edit')}>Edit Report</button>
                  </div>
                </div>
              </div>

              {tab==='preview'?(
                <div className="email-preview-wrap">
                  <div className="email-preview-bar">
                    <span>Subject: <b>Daily Work Update: {date}</b></span>
                    <span>{previewLoading?'Loading preview…':'Exact email layout'}</span>
                  </div>
                  <iframe className="email-preview-frame" title="Email Preview" sandbox="" srcDoc={previewHtml}/>
                </div>
              ):(
                <>
                  <label className="muted" style={{fontWeight:600}}>Executive Summary</label>
                  <textarea rows="3" value={rep.summary} disabled={locked||busy}
                    onChange={e=>setRep({...rep,summary:e.target.value})}/>

                  {chartData.length>0&&(
                    <>
                      <div className="kpis">
                        {chartData.map(x=>(
                          <div key={x.name} className={`kpi ${secClass(x.name)}`}>
                            <div className="val">{x.items}</div>
                            <div className="lbl">{x.name}</div>
                          </div>
                        ))}
                      </div>
                      <div className="chart-box">
                        <ResponsiveContainer width="100%" height={Math.max(180,chartData.length*48)}>
                          <BarChart layout="vertical" data={chartData} margin={{left:8,right:20,top:4,bottom:12}}>
                            <XAxis type="number" allowDecimals={false} stroke="var(--muted)"/>
                            <YAxis type="category" dataKey="name" width={135} stroke="var(--muted)" tick={{fontSize:12}}/>
                            <Tooltip contentStyle={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:8,color:'var(--text)'}}/>
                            <Bar dataKey="items" radius={[0,6,6,0]}>
                              {chartData.map(x=><Cell key={x.name} fill={secColor(x.name)}/>)}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </>
                  )}

                  <div className="section-list">
                    {Object.entries(rep.sections).map(([k,v])=>(
                      <details key={k} className="sec" open>
                        <summary>
                          <span>{k}</span>
                          <span className="muted">{v.length} item{v.length===1?'':'s'}</span>
                        </summary>
                        <textarea rows={Math.max(3,v.length+1)} disabled={locked||busy}
                          value={v.join('\n')}
                          onChange={e=>setRep({...rep,sections:{...rep.sections,[k]:e.target.value.split('\n')}})}/>
                      </details>
                    ))}
                  </div>
                </>
              )}

              <div className="btn-row" style={{marginTop:14}}>
                <div style={{flex:'1 1 220px'}}>
                  <label className="muted" style={{display:'block',fontWeight:600,marginBottom:4}}>To (recipient emails)</label>
                  <input style={{width:'100%'}} type="text" placeholder="manager@company.com" value={mailTo} disabled={locked||busy} onChange={e=>setMailTo(e.target.value)}/>
                </div>
                <div style={{flex:'1 1 200px'}}>
                  <label className="muted" style={{display:'block',fontWeight:600,marginBottom:4}}>CC (optional)</label>
                  <input style={{width:'100%'}} type="text" placeholder="team@company.com" value={mailCc} disabled={locked||busy} onChange={e=>setMailCc(e.target.value)}/>
                </div>
                <div style={{flex:'1 1 180px'}}>
                  <label className="muted" style={{display:'block',fontWeight:600,marginBottom:4}}>Sign-off Name (blank = Thank you)</label>
                  <input style={{width:'100%'}} type="text" placeholder="Your name (optional)" value={senderName} disabled={locked||busy} onChange={e=>setSenderName(e.target.value)}/>
                </div>
              </div>

              <div className="btn-row">
                {!locked&&<button disabled={busy||!edited} onClick={()=>run(()=>api('/'+date,'PUT',{report:rep}),'Edits saved')}>Save edits</button>}
                <button className="accent" disabled={busy||edited||row?.status!=='awaiting approval'} onClick={()=>run(()=>api(`/${date}/approve`,'POST'),'Approved')}>Approve</button>
                <button className="primary" disabled={busy||edited||row?.status!=='approved'||!mailTo.trim()} onClick={()=>confirm(`Email this report to ${mailTo.trim()}${mailCc.trim()?` (CC: ${mailCc.trim()})`:''} now?`)&&run(()=>api(`/${date}/send`,'POST',{to:mailTo.trim(),cc:mailCc.trim(),senderName:senderName.trim()}),'Sent')}>Send email</button>
                <button disabled={busy||edited} onClick={()=>run(()=>file('pdf'),'PDF downloaded')}>Download PDF</button>
                <button disabled={busy||edited} onClick={()=>run(()=>file('html'),'HTML downloaded')}>Download HTML</button>
              </div>

              {row?.log&&<div className="log-box">{row.log}</div>}
            </section>
          )}
        </div>

        <aside className="card">
          <div className="card-head">
            <h2>History</h2>
            <span className="muted">{days.length}</span>
          </div>
          <div className="history-list">
            {days.length===0&&<span className="muted">No reports yet.</span>}
            {days.map(d=>(
              <button key={d.date} className={`history-item ${d.date===date?'active':''}`}
                disabled={dirty||busy} onClick={()=>setDate(d.date)}>
                <span>{d.date}</span>
                <span className="st">{d.status}</span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App/>);
