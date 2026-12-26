import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Cpu, HardDrive, MemoryStick, Play, RefreshCw, RotateCcw, Search, Square, Star, Timer } from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';

const statusDe: Record<string,string> = { started:'Läuft', stopped:'Gestoppt', starting:'Startet', stopping:'Stoppt', uninitialized:'Nicht geladen', missing:'Fehlt' };
const fmtMb = (v:any) => v == null ? '–' : v >= 1024 ? `${(v/1024).toFixed(1)} GB` : `${Number(v).toFixed(v < 10 ? 1 : 0)} MB`;

export default function ResourcesPage() {
  const fetcher = useAuthedFetcher();
  const [data,setData] = useState<any>(null); const [q,setQ]=useState(''); const [filter,setFilter]=useState('Alle'); const [sort,setSort]=useState('Name'); const [msg,setMsg]=useState(''); const [busy,setBusy]=useState('');
  const [favs,setFavs]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem('cloudcoreResourceFavs')||'[]')}catch{return[]}});
  const load=async()=>{try{setData(await fetcher('/cloudcore/resources'))}catch(e:any){setMsg(String(e.message||e))}};
  useEffect(()=>{load()},[]);
  const toggleFav=(name:string)=>{const next=favs.includes(name)?favs.filter(x=>x!==name):[...favs,name];setFavs(next);localStorage.setItem('cloudcoreResourceFavs',JSON.stringify(next))};
  const act=async(r:any,action:string,label:string)=>{
    if(!window.confirm(`${label}: Resource „${r.name}“ wirklich ${label.toLowerCase()}?`))return;
    setBusy(r.name+action);
    try{const d=await fetcher('/fxserver/commands',{method:'POST',body:{action,parameter:r.name}});setMsg(d.msg||`${label} gesendet`);setTimeout(load,1200)}catch(e:any){setMsg(String(e.message||e))}finally{setBusy('')}
  };
  const resources=useMemo(()=>{let list=(data?.resources||[]).filter((r:any)=>{
    const hay=`${r.name} ${r.group} ${r.author} ${r.description} ${r.version}`.toLowerCase();
    const okFilter=filter==='Alle'||(filter==='Läuft'&&r.status==='started')||(filter==='Gestoppt'&&r.status!=='started')||(filter==='Fehler'&&r.errorCount>0)||(filter==='Favoriten'&&favs.includes(r.name));
    return hay.includes(q.toLowerCase())&&okFilter;
  });
  list=[...list].sort((a:any,b:any)=> sort==='Fehler'?b.errorCount-a.errorCount:sort==='Startzeit'?(b.bootMs||0)-(a.bootMs||0):sort==='Größe'?(b.sizeMb||0)-(a.sizeMb||0):a.name.localeCompare(b.name));
  return list.sort((a:any,b:any)=>Number(favs.includes(b.name))-Number(favs.includes(a.name)));
  },[data,q,filter,sort,favs]);
  if(!data)return <div className="p-5">Ressourcen laden… {msg}</div>;
  if(data.error)return <div className="p-5">{data.error}</div>;
  const s=data.stats;
  return <div className="flex w-full min-w-0 flex-col gap-4 pb-24 md:pb-4">
    <div className="rounded-3xl bg-primary p-5 text-primary-foreground shadow-xl">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-sm opacity-80">CloudCore Panel</div><h1 className="text-2xl font-extrabold">Ressourcen</h1>
      <div className="text-sm opacity-90">{s.total} gesamt · {s.started} laufen · {s.stopped} gestoppt · {s.errors} mit Fehlern</div></div>
      <button onClick={load} className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 font-extrabold text-slate-900"><RefreshCw className="h-5 w-5"/>Aktualisieren</button></div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-sm lg:grid-cols-4">
        <div className="rounded-2xl bg-black/25 p-3"><MemoryStick className="mb-1 h-5 w-5"/>Server-RAM<br/><b>{fmtMb(s.hostRamUsedMb)} / {fmtMb(s.hostRamTotalMb)}</b></div>
        <div className="rounded-2xl bg-black/25 p-3"><Cpu className="mb-1 h-5 w-5"/>Server-Last (1 Min.)<br/><b>{s.load1} · {s.cpuCount} Kerne</b></div>
        <div className="rounded-2xl bg-black/25 p-3"><HardDrive className="mb-1 h-5 w-5"/>Panel-RAM<br/><b>{fmtMb(s.panelRamMb)}</b></div>
        <div className="rounded-2xl bg-black/25 p-3"><Timer className="mb-1 h-5 w-5"/>Ressourcen-Ordner<br/><b>{fmtMb(s.totalSizeMb)}</b></div>
      </div>
      <div className="mt-3 text-xs opacity-80">FXServer liefert kein echtes RAM/CPU pro einzelner Resource. Darum ehrlich: Server-RAM/CPU oben, pro Karte Startzeit und Ordnergröße statt Fake-Werten.</div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-black/30 px-3"><Search className="h-5 w-5 shrink-0"/><input className="w-full bg-transparent p-3 outline-none placeholder:text-white/70" placeholder="Resource, Ordner, Autor suchen…" value={q} onChange={e=>setQ(e.target.value)}/></label>
        <select className="rounded-2xl bg-black/30 p-3 font-semibold" value={filter} onChange={e=>setFilter(e.target.value)}>{['Alle','Läuft','Gestoppt','Fehler','Favoriten'].map(x=><option key={x}>{x}</option>)}</select>
        <select className="rounded-2xl bg-black/30 p-3 font-semibold" value={sort} onChange={e=>setSort(e.target.value)}>{['Name','Fehler','Startzeit','Größe'].map(x=><option key={x} value={x}>Sortieren: {x}</option>)}</select>
      </div>
    </div>
    {msg&&<div className="rounded-2xl bg-primary p-3 font-semibold text-primary-foreground">{msg}</div>}
    {!resources.length&&<div className="rounded-3xl border p-6 text-center">Keine Ressourcen gefunden.</div>}
    <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
      {resources.map((r:any)=><section key={r.name} className="rounded-3xl border border-primary/30 bg-card p-4 text-card-foreground shadow-xl">
        <div className="flex items-start gap-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary font-extrabold text-primary-foreground">{r.name.slice(0,2).toUpperCase()}</div>
        <div className="min-w-0 flex-1"><div className="break-all font-extrabold">{r.name}</div><div className="text-xs opacity-70">{r.group}{r.version?` · v${r.version}`:''}{r.author?` · ${r.author}`:''}</div></div>
        <button aria-label="Favorit" onClick={()=>toggleFav(r.name)} className="rounded-xl bg-muted p-2"><Star className={`h-5 w-5 ${favs.includes(r.name)?'fill-amber-400 text-amber-400':''}`}/></button></div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className={`rounded-full px-2 py-1 text-xs font-extrabold text-white ${r.status==='started'?'bg-emerald-600':r.errorCount?'bg-red-600':'bg-slate-600'}`}>{statusDe[r.status]||r.status}</span>
          {r.errorCount>0&&<span className="rounded-full bg-red-600 px-2 py-1 text-xs font-extrabold text-white"><AlertTriangle className="mr-1 inline h-3 w-3"/>{r.errorCount} Fehler im Log</span>}
          {favs.includes(r.name)&&<span className="rounded-full bg-amber-400 px-2 py-1 text-xs font-extrabold text-amber-950">Favorit</span>}
        </div>
        {r.description&&<p className="mt-2 line-clamp-2 text-sm opacity-80">{r.description}</p>}
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm"><div className="rounded-2xl bg-muted p-3"><Timer className="mb-1 h-4 w-4 text-primary"/>Startzeit<br/><b>{r.bootMs==null?'–':`${r.bootMs} ms`}</b></div>
        <div className="rounded-2xl bg-muted p-3"><HardDrive className="mb-1 h-4 w-4 text-primary"/>Ordnergröße<br/><b>{fmtMb(r.sizeMb)}</b></div></div>
        {r.errors?.length>0&&<details className="mt-3 rounded-2xl bg-red-950/40 p-3 text-sm"><summary className="cursor-pointer font-bold">Fehler-Log ansehen</summary><div className="mt-2 space-y-1">{r.errors.map((x:string,i:number)=><div key={i} className="break-words rounded-lg bg-black/40 px-2 py-1 font-mono text-[11px]">{x}</div>)}</div></details>}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button disabled={!data.canControl||r.name==='monitor'||busy===r.name+'start_res'} onClick={()=>act(r,'start_res','Starten')} className="flex items-center justify-center gap-1 rounded-xl bg-emerald-600 p-3 font-extrabold text-white disabled:opacity-40"><Play className="h-4 w-4"/>Start</button>
          <button disabled={!data.canControl||r.name==='monitor'||busy===r.name+'stop_res'} onClick={()=>act(r,'stop_res','Stoppen')} className="flex items-center justify-center gap-1 rounded-xl bg-red-600 p-3 font-extrabold text-white disabled:opacity-40"><Square className="h-4 w-4"/>Stop</button>
          <button disabled={!data.canControl||r.name==='monitor'||busy===r.name+'restart_res'} onClick={()=>act(r,'restart_res','Neustarten')} className="flex items-center justify-center gap-1 rounded-xl bg-primary p-3 font-extrabold text-primary-foreground disabled:opacity-40"><RotateCcw className="h-4 w-4"/>Restart</button>
        </div>
        {r.name==='monitor'&&<div className="mt-2 text-center text-xs opacity-70">Panel-Resource geschützt</div>}
      </section>)}
    </div>
  </div>;
}
