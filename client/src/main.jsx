import {useState,useEffect} from 'react'; import {createRoot} from 'react-dom/client';
import {BarChart,Bar,XAxis,YAxis,Tooltip,ResponsiveContainer} from 'recharts'; import './style.css';
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'});
function App(){
  const [pw,setPw]=useState(''),[days,setDays]=useState(null),[date,setDate]=useState(today()),[input,setInput]=useState(''),[rep,setRep]=useState(null),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false);
  const api=async(path,method='GET',body)=>{const r=await fetch('/api/days'+path,{method,headers:{'x-password':pw,'content-type':'application/json'},body:body&&JSON.stringify(body)});
    if(!r.ok) throw new Error((await r.json()).error); return r};
  const load=async()=>setDays(await(await api('')).json());
  const run=async(fn,ok)=>{setBusy(true);setMsg('Working…');try{await fn();setMsg(ok)}catch(e){setMsg(e.message)}await load().catch(e=>setMsg(e.message));setBusy(false)};
  const row=days?.find(d=>d.date===date), locked=row?.status==='sent';
  useEffect(()=>{setInput(row?.input||'');setDirty(false)},[date,!days]);
  useEffect(()=>{setRep(row?.report?JSON.parse(row.report):null)},[date,row?.report]);
  useEffect(()=>{if(!dirty||busy)return;const t=setTimeout(()=>api('/'+date,'PUT',{input}).then(load).then(()=>setDirty(false)).catch(e=>setMsg(e.message)),800);return()=>clearTimeout(t)},[input,dirty,busy]);
  if(!days) return <main><h1>DailyReport AI</h1><input type="password" placeholder="App password" value={pw} onChange={e=>setPw(e.target.value)}/> <button onClick={()=>run(async()=>{},'')}>Sign in</button><p>{msg}</p></main>;
  const edited=rep&&JSON.stringify(rep)!==row?.report;
  const file=async type=>{const url=URL.createObjectURL(await(await api(`/${date}/${type}`)).blob());Object.assign(document.createElement('a'),{href:url,download:`report-${date}.${type}`}).click()};
  return <main>
    <header><h1>DailyReport AI</h1><button onClick={()=>document.body.classList.toggle('dark')}>Change theme</button></header>
    <input type="date" value={date} disabled={dirty||busy} onChange={e=>e.target.value&&setDate(e.target.value)}/> <b>{row?.status||'no entry'}</b>
    <textarea rows="10" value={input} disabled={locked||busy} placeholder="One activity per line. Saved automatically." onChange={e=>{setInput(e.target.value);setDirty(true)}}/>
    <button disabled={busy||locked||!input.trim()} onClick={()=>(!rep||confirm('Replace the current report?'))&&run(async()=>{await api('/'+date,'PUT',{input});setDirty(false);await api(`/${date}/generate`,'POST')},'Report ready for review')}>{rep?'Regenerate':'Generate report'}</button>
    {rep&&<button disabled={busy||row?.status==='sending'} onClick={()=>confirm('Clear this entry and start a fresh report?')&&run(async()=>{await api(`/${date}/reset`,'POST');setInput('');setRep(null);setDirty(false)},'Cleared — enter new notes to generate another report')}>Generate another report</button>}
    <p role="status">{msg}</p>
    {rep&&<section>
      <h2>Executive summary</h2>
      <textarea rows="4" value={rep.summary} disabled={locked||busy} onChange={e=>setRep({...rep,summary:e.target.value})}/>
      <ResponsiveContainer height={260}><BarChart layout="vertical" data={Object.entries(rep.sections).map(([name,v])=>({name,items:v.length}))}><XAxis type="number" allowDecimals={false}/><YAxis type="category" dataKey="name" width={130}/><Tooltip/><Bar dataKey="items" fill="#2a7f8f"/></BarChart></ResponsiveContainer>
      {Object.entries(rep.sections).map(([k,v])=><details key={k} open><summary>{k} ({v.length})</summary><textarea rows={v.length+2} disabled={locked||busy} value={v.join('\n')} onChange={e=>setRep({...rep,sections:{...rep.sections,[k]:e.target.value.split('\n')}})}/></details>)}
      {!locked&&<button disabled={busy||!edited} onClick={()=>run(()=>api('/'+date,'PUT',{report:rep}),'Edits saved')}>Save edits</button>}
      <button disabled={busy||edited||row?.status!=='awaiting approval'} onClick={()=>run(()=>api(`/${date}/approve`,'POST'),'Approved')}>Approve</button>
      <button disabled={busy||edited||row?.status!=='approved'} onClick={()=>confirm('Email this report now?')&&run(()=>api(`/${date}/send`,'POST'),'Sent')}>Send email</button>
      <button disabled={busy||edited} onClick={()=>run(()=>file('pdf'),'PDF downloaded')}>Download PDF</button>
      <button disabled={busy||edited} onClick={()=>run(()=>file('html'),'HTML downloaded')}>Download HTML</button>
      <p>{row?.log}</p></section>}
    <h2>History</h2>{days.map(d=><button key={d.date} disabled={dirty||busy} onClick={()=>setDate(d.date)}>{d.date}: {d.status}</button>)}
  </main>}
createRoot(document.getElementById('root')).render(<App/>);
