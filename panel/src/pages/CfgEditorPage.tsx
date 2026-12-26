import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileCog, RefreshCw, Save, Search, ShieldCheck } from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function highlight(code: string) {
  return code.split('\n').map((line) => {
    const t = line.trimStart();
    if (t.startsWith('#')) return `<span style="color:#7dd3fc;opacity:.75">${esc(line)}</span>`;
    let out = esc(line);
    out = out.replace(/(&quot;[^&]*?&quot;|"[^"]*")/g, '<span style="color:#fbbf24">$1</span>');
    out = out.replace(/^(\s*)(ensure|start|stop|restart|exec|set|sets|setr|add_ace|add_principal|endpoint_add_tcp|endpoint_add_udp|sv_hostname|sv_maxclients|sv_licenseKey|steam_webApiKey|onesync|load_server_icon)\b/,
      '$1<span style="color:#38bdf8;font-weight:700">$2</span>');
    out = out.replace(/(••••••••)/g, '<span style="color:#f472b6;font-weight:700">$1</span>');
    return out || ' ';
  }).join('\n');
}

export default function CfgEditorPage() {
  const fetcher = useAuthedFetcher();
  const [files, setFiles] = useState<any[]>([]);
  const [note, setNote] = useState('');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState('');
  const [content, setContent] = useState('');
  const [orig, setOrig] = useState('');
  const [meta, setMeta] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [check, setCheck] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const numRef = useRef<HTMLDivElement>(null);
  const dirty = content !== orig;
  const lines = content.split('\n').length;

  const loadList = async (pick?: string) => {
    try {
      const d = await fetcher('/cloudcore/cfg/list');
      if (d.error) { setErr(d.error); return; }
      setFiles(d.files || []); setNote(d.note || '');
      const target = pick || sel || d.main || d.files?.[0]?.rel;
      if (target) open(target);
    } catch (e: any) { setErr(String(e.message || e)); }
  };
  const open = async (rel: string) => {
    if (dirty && !window.confirm('Ungespeicherte Änderungen verwerfen?')) return;
    setBusy(true); setErr(''); setMsg('');
    try {
      const d = await fetcher(`/cloudcore/cfg/get?file=${encodeURIComponent(rel)}`);
      if (d.error) { setErr(d.error); return; }
      setSel(rel); setContent(d.content); setOrig(d.content); setMeta(d); setCheck(d.check);
    } catch (e: any) { setErr(String(e.message || e)); } finally { setBusy(false); }
  };
  useEffect(() => { loadList(); }, []);
  const save = async () => {
    if (!sel || !window.confirm(`„${sel}“ speichern? Vorher wird automatisch ein Backup erstellt.`)) return;
    setBusy(true); setErr(''); setMsg('');
    try {
      const d = await fetcher('/cloudcore/cfg/save', { method: 'POST', body: { file: sel, content, mtimeMs: meta?.mtimeMs } });
      if (d.check) setCheck(d.check);
      if (d.error) { setErr(d.error); return; }
      setOrig(content); setMeta((m: any) => ({ ...m, mtimeMs: d.mtimeMs }));
      setMsg(`Gespeichert. Backup: ${d.backup}. Änderungen wirken nach Server-Neustart (exec-Dateien ggf. per „exec ${sel}“ in der Konsole).`);
      loadList(sel);
    } catch (e: any) { setErr(String(e.message || e)); } finally { setBusy(false); }
  };
  const shown = useMemo(() => files.filter((f) => f.rel.toLowerCase().includes(q.toLowerCase())), [files, q]);
  const sync = () => {
    const ta = taRef.current; if (!ta) return;
    if (preRef.current) { preRef.current.scrollTop = ta.scrollTop; preRef.current.scrollLeft = ta.scrollLeft; }
    if (numRef.current) numRef.current.scrollTop = ta.scrollTop;
  };
  const onKey = (e: any) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.target; const s = ta.selectionStart;
      setContent(content.slice(0, s) + '    ' + content.slice(ta.selectionEnd));
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 4; });
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
  };

  return <div className="flex w-full min-w-0 flex-col gap-4 pb-24 md:pb-4">
    <div className="rounded-3xl bg-primary p-5 text-primary-foreground shadow-xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><div className="text-sm opacity-80">CloudCore Panel</div>
          <h1 className="text-2xl font-extrabold">CFG-Editor</h1>
          <div className="text-sm opacity-90">{files.length} CFG-Dateien erkannt – egal ob server.cfg, permissions.cfg oder voice.cfg</div></div>
        <button onClick={() => loadList(sel)} className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 font-extrabold text-slate-900"><RefreshCw className="h-5 w-5" />Aktualisieren</button>
      </div>
      <div className="mt-3 flex items-start gap-2 rounded-2xl bg-black/25 p-3 text-sm"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
        <span>{note || 'Nur Dateien im Server-Datenpfad.'} Maskierte Secret-Werte (••••••••) bleiben beim Speichern erhalten – zum Ändern einfach neuen Wert eintragen.</span></div>
    </div>

    {err && <div className="rounded-2xl bg-red-600 p-3 font-semibold text-white">{err}</div>}
    {msg && <div className="flex gap-2 rounded-2xl bg-emerald-600 p-3 font-semibold text-white"><CheckCircle2 className="h-5 w-5 shrink-0" />{msg}</div>}
    {check?.errors?.length > 0 && <div className="rounded-2xl bg-red-950/60 p-3 text-sm text-red-100"><b className="flex items-center gap-2"><AlertTriangle className="h-4 w-4" />Fehler</b>{check.errors.map((x: string, i: number) => <div key={i} className="mt-1 break-words">{x}</div>)}</div>}
    {check?.warnings?.length > 0 && <div className="rounded-2xl bg-amber-950/60 p-3 text-sm text-amber-100"><b className="flex items-center gap-2"><AlertTriangle className="h-4 w-4" />Hinweise</b>{check.warnings.map((x: string, i: number) => <div key={i} className="mt-1 break-words">{x}</div>)}</div>}

    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <section className="rounded-3xl border border-primary/30 bg-card p-3 text-card-foreground shadow-xl">
        <label className="flex items-center gap-2 rounded-2xl bg-muted px-3"><Search className="h-5 w-5 shrink-0" />
          <input className="w-full bg-transparent p-3 outline-none" placeholder="CFG suchen…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="mt-2 flex max-h-[46vh] flex-col gap-1.5 overflow-auto lg:max-h-[62vh]">
          {shown.map((f) => <button key={f.rel} onClick={() => open(f.rel)}
            className={`flex items-center gap-2 rounded-2xl p-3 text-left ${f.rel === sel ? 'bg-primary font-extrabold text-primary-foreground' : 'bg-muted'}`}>
            <FileCog className="h-5 w-5 shrink-0" />
            <span className="min-w-0 flex-1"><span className="block break-all">{f.name}</span>
              <span className="block break-all text-xs opacity-70">{f.rel} · {(f.size / 1024).toFixed(1)} KB</span></span>
            {f.main && <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[11px] font-extrabold text-white">Haupt-CFG</span>}
          </button>)}
          {!shown.length && <div className="p-4 text-center text-sm opacity-70">Keine CFG gefunden.</div>}
        </div>
      </section>

      <section className="min-w-0 rounded-3xl border border-primary/30 bg-card p-3 text-card-foreground shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2">
          <div className="min-w-0"><b className="break-all">{sel || 'Keine Datei gewählt'}</b>
            <div className="text-xs opacity-70">{lines} Zeilen{meta?.maskedSecrets ? ` · ${meta.maskedSecrets} Secret-Wert(e) maskiert` : ''}{dirty ? ' · ungespeichert' : ''} · Strg+S speichert</div></div>
          <button disabled={!dirty || busy || !sel} onClick={save}
            className="flex items-center gap-2 rounded-2xl bg-primary px-4 py-3 font-extrabold text-primary-foreground disabled:opacity-40">
            <Save className="h-5 w-5" />Speichern + Backup</button>
        </div>
        <div className="relative flex h-[58vh] overflow-hidden rounded-2xl bg-slate-950 text-slate-100 lg:h-[64vh]">
          <div ref={numRef} className="w-12 shrink-0 overflow-hidden bg-black/50 py-3 text-right font-mono text-[13px] leading-5 text-slate-500 select-none">
            {Array.from({ length: lines }, (_, i) => <div key={i} className="pr-2">{i + 1}</div>)}
          </div>
          <div className="relative min-w-0 flex-1">
            <pre ref={preRef} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden p-3 font-mono text-[13px] leading-5 whitespace-pre"
              dangerouslySetInnerHTML={{ __html: highlight(content) + '\n' }} />
            <textarea ref={taRef} value={content} spellCheck={false} onScroll={sync} onKeyDown={onKey}
              onChange={(e) => setContent(e.target.value)}
              className="absolute inset-0 resize-none overflow-auto bg-transparent p-3 font-mono text-[13px] leading-5 whitespace-pre text-transparent caret-white outline-none selection:bg-primary/50"
              placeholder="CFG-Datei links auswählen…" />
          </div>
        </div>
      </section>
    </div>
  </div>;
}
