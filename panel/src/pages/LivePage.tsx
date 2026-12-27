import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, CalendarDays, CloudSun, HeartPulse, Plus, RefreshCw, Trash2, Users } from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';

// CloudCore Live (Realtime, alle 3 Sekunden frisch):
// 1 Team-Dienstplan + wer ist online, 8 Server-Gesundheit-Score,
// 7 Wetter/Zeit im Spiel steuern. Nur echte Werte, keine Fake-Werte.
const WEATHER_DE: Record<string,string> = {
  EXTRASUNNY:'Sonnig', CLEAR:'Klar', CLOUDS:'Wolkig', OVERCAST:'Bewölkt', RAIN:'Regen',
  THUNDER:'Gewitter', CLEARING:'Aufklarend', SMOG:'Smog', FOGGY:'Nebel',
  SNOWLIGHT:'Leichter Schnee', SNOW:'Schnee', BLIZZARD:'Schneesturm', XMAS:'Weihnachten', HALLOWEEN:'Halloween',
};
const DAYS = ['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag','Täglich'];
const pad = (n:any)=>String(n??0).padStart(2,'0');

export default function LivePage(){
  const fetcher=useAuthedFetcher();
  const [data,setData]=useState<any>(null);
  const [msg,setMsg]=useState('');
  const [weather,setWeather]=useState('EXTRASUNNY');
  const [hour,setHour]=useState(12);
  const [minute,setMinute]=useState(0);
  const [freeze,setFreeze]=useState(false);
  const [shift,setShift]=useState({name:'',day:'Montag',from:'18:00',to:'22:00',role:''});
  const [touchedWorld,setTouchedWorld]=useState(false);

  const busy=useRef(false);
  const load=useCallback(async()=>{
    if(busy.current) return; busy.current=true;
    try{
      const d=await fetcher('/cloudcore/live');
      if(d?.error){ setMsg(d.error); return; }
      setData(d);
      if(d.world && !touchedWorld){
        setWeather(d.world.weather); setHour(d.world.hour); setMinute(d.world.minute); setFreeze(!!d.world.freezeTime);
      }
    }catch(e:any){ setMsg(String(e.message||e)); } finally{ busy.current=false; }
  },[touchedWorld]);

  useEffect(()=>{
    load();
    const id=setInterval(()=>{ if(!document.hidden) load(); },3000);
    return ()=>clearInterval(id);
  },[load]);

  const post=async(url:string,body:any,ok:string)=>{
    try{
      const d=await fetcher(url,{method:'POST',body});
      setMsg(d?.error||ok);
      if(!d?.error) await load();
    }catch(e:any){ setMsg(String(e.message||e)); }
  };

  if(!data) return <div className="p-5">Live laden… {msg}</div>;
  const team=data.team||{members:[],shifts:[]};
  const health=data.health||{score:0,parts:[]};
  const scoreColor=health.score>=90?'text-green-500':health.score>=75?'text-lime-500':health.score>=55?'text-yellow-500':'text-red-500';
  const card="rounded-2xl border bg-card p-4 shadow-sm";
  const input="w-full rounded-lg border bg-background px-3 py-2 text-sm";
  const btn="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50";

  return <div className="mx-auto w-full max-w-6xl space-y-4 p-4 pb-24">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><Activity className="h-6 w-6 text-primary"/>CloudCore Live</h1>
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-green-500"/>Realtime · alle 3 Sekunden
        <button className="rounded-lg border px-2 py-1" onClick={load}><RefreshCw className="h-4 w-4"/></button>
      </span>
    </div>
    {msg && <div className="rounded-xl border bg-card p-3 text-sm">{msg}</div>}

    <div className="grid gap-4 lg:grid-cols-2">
      {/* 8 Server-Gesundheit */}
      <section className={card}>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><HeartPulse className="h-5 w-5 text-primary"/>Server-Gesundheit</h2>
        <div className="flex items-end gap-3">
          <span className={`text-6xl font-black leading-none ${scoreColor}`}>{health.score}</span>
          <span className="pb-1 text-muted-foreground">/ 100 · {health.label}</span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{width:`${health.score}%`}}/>
        </div>
        <div className="mt-4 space-y-2 text-sm">
          {(health.parts||[]).map((p:any)=>(
            <div key={p.label} className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2">
              <span><b>{p.label}</b> · {p.value}</span>
              <span className={p.deduction>0?'font-bold text-red-500':'text-green-500'}>{p.deduction>0?`-${p.deduction}`:'OK'}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{health.note} Spieler online: {health.players} · Panel-RAM: {health.panelRamMb} MB</p>
      </section>

      {/* 7 Wetter/Zeit */}
      <section className={card}>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><CloudSun className="h-5 w-5 text-primary"/>Wetter & Zeit im Spiel</h2>
        {data.world
          ? <p className="mb-3 rounded-lg bg-muted/50 px-3 py-2 text-sm">Aktiv: <b>{WEATHER_DE[data.world.weather]||data.world.weather}</b> · <b>{pad(data.world.hour)}:{pad(data.world.minute)}</b> Uhr{data.world.freezeTime?' · Zeit eingefroren':''} · gesetzt von {data.world.setBy}
              {data.ack
                ? <span className="block text-green-600">✓ Im Spiel übernommen ({data.ack.players} Spieler erreicht)</span>
                : <span className="block text-muted-foreground">Wird im Spiel übernommen, sobald der Server läuft…</span>}
            </p>
          : <p className="mb-3 rounded-lg bg-muted/50 px-3 py-2 text-sm">{data.note}</p>}
        <div className="grid grid-cols-2 gap-3">
          <label className="col-span-2 text-sm">Wetter
            <select className={input} value={weather} disabled={!data.canEditWorld}
              onChange={e=>{setWeather(e.target.value);setTouchedWorld(true);}}>
              {(data.weathers||[]).map((w:string)=><option key={w} value={w}>{WEATHER_DE[w]||w}</option>)}
            </select>
          </label>
          <label className="text-sm">Stunde
            <input className={input} type="number" min={0} max={23} value={hour} disabled={!data.canEditWorld}
              onChange={e=>{setHour(Number(e.target.value));setTouchedWorld(true);}}/>
          </label>
          <label className="text-sm">Minute
            <input className={input} type="number" min={0} max={59} value={minute} disabled={!data.canEditWorld}
              onChange={e=>{setMinute(Number(e.target.value));setTouchedWorld(true);}}/>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {[['Morgen',7],['Mittag',12],['Abend',19],['Nacht',23]].map(([label,h]:any)=>(
            <button key={label} className="rounded-lg border px-3 py-1.5 text-sm" disabled={!data.canEditWorld}
              onClick={()=>{setHour(h);setMinute(0);setTouchedWorld(true);}}>{label} {pad(h)}:00</button>
          ))}
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={freeze} disabled={!data.canEditWorld}
            onChange={e=>{setFreeze(e.target.checked);setTouchedWorld(true);}}/>
          Zeit einfrieren (Uhr bleibt stehen)
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className={btn} disabled={!data.canEditWorld}
            onClick={()=>post('/cloudcore/world',{weather,hour,minute,freezeTime:freeze},'Wetter/Zeit gesetzt – wird im Spiel übernommen.')}>
            Im Spiel übernehmen
          </button>
          <button className="rounded-lg border px-4 py-2 text-sm" disabled={!data.canEditWorld}
            onClick={()=>post('/cloudcore/world',{action:'reset'},'Zurück auf GTA-Standard.')}>
            GTA-Standard
          </button>
        </div>
        {!data.canEditWorld && <p className="mt-2 text-xs text-muted-foreground">Nur Master/Konsole-Schreiben darf Wetter und Zeit ändern.</p>}
      </section>
    </div>

    {/* 1 Team-Dienstplan */}
    <section className={card}>
      <h2 className="mb-1 flex items-center gap-2 text-lg font-bold"><Users className="h-5 w-5 text-primary"/>Team – wer ist online?</h2>
      <p className="mb-3 text-sm text-muted-foreground">{team.onlineCount} von {(team.members||[]).length} Team-Mitgliedern im Spiel · {team.playersOnline} Spieler gesamt. {team.note}</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {(team.members||[]).map((m:any)=>(
          <div key={m.name} className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
            <span className={`h-3 w-3 shrink-0 rounded-full ${m.onlineIngame?'animate-pulse bg-green-500':'bg-muted-foreground/40'}`}/>
            <div className="min-w-0">
              <div className="truncate font-semibold">{m.name} <span className="text-xs font-normal text-muted-foreground">{m.role}</span></div>
              <div className="text-xs text-muted-foreground">
                {m.onlineIngame?`Im Spiel online${m.ingameName&&m.ingameName!==m.name?` als ${m.ingameName}`:''} (${m.match}-Abgleich)`:'Nicht im Spiel'}
              </div>
            </div>
          </div>
        ))}
      </div>

      <h3 className="mb-2 mt-5 flex items-center gap-2 font-bold"><CalendarDays className="h-5 w-5 text-primary"/>Dienstplan</h3>
      {(team.shifts||[]).length===0
        ? <p className="text-sm text-muted-foreground">Noch keine Dienste eingetragen.</p>
        : <div className="space-y-2">
            {(team.shifts||[]).map((s:any)=>(
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                <span><b>{s.name}</b> · {s.day} {s.from}–{s.to}{s.role?` · ${s.role}`:''}</span>
                {data.canEditTeam && <button className="rounded-lg border px-2 py-1 text-red-500"
                  onClick={()=>post('/cloudcore/team',{action:'delete',id:s.id},'Dienst gelöscht.')}><Trash2 className="h-4 w-4"/></button>}
              </div>
            ))}
          </div>}
      {data.canEditTeam && <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
        <input className={input} placeholder="Name" value={shift.name} onChange={e=>setShift({...shift,name:e.target.value})}/>
        <select className={input} value={shift.day} onChange={e=>setShift({...shift,day:e.target.value})}>
          {DAYS.map(d=><option key={d} value={d}>{d}</option>)}
        </select>
        <input className={input} type="time" value={shift.from} onChange={e=>setShift({...shift,from:e.target.value})}/>
        <input className={input} type="time" value={shift.to} onChange={e=>setShift({...shift,to:e.target.value})}/>
        <input className={input} placeholder="Rolle (z. B. Support)" value={shift.role} onChange={e=>setShift({...shift,role:e.target.value})}/>
        <button className={`${btn} flex items-center justify-center gap-1`}
          onClick={()=>post('/cloudcore/team',{action:'add',...shift},'Dienst eingetragen.')}>
          <Plus className="h-4 w-4"/>Dienst
        </button>
      </div>}
    </section>
  </div>;
}
