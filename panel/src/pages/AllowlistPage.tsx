import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Clock, Plus, RefreshCw, Search, ShieldCheck, Trash2, UserCheck, Users, X } from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';

// Nur Design/Sortierung: alle Funktionen sind die bisherigen Allowlist-Funktionen.
const MODE_DE: Record<string,string> = {
  disabled:'Deaktiviert', adminOnly:'Nur Admins (Wartungsmodus)', approvedLicense:'Freigegebene Lizenz',
  discordMember:'Discord-Servermitglied', discordRoles:'Discord-Serverrollen', external:'Externe Allowlist-Resource',
};
const fmt = (ts:any)=> ts ? new Date(ts).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '–';

export default function AllowlistPage(){
  const fetcher=useAuthedFetcher();
  const [meta,setMeta]=useState<any>(null);
  const [reqData,setReqData]=useState<any>(null);
  const [approvals,setApprovals]=useState<any[]>([]);
  const [search,setSearch]=useState('');
  const [page,setPage]=useState(1);
  const [identifier,setIdentifier]=useState('');
  const [msg,setMsg]=useState('');
  const [busy,setBusy]=useState('');

  const load=useCallback(async(nextPage=page,nextSearch=search)=>{
    try{
      const params=new URLSearchParams({page:String(nextPage)});
      if(nextSearch.trim()) params.set('searchString',nextSearch.trim());
      const [m,r,a]=await Promise.all([
        fetcher('/cloudcore/allowlist'),
        fetcher(`/whitelist/requests?${params.toString()}`),
        fetcher('/whitelist/approvals'),
      ]);
      setMeta(m); setReqData(r); setApprovals(Array.isArray(a)?a:[]);
      if(m?.error) setMsg(m.error); else if(r?.error) setMsg(r.error);
    }catch(e:any){ setMsg(String(e.message||e)); }
  },[page,search]);

  useEffect(()=>{ load(1,''); },[]);
  const doSearch=()=>{ setPage(1); load(1,search); };
  const goPage=(p:number)=>{ setPage(p); load(p,search); };
  const act=async(url:string,body:any,ok:string)=>{
    setBusy(url+JSON.stringify(body));
    try{
      const d=await fetcher(url,{method:'POST',body});
      setMsg(d?.error||ok);
      if(!d?.error) await load(page,search);
    }catch(e:any){ setMsg(String(e.message||e)); } finally{ setBusy(''); }
  };
  const addApproval=async()=>{
    if(!identifier.trim()) return setMsg('Bitte eine Kennung eingeben, z. B. license:… oder discord:…');
    await act('/whitelist/approvals/add',{identifier:identifier.trim()},'Freigabe hinzugefügt.');
    setIdentifier('');
  };

  if(!meta||!reqData) return <div className="p-5">Allowlist laden… {msg}</div>;
  const can=!!meta.hasWhitelistPermission;
  const requests=reqData.requests||[];
  const totalPages=reqData.totalPages||1;

  const avatar=(url:string,name:string)=> url
    ? <img src={url} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
    : <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">{(name||'?').slice(0,1).toUpperCase()}</div>;

  return <div className="mx-auto w-full max-w-6xl space-y-4 p-3 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><ShieldCheck className="h-7 w-7 text-primary"/>Allowlist</h1>
        <p className="text-sm text-muted-foreground">Anfragen prüfen und Freigaben verwalten.</p>
      </div>
      <button onClick={()=>load()} className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground"><RefreshCw className="h-4 w-4"/>Aktualisieren</button>
    </div>

    {msg && <div className="rounded-xl border bg-card p-3 text-sm">{msg}</div>}
    {!can && <div className="rounded-xl border border-amber-400/50 bg-amber-400/10 p-3 text-sm">Du hast kein Allowlist-Recht. Ansehen geht, Ändern nicht.</div>}
    {meta.mode!=='approvedLicense' && <div className="flex gap-3 rounded-2xl border border-amber-400/50 bg-amber-400/10 p-4">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500"/>
      <div className="text-sm"><b>Achtung:</b> Der Server ist nicht im Modus „Freigegebene Lizenz“ (aktuell: {MODE_DE[meta.mode]||meta.mode}). Änderungen hier wirken sich dann nicht auf den Beitritt aus. Ändern unter <a className="font-semibold text-primary underline" href="/settings#allowlist">Einstellungen → Allowlist</a>.</div>
    </div>}

    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <div className="rounded-2xl border bg-card p-4"><Users className="mb-2 h-6 w-6 text-primary"/><div className="text-2xl font-bold">{reqData.cntTotal??0}</div><div className="text-sm text-muted-foreground">Offene Anfragen</div></div>
      <div className="rounded-2xl border bg-card p-4"><UserCheck className="mb-2 h-6 w-6 text-primary"/><div className="text-2xl font-bold">{approvals.length}</div><div className="text-sm text-muted-foreground">Freigaben warten auf Beitritt</div></div>
      <div className="col-span-2 rounded-2xl border bg-card p-4 lg:col-span-1"><ShieldCheck className="mb-2 h-6 w-6 text-primary"/><div className="text-lg font-bold">{MODE_DE[meta.mode]||meta.mode}</div><div className="text-sm text-muted-foreground">Aktueller Modus</div></div>
    </div>

    <section className="rounded-2xl border bg-card p-4">
      <h2 className="text-lg font-bold">Allowlist-Anfragen <span className="text-primary">({reqData.cntFiltered??requests.length})</span></h2>
      <p className="mb-3 text-sm text-muted-foreground">Spieler, die beitreten wollten, aber nicht freigegeben waren.</p>
      <div className="mb-3 flex gap-2">
        <div className="relative flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"/><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&doSearch()} placeholder="Spielername oder R1234" className="w-full rounded-xl border bg-background py-2.5 pl-9 pr-3"/></div>
        <button onClick={doSearch} className="rounded-xl bg-primary px-4 font-semibold text-primary-foreground">Suchen</button>
      </div>
      <div className="space-y-2">
        {requests.length===0 && <div className="rounded-xl bg-muted/40 p-5 text-center text-muted-foreground">Noch keine Spieler hier.</div>}
        {requests.map((r:any)=><div key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-background p-3">
          {avatar(r.discordAvatar,r.playerDisplayName)}
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{r.playerDisplayName} <span className="ml-1 rounded-md bg-primary/15 px-1.5 py-0.5 text-xs font-bold text-primary">{r.id}</span></div>
            <div className="truncate text-sm text-muted-foreground">{r.discordTag?`Discord: ${r.discordTag}`:'Kein Discord'} · <Clock className="inline h-3.5 w-3.5"/> {fmt(r.tsLastAttempt)}</div>
          </div>
          <button disabled={!can||!!busy} onClick={()=>act('/whitelist/requests/approve',{reqId:r.id},'Anfrage freigegeben.')} className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 font-semibold text-white disabled:opacity-40"><Check className="h-4 w-4"/>Freigeben</button>
          <button disabled={!can||!!busy} onClick={()=>act('/whitelist/requests/deny',{reqId:r.id},'Anfrage abgelehnt.')} className="flex items-center gap-1 rounded-xl bg-red-600 px-3 py-2 font-semibold text-white disabled:opacity-40"><X className="h-4 w-4"/>Ablehnen</button>
        </div>)}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button disabled={!can||!!busy||!requests.length} onClick={()=>confirm('Alle sichtbaren Anfragen ablehnen?')&&act('/whitelist/requests/deny_all',{newestVisible:reqData.newest},'Alle Anfragen abgelehnt.')} className="rounded-xl border border-red-500 px-3 py-2 font-semibold text-red-500 disabled:opacity-40">Alle ablehnen</button>
        <div className="flex items-center gap-2">
          <button disabled={page<=1} onClick={()=>goPage(page-1)} className="rounded-xl border p-2 disabled:opacity-40"><ChevronLeft className="h-4 w-4"/></button>
          <span className="text-sm">Seite {page} / {totalPages}</span>
          <button disabled={page>=totalPages} onClick={()=>goPage(page+1)} className="rounded-xl border p-2 disabled:opacity-40"><ChevronRight className="h-4 w-4"/></button>
        </div>
      </div>
    </section>

    <section className="rounded-2xl border bg-card p-4">
      <h2 className="text-lg font-bold">Freigaben warten auf Beitritt <span className="text-primary">({approvals.length})</span></h2>
      <p className="mb-3 text-sm text-muted-foreground">Spieler sind schon freigegeben, aber noch nicht beigetreten.</p>
      <div className="mb-3 flex gap-2">
        <input value={identifier} onChange={e=>setIdentifier(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addApproval()} placeholder="license:… oder discord:…" className="min-w-0 flex-1 rounded-xl border bg-background px-3 py-2.5"/>
        <button disabled={!can||!!busy} onClick={addApproval} className="flex items-center gap-1 rounded-xl bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-40"><Plus className="h-4 w-4"/>Freigabe hinzufügen</button>
      </div>
      <div className="space-y-2">
        {approvals.length===0 && <div className="rounded-xl bg-muted/40 p-5 text-center text-muted-foreground">Noch keine Spieler hier.</div>}
        {approvals.map((a:any)=><div key={a.identifier} className="flex flex-wrap items-center gap-3 rounded-xl border bg-background p-3">
          {avatar(a.playerAvatar,a.playerName)}
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{a.playerName}</div>
            <div className="truncate text-sm text-muted-foreground">Freigegeben von {a.approvedBy} · {fmt(a.tsApproved)}</div>
            <div className="truncate text-xs text-muted-foreground">{a.identifier}</div>
          </div>
          <button disabled={!can||!!busy} onClick={()=>confirm(`Freigabe von ${a.playerName} entfernen?`)&&act('/whitelist/approvals/remove',{identifier:a.identifier},'Freigabe entfernt.')} className="flex items-center gap-1 rounded-xl bg-red-600 px-3 py-2 font-semibold text-white disabled:opacity-40"><Trash2 className="h-4 w-4"/>Entfernen</button>
        </div>)}
      </div>
    </section>
  </div>;
}
