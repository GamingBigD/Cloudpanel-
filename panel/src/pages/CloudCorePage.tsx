import { useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import { Activity, Archive, BadgeCheck, Coins, Gauge, ListChecks, MapPin, Search, ShieldCheck, TerminalSquare } from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';
import { applyBranding, fileToLogo } from '@/lib/cloudcoreBranding';

const money = (n:number) => new Intl.NumberFormat('de-DE').format(n || 0) + ' $';
const Card = ({title, icon:Icon, children}:any) => <section className="rounded-3xl border border-blue-500/30 bg-blue-950/60 p-4 text-white shadow-xl shadow-blue-950/30">
  <h2 className="mb-3 flex items-center gap-2 font-extrabold"><Icon className="h-5 w-5 text-blue-300"/>{title}</h2>{children}</section>;

export default function CloudCorePage() {
  const fetcher = useAuthedFetcher();
  const [data,setData]=useState<any>(null); const [logs,setLogs]=useState<any>({lines:[],errors:[],archive:[]});
  const [q,setQ]=useState(''); const [level,setLevel]=useState('all'); const [msg,setMsg]=useState('');
  const [form,setForm]=useState<any>({serverName:'',logo:'',accentColor:'#2563eb',security:{}});
  const load=async()=>{ const d=await fetcher('/cloudcore/status'); setData(d); setForm((f:any)=>({...f,serverName:d.branding.serverName,logo:d.branding.logo,accentColor:d.branding.accentColor||'#2563eb',security:d.security})); };
  const loadLogs=async()=>setLogs(await fetcher(`/cloudcore/logs?q=${encodeURIComponent(q)}&level=${level}&limit=300`));
  useEffect(()=>{load().catch(e=>setMsg(String(e.message||e))); loadLogs().catch(()=>{}); const id=setInterval(()=>{ if(!document.hidden) load().catch(()=>{}); },30000); return ()=>clearInterval(id);},[]);
  const save=async()=>{ const d=await fetcher('/cloudcore/settings',{method:'POST',body:form}); if(d.error)setMsg(d.error); else {setMsg('Gespeichert'); if(d.branding)applyBranding(d.branding); load();} };
  const archive=async()=>{ const d=await fetcher('/cloudcore/archive',{method:'POST',body:{}}); setLogs((l:any)=>({...l,archive:d.archive||[]})); setMsg(d.error||'Log-Archiv erstellt'); };
  const onLogo=async(file?:File)=>{ if(!file)return; const logo=await fileToLogo(file); setForm((f:any)=>({...f,logo})); };
  const perf=data?.performance?.latest; const eco=data?.economy;
  const spark=useMemo(()=>{ const rows=data?.performance?.history||[]; const max=Math.max(100,...rows.map((r:any)=>Number(r.cpu)||0));
    return rows.slice(-60).map((r:any,i:number)=>`${i*3},${42-(Number(r.cpu)||0)/max*40}`).join(' '); },[data]);
  if(!data) return <div className="p-5 text-white">CloudCore lädt… {msg}</div>;
  return <div className="flex w-full min-w-0 flex-col gap-4 pb-24 md:pb-4">
    <div className="rounded-3xl p-5 text-white shadow-xl" style={{background:`linear-gradient(135deg, ${form.accentColor}, #020617 130%)`}}>
      <div className="flex items-center gap-4">{form.logo&&<img src={form.logo} className="h-16 w-16 rounded-2xl object-cover" alt="Logo"/>}
      <div><div className="text-sm text-blue-100">CloudCore Panel</div><div className="text-2xl font-extrabold">{form.serverName||'Dein Server'}</div>
      <div className="text-sm text-blue-100">{data.credits}</div></div></div>
    </div>
    {msg&&<div className="rounded-2xl bg-blue-600 p-3 font-semibold text-white">{msg}</div>}
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="CloudCore Support & Updates" icon={BadgeCheck}>
        <div className="text-emerald-300 font-bold">Panel frei nutzbar · MIT</div>
        <div className="mt-2 text-sm text-blue-100">Kein Lizenzkey, keine Lizenzprüfung und keine Sperre. Dieses Panel basiert auf txAdmin (MIT) und bleibt frei. CloudCore Support und Updates sind nur ein optionales Angebot.</div>
        <div className="mt-3 flex flex-wrap gap-2">
          <a className="rounded-xl bg-blue-600 px-3 py-2 font-bold" href={data.support?.supportUrl||'https://cloudcore-systems.de'} target="_blank" rel="noreferrer">CloudCore Support (optional)</a>
          <a className="rounded-xl bg-slate-800 px-3 py-2 font-bold" href={data.support?.updateUrl||'https://github.com/GamingBigD/Cloudpanel-'} target="_blank" rel="noreferrer">Updates ansehen</a>
        </div>
      </Card>
      <Card title="Servername, Logo, Farbe & Sicherheit" icon={ShieldCheck}>
        <input className="w-full rounded-xl bg-slate-950/70 p-3" placeholder="Servername" value={form.serverName} onChange={e=>setForm({...form,serverName:e.target.value})}/>
        <input className="mt-2 w-full text-sm" type="file" accept="image/*" onChange={e=>onLogo(e.target.files?.[0])}/>
        <label className="mt-3 flex items-center gap-3 text-sm">Panel-Farbe
          <input type="color" value={form.accentColor} onChange={e=>{setForm({...form,accentColor:e.target.value});applyBranding({accentColor:e.target.value});}} className="h-10 w-16 cursor-pointer rounded bg-transparent"/>
          <span>{form.accentColor}</span></label>
        <div className="mt-1 text-xs text-blue-200">Name, Logo und Farbe wirken auf Login, Dashboard und In-Game-Menü. © CloudCore Systems bleibt klein sichtbar. Auch in Einstellungen → Allgemein einstellbar.</div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">{Object.entries(form.security||{}).map(([k,v]:any)=>
          <label key={k} className="flex gap-2"><input type="checkbox" checked={!!v} onChange={e=>setForm({...form,security:{...form.security,[k]:e.target.checked}})}/>{k}</label>)}</div>
        <button onClick={save} className="mt-4 w-full rounded-xl bg-blue-500 p-3 font-extrabold hover:bg-blue-400">Speichern</button>
      </Card>
      <Card title="Wirtschaft" icon={Coins}><div className="grid grid-cols-2 gap-2 text-sm">
        <div>Spieler<br/><b>{eco.players}</b></div><div>Cash<br/><b>{money(eco.cash)}</b></div><div>Bank<br/><b>{money(eco.bank)}</b></div><div>Schwarzgeld<br/><b>{money(eco.blackMoney)}</b></div></div>
        <div className="mt-3 text-sm">{eco.richest.map((p:any)=><div key={p.name} className="flex justify-between"><span>{p.name}</span><b>{money(p.total)}</b></div>)}</div></Card>
      <Card title="Performance" icon={Gauge}><div className="text-sm">CPU {perf?.cpu??'—'}% · RAM {perf?.ram??'—'}% · Spieler {perf?.players??data.map.players.length}</div>
        <svg viewBox="0 0 180 45" className="mt-2 h-20 w-full"><polyline fill="none" stroke="#38bdf8" strokeWidth="2" points={spark}/></svg>
        <Link className="text-blue-300 underline" href="/">Dashboard-Graphen öffnen</Link></Card>
      <Card title="Live-Karte" icon={MapPin}><div className="relative h-48 overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_35%_35%,var(--cc-accent),#020617_65%)]">
        {data.map.players.map((p:any,i:number)=><span key={p.netid} title={p.displayName} className="absolute h-3 w-3 rounded-full bg-cyan-300 ring-4 ring-cyan-300/30" style={{left:`${15+(i*17)%70}%`,top:`${20+(i*23)%60}%`}}/>)}
        {!data.map.players.length&&<div className="absolute inset-0 grid place-items-center text-blue-100">Kein Spieler online</div>}</div>
        <div className="mt-2 text-sm text-blue-100">{data.map.note}</div></Card>
      <Card title="Console Pro, Logs & Whitelist" icon={TerminalSquare}>
        <div className="flex flex-wrap gap-2"><Link className="rounded-xl bg-blue-600 px-3 py-2 font-bold" href="/server/console">Live Console</Link>
        <Link className="rounded-xl bg-blue-600 px-3 py-2 font-bold" href="/server/server-log">Server Log</Link>
        <Link className="rounded-xl bg-blue-600 px-3 py-2 font-bold" href="/allowlist">Whitelist</Link>
        <button onClick={archive} className="rounded-xl bg-slate-800 px-3 py-2 font-bold"><Archive className="mr-1 inline h-4 w-4"/>Archiv</button></div>
        <div className="mt-3 flex gap-2"><input className="min-w-0 flex-1 rounded-xl bg-slate-950/70 p-2" placeholder="Logs suchen" value={q} onChange={e=>setQ(e.target.value)}/>
        <select className="rounded-xl bg-slate-950 p-2" value={level} onChange={e=>setLevel(e.target.value)}><option value="all">Alle</option><option value="error">Fehler</option><option value="warn">Warn</option><option value="info">Info</option></select>
        <button onClick={loadLogs} className="rounded-xl bg-blue-500 px-3"><Search className="h-5 w-5"/></button></div>
        {!!logs.errors?.length&&<div className="mt-3 rounded-xl bg-red-950/60 p-3 text-sm"><b>Fehler gruppiert</b>{logs.errors.slice(0,5).map((e:any)=><div key={e.message}>{e.count}× {e.message}</div>)}</div>}
        <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-black/70 p-3 text-xs">{(logs.lines||[]).slice(-80).join('\n')||'Keine Treffer'}</pre>
        <div className="mt-2 text-xs text-blue-200">Archiv: {(logs.archive||data.logs.archive||[]).join(', ')||'noch leer'}</div>
      </Card>
    </div>
    <Card title="Schnellzugriff" icon={ListChecks}><div className="flex flex-wrap gap-2">
      {[['/players','Spieler'],['/history','Verlauf'],['/settings','Settings'],['/system/diagnostics','Diagnose'],['/server/resources','Resources']].map(([href,label])=>
      <Link key={href} href={href} className="rounded-xl bg-blue-600 px-3 py-2 font-bold">{label}</Link>)}</div>
      <div className="mt-2 flex items-center gap-2 text-sm text-blue-100"><Activity className="h-4 w-4"/>In-Game: /cloudcore oder /cpanel · txAdmin Credits bleiben erhalten.</div></Card>
  </div>;
}
