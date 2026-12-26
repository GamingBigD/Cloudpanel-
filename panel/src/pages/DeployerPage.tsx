import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import {
    AlertTriangle, ArrowRight, CheckCircle2, ClipboardList, Database,
    FileCog, FolderOpen, KeyRound, Link2, Loader2, Play, Rocket, Server,
    Settings, XCircle,
} from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';

// Nur Design/Sortierung: Steps 1-4, Auswahl und Endpunkte sind die bisherigen
// Deployer-Schritte (/deployer/recipe/:action, /deployer/status), nur nativ,
// Deutsch, Handy-tauglich und in der gewählten Panel-Farbe statt Legacy-Iframe.
// Läuft kein Deployer, zeigt die Seite nur den aktuellen Stand an und ändert
// nichts an Config oder Verzeichnis.

const STEP_TITLES = ['Vorlage prüfen', 'Parameter eingeben', 'Vorlage ausführen', 'server.cfg konfigurieren'];
const STEP_INDEX: Record<string, number> = { review: 0, input: 1, run: 2, configure: 3 };

export default function DeployerPage() {
    const fetcher = useAuthedFetcher();
    const setLocation = useLocation()[1];
    const [info, setInfo] = useState<any>(null);
    const [loadError, setLoadError] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const [recipe, setRecipe] = useState('');
    const [serverCFG, setServerCFG] = useState('');
    const [svLicense, setSvLicense] = useState('');
    const [db, setDb] = useState<any>({});
    const [dbDelete, setDbDelete] = useState(true);
    const [showDb, setShowDb] = useState(false);
    const [customVars, setCustomVars] = useState<Record<string, string>>({});

    const [progress, setProgress] = useState(0);
    const [log, setLog] = useState('');
    const [runStatus, setRunStatus] = useState('running');
    const logRef = useRef<HTMLPreElement>(null);

    const load = useCallback(async () => {
        try {
            const d: any = await fetcher('/cloudcore/deployer');
            if (d?.error) { setLoadError(d.error); return; }
            setInfo(d);
            if (d.step === 'review') setRecipe(d.recipe?.raw || '');
            if (d.step === 'configure') setServerCFG(d.serverCFG || '');
            if (d.step === 'input') {
                setSvLicense(d.defaults?.license || '');
                setDb({
                    dbHost: d.defaults?.mysqlHost || 'localhost',
                    dbPort: d.defaults?.mysqlPort || '3306',
                    dbUsername: d.defaults?.mysqlUser || 'root',
                    dbPassword: d.defaults?.mysqlPassword || '',
                    dbName: d.defaults?.mysqlDatabase || '',
                });
                const vars: Record<string, string> = {};
                for (const v of d.inputVars || []) vars[v.name] = v.value ?? '';
                setCustomVars(vars);
            }
        } catch (e: any) {
            setLoadError(String(e.message || e));
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    // Step 3: Fortschritt/Log wie bisher jede Sekunde von /deployer/status
    useEffect(() => {
        if (info?.step !== 'run') return;
        let stopped = false;
        const tick = async () => {
            try {
                const d: any = await fetcher('/deployer/status');
                if (stopped || !d || d.success === false) return;
                setProgress(d.progress ?? 0);
                setLog(d.log || '');
                setRunStatus(d.status || 'running');
            } catch { /* nächster Tick versucht es erneut */ }
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => { stopped = true; clearInterval(id); };
    }, [info?.step]);

    useEffect(() => {
        if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
    }, [log]);

    const post = async (action: string, body?: any) => {
        setBusy(true); setError('');
        try {
            const d: any = await fetcher(`/deployer/recipe/${action}`, { method: 'POST', body: body ?? {} });
            if (d?.refresh) { window.location.reload(); return null; }
            return d;
        } catch {
            setError('Verbindung zum Panel fehlgeschlagen. Bitte erneut versuchen.');
            return null;
        } finally { setBusy(false); }
    };

    const fail = (d: any) => setError(String(d?.message || 'Unbekannter Fehler').replace(/\*\*/g, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/?b>/gi, ''));

    const cancel = async () => {
        const d = await post('cancel');
        if (!d) return;
        if (d.success) setLocation('/server/setup');
        else fail(d);
    };

    const step1 = async () => {
        if (recipe.includes('This is just a placeholder')) {
            setError('Wenn du kein eigenes Recipe schreiben willst, brich unten ab und wähle im Setup eine empfohlene Vorlage. Sonst entferne den Platzhalter-Kommentar.');
            return;
        }
        const cleaned = recipe.replace(/\t/g, ' '.repeat(4));
        if (cleaned.length < 256) {
            setError('Die Recipe-Datei ist zu klein — wahrscheinlich wurde etwas Wichtiges gelöscht.');
            return;
        }
        const d = await post('confirmRecipe', { recipe: cleaned });
        if (!d) return;
        if (d.success) load(); else fail(d);
    };

    const step2 = async () => {
        const body: any = { svLicense: svLicense.trim(), ...customVars };
        if (info.requireDBConfig) {
            if (!db.dbHost?.trim() || !db.dbPort?.trim() || !db.dbUsername?.trim()) {
                setError('Datenbank-Host, Port und Benutzername sind Pflichtfelder.');
                return;
            }
            Object.assign(body, {
                dbHost: db.dbHost.trim(), dbPort: db.dbPort.trim(),
                dbUsername: db.dbUsername.trim(), dbPassword: db.dbPassword ?? '',
                dbName: db.dbName?.trim() || info.defaults?.mysqlDatabase || '',
                dbDelete,
            });
        }
        const d = await post('setVariables', body);
        if (!d) return;
        if (d.success) load(); else fail(d);
    };

    const step4 = async () => {
        if (serverCFG.length < 256) {
            setError('Die server.cfg ist zu klein — wahrscheinlich ist sie nicht gültig.');
            return;
        }
        if (serverCFG.includes('sv_licenseKey "changeme"')) {
            setError('Bitte den sv_licenseKey ändern.');
            return;
        }
        const d = await post('commit', { serverCFG });
        if (!d) return;
        if (d.success) setLocation('/server/console'); else fail(d);
    };

    if (loadError) return <div className="mx-auto w-full max-w-3xl p-3 sm:p-5">
        <div className="rounded-2xl border border-red-500/50 bg-red-500/10 p-4 text-sm">{loadError}</div>
    </div>;
    if (!info) return <div className="p-5">Deployer laden…</div>;

    const header = (
        <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
                <Rocket className="h-7 w-7 text-primary" />Recipe-Deployer
            </h1>
            <p className="text-sm text-muted-foreground">Server aus einer Vorlage einrichten, Schritt für Schritt.</p>
        </div>
    );

    const footer = (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Link2 className="h-3.5 w-3.5" />© CloudCore Systems · basiert auf txAdmin (MIT)
        </p>
    );

    // Kein Deployer aktiv: nur sortierte Anzeige des aktuellen Stands.
    // Config/Verzeichnis werden hier nicht angefasst.
    if (!info.step) {
        const isSetup = info.configState === 'setup';
        return <div className="mx-auto w-full max-w-3xl space-y-4 p-3 sm:p-5">
            {header}
            <section className="rounded-2xl border bg-card p-4 sm:p-5">
                <div className="flex items-start gap-3">
                    {isSetup
                        ? <ClipboardList className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
                        : <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-500" />}
                    <div className="min-w-0">
                        <h2 className="text-lg font-bold">
                            {isSetup ? 'Noch keine Vorlage ausgewählt' : 'Server ist bereits eingerichtet'}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            {isSetup
                                ? 'Wähle zuerst im Server-Setup eine Vorlage aus. Danach geht es hier mit den Steps 1 bis 4 weiter: Vorlage prüfen, Parameter eingeben, Vorlage ausführen, server.cfg konfigurieren.'
                                : 'Gerade läuft kein Deployer. Eine neue Einrichtung startest du über das Server-Setup — dein aktuelles Verzeichnis bleibt dabei unverändert, bis du dort ausdrücklich etwas Neues auswählst.'}
                        </p>
                    </div>
                </div>
                <ol className="mt-4 flex gap-1.5" aria-label="Deployer-Schritte">
                    {STEP_TITLES.map((t, i) => (
                        <li key={t} className="min-w-0 flex-1">
                            <div className="h-1.5 rounded-full bg-muted" />
                            <div className="mt-1 truncate text-[11px] text-muted-foreground sm:text-xs">{i + 1}. {t}</div>
                        </li>
                    ))}
                </ol>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border bg-background p-3">
                        <div className="text-xs text-muted-foreground">Servername</div>
                        <div className="truncate font-semibold">{info.serverName || '–'}</div>
                    </div>
                    <div className="rounded-xl border bg-background p-3">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground"><FolderOpen className="h-3.5 w-3.5" />Serverdaten-Ordner</div>
                        <div className="break-all font-semibold">{info.currentDataPath || '–'}</div>
                    </div>
                    <div className="rounded-xl border bg-background p-3">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground"><FileCog className="h-3.5 w-3.5" />Server-CFG</div>
                        <div className="break-all font-semibold">{info.currentCfgPath || '–'}</div>
                    </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                    <button onClick={() => setLocation('/server/setup')} className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground">
                        <Rocket className="h-4 w-4" />Zum Server-Setup
                    </button>
                    {!isSetup && <>
                        <button onClick={() => setLocation('/')} className="flex items-center gap-2 rounded-xl border px-4 py-2.5 font-semibold">
                            <Server className="h-4 w-4" />Zur Übersicht
                        </button>
                        <button onClick={() => setLocation('/settings#fxserver')} className="flex items-center gap-2 rounded-xl border px-4 py-2.5 font-semibold">
                            <Settings className="h-4 w-4" />Einstellungen
                        </button>
                    </>}
                </div>
            </section>
            {footer}
        </div>;
    }

    const step = STEP_INDEX[info.step] ?? 0;
    const inputCls = 'mt-1.5 w-full rounded-xl border bg-background px-3 py-2.5';
    const labelCls = 'block text-sm font-semibold';
    const hintCls = 'mt-1 text-xs text-muted-foreground';

    const cancelButton = (
        <button onClick={cancel} disabled={busy}
            className="flex items-center gap-1.5 rounded-xl border border-red-500/50 px-4 py-2.5 font-semibold text-red-500 disabled:opacity-40">
            <XCircle className="h-4 w-4" />Abbrechen und zurück zum Setup
        </button>
    );

    return <div className="mx-auto w-full max-w-3xl space-y-4 p-3 sm:p-5">
        {header}

        {/* Fortschritt Steps 1-4 */}
        <ol className="flex gap-1.5" aria-label="Fortschritt">
            {STEP_TITLES.map((t, i) => (
                <li key={t} className="min-w-0 flex-1">
                    <div className={`h-1.5 rounded-full ${i <= step ? 'bg-primary' : 'bg-muted'}`} />
                    <div className={`mt-1 flex items-center gap-1 truncate text-[11px] sm:text-xs ${i === step ? 'font-bold text-primary' : 'text-muted-foreground'}`}>
                        {i < step && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />}
                        <span className="truncate">{i + 1}. {t}</span>
                    </div>
                </li>
            ))}
        </ol>

        {error && <div className="flex gap-2 rounded-2xl border border-red-500/50 bg-red-500/10 p-4 text-sm">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
            <div className="min-w-0 whitespace-pre-wrap break-words">{error}</div>
        </div>}

        <section className="rounded-2xl border bg-card p-4 sm:p-5">
            <h2 className="mb-3 text-lg font-bold">{step + 1}. {STEP_TITLES[step]}</h2>

            {info.step === 'review' && <>
                <div className="rounded-xl border border-primary/50 bg-primary/5 p-3 text-sm">
                    Bitte die Vorlage unten prüfen und bei Bedarf anpassen, dann auf <strong>Weiter</strong> klicken.
                    {!info.recipe?.isTrustedSource && (
                        <div className="mt-1 font-bold text-red-500">Warnung: Nur Vorlagen aus vertrauenswürdigen Quellen ausführen!</div>
                    )}
                </div>
                <p className="mt-3 break-words">
                    <strong>{info.recipe?.name}</strong>
                    {info.recipe?.author ? <> von {info.recipe.author}</> : null}
                    {info.recipe?.description ? <><br /><span className="text-sm text-muted-foreground">{info.recipe.description}</span></> : null}
                </p>
                <textarea value={recipe} onChange={(e) => setRecipe(e.target.value)} spellCheck={false}
                    className="mt-3 h-72 w-full rounded-xl border bg-background p-3 font-mono text-xs leading-relaxed" />
                <div className="mt-4 flex flex-wrap gap-2">
                    {cancelButton}
                    <button onClick={step1} disabled={busy} autoFocus
                        className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground disabled:opacity-40">
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />}Weiter<ArrowRight className="h-4 w-4" />
                    </button>
                </div>
            </>}

            {info.step === 'input' && <>
                {info.defaults?.autofilled && (
                    <div className="mb-3 rounded-xl border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
                        <strong>Hinweis:</strong> Die folgenden Werte wurden von <strong>{info.hostConfigSource}</strong> automatisch ausgefüllt.
                        Du <em>kannst</em> sie ändern, empfohlen ist das aber nicht.
                    </div>
                )}
                <div className="space-y-4">
                    <div>
                        <label className={labelCls} htmlFor="dep-license">
                            <KeyRound className="mr-1 inline h-4 w-4 text-primary" />Server-Registrierungsschlüssel <span className="text-red-500">*</span>
                        </label>
                        <input id="dep-license" type="password" value={svLicense} onChange={(e) => setSvLicense(e.target.value)}
                            maxLength={86} autoComplete="off" placeholder="cfxk_xxxxxxxxxxxxxxxxxxxx_xxxxx" className={inputCls} autoFocus />
                        <p className={hintCls}>
                            Früher „License Key“ genannt, erhältlich im{' '}
                            <a className="font-semibold text-primary underline" href="https://portal.cfx.re/servers/registration-keys" target="_blank" rel="noopener noreferrer">Cfx.re Portal</a>.{' '}
                            Anleitung:{' '}
                            <a className="font-semibold text-primary underline" href="https://support.cfx.re/hc/en-us/articles/16539369935900-How-to-create-a-registration-key" target="_blank" rel="noopener noreferrer">Registrierungsschlüssel erstellen</a>.
                        </p>
                    </div>

                    {info.requireDBConfig && <>
                        <button onClick={() => setShowDb((s) => !s)}
                            className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold">
                            <Database className="h-4 w-4 text-primary" />Datenbank-Optionen {showDb ? 'ausblenden' : 'anzeigen'} (erweitert)
                        </button>
                        {showDb && <div className="space-y-4 rounded-xl border bg-background/50 p-3">
                            <div>
                                <label className={labelCls} htmlFor="dep-dbhost">Datenbank-Host <span className="text-red-500">*</span></label>
                                <input id="dep-dbhost" value={db.dbHost || ''} onChange={(e) => setDb({ ...db, dbHost: e.target.value })} className={inputCls} />
                                <p className={hintCls}>IP/Hostname des Datenbank-Servers (meist <code>{info.defaults?.mysqlHost}</code>).</p>
                            </div>
                            <div>
                                <label className={labelCls} htmlFor="dep-dbport">Datenbank-Port <span className="text-red-500">*</span></label>
                                <input id="dep-dbport" type="number" value={db.dbPort || ''} onChange={(e) => setDb({ ...db, dbPort: e.target.value })} className={inputCls} />
                                <p className={hintCls}>Port des Datenbank-Servers (meist <code>{info.defaults?.mysqlPort}</code>).</p>
                            </div>
                            <div>
                                <label className={labelCls} htmlFor="dep-dbuser">Datenbank-Benutzername <span className="text-red-500">*</span></label>
                                <input id="dep-dbuser" value={db.dbUsername || ''} onChange={(e) => setDb({ ...db, dbUsername: e.target.value })} className={inputCls} />
                                <p className={hintCls}>Benutzername der Datenbank (meist <code>root</code>).</p>
                            </div>
                            <div>
                                <label className={labelCls} htmlFor="dep-dbpass">Datenbank-Passwort</label>
                                <input id="dep-dbpass" type="password" value={db.dbPassword || ''} autoComplete="off"
                                    onChange={(e) => setDb({ ...db, dbPassword: e.target.value })} placeholder="leer lassen" className={inputCls} />
                                <p className={hintCls}>Passwort der Datenbank (meist leer).</p>
                            </div>
                            <div>
                                <label className={labelCls} htmlFor="dep-dbname">Datenbank-Name</label>
                                <input id="dep-dbname" value={db.dbName || ''}
                                    onChange={(e) => {
                                        const v = e.target.value;
                                        setDb({ ...db, dbName: v });
                                        setDbDelete(v.trim() === (info.defaults?.mysqlDatabase || '') || !v.trim().length);
                                    }}
                                    placeholder={info.defaults?.mysqlDatabase} className={inputCls} />
                                <p className={hintCls}>
                                    Name der Datenbank, die genutzt oder erstellt wird.
                                    Leer lassen = Deployment-ID (<code>{info.deploymentID}</code>).
                                </p>
                            </div>
                            <div>
                                <label className="flex items-center gap-2 text-sm font-semibold">
                                    <input type="checkbox" checked={dbDelete} onChange={(e) => setDbDelete(e.target.checked)}
                                        className="h-5 w-5 accent-[var(--primary)]" />
                                    Datenbank löschen
                                </label>
                                <p className={hintCls}>
                                    Löscht eine bereits vorhandene Datenbank mit dem obigen Namen automatisch.
                                    <br /><strong>Warnung:</strong> Alle Daten gehen verloren.
                                </p>
                            </div>
                        </div>}
                    </>}

                    {(info.inputVars || []).length > 0 && <>
                        <div className="flex items-center gap-2 text-sm font-bold">
                            <span className="h-px flex-1 bg-border" />Eigene Variablen<span className="h-px flex-1 bg-border" />
                        </div>
                        {(info.inputVars || []).map((v: any) => (
                            <div key={v.name}>
                                <label className={labelCls} htmlFor={`dep-var-${v.name}`}>{v.name}</label>
                                <input id={`dep-var-${v.name}`} value={customVars[v.name] ?? ''} placeholder={v.value}
                                    onChange={(e) => setCustomVars({ ...customVars, [v.name]: e.target.value })} className={inputCls} />
                                {v.description && <p className={hintCls}>{v.description}</p>}
                            </div>
                        ))}
                    </>}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                    {cancelButton}
                    <button onClick={step2} disabled={busy}
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white disabled:opacity-40">
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />}<Play className="h-4 w-4" />Vorlage ausführen
                    </button>
                </div>
            </>}

            {info.step === 'run' && <>
                <div className="rounded-xl border border-primary/50 bg-primary/5 p-3 text-sm">
                    Die Vorlage wird ausgeführt, der Server wird eingerichtet in:
                    <br /><code className="break-all font-semibold">{info.deployPath}</code>
                </div>
                <pre ref={logRef} className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-xl border bg-background p-3 font-mono text-xs leading-relaxed">
                    {log || '🐌🐌🐌'}
                </pre>
                <div className="mt-3">
                    <div className="h-5 overflow-hidden rounded-full bg-muted">
                        <div className={`flex h-full items-center justify-center text-xs font-bold text-white transition-all ${
                            runStatus === 'done' ? 'bg-emerald-600' : runStatus === 'failed' ? 'bg-red-600' : 'bg-primary'
                        }`} style={{ width: `${runStatus === 'running' ? Math.max(progress, 5) : 100}%` }}>
                            {runStatus === 'done' ? 'FERTIG' : runStatus === 'failed' ? 'FEHLGESCHLAGEN' : `${progress}%`}
                        </div>
                    </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                    {runStatus === 'failed' && cancelButton}
                    {runStatus === 'done' && (
                        <button onClick={load} className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground">
                            Weiter<ArrowRight className="h-4 w-4" />
                        </button>
                    )}
                    {runStatus === 'running' && (
                        <span className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />Läuft… bitte Seite offen lassen.
                        </span>
                    )}
                </div>
            </>}

            {info.step === 'configure' && <>
                <div className="rounded-xl border border-primary/50 bg-primary/5 p-3 text-sm">
                    Passe die <code className="font-semibold">server.cfg</code> nach deinen Wünschen an,
                    dann unten auf <strong>Speichern &amp; Server starten</strong> klicken.
                </div>
                <textarea value={serverCFG} onChange={(e) => setServerCFG(e.target.value)} spellCheck={false}
                    className="mt-3 h-96 w-full rounded-xl border bg-background p-3 font-mono text-xs leading-relaxed" />
                <div className="mt-4 flex flex-wrap gap-2">
                    {cancelButton}
                    <button onClick={step4} disabled={busy}
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white disabled:opacity-40">
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />}<Play className="h-4 w-4" />Speichern &amp; Server starten
                    </button>
                </div>
            </>}
        </section>
        {footer}
    </div>;
}
