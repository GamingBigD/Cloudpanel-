import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { Users, MemoryStick, Cpu, HardDrive, AlertTriangle, History, LayoutGrid, Check, Server } from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';

// Handy-Startseite Widgets: echte Werte, ein-/ausblendbar (gespeichert), folgt Panel-Farbe.
const WIDGETS = [
  { id: 'spieler', label: 'Spieler online' },
  { id: 'server', label: 'Server-Status' },
  { id: 'ram', label: 'RAM' },
  { id: 'cpu', label: 'CPU-Last' },
  { id: 'disk', label: 'Festplatte' },
  { id: 'fehler', label: 'Fehler im Log' },
  { id: 'verlauf', label: 'Letzte Admin-Aktionen' },
];
const ALL = WIDGETS.map((w) => w.id);

export default function MobileWidgets() {
  const fetcher = useAuthedFetcher();
  const [data, setData] = useState<any>(null);
  const [edit, setEdit] = useState(false);
  const [enabled, setEnabled] = useState<string[]>(() => {
    try { const v = JSON.parse(localStorage.getItem('cloudcoreWidgets') || 'null'); return Array.isArray(v) && v.length ? v.filter((x: string) => ALL.includes(x)) : ALL; } catch { return ALL; }
  });
  const busy = useRef(false);
  const load = useCallback(async () => {
    if (busy.current) return; busy.current = true;
    try { setData(await fetcher('/cloudcore/widgets')); } catch {} finally { busy.current = false; }
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 30000);
    return () => clearInterval(t);
  }, [load]);
  const toggle = (id: string) => {
    const next = enabled.includes(id) ? enabled.filter((x) => x !== id) : [...enabled, id];
    setEnabled(next.length ? next : ALL);
    localStorage.setItem('cloudcoreWidgets', JSON.stringify(next.length ? next : ALL));
  };
  const bar = (pct: number) => (
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/20">
      <div className={`h-full rounded-full ${pct > 85 ? 'bg-red-500' : pct > 70 ? 'bg-amber-400' : 'bg-primary'}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
  const card = 'rounded-3xl border border-primary/30 bg-card p-4 text-card-foreground shadow-xl';
  const head = (Icon: any, label: string) => (
    <div className="flex items-center gap-2 text-sm font-bold opacity-80"><Icon className="h-5 w-5 text-primary" />{label}</div>
  );
  if (!data || data.error) return null;
  const show = (id: string) => enabled.includes(id);
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-extrabold"><LayoutGrid className="h-5 w-5 text-primary" />Widgets</h2>
        <button onClick={() => setEdit(!edit)} className="rounded-full bg-primary px-4 py-2 text-sm font-extrabold text-primary-foreground">
          {edit ? 'Fertig' : 'Widgets anpassen'}
        </button>
      </div>
      {edit && (
        <div className={`${card} flex flex-wrap gap-1.5`}>
          {WIDGETS.map((w) => (
            <button key={w.id} onClick={() => toggle(w.id)}
              className={`flex items-center gap-1 rounded-full px-3 py-2 text-xs font-extrabold ${show(w.id) ? 'bg-primary text-primary-foreground' : 'bg-muted opacity-70'}`}>
              {show(w.id) && <Check className="h-3.5 w-3.5" />}{w.label}
            </button>
          ))}
          <div className="w-full text-xs opacity-70">Auswahl wird auf diesem Gerät gespeichert.</div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {show('spieler') && (
          <Link href="/players" className={card}>
            {head(Users, 'Spieler online')}
            <div className="mt-1 text-3xl font-extrabold text-primary">{data.players}</div>
            <div className="truncate text-xs opacity-70">{data.playerNames?.length ? data.playerNames.join(', ') : 'Niemand online'}</div>
          </Link>
        )}
        {show('server') && (
          <div className={card}>
            {head(Server, 'Server-Status')}
            <div className={`mt-1 flex items-center gap-2 text-xl font-extrabold ${data.serverOnline ? 'text-green-500' : 'text-red-500'}`}>
              <span className={`h-3 w-3 rounded-full ${data.serverOnline ? 'bg-green-500' : 'bg-red-500'}`} />
              {data.serverOnline ? 'Online' : 'Offline'}
            </div>
            <div className="text-xs opacity-70">Panel läuft seit {data.uptimePanelH} Std.</div>
          </div>
        )}
        {show('ram') && (
          <div className={card}>
            {head(MemoryStick, 'RAM')}
            <div className="mt-1 text-xl font-extrabold text-primary">{data.ramPct} %</div>
            <div className="text-xs opacity-70">{Math.round(data.ramUsedMb / 102.4) / 10} / {Math.round(data.ramTotalMb / 102.4) / 10} GB · Panel {data.panelRamMb} MB</div>
            {bar(data.ramPct)}
          </div>
        )}
        {show('cpu') && (
          <div className={card}>
            {head(Cpu, 'CPU-Last')}
            <div className="mt-1 text-xl font-extrabold text-primary">{data.load1}</div>
            <div className="text-xs opacity-70">Last 1 Min. · {data.cpuCount} Kerne</div>
            {bar(Math.min(100, Math.round(data.load1 / Math.max(1, data.cpuCount) * 100)))}
          </div>
        )}
        {show('disk') && data.disk && (
          <div className={card}>
            {head(HardDrive, 'Festplatte')}
            <div className="mt-1 text-xl font-extrabold text-primary">{data.disk.usedPct} %</div>
            <div className="text-xs opacity-70">{data.disk.freeGb} GB frei von {data.disk.totalGb} GB</div>
            {bar(data.disk.usedPct)}
          </div>
        )}
        {show('fehler') && (
          <Link href="/server/server-log" className={card}>
            {head(AlertTriangle, 'Fehler im Log')}
            <div className={`mt-1 text-3xl font-extrabold ${data.errors ? 'text-red-500' : 'text-green-500'}`}>{data.errors}</div>
            <div className="text-xs opacity-70">{data.errors ? 'Tippen für Server-Protokoll' : 'Alles ruhig'}</div>
          </Link>
        )}
        {show('verlauf') && (
          <Link href="/history" className={`${card} col-span-2 lg:col-span-2`}>
            {head(History, 'Letzte Admin-Aktionen')}
            <div className="mt-2 space-y-1.5">
              {(data.lastActions || []).map((e: any, i: number) => (
                <div key={i} className="truncate rounded-xl bg-muted/60 px-3 py-2 text-sm">
                  <span className="font-mono text-xs opacity-70">{e.time}</span> <b>{e.admin}</b> · {e.action}
                </div>
              ))}
              {!(data.lastActions || []).length && <div className="text-sm opacity-70">Noch keine Aktionen.</div>}
            </div>
          </Link>
        )}
      </div>
    </section>
  );
}
