import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, ArrowUp, Bug, Check, CheckCircle2, ChevronDown, Download,
  Loader2, Newspaper, RefreshCw, RotateCcw, ShieldCheck, Sparkles, Wrench,
} from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';

// Sicheres Mini-Markdown: React-Textknoten statt HTML, kein XSS.
function inline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https:\/\/github\.com\/[^)]+\))/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={i} className="rounded bg-sky-950/60 px-1 text-sky-100">{part.slice(1, -1)}</code>;
    const m = part.match(/^\[([^\]]+)\]\((https:\/\/github\.com\/[^)]+)\)$/);
    if (m) return <a key={i} className="text-sky-300 underline" href={m[2]} target="_blank" rel="noreferrer">{m[1]}</a>;
    return <span key={i}>{part}</span>;
  });
}

function Notes({ text }: { text: string }) {
  const lines = String(text || '').split(/\r?\n/);
  return <div className="space-y-1.5 text-sm leading-6 text-sky-100/80">{lines.map((line, i) => {
    const t = line.trim();
    if (!t || t === '---') return null;
    if (t.startsWith('### ')) return <h4 key={i} className="pt-3 font-bold text-white">{inline(t.slice(4))}</h4>;
    if (t.startsWith('## ')) return <h3 key={i} className="pt-3 text-base font-bold text-white">{inline(t.slice(3))}</h3>;
    if (t.startsWith('# ')) return <h3 key={i} className="text-base font-bold text-white">{inline(t.slice(2))}</h3>;
    if (/^[-*] /.test(t)) return <p key={i} className="pl-4">• {inline(t.slice(2))}</p>;
    if (/^\d+\. /.test(t)) return <p key={i} className="pl-4">{inline(t)}</p>;
    return <p key={i}>{inline(t)}</p>;
  })}</div>;
}

type Category = 'neu' | 'fix' | 'verbessert';
const categoryMeta: Record<Category, { label: string; chip: string; dot: string; icon: any }> = {
  neu: { label: 'NEU', chip: 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300', dot: 'bg-emerald-400', icon: Sparkles },
  fix: { label: 'FIX', chip: 'border-red-400/60 bg-red-500/15 text-red-300', dot: 'bg-red-400', icon: Bug },
  verbessert: { label: 'VERBESSERT', chip: 'border-sky-400/60 bg-sky-500/15 text-sky-300', dot: 'bg-sky-400', icon: Wrench },
};

function classify(text: string, heading = ''): Category {
  const s = `${heading} ${text}`.toLowerCase();
  if (/(fix|gefixt|fehler|falsch|entfernt|weg|banner|bug|korrigiert|behoben)/.test(s)) return 'fix';
  if (/(verbessert|sortiert|performance|klarer|lesbar|optimiert|neu sortiert|überarbeitet)/.test(s)) return 'verbessert';
  return 'neu';
}

function germanBullets(notes: string, limit = 6) {
  const lines = String(notes || '').split(/\r?\n/);
  const out: { text: string; category: Category }[] = [];
  let inGerman = false;
  let heading = '';
  for (const raw of lines) {
    const t = raw.trim();
    if (/^## .*Deutsch/.test(t)) { inGerman = true; continue; }
    if (/^## .*English/.test(t)) break;
    if (!inGerman && lines.some((l) => /Deutsch/.test(l))) continue;
    if (t.startsWith('### ')) { heading = t.slice(4); continue; }
    if (/^[-*] /.test(t)) {
      const text = t.slice(2).replace(/\*\*/g, '');
      if (text.length > 8) out.push({ text, category: classify(text, heading) });
      if (out.length >= limit) break;
    }
  }
  return out;
}

function releaseCategories(notes: string): Category[] {
  const cats = new Set(germanBullets(notes, 40).map((b) => b.category));
  return (['neu', 'fix', 'verbessert'] as Category[]).filter((c) => cats.has(c));
}

function shortVersion(v?: string) {
  if (!v) return '–';
  const m = String(v).match(/beta\.(\d+)/i);
  return m ? `Beta.${m[1]}` : v;
}

// Nur das neueste Changelog anzeigen: aus den Release Notes nur den
// Abschnitt der neuesten Version schneiden, alte Beta-Abschnitte raus.
function latestNotes(notes: string, version?: string) {
  const text = String(notes || '');
  const lines = text.split(/\r?\n/);
  const beta = String(version || '').match(/beta\.(\d+)/i)?.[1];
  const isHeading = (l: string) => /^###\s+/.test(l.trim());
  const start = lines.findIndex((l) => isHeading(l) && beta && new RegExp(`Beta\\.${beta}\\b`, 'i').test(l));
  const firstHeading = lines.findIndex(isHeading);
  const from = start >= 0 ? start : firstHeading;
  if (from < 0) return text;
  let end = lines.length;
  for (let i = from + 1; i < lines.length; i++) {
    const t = lines[i].trim();
    if (isHeading(lines[i]) || /^##\s+/.test(t)) { end = i; break; }
  }
  return lines.slice(from, end).join('\n').trim();
}

const steps = ['Backup', 'Download', 'SHA-Prüfung', 'Installieren', 'Neustart'];

// CloudCore Panel Update (Mischung App-Store + Release-Karte, nur neuestes Changelog):
// Prüfung gegen offizielles GitHub-Repo, Update nur Master/Administrator,
// keine Lizenzprüfung (MIT), Changelog sicher gerendert.
export default function UpdatePage({ embedded = false }: { embedded?: boolean } = {}) {
  const fetcher = useAuthedFetcher();
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [applying, setApplying] = useState(false);
  const [step, setStep] = useState(-1);
  const [showConfirm, setShowConfirm] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(true);
  const [resultChangelog, setResultChangelog] = useState<any>(null);
  const [restartMode, setRestartMode] = useState<'auto' | 'manual'>('manual');
  const [countdown, setCountdown] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const installCmd = 'sudo bash monitor/docs/nginx/install-restart-page.sh --domain panel.example.de';
  const copyInstallCmd = async () => {
    try { await navigator.clipboard.writeText(installCmd); setCopied(true); setTimeout(() => setCopied(false), 2500); }
    catch { setMsg(`Befehl bitte von Hand kopieren: ${installCmd}`); }
  };

  const load = useCallback(async (force = false) => {
    setBusy(true);
    try {
      const d = await fetcher(`/cloudcore/update/check${force ? '?force=1' : ''}`);
      setData(d);
      if (d?.error) setMsg(d.error);
    } catch (e: any) { setMsg(String(e.message || e)); }
    finally { setBusy(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!applying) return;
    setStep(0);
    const id = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 2)), 3500);
    return () => clearInterval(id);
  }, [applying]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) { setMsg('Neustart läuft… Panel ist kurz weg und kommt mit der neuen Version zurück (Host-Autostart nötig).'); return; }
    const id = setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(id);
  }, [countdown]);

  const cancelRestart = async () => {
    try {
      const d = await fetcher('/cloudcore/update/restart/cancel', { method: 'POST', body: {} });
      setMsg(d?.message || 'Neustart abgebrochen.');
      if (d?.cancelled) setCountdown(null);
    } catch (e: any) { setMsg(String(e.message || e)); }
  };

  const apply = async () => {
    // Changelog der neuen Version wird beim Ausführen mit eingefügt/angezeigt.
    setResultChangelog(rel || null);
    setChangelogOpen(true);
    setShowConfirm(false);
    setBusy(true); setApplying(true); setMsg('Update wird im Panel ausgeführt: Backup, Download, SHA-Prüfung, Installieren…');
    try {
      const d = await fetcher('/cloudcore/update/apply', { method: 'POST', body: { confirm: true, restartMode } });
      setMsg(d?.message || d?.error || 'Fertig.');
      if (d?.changelog) setResultChangelog(d.changelog);
      if (d?.ok) {
        setStep(steps.length - 1); setChangelogOpen(true);
        if (d.restartMode === 'auto' && d.restartInSeconds) setCountdown(d.restartInSeconds);
        await load(true);
      }
      else setStep(-1);
    } catch (e: any) { setMsg(String(e.message || e)); setStep(-1); }
    finally { setBusy(false); setApplying(false); }
  };

  const rel = data?.release;
  // Nur neuestes Release, kein Verlauf / keine alten Karten.
  const changelog: any[] = useMemo(() => (rel ? [rel] : []), [rel]);
  const newestNotes = useMemo(() => latestNotes(rel?.notes || '', rel?.version), [rel]);
  const highlights = useMemo(() => germanBullets(newestNotes, 3), [newestNotes]);
  const updateAvailable = !!data?.updateAvailable;
  const restartNeeded = !!data?.restartNeeded;

  return (
    <div className={embedded ? "w-full space-y-5 text-white" : "mx-auto w-full max-w-6xl space-y-5 p-4 pb-24 text-white"}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight">
            <Download className="h-7 w-7 text-sky-400" />Update &amp; Changelog
          </h1>
          <p className="mt-1 text-sm text-sky-200/70">Wie im App Store: nur sehen, was in der neuesten Version neu ist, dann updaten.</p>
        </div>
        <button className="flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-950/40 px-3 py-2 text-sm font-semibold hover:bg-sky-900/50 disabled:opacity-50" disabled={busy} onClick={() => load(true)}>
          <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />Prüfen
        </button>
      </div>

      {msg && <div className="rounded-2xl border border-sky-400/30 bg-[#0b2a4d] p-3 text-sm text-sky-100">{msg}</div>}
      {countdown !== null && countdown > 0 && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-400/60 bg-amber-500/15 p-4 sm:flex-row sm:items-center">
          <p className="font-bold text-amber-100">Automatischer Neustart in {countdown} Sekunden – Spieler wurden gewarnt.</p>
          <button className="rounded-xl bg-red-600 px-4 py-2.5 font-extrabold text-white hover:bg-red-500" onClick={cancelRestart}>Neustart abbrechen</button>
        </div>
      )}
      {!data && <div className="rounded-3xl border border-sky-400/25 bg-[#0b2a4d] p-6">Update-Status laden…</div>}

      {data && (
        <>
          {/* App-Store Update-Karte */}
          <section className="overflow-hidden rounded-3xl border border-sky-400/40 bg-gradient-to-br from-[#155da8] via-[#0f4c8c] to-[#0b3f7d] p-5 shadow-lg sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl shadow-md ${updateAvailable ? 'bg-emerald-500' : 'bg-sky-500'}`}>
                {updateAvailable ? <ArrowUp className="h-10 w-10 text-white" /> : <Check className="h-10 w-10 text-white" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold uppercase tracking-wide text-sky-300">
                  {restartNeeded ? 'Neustart nötig' : updateAvailable ? 'Update verfügbar' : 'Panel ist aktuell'}
                </p>
                <h2 className="mt-1 text-3xl font-extrabold leading-tight sm:text-4xl">
                  CloudCore Panel {shortVersion(data.latestVersion || data.currentVersion)}
                </h2>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-sky-100/85">
                  <span>Läuft <b>{shortVersion(data.currentVersion)}</b></span>
                  {restartNeeded && <span>· Installiert <b>{shortVersion(data.diskVersion)}</b></span>}
                  <ArrowRight className="h-4 w-4" />
                  <span>Neu ist <b>{shortVersion(data.latestVersion || data.currentVersion)}</b></span>
                  {rel?.publishedAt && <span>· {new Date(rel.publishedAt).toLocaleDateString('de-DE')}</span>}
                </p>
                {restartNeeded && (
                  <p className="mt-3 rounded-2xl border border-amber-400/60 bg-amber-500/15 px-4 py-3 text-sm font-bold text-amber-100">
                    {shortVersion(data.diskVersion)} ist schon installiert, läuft aber noch nicht. Bitte FXServer/Panel neu starten – doppelt installieren geht nicht mehr.
                  </p>
                )}
                {updateAvailable && (
                  <p className="mt-3 rounded-2xl bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-100">
                    Update hier im Panel ausführen, Changelog wird mit eingefügt. Neustart danach automatisch oder später selber – du entscheidest.
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className={`rounded-full border px-3 py-1 text-xs font-extrabold ${categoryMeta.neu.chip}`}>NEU</span>
                  <span className="rounded-full border border-orange-400/60 bg-orange-500/15 px-3 py-1 text-xs font-extrabold text-orange-300">BACKUP</span>
                  <span className="rounded-full border border-teal-400/60 bg-teal-500/15 px-3 py-1 text-xs font-extrabold text-teal-300">ROLLBACK</span>
                  <span className="rounded-full border border-sky-300/50 bg-sky-400/10 px-3 py-1 text-xs font-extrabold text-sky-200">KEINE LIZENZ</span>
                </div>
              </div>
            </div>

            {(applying || step >= 0) && (
              <div className="mt-6 rounded-2xl bg-sky-950/40 p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold">
                  {applying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                  {applying ? 'Update läuft…' : 'Update installiert – bitte FXServer/Panel neu starten'}
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {steps.map((s, i) => (
                    <div key={s} className="text-center">
                      <div className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold ${i < step ? 'bg-emerald-500 text-white' : i === step ? 'animate-pulse bg-sky-400 text-sky-950' : 'bg-sky-900 text-sky-300'}`}>
                        {i < step ? <Check className="h-4 w-4" /> : i + 1}
                      </div>
                      <p className="mt-1 text-[11px] font-semibold text-sky-100/80">{s}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-sky-950">
                  <div className="h-full rounded-full bg-emerald-400 transition-all duration-700" style={{ width: `${Math.max(8, ((step + 1) / steps.length) * 100)}%` }} />
                </div>
                {(resultChangelog || rel) && (
                  <div className="mt-4 rounded-2xl border border-sky-400/30 bg-[#0d335c] p-4">
                    <p className="mb-2 flex items-center gap-2 font-extrabold"><Newspaper className="h-5 w-5 text-sky-400" />Changelog {shortVersion((resultChangelog || rel)?.version)} – wird mit dem Update eingefügt</p>
                    <div className="max-h-64 overflow-auto pr-1"><Notes text={latestNotes((resultChangelog || rel)?.notes || '', (resultChangelog || rel)?.version)} /></div>
                  </div>
                )}
              </div>
            )}

            {updateAvailable && data.canUpdate && !showConfirm && (
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button className="flex-1 rounded-2xl bg-[#22c55e] px-5 py-4 text-lg font-extrabold text-white shadow hover:bg-emerald-400 disabled:opacity-50" disabled={busy} onClick={() => { setShowConfirm(true); setChangelogOpen(true); }}>
                  {applying ? 'Update läuft…' : 'Jetzt updaten'}
                </button>
                <button className="flex-1 rounded-2xl bg-[#082f5f] px-5 py-4 text-lg font-extrabold text-white hover:bg-sky-950" onClick={() => { setChangelogOpen(true); document.getElementById('changelog')?.scrollIntoView({ behavior: 'smooth' }); }}>
                  Changelog ansehen
                </button>
              </div>
            )}
            {updateAvailable && data.canUpdate && showConfirm && (
              <div className="mt-6 rounded-3xl border border-emerald-400/50 bg-[#082f5f] p-5">
                <h3 className="text-xl font-extrabold">Update auf {shortVersion(data.latestVersion)} im Panel ausführen?</h3>
                <p className="mt-1 text-sm text-sky-100/85">Backup, Download von GitHub, SHA256-Prüfung, Installieren und Rollback bei Fehlern laufen direkt hier im Panel. Config/Admins/txdata bleiben.</p>
                {(data.playerCount ?? 0) > 0 && (
                  <p className="mt-3 rounded-2xl border border-red-400/60 bg-red-500/15 px-4 py-3 text-sm font-bold text-red-100">
                    Achtung: {data.playerCount} Spieler online. Beim automatischen Neustart werden sie gewarnt und getrennt.
                  </p>
                )}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button type="button" onClick={() => setRestartMode('auto')} className={`rounded-2xl border p-4 text-left ${restartMode === 'auto' ? 'border-emerald-400 bg-emerald-500/20' : 'border-sky-400/40 bg-[#0d335c]'}`}>
                    <span className="block font-extrabold">Update + automatisch Neustart</span>
                    <span className="mt-1 block text-sm text-sky-100/85">30 Sekunden Countdown, Spielerwarnung, im Panel abbrechbar. Nur wählen, wenn dein Host Exit-Code 75 als Neustart behandelt: systemd RestartForceExitStatus=75, Docker/Hosting Restart-Policy on-failure/unless-stopped. Normales Beenden (0) startet nicht neu. Ohne diese Einstellung bleibt er aus. Tipp gegen 502 beim Neustart: nginx-Neustart-Seite aus docs/nginx/ einrichten (README), dann sehen Nutzer eine Warteseite mit Auto-Reload statt 502.</span>
                  </button>
                  <button type="button" onClick={() => setRestartMode('manual')} className={`rounded-2xl border p-4 text-left ${restartMode === 'manual' ? 'border-emerald-400 bg-emerald-500/20' : 'border-sky-400/40 bg-[#0d335c]'}`}>
                    <span className="block font-extrabold">Update ohne Neustart</span>
                    <span className="mt-1 block text-sm text-sky-100/85">Sicher für alle: Update installieren, später selber neu starten, wenn es passt. Neue Version wird erst nach Neustart aktiv.</span>
                  </button>
                </div>
                <div className="mt-4 rounded-2xl bg-[#0d335c] p-4">
                  <p className="mb-2 flex items-center gap-2 font-extrabold"><Newspaper className="h-5 w-5 text-sky-400" />Changelog {shortVersion(rel?.version)} wird mit eingefügt</p>
                  <div className="max-h-64 overflow-auto pr-1"><Notes text={newestNotes} /></div>
                </div>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <button className="flex-1 rounded-2xl bg-[#22c55e] px-5 py-4 text-lg font-extrabold text-white hover:bg-emerald-400 disabled:opacity-50" disabled={busy} onClick={apply}>{restartMode === 'auto' ? 'Update + Auto-Neustart ausführen' : 'Update ohne Neustart ausführen'}</button>
                  <button className="rounded-2xl bg-sky-950/80 px-5 py-4 font-extrabold text-white" disabled={busy} onClick={() => setShowConfirm(false)}>Abbrechen</button>
                </div>
              </div>
            )}
            {updateAvailable && !data.canUpdate && (
              <p className="mt-5 text-sm text-sky-100/85">Nur Master/Administrator darf das Update starten.</p>
            )}
            {!updateAvailable && (
              <button className="mt-6 block rounded-2xl bg-[#082f5f] px-5 py-4 text-center text-lg font-extrabold text-white hover:bg-sky-950 sm:inline-block sm:px-8" onClick={() => { setChangelogOpen(true); document.getElementById('changelog')?.scrollIntoView({ behavior: 'smooth' }); }}>
                Changelog ansehen
              </button>
            )}
            <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-sky-100/70">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{data.note || 'Frei nutzbar (txAdmin-Fork, MIT). Keine Lizenzprüfung, kein Lizenzkey.'} Nur CloudCore-Updates von GitHub GamingBigD/Cloudpanel- – Original-txAdmin nicht darüber installieren, sonst wird CloudCore überschrieben. Config/Admins/txdata bleiben, nichts wird in die server.cfg eingetragen.</span>
            </p>
          </section>

          {/* Was ist neu */}
          {highlights.length > 0 && (
            <section>
              <h2 className="mb-3 text-2xl font-extrabold">Was ist neu?</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {highlights.map((h, i) => {
                  const meta = categoryMeta[h.category];
                  const Icon = meta.icon;
                  const colors = ['bg-pink-500', 'bg-red-500', 'bg-sky-500'];
                  return (
                    <article key={i} className="rounded-[28px] border border-sky-400/30 bg-[#123a66] p-5">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${colors[i % colors.length]}`}>
                        <Icon className="h-6 w-6 text-white" />
                      </div>
                      <span className={`mt-4 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${meta.chip}`}>{meta.label}</span>
                      <p className="mt-2 text-sm leading-6 text-sky-50">{inline(h.text)}</p>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Release-Karten */}
          <section id="changelog">
            <h2 className="mb-1 flex items-center gap-2 text-2xl font-extrabold">
              <Newspaper className="h-6 w-6 text-sky-400" />Neuestes Changelog
            </h2>
            <p className="mb-4 text-sm text-sky-200/70">Nur die neueste Version – alte Changelogs werden nicht angezeigt.</p>
            <div className="grid items-start gap-4">
              {changelog.map((r: any, idx: number) => {
                const key = r.tag || String(idx);
                const isOpen = changelogOpen;
                const notes = latestNotes(r.notes, r.version);
                const bullets = germanBullets(notes, 5);
                const cats = releaseCategories(notes);
                const status = restartNeeded && r.version === data.diskVersion ? 'installiert, Neustart nötig' : r.version === data.currentVersion ? 'installiert' : r.version === data.latestVersion ? 'verfügbar' : '';
                return (
                  <article key={key} className="rounded-[28px] border border-sky-400/40 bg-[#123a66] p-5">
                    <button className="flex w-full items-start gap-4 text-left" onClick={() => setChangelogOpen(!isOpen)} aria-expanded={isOpen}>
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-500">
                        <ArrowUp className="h-7 w-7 text-white" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-2xl font-extrabold">{shortVersion(r.version)}</span>
                        <span className="mt-0.5 block text-sm text-sky-200/70">
                          {r.publishedAt ? new Date(r.publishedAt).toLocaleDateString('de-DE') : ''}
                          {status ? ` · ${status}` : ''}{r.prerelease ? ' · Beta' : ''}
                        </span>
                      </span>
                      <span className="mt-1 flex shrink-0 items-center gap-1 rounded-full border border-sky-400/50 bg-sky-950/50 px-3 py-1 text-xs font-extrabold text-sky-200">{isOpen ? 'Zuklappen' : 'Aufklappen'}<ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} /></span>
                    </button>
                    {isOpen && (<>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {cats.map((c) => (
                        <span key={c} className={`rounded-full border px-3 py-1 text-xs font-extrabold ${categoryMeta[c].chip}`}>{categoryMeta[c].label}</span>
                      ))}
                      {status && <span className="rounded-full border border-sky-300/50 bg-sky-400/10 px-3 py-1 text-xs font-extrabold text-sky-200">{status.toUpperCase()}</span>}
                    </div>
                    {bullets.length > 0 && (
                      <ul className="mt-4 space-y-2.5">
                        {bullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm leading-6 text-sky-50">
                            <span className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${categoryMeta[b.category].dot}`} />
                            <span>{inline(b.text)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {(
                      <div className="mt-4 border-t border-sky-400/20 pt-4">
                        <p className="mb-2 flex items-center gap-2 text-sm font-extrabold"><Newspaper className="h-4 w-4 text-sky-400" />Release Notes</p>
                        <div className="max-h-[32rem] overflow-auto pr-1"><Notes text={notes} /></div>
                        {r.releaseUrl && <p className="mt-3 text-xs"><a className="text-sky-300 underline" href={r.releaseUrl} target="_blank" rel="noreferrer">Auf GitHub öffnen</a></p>}
                      </div>
                    )}
                    {idx === 0 && updateAvailable && data.canUpdate && (
                      <button className="mt-5 w-full rounded-2xl bg-emerald-500 px-5 py-3.5 font-extrabold text-white hover:bg-emerald-400 disabled:opacity-50" disabled={busy} onClick={() => { setShowConfirm(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                        Auf {shortVersion(data.latestVersion)} updaten
                      </button>
                    )}
                    </>)}
                  </article>
                );
              })}
              {!rel && <p className="text-sm text-sky-200/70">Changelog konnte nicht von GitHub geladen werden.</p>}
            </div>
          </section>

          <section className="rounded-[28px] border border-sky-400/30 bg-[#123a66] p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><RotateCcw className="h-5 w-5 text-teal-300" />So läuft das Update</h2>
            <ol className="grid gap-2 text-sm text-sky-100/85 sm:grid-cols-2 lg:grid-cols-5">
              {['Backup vom monitor-Ordner', 'ZIP von GitHub laden', 'SHA256 prüfen', 'Dateien ersetzen, txdata bleibt', 'Neu starten, Rollback bei Fehlern'].map((s, i) => (
                <li key={s} className="rounded-2xl bg-sky-950/40 p-3"><b className="text-sky-300">{i + 1}.</b> {s}</li>
              ))}
            </ol>
          </section>
          <section className="rounded-[28px] border border-sky-400/30 bg-[#123a66] p-5">
            <h2 className="mb-2 flex items-center gap-2 text-lg font-extrabold"><ShieldCheck className="h-5 w-5 text-emerald-300" />Keine 502-Seite beim Neustart</h2>
            <p className="text-sm leading-6 text-sky-100/85">Läuft das Panel hinter einer Domain mit nginx, zeigt nginx beim Neustart sonst kurz „502 Bad Gateway“. Das Install-Script richtet eine Warteseite mit Auto-Reload ein – mit Backup, nginx-Test und Rollback bei Fehlern.</p>
            <p className="mt-3 text-sm font-bold text-white">Linux (nginx):</p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <code className="flex-1 overflow-x-auto rounded-2xl bg-sky-950/70 px-4 py-3 text-sm text-sky-100">{installCmd}</code>
              <button className="shrink-0 rounded-2xl bg-sky-500 px-5 py-3 font-extrabold text-white hover:bg-sky-400" onClick={copyInstallCmd}>{copied ? 'Kopiert ✓' : 'Befehl kopieren'}</button>
            </div>
            <p className="mt-2 text-xs leading-5 text-sky-200/70">Domain anpassen. Pfad gilt ab dem FXServer-Ordner mit <code>monitor/</code> darin, sonst vollen Pfad zum Script nehmen. Erst nur ansehen geht mit <code>--dry-run</code> dahinter. Anleitung: README / <code>docs/nginx/</code> in der ZIP.</p>
            <div className="mt-4 grid gap-3 text-sm leading-6 text-sky-100/85 sm:grid-cols-2">
              <div className="rounded-2xl bg-sky-950/40 p-4">
                <p className="font-bold text-white">Windows</p>
                <p>Kein nginx nötig: Panel direkt über Port 40120 öffnen, der Browser wartet beim Neustart einfach. Mit Reverse-Proxy (z. B. IIS/Apache) die Seite <code>cloudcore-panel-restart.html</code> als Fehlerseite für 502/503/504 eintragen.</p>
              </div>
              <div className="rounded-2xl bg-sky-950/40 p-4">
                <p className="font-bold text-white">Docker</p>
                <p>Restart-Policy <code>on-failure</code> oder <code>unless-stopped</code> setzen (Exit-Code 75). Läuft nginx als eigener Container davor, Script dort ausführen oder Snippet + HTML aus <code>docs/nginx/</code> ins nginx-Volume kopieren und <code>error_page 502 503 504</code> setzen.</p>
              </div>
            </div>
          </section>
          <p className="text-xs text-sky-200/60">© CloudCore Systems · basiert auf txAdmin (MIT) · Credits bleiben</p>
        </>
      )}
    </div>
  );
}
