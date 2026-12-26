import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import {
    AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, ClipboardList, Download,
    FileCog, FolderOpen, Link2, Loader2, Rocket, Server, Settings, Star,
} from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';

// Nur Design/Sortierung: alle Schritte und Funktionen sind die bisherigen
// Setup-Schritte (gleiche Endpunkte /setup/:action), nur nativ, Deutsch,
// Handy-tauglich und in der gewählten Panel-Farbe statt Legacy-Iframe.

type DepType = 'popular' | 'local' | 'remote' | 'custom';

const RECIPES_URL = 'https://raw.githubusercontent.com/citizenfx/txAdmin-recipes/refs/heads/main/indexv4.json';

const DEP_TYPES: { id: DepType; icon: any; title: string; badge?: string; text: string }[] = [
    {
        id: 'popular', icon: Star, title: 'Beliebte Vorlagen', badge: 'Empfohlen',
        text: 'Vorlage aus einer gepflegten Liste beliebter Community-Server wählen. Enthält u. a. QBCore, ESX und eine Standard-Vorlage zum Anpassen.',
    },
    {
        id: 'local', icon: FolderOpen, title: 'Vorhandene Serverdaten',
        text: 'Vorhandenen Serverdaten-Ordner auf dem Host auswählen. Nur wählen, wenn es schon eine server.cfg und einen resources-Ordner gibt. Läuft FXServer nicht auf deinem Rechner, müssen die Dateien vorher auf den Server hochgeladen werden.',
    },
    {
        id: 'remote', icon: Download, title: 'Vorlage per URL',
        text: 'Anhand einer Recipe-URL im YAML-Format. Das Recipe kann vor dem Ausführen noch bearbeitet werden.',
    },
    {
        id: 'custom', icon: ClipboardList, title: 'Eigene Vorlage',
        text: 'Empfohlen für eigene Recipe-Server oder wenn du ein eigenes Recipe schreibst. Das Recipe wird direkt nach dieser Seite abgefragt.',
    },
];

export default function SetupPage() {
    const fetcher = useAuthedFetcher();
    const setLocation = useLocation()[1];
    const [info, setInfo] = useState<any>(null);
    const [loadError, setLoadError] = useState('');
    const [step, setStep] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [suggestion, setSuggestion] = useState('');

    const [name, setName] = useState('');
    const [depType, setDepType] = useState<DepType | ''>('');
    const [templates, setTemplates] = useState<any[] | null>(null);
    const [templatesError, setTemplatesError] = useState('');
    const [selectedTemplate, setSelectedTemplate] = useState<number | null>(null);
    const [remoteUrl, setRemoteUrl] = useState('');
    const [localDataPath, setLocalDataPath] = useState('');
    const [deployPath, setDeployPath] = useState('');
    const [deployPathEditable, setDeployPathEditable] = useState(false);
    const [deploymentID, setDeploymentID] = useState('');
    const [cfgPath, setCfgPath] = useState('');
    const [cfgDetected, setCfgDetected] = useState(false);

    useEffect(() => {
        fetcher('/cloudcore/setup')
            .then((d: any) => {
                if (d?.error) { setLoadError(d.error); return; }
                setInfo(d);
                setName(d.serverName || '');
                if (d.skipServerName) setStep(1);
            })
            .catch((e: any) => setLoadError(String(e.message || e)));
    }, []);

    const buildDeployName = useCallback((templateName: string) => {
        const treated = templateName.replace(/[^a-zA-Z0-9.\-_]/g, '');
        const shortName = treated.length < 3 ? 'DumbName' : treated;
        const timestamp = Math.round(Date.now() / 1000).toString(16).padStart(6, '0').slice(-6).toUpperCase();
        return {
            id: `${shortName}_${timestamp}`,
            path: `${info?.dataPath}/${shortName}_${timestamp}.base`,
        };
    }, [info]);

    const loadTemplates = useCallback(async () => {
        setTemplates(null); setTemplatesError('');
        try {
            const resp = await fetch(RECIPES_URL);
            const data = await resp.json();
            if (!Array.isArray(data)) throw new Error('keine Liste');
            setTemplates(data);
        } catch {
            setTemplatesError('Vorlagenliste konnte nicht geladen werden. Bitte auf „Zurück“ klicken und erneut versuchen.');
        }
    }, []);

    const selectDepType = (t: DepType) => {
        setDepType(t); setError(''); setSuggestion('');
        if (t === 'popular') loadTemplates();
        if (t === 'custom') {
            const d = buildDeployName(name.trim());
            setDeployPath(d.path); setDeploymentID(d.id); setDeployPathEditable(false);
        }
        setStep(2);
    };

    const selectTemplate = (key: number) => {
        const recipe = templates?.[key];
        if (!recipe) return;
        setSelectedTemplate(key);
        const d = buildDeployName(recipe.name);
        setDeployPath(d.path); setDeploymentID(d.id); setDeployPathEditable(false);
        setError('');
        setStep(3);
    };

    const post = async (action: string, body: any) => {
        setBusy(true); setError('');
        try {
            const d: any = await fetcher(`/setup/${action}`, { method: 'POST', body });
            if (d?.refresh) { window.location.reload(); return null; }
            return d;
        } catch {
            setError('Verbindung zum Panel fehlgeschlagen. Wenn du es geschlossen hast, bitte neu starten und erneut versuchen.');
            return null;
        } finally { setBusy(false); }
    };

    const nextFromName = () => {
        const n = name.trim();
        if (n.length < 1 || n.length > 18) {
            setError('Der Name muss zwischen 1 und 18 Zeichen lang sein.');
            return;
        }
        setError(''); setStep(1);
    };

    const nextFromStep3 = async () => {
        if (depType === 'remote') {
            const d = await post('validateRecipeURL', { recipeURL: remoteUrl.trim() });
            if (!d) return;
            if (d.success) {
                const deploy = buildDeployName(d.name);
                setDeployPath(deploy.path); setDeploymentID(deploy.id); setDeployPathEditable(false);
                setStep(3);
            } else {
                setError(`Fehler: ${d.message ?? 'Unbekannter Fehler'} — bitte eine gültige Recipe-URL angeben.`);
            }
        } else if (depType === 'local') {
            setCfgDetected(false); setCfgPath(''); setSuggestion('');
            const d = await post('validateLocalDataFolder', { dataFolder: localDataPath.trim() });
            if (!d) return;
            if (d.success) {
                if (d.detectedConfig) { setCfgDetected(true); setCfgPath(d.detectedConfig); }
                setStep(3);
            } else if (d.suggestion) {
                setSuggestion(d.suggestion);
                setError(`Der angegebene Pfad ist ungültig. Aber ${d.suggestion} sieht richtig aus. Möchtest du diesen stattdessen verwenden?`);
            } else {
                setError(d.message || 'Unbekannter Fehler');
            }
        } else {
            // popular (Vorlage anklicken geht weiter) / custom (Info)
            setStep(3);
        }
    };

    const acceptSuggestion = () => {
        setLocalDataPath(suggestion);
        setSuggestion(''); setError('');
    };

    const nextFromStep4 = async () => {
        if (depType === 'local') {
            const d = await post('validateCFGFile', {
                template: false,
                dataFolder: localDataPath.trim(),
                cfgFile: cfgPath.trim(),
            });
            if (!d) return;
            if (d.success) setStep(4);
            else setError(String(d.message || 'Unbekannter Fehler').replace(/\*\*/g, ''));
        } else {
            const d = await post('validateLocalDeployPath', { deployPath: deployPath.trim() });
            if (!d) return;
            if (d.success) setStep(4);
            else setError(`Fehler: ${d.message ?? 'Unbekannter Fehler'}`);
        }
    };

    const performSave = async () => {
        const outData: any = { name: name.trim(), type: depType };
        if (depType === 'popular') {
            outData.isTrustedSource = 'true';
            outData.recipeURL = templates?.[selectedTemplate ?? -1]?.url;
            outData.targetPath = deployPath.trim();
            outData.deploymentID = deploymentID;
        } else if (depType === 'remote') {
            outData.isTrustedSource = 'false';
            outData.recipeURL = remoteUrl.trim();
            outData.targetPath = deployPath.trim();
            outData.deploymentID = deploymentID;
        } else if (depType === 'custom') {
            outData.targetPath = deployPath.trim();
            outData.deploymentID = deploymentID;
        } else if (depType === 'local') {
            outData.dataFolder = localDataPath.trim();
            outData.cfgFile = cfgPath.trim();
        }
        const d = await post('save', outData);
        if (!d) return;
        if (d.success) {
            setLocation(depType === 'local' ? '/server/console' : '/server/deployer');
        } else {
            setError(`${String(d.message || 'Unbekannter Fehler').replace(/\*\*/g, '')}\nBitte Seite neu laden und von vorne beginnen.`);
        }
    };

    const back = () => { setError(''); setSuggestion(''); setStep((s) => Math.max(0, s - 1)); };

    if (loadError) return <div className="mx-auto w-full max-w-3xl p-3 sm:p-5">
        <div className="rounded-2xl border border-red-500/50 bg-red-500/10 p-4 text-sm">{loadError}</div>
    </div>;
    if (!info) return <div className="p-5">Server-Setup laden…</div>;

    const header = (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
                <h1 className="flex items-center gap-2 text-2xl font-bold">
                    <Rocket className="h-7 w-7 text-primary" />Server-Setup
                </h1>
                <p className="text-sm text-muted-foreground">Server einrichten, Schritt für Schritt.</p>
            </div>
        </div>
    );

    // Bereits eingerichtet / Deployer läuft: nur sortierte Anzeige, wie bisher
    // leitet die Legacy-Seite in diesen Zuständen weiter.
    if (info.configState !== 'setup') {
        const isDeployer = info.configState === 'deployer';
        return <div className="mx-auto w-full max-w-3xl space-y-4 p-3 sm:p-5">
            {header}
            <section className="rounded-2xl border bg-card p-4 sm:p-5">
                <div className="flex items-start gap-3">
                    {isDeployer
                        ? <Loader2 className="mt-0.5 h-6 w-6 shrink-0 animate-spin text-primary" />
                        : <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-500" />}
                    <div className="min-w-0">
                        <h2 className="text-lg font-bold">
                            {isDeployer ? 'Einrichtung läuft gerade' : 'Server ist bereits eingerichtet'}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            {isDeployer
                                ? 'Der Recipe-Deployer ist aktiv. Den Fortschritt siehst du auf der Deployer-Seite.'
                                : 'Das Setup ist nur für die Ersteinrichtung nötig. Servername, Datenpfad und CFG kannst du in den Einstellungen ändern.'}
                        </p>
                    </div>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border bg-background p-3">
                        <div className="text-xs text-muted-foreground">Servername</div>
                        <div className="truncate font-semibold">{info.serverName || '–'}</div>
                    </div>
                    <div className="rounded-xl border bg-background p-3">
                        <div className="text-xs text-muted-foreground">Serverdaten-Ordner</div>
                        <div className="break-all font-semibold">{info.currentDataPath || '–'}</div>
                    </div>
                    <div className="rounded-xl border bg-background p-3">
                        <div className="text-xs text-muted-foreground">Server-CFG</div>
                        <div className="break-all font-semibold">{info.currentCfgPath || '–'}</div>
                    </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                    {isDeployer
                        ? <button onClick={() => setLocation('/server/deployer')} className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground">
                            <Rocket className="h-4 w-4" />Zum Deployer
                        </button>
                        : <>
                            <button onClick={() => setLocation('/')} className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground">
                                <Server className="h-4 w-4" />Zur Übersicht
                            </button>
                            <button onClick={() => setLocation('/settings#fxserver')} className="flex items-center gap-2 rounded-xl border px-4 py-2.5 font-semibold">
                                <Settings className="h-4 w-4" />Einstellungen
                            </button>
                        </>}
                </div>
            </section>
        </div>;
    }

    const stepTitles = [
        'Servername',
        'Art der Einrichtung',
        depType === 'popular' || depType === 'remote' ? 'Vorlage auswählen'
            : depType === 'custom' ? 'Information'
            : depType === 'local' ? 'Vorhandene Serverdaten'
            : 'Vorlage / Pfad',
        depType === 'local' ? 'Server-CFG-Datei' : 'Daten-Speicherort',
        'Fertig',
    ];

    const navButtons = (nextLabel: string, onNext: () => void, showBack = true) => (
        <div className="mt-4 flex flex-wrap gap-2">
            {showBack && <button onClick={back} disabled={busy}
                className="flex items-center gap-1 rounded-xl border px-4 py-2.5 font-semibold disabled:opacity-40">
                <ArrowLeft className="h-4 w-4" />Zurück
            </button>}
            <button onClick={onNext} disabled={busy}
                className="flex items-center gap-1 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground disabled:opacity-40">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}{nextLabel}<ArrowRight className="h-4 w-4" />
            </button>
        </div>
    );

    const inputCls = 'mt-2 w-full rounded-xl border bg-background px-3 py-2.5';
    const customPathHint = info.hasCustomDataPath && (
        <p className="mt-2 font-semibold text-sm">
            {info.hostConfigSource}: Dieser Pfad muss mit <code className="break-all">{info.dataPath}</code> beginnen.
        </p>
    );

    return <div className="mx-auto w-full max-w-3xl space-y-4 p-3 sm:p-5">
        {header}

        {/* Fortschritt */}
        <ol className="flex gap-1.5" aria-label="Fortschritt">
            {stepTitles.map((t, i) => (
                <li key={t} className="min-w-0 flex-1">
                    <div className={`h-1.5 rounded-full ${i <= step ? 'bg-primary' : 'bg-muted'}`} />
                    <div className={`mt-1 truncate text-[11px] sm:text-xs ${i === step ? 'font-bold text-primary' : 'text-muted-foreground'}`}>
                        {i + 1}. {t}
                    </div>
                </li>
            ))}
        </ol>

        {error && <div className="flex gap-2 rounded-2xl border border-red-500/50 bg-red-500/10 p-4 text-sm">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
            <div className="min-w-0 whitespace-pre-wrap break-words">{error}
                {suggestion && <div className="mt-2">
                    <button onClick={acceptSuggestion} className="rounded-xl bg-primary px-3 py-2 font-semibold text-primary-foreground">
                        Vorschlag übernehmen
                    </button>
                </div>}
            </div>
        </div>}

        <section className="rounded-2xl border bg-card p-4 sm:p-5">
            <h2 className="mb-3 text-lg font-bold">{step + 1}. {stepTitles[step]}</h2>

            {step === 0 && <>
                <p className="text-sm text-muted-foreground">
                    Ein <strong>kurzer</strong> Servername für die Panel-Oberfläche und Chat-/Discord-Nachrichten.
                </p>
                <input value={name} onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && nextFromName()}
                    maxLength={18} placeholder="Happy Server" className={inputCls} autoFocus />
                {navButtons('Weiter', nextFromName, false)}
            </>}

            {step === 1 && <>
                <p className="mb-3 text-sm text-muted-foreground"><strong>Wähle</strong>, wie du deinen Server einrichten möchtest:</p>
                <div className="grid gap-3 sm:grid-cols-2">
                    {DEP_TYPES.map((t) => (
                        <button key={t.id} onClick={() => selectDepType(t.id)}
                            className="rounded-2xl border bg-background p-4 text-left transition hover:border-primary hover:bg-primary/5">
                            <div className="flex flex-wrap items-center gap-2 font-bold">
                                <t.icon className="h-5 w-5 text-primary" />{t.title}
                                {t.badge && <span className="rounded-md bg-primary px-1.5 py-0.5 text-xs font-bold text-primary-foreground">{t.badge}</span>}
                            </div>
                            <p className="mt-1.5 text-sm text-muted-foreground">{t.text}</p>
                        </button>
                    ))}
                </div>
                <div className="mt-4">
                    <button onClick={back} className="flex items-center gap-1 rounded-xl border px-4 py-2.5 font-semibold">
                        <ArrowLeft className="h-4 w-4" />Zurück
                    </button>
                </div>
            </>}

            {step === 2 && depType === 'popular' && <>
                {templatesError && <p className="text-sm text-red-500">{templatesError}</p>}
                {!templates && !templatesError && <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />Vorlagen laden…
                </p>}
                <div className="grid gap-3 sm:grid-cols-2">
                    {(templates || []).map((recipe: any, key: number) => {
                        if (info.forceGameName && Array.isArray(recipe.tags) && !recipe.tags.includes(info.forceGameName)) return null;
                        const incompatible = recipe.engine !== info.deployerEngineVersion;
                        return <button key={key} disabled={incompatible} onClick={() => selectTemplate(key)}
                            className="rounded-2xl border bg-background p-4 text-left transition enabled:hover:border-primary enabled:hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50">
                            <div className="flex flex-wrap items-center gap-2 font-bold">
                                <Star className="h-4 w-4 text-primary" />{recipe.name}
                                {incompatible
                                    ? <span className="rounded-md border px-1.5 py-0.5 text-xs font-bold">Nicht kompatibel</span>
                                    : (Array.isArray(recipe.tags) && recipe.tags.map((tag: string) => (
                                        <span key={tag} className="rounded-md border border-primary/50 px-1.5 py-0.5 text-xs font-bold text-primary">
                                            {String(tag || '').toUpperCase()}
                                        </span>
                                    )))}
                            </div>
                            <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{recipe.description}</p>
                        </button>;
                    })}
                </div>
                {(templates || []).some((r: any) => r.engine !== info.deployerEngineVersion) && (
                    <p className="mt-3 text-sm font-semibold text-red-500">
                        Einige Vorlagen sind mit deiner Panel-Version nicht kompatibel. Bitte Panel aktualisieren, um sie zu nutzen.
                    </p>
                )}
                <div className="mt-4">
                    <button onClick={back} className="flex items-center gap-1 rounded-xl border px-4 py-2.5 font-semibold">
                        <ArrowLeft className="h-4 w-4" />Zurück
                    </button>
                </div>
            </>}

            {step === 2 && depType === 'remote' && <>
                <p className="text-sm text-muted-foreground">
                    Die URL zum Remote-Recipe oder zum Forum-Thema. Neue Recipes findest du im{' '}
                    <a className="font-semibold text-primary underline" href="https://forum.cfx.re/c/development/releases/7" target="_blank" rel="noopener noreferrer">CFX-Forum</a>.
                </p>
                <input value={remoteUrl} onChange={(e) => setRemoteUrl(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && nextFromStep3()}
                    placeholder="https://raw.githubusercontent.com/tabarra/CFX-Default-recipe/main/recipe.yaml"
                    className={inputCls} autoFocus />
                {navButtons('Weiter', nextFromStep3)}
            </>}

            {step === 2 && depType === 'custom' && <>
                <p className="text-sm text-muted-foreground">
                    Auf der nächsten Seite wirst du gebeten, dein eigenes Recipe einzufügen.
                    Wenn du eigene Recipes entwickelst, empfehlen wir dir:
                </p>
                <ul className="mt-2 list-inside list-disc space-y-1 font-semibold">
                    <li><a className="text-primary underline" href="https://github.com/tabarra/txAdmin/blob/master/docs/recipe.md" target="_blank" rel="noopener noreferrer">Recipe-Dokumentation</a></li>
                    <li><a className="text-primary underline" href="https://github.com/tabarra/txAdmin-recipes" target="_blank" rel="noopener noreferrer">Beispiel-Recipes</a></li>
                    <li><a className="text-primary underline" href="https://discord.gg/NsXGTszYjK" target="_blank" rel="noopener noreferrer">Discord-Support</a></li>
                </ul>
                {navButtons('Weiter', nextFromStep3)}
            </>}

            {step === 2 && depType === 'local' && <>
                <p className="text-sm text-muted-foreground">
                    Der Ordner, der die Ordner <code>resources</code> und <code>cache</code> <strong>enthält</strong> —
                    üblicherweise liegt dort auch deine <code>server.cfg</code>. Auch Basis-Ordner genannt.
                </p>
                {customPathHint}
                <input value={localDataPath} onChange={(e) => setLocalDataPath(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && nextFromStep3()}
                    placeholder="C:/Users/Admin/Desktop/server01" className={inputCls} autoFocus />
                {navButtons('Weiter', nextFromStep3)}
            </>}

            {step === 3 && depType !== 'local' && <>
                <p className="text-sm text-muted-foreground">
                    Der Ordner, in den der Server eingerichtet wird. Er enthält alle Resources und Konfigurationsdateien.
                </p>
                {customPathHint}
                <p className="mt-2 text-sm"><strong>Wir empfehlen dringend den unten vorgeschlagenen Pfad.</strong></p>
                <div className="mt-2 flex gap-2">
                    <input value={deployPath} onChange={(e) => setDeployPath(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && nextFromStep4()}
                        disabled={!deployPathEditable}
                        placeholder="C:/Users/Admin/Desktop/server01/server.cfg"
                        className="min-w-0 flex-1 rounded-xl border bg-background px-3 py-2.5 disabled:opacity-60" />
                    {!deployPathEditable && <button onClick={() => setDeployPathEditable(true)}
                        className="shrink-0 rounded-xl border px-3 py-2.5 font-semibold">Pfad ändern</button>}
                </div>
                {navButtons('Speichern', nextFromStep4)}
            </>}

            {step === 3 && depType === 'local' && <>
                <p className="text-sm text-muted-foreground">
                    Der Pfad zu deiner Server-Konfigurationsdatei, üblicherweise <code>server.cfg</code>.
                    Absolut oder relativ zum Serverdaten-Ordner.
                </p>
                <input value={cfgPath} onChange={(e) => { setCfgPath(e.target.value); setCfgDetected(false); }}
                    onKeyDown={(e) => e.key === 'Enter' && nextFromStep4()}
                    placeholder="C:/Users/Admin/Desktop/server01/server.cfg" className={inputCls} autoFocus />
                {cfgDetected && <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-500">
                    <FileCog className="h-4 w-4" />Konfigurationsdatei erkannt! Wenn sie stimmt, einfach unten auf Speichern klicken.
                </p>}
                {navButtons('Speichern', nextFromStep4)}
            </>}

            {step === 4 && <>
                <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-500" />
                    <div>
                        <h3 className="font-bold">{depType === 'local' ? 'Alles bereit!' : 'Fast geschafft!'}</h3>
                        <p className="text-sm text-muted-foreground">
                            {depType === 'local'
                                ? 'Speichern und der Server startet direkt.'
                                : 'Weiter geht es im Recipe-Deployer.'}
                        </p>
                    </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                    <button onClick={back} disabled={busy}
                        className="flex items-center gap-1 rounded-xl border px-4 py-2.5 font-semibold disabled:opacity-40">
                        <ArrowLeft className="h-4 w-4" />Zurück
                    </button>
                    <button onClick={performSave} disabled={busy}
                        className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white disabled:opacity-40">
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                        <Rocket className="h-4 w-4" />
                        {depType === 'local' ? 'Speichern & Server starten' : 'Zum Recipe-Deployer'}
                    </button>
                </div>
            </>}
        </section>

        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Link2 className="h-3.5 w-3.5" />© CloudCore Systems · basiert auf txAdmin (MIT)
        </p>
    </div>;
}
