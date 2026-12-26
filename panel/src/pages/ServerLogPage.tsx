import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Archive, ChevronLeft, ChevronRight, Download, Eraser, Info, Pause, Play, RefreshCw, Search, ScrollText, XCircle } from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';

// Alles Bisherige bleibt: Live/Verlauf (älter/neuer), Typ-Filter, Ansicht leeren, Von/Bis.
// Neu: Suche, Fehler/Warnung/Info, Live-Pause, Download, Archiv.
const TYPE_GROUPS: { label: string; types: string[] }[] = [
  { label: 'Spieler beigetreten', types: ['playerJoining', 'playerJoinDenied'] },
  { label: 'Spieler verlassen', types: ['playerDropped'] },
  { label: 'Chat-Nachrichten', types: ['ChatMessage'] },
  { label: 'Spieler gestorben', types: ['DeathNotice'] },
  { label: 'Menü-Aktionen', types: ['MenuEvent'] },
  { label: 'Explosionen', types: ['explosionEvent'] },
  { label: 'Befehle', types: ['CommandExecuted'] },
  { label: 'System-Ereignisse', types: ['LoggerStarted', 'DebugMessage'] },
];
const ALL_TYPES = TYPE_GROUPS.flatMap((g) => g.types);
const LEVELS = [
  { id: 'all', label: 'Alle' },
  { id: 'error', label: 'Fehler' },
  { id: 'warn', label: 'Warnung' },
  { id: 'info', label: 'Info' },
];
const fmtTs = (ts: any) => ts ? new Date(ts).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '–';
const fmtTime = (ts: any) => new Date(ts).toLocaleTimeString('de-DE');

function downloadText(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function ServerLogPage() {
  const fetcher = useAuthedFetcher();
  const [data, setData] = useState<any>(null);
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('all');
  const [enabled, setEnabled] = useState<string[]>(() => {
    try { const v = JSON.parse(localStorage.getItem('cloudcoreServerLogTypes') || 'null'); return Array.isArray(v) && v.length ? v : ALL_TYPES; } catch { return ALL_TYPES; }
  });
  const [paused, setPaused] = useState(false);
  const [history, setHistory] = useState(false);
  const [clearedAt, setClearedAt] = useState(0);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const stateRef = useRef({ q, level, enabled, paused, history });
  stateRef.current = { q, level, enabled, paused, history };

  const load = useCallback(async (dir = '', ref = 0) => {
    const s = stateRef.current;
    const params = new URLSearchParams({ q: s.q, level: s.level, types: s.enabled.join(','), limit: '500' });
    if (dir && ref) { params.set('dir', dir); params.set('ref', String(ref)); }
    try {
      const d = await fetcher(`/cloudcore/server-log?${params.toString()}`);
      setData(d);
      if (d?.error) setMsg(d.error);
      return d;
    } catch (e: any) { setMsg(String(e.message || e)); return null; }
  }, []);

  useEffect(() => { load(); }, [load]);
  // Live: alle 3 Sekunden neu laden, außer Pause, Verlauf oder Tab versteckt
  useEffect(() => {
    const t = setInterval(() => {
      const s = stateRef.current;
      if (!s.paused && !s.history && !document.hidden) load();
    }, 3000);
    return () => clearInterval(t);
  }, [load]);
  // Suche/Filter ändern -> sofort neu laden (kleine Verzögerung beim Tippen)
  useEffect(() => {
    const t = setTimeout(() => { setHistory(false); load(); }, 350);
    return () => clearTimeout(t);
  }, [q, level, enabled, load]);

  const toggleGroup = (types: string[]) => {
    const on = types.every((t) => enabled.includes(t));
    const next = on ? enabled.filter((t) => !types.includes(t)) : [...new Set([...enabled, ...types])];
    setEnabled(next.length ? next : ALL_TYPES);
    localStorage.setItem('cloudcoreServerLogTypes', JSON.stringify(next.length ? next : ALL_TYPES));
  };

  const entries = useMemo(() => (data?.entries || []).filter((e: any) => e.ts > clearedAt), [data, clearedAt]);
  const counts = data?.counts || { total: 0, matched: 0, error: 0, warn: 0, info: 0 };

  const goOlder = async () => { if (!data?.fromTs) return; setHistory(true); setPaused(true); await load('older', data.fromTs); };
  const goNewer = async () => {
    if (!data?.toTs) return;
    const d = await load('newer', data.toTs);
    if (d?.boundary) { setHistory(false); setPaused(false); load(); }
  };
  const goLive = () => { setHistory(false); setPaused(false); setClearedAt(0); load(); };

  const downloadFiltered = () => {
    const lines = entries.map((e: any) => `[${fmtTs(e.ts)}] [${e.level.toUpperCase()}] [${e.typeLabel}] ${e.srcName}: ${e.msg}`);
    downloadText(`server-log-${new Date().toISOString().slice(0, 10)}.txt`, lines.join('\n') + '\n');
    setMsg(`${lines.length} Einträge heruntergeladen.`);
  };
  const createArchive = async () => {
    setBusy('archive');
    try {
      const d = await fetcher('/cloudcore/server-log/archive', { method: 'POST', body: {} });
      setMsg(d.error || `Archiv erstellt: ${d.name} (${d.entries} Einträge, max. 14 Tage).`);
      load();
    } catch (e: any) { setMsg(String(e.message || e)); } finally { setBusy(''); }
  };
  const downloadArchive = async (name: string) => {
    setBusy(name);
    try {
      const d = await fetcher(`/cloudcore/server-log/archive?name=${encodeURIComponent(name)}`);
      if (d.error) setMsg(d.error); else downloadText(name, d.content || '');
    } catch (e: any) { setMsg(String(e.message || e)); } finally { setBusy(''); }
  };

  if (!data) return <div className="p-5">Server-Protokoll laden… {msg}</div>;
  if (data.error) return <div className="p-5">{data.error}</div>;

  const levelBadge = (l: string) => l === 'error'
    ? 'bg-red-600 text-white' : l === 'warn' ? 'bg-amber-400 text-amber-950' : 'bg-primary text-primary-foreground';
  const levelIcon = (l: string) => l === 'error' ? <XCircle className="h-3.5 w-3.5" /> : l === 'warn' ? <AlertTriangle className="h-3.5 w-3.5" /> : <Info className="h-3.5 w-3.5" />;

  return <div className="flex w-full min-w-0 flex-col gap-4 pb-24 md:pb-4">
    <div className="rounded-3xl bg-primary p-5 text-primary-foreground shadow-xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-sm opacity-80">CloudCore Panel</div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold"><ScrollText className="h-7 w-7" />Server-Protokoll</h1>
          <div className="text-sm opacity-90">
            Modus: <b>{history ? 'Verlauf' : paused ? 'Live pausiert' : 'Live'}</b> · {counts.matched} von {counts.total} Einträgen
          </div>
          <div className="text-xs opacity-80">Von: {fmtTs(data.fromTs)} · Bis: {fmtTs(data.toTs)}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setPaused(!paused)} className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 font-extrabold text-slate-900">
            {paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}{paused ? 'Live weiter' : 'Live pausieren'}
          </button>
          <button onClick={goLive} className="flex items-center gap-2 rounded-2xl bg-black/30 px-4 py-3 font-extrabold"><RefreshCw className="h-5 w-5" />Live</button>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
        <button onClick={() => setLevel(level === 'error' ? 'all' : 'error')} className={`rounded-2xl p-3 font-extrabold ${level === 'error' ? 'bg-white text-red-700' : 'bg-red-600 text-white'}`}>
          <XCircle className="mx-auto mb-1 h-5 w-5" />{counts.error} Fehler
        </button>
        <button onClick={() => setLevel(level === 'warn' ? 'all' : 'warn')} className={`rounded-2xl p-3 font-extrabold ${level === 'warn' ? 'bg-white text-amber-700' : 'bg-amber-400 text-amber-950'}`}>
          <AlertTriangle className="mx-auto mb-1 h-5 w-5" />{counts.warn} Warnungen
        </button>
        <button onClick={() => setLevel(level === 'info' ? 'all' : 'info')} className={`rounded-2xl p-3 font-extrabold ${level === 'info' ? 'bg-white text-slate-900' : 'bg-black/25'}`}>
          <Info className="mx-auto mb-1 h-5 w-5" />{counts.info} Info
        </button>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-black/30 px-3">
          <Search className="h-5 w-5 shrink-0" />
          <input className="w-full bg-transparent p-3 outline-none placeholder:text-white/70" placeholder="Spieler, Ereignis oder Text suchen…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="rounded-2xl bg-black/30 p-3 font-semibold" value={level} onChange={(e) => setLevel(e.target.value)}>
          {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {TYPE_GROUPS.map((g) => {
          const on = g.types.every((t) => enabled.includes(t));
          return <button key={g.label} onClick={() => toggleGroup(g.types)}
            className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${on ? 'bg-white text-slate-900' : 'bg-black/30 opacity-70'}`}>{g.label}</button>;
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={goOlder} disabled={!data.fromTs} className="flex items-center gap-1 rounded-2xl bg-black/30 px-4 py-2.5 font-bold disabled:opacity-40"><ChevronLeft className="h-4 w-4" />Älter ansehen</button>
        <button onClick={goNewer} disabled={!history} className="flex items-center gap-1 rounded-2xl bg-black/30 px-4 py-2.5 font-bold disabled:opacity-40">Neuer ansehen<ChevronRight className="h-4 w-4" /></button>
        <button onClick={() => setClearedAt(Date.now())} className="flex items-center gap-1 rounded-2xl bg-black/30 px-4 py-2.5 font-bold"><Eraser className="h-4 w-4" />Ansicht leeren</button>
        <button onClick={downloadFiltered} className="flex items-center gap-1 rounded-2xl bg-white px-4 py-2.5 font-extrabold text-slate-900"><Download className="h-4 w-4" />Download</button>
        <button onClick={createArchive} disabled={busy === 'archive'} className="flex items-center gap-1 rounded-2xl bg-black/30 px-4 py-2.5 font-bold disabled:opacity-40"><Archive className="h-4 w-4" />Archiv erstellen</button>
      </div>
      <div className="mt-3 text-xs opacity-80">{data.note} „Ansicht leeren“ löscht nichts auf dem Server.</div>
    </div>

    {msg && <div className="rounded-2xl bg-primary p-3 font-semibold text-primary-foreground">{msg}</div>}

    {data.archive?.length > 0 && <section className="rounded-3xl border border-primary/30 bg-card p-4 text-card-foreground shadow-xl">
      <h2 className="flex items-center gap-2 font-extrabold"><Archive className="h-5 w-5 text-primary" />Archiv (max. 14 Tage)</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {data.archive.map((a: any) => <button key={a.name} onClick={() => downloadArchive(a.name)} disabled={busy === a.name}
          className="flex items-center justify-between gap-2 rounded-2xl bg-muted p-3 text-left font-semibold disabled:opacity-40">
          <span className="break-all">{a.name}<span className="block text-xs opacity-70">{a.sizeKb} KB</span></span>
          <Download className="h-5 w-5 shrink-0 text-primary" />
        </button>)}
      </div>
    </section>}

    <section className="rounded-3xl border border-primary/30 bg-card p-3 text-card-foreground shadow-xl sm:p-4">
      {!entries.length && <div className="p-6 text-center">Keine Einträge gefunden. Suche oder Filter anpassen.</div>}
      <div className="space-y-1.5">
        {entries.map((e: any, i: number) => <div key={`${e.ts}-${i}`}
          className={`flex flex-col gap-1 rounded-2xl p-3 text-sm sm:flex-row sm:items-start sm:gap-3 ${e.level === 'error' ? 'bg-red-950/40' : e.level === 'warn' ? 'bg-amber-950/30' : 'bg-muted/60'}`}>
          <span className="shrink-0 font-mono text-xs opacity-70">[{fmtTime(e.ts)}]</span>
          <span className={`flex w-fit shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${levelBadge(e.level)}`}>
            {levelIcon(e.level)}{e.level === 'error' ? 'Fehler' : e.level === 'warn' ? 'Warnung' : 'Info'}
          </span>
          <span className="shrink-0 rounded-full bg-primary/20 px-2 py-0.5 text-[11px] font-bold text-primary">{e.typeLabel}</span>
          <span className="min-w-0 break-words"><b>{e.srcId ? `[${String(e.srcId).split('#')[1] || ''}] ${e.srcName}` : e.srcName}</b> · {e.msg}</span>
        </div>)}
      </div>
    </section>
  </div>;
}
