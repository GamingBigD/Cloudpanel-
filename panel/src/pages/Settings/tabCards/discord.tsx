import { Input } from "@/components/ui/input"
import { Button } from '@/components/ui/button'
import TxAnchor from '@/components/TxAnchor'
import { RotateCcwIcon, XIcon, EyeIcon, EyeOffIcon, SendIcon, RefreshCwIcon, CopyIcon, CheckIcon, ChevronDownIcon } from 'lucide-react'
import SwitchText from '@/components/SwitchText'
import InlineCode from '@/components/InlineCode'
import { SettingItem, SettingItemDesc } from '../settingsItems'
import { useEffect, useRef, useMemo, useReducer, useState, useCallback } from "react"
import { getConfigEmptyState, getConfigAccessors, SettingsCardProps, getPageConfig, configsReducer, getConfigDiff } from "../utils"
import SettingsCardShell from "../SettingsCardShell"
import { Textarea } from "@/components/ui/textarea"
import { txToast } from "@/components/TxToaster"
import { useAuthedFetcher } from '@/hooks/fetch'
import { fetchBranding } from '@/lib/cloudcoreBranding'


//We are not validating the JSON, only that it is a string
export const attemptBeautifyJsonString = (input: string) => {
    try {
        return JSON.stringify(JSON.parse(input), null, 4);
    } catch (error) {
        return input;
    }
};


export const pageConfigs = {
    botEnabled: getPageConfig('discordBot', 'enabled'),
    botToken: getPageConfig('discordBot', 'token'),
    discordGuild: getPageConfig('discordBot', 'guild'),
    warningsChannel: getPageConfig('discordBot', 'warningsChannel'),
    embedJson: getPageConfig('discordBot', 'embedJson'),
    embedConfigJson: getPageConfig('discordBot', 'embedConfigJson'),
} as const;

type DiscordInfo = {
    enabled: boolean; status: number; ready: boolean;
    botTag: string | null; guildName: string | null; guildId: string | null;
    memberCount: number | null; tokenSet: boolean;
    warningsChannelId: string | null; announceChannelName: string | null;
    channels: { id: string; name: string }[];
    roles: { id: string; name: string; color: string }[];
    webhookSet: boolean; serverName: string;
};

const BOT_STATUS = [
    { label: 'Deaktiviert', dot: '#94a3b8', hint: 'Bot ist ausgeschaltet. Unten aktivieren und speichern.' },
    { label: 'Startet …', dot: '#f59e0b', hint: 'Bot verbindet sich gerade mit Discord.' },
    { label: 'Online', dot: '#22c55e', hint: 'Bot ist verbunden und bereit.' },
    { label: 'Fehler', dot: '#ef4444', hint: 'Bot konnte nicht starten. Token, Server-ID und Intents prüfen (siehe System-Log).' },
];

export default function ConfigCardDiscord({ cardCtx, pageCtx }: SettingsCardProps) {
    const [states, dispatch] = useReducer(
        configsReducer<typeof pageConfigs>,
        null,
        () => getConfigEmptyState(pageConfigs),
    );
    const cfg = useMemo(() => {
        return getConfigAccessors(cardCtx.cardId, pageConfigs, pageCtx.apiData, dispatch);
    }, [pageCtx.apiData, dispatch]);
    const fetcher = useAuthedFetcher();

    const [accentColor, setAccentColor] = useState('#2563eb');
    const [info, setInfo] = useState<DiscordInfo | null>(null);
    const [infoError, setInfoError] = useState('');
    const [showToken, setShowToken] = useState(false);
    const [channelId, setChannelId] = useState('');
    const [webhookUrl, setWebhookUrl] = useState('');
    const [busy, setBusy] = useState('');
    const [copiedRole, setCopiedRole] = useState('');
    const [showEmbedJson, setShowEmbedJson] = useState(false);
    const [showConfigJson, setShowConfigJson] = useState(false);

    const loadInfo = useCallback(async () => {
        try {
            const d = await fetcher('/cloudcore/discord');
            if (d?.error) { setInfoError(d.error); return; }
            setInfo(d); setInfoError('');
        } catch { setInfoError('Bot-Status konnte nicht geladen werden.'); }
    }, [fetcher]);

    useEffect(() => { loadInfo(); }, [loadInfo]);
    useEffect(() => { fetchBranding().then((b) => setAccentColor(b.accentColor || '#2563eb')).catch(() => {}); }, []);

    //Effects - handle changes and reset advanced settings
    useEffect(() => {
        updatePageState();
    }, [states]);

    //Refs for configs that don't use state
    const botTokenRef = useRef<HTMLInputElement | null>(null);
    const discordGuildRef = useRef<HTMLInputElement | null>(null);
    const warningsChannelRef = useRef<HTMLInputElement | null>(null);

    //Marshalling Utils
    const emptyToNull = (str?: string) => {
        if (str === undefined) return undefined;
        const trimmed = str.trim();
        return trimmed.length ? trimmed : null;
    };

    //Processes the state of the page and sets the card as pending save if needed
    const updatePageState = () => {
        const overwrites = {
            botToken: emptyToNull(botTokenRef.current?.value),
            discordGuild: emptyToNull(discordGuildRef.current?.value),
            warningsChannel: emptyToNull(warningsChannelRef.current?.value),
        };

        const res = getConfigDiff(cfg, states, overwrites, false);
        pageCtx.setCardPendingSave(res.hasChanges ? cardCtx : null);
        return res;
    }

    //Validate changes (for UX only) and trigger the save API
    const handleOnSave = () => {
        const { hasChanges, localConfigs } = updatePageState();
        if (!hasChanges) return;

        if (localConfigs.discordBot?.enabled) {
            if (!localConfigs.discordBot?.token) {
                return txToast.error('Du musst einen Discord Bot Token eintragen, um den Bot zu aktivieren.');
            }
            if (!localConfigs.discordBot?.guild) {
                return txToast.error('Du musst eine Server-ID eintragen, um den Bot zu aktivieren.');
            }
            if (!localConfigs.discordBot?.embedJson || !localConfigs.discordBot?.embedConfigJson) {
                return txToast.error('Du musst Embed-JSON und Config-JSON eintragen, um den Bot zu aktivieren.');
            }
        }
        pageCtx.saveChanges(cardCtx, localConfigs);
        setTimeout(loadInfo, 2500);
    }

    const pickChannel = (id: string) => {
        setChannelId(id);
        if (warningsChannelRef.current) warningsChannelRef.current.value = id;
        updatePageState();
    };

    const sendTest = async (kind: 'bot' | 'webhook') => {
        setBusy(kind);
        try {
            const d = await fetcher('/cloudcore/discord/test', { method: 'POST', body: { kind } });
            if (d?.error) txToast.error(d.error);
            else txToast.success(kind === 'webhook'
                ? 'Webhook-Test gesendet. Schau in deinen Discord-Kanal.'
                : `Testnachricht gesendet${d.channel ? ` in #${d.channel}` : ''}.`);
        } catch { txToast.error('Test fehlgeschlagen.'); }
        setBusy('');
    };

    const saveWebhook = async () => {
        setBusy('webhookSave');
        try {
            const d = await fetcher('/cloudcore/discord/webhook', { method: 'POST', body: { webhookUrl: webhookUrl.trim() } });
            if (d?.error) txToast.error(d.error);
            else {
                txToast.success(webhookUrl.trim() ? 'Webhook gespeichert (maskiert).' : 'Webhook entfernt.');
                setWebhookUrl('');
                loadInfo();
            }
        } catch { txToast.error('Webhook konnte nicht gespeichert werden.'); }
        setBusy('');
    };

    const copyRoleId = async (id: string) => {
        try { await navigator.clipboard.writeText(id); setCopiedRole(id); setTimeout(() => setCopiedRole(''), 1500); }
        catch { txToast.error('Kopieren nicht möglich. ID: ' + id); }
    };

    // --- Status-Nachricht Vorschau (Deutsch, Beispielwerte) ---
    const preview = useMemo(() => {
        try {
            const embed = JSON.parse(states.embedJson ?? '{}');
            const sample: Record<string, string> = {
                serverName: info?.serverName || 'Dein Server',
                statusString: '🟢 Online',
                serverClients: '12', serverMaxClients: '64',
                nextScheduledRestart: '04:30 Uhr', uptime: '3 Std 12 Min',
                serverBrowserUrl: '#', serverJoinUrl: '#',
            };
            const fill = (v: any): any => typeof v === 'string'
                ? v.replace(/\{\{(\w+)\}\}/g, (_m, k) => sample[k] ?? `{{${k}}}`)
                : v;
            return {
                ok: true,
                title: fill(embed.title || ''),
                description: fill(embed.description || ''),
                fields: Array.isArray(embed.fields)
                    ? embed.fields.slice(0, 6).map((f: any) => ({ name: fill(f.name || ''), value: fill(f.value || '') }))
                    : [],
            };
        } catch { return { ok: false, title: '', description: '', fields: [] as { name: string; value: string }[] }; }
    }, [states.embedJson, info?.serverName]);

    const status = BOT_STATUS[info?.status ?? (states.botEnabled ? 1 : 0)] ?? BOT_STATUS[0];
    const currentChannelId = channelId || cfg.warningsChannel.initialValue || '';

    const sectionHead = (nr: string, title: string, desc: string) => (
        <div className="flex items-center gap-3 pt-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-extrabold text-white" style={{ background: accentColor }}>{nr}</span>
            <div>
                <div className="font-extrabold leading-tight">{title}</div>
                <div className="text-xs text-muted-foreground">{desc}</div>
            </div>
        </div>
    );

    const jsonButtons = (which: 'embedJson' | 'embedConfigJson') => (
        <div className="w-full flex flex-wrap justify-between gap-2">
            <Button className="grow" variant="outline" size="sm"
                onClick={() => cfg[which].state.discard()} disabled={pageCtx.isReadOnly}>
                <XIcon className="mr-2 h-4 w-4" /> Änderungen verwerfen
            </Button>
            <Button className="grow border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                variant="outline" size="sm"
                onClick={() => cfg[which].state.default()} disabled={pageCtx.isReadOnly}>
                <RotateCcwIcon className="mr-2 h-4 w-4" /> Standard wiederherstellen
            </Button>
        </div>
    );

    return (
        <SettingsCardShell
            cardCtx={cardCtx}
            pageCtx={pageCtx}
            onClickSave={handleOnSave}
        >
            {/* Bot-Status oben auf einen Blick */}
            <div className="rounded-2xl p-4 text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${accentColor}, #020617 130%)` }}>
                <div className="flex flex-wrap items-center gap-3">
                    <span className="h-3.5 w-3.5 shrink-0 rounded-full ring-4 ring-white/20" style={{ background: status.dot }} />
                    <div className="min-w-0 grow">
                        <div className="truncate text-lg font-extrabold">
                            Discord Bot: {status.label}
                            {info?.botTag ? <span className="font-semibold opacity-80"> · {info.botTag}</span> : null}
                        </div>
                        <div className="text-xs opacity-80">
                            {infoError || status.hint}
                            {info?.guildName ? <> Server: <strong>{info.guildName}</strong>{info.memberCount != null ? ` · ${info.memberCount} Mitglieder` : ''}.</> : null}
                            {info?.announceChannelName ? <> Ankündigungen in <strong>#{info.announceChannelName}</strong>.</> : null}
                        </div>
                    </div>
                    <Button size="sm" variant="secondary" onClick={loadInfo} className="shrink-0">
                        <RefreshCwIcon className="mr-1.5 h-4 w-4" /> Aktualisieren
                    </Button>
                </div>
                <div className="mt-2 text-[11px] opacity-70">Token & Webhook werden nur maskiert gezeigt · © CloudCore Systems · basiert auf txAdmin (MIT)</div>
            </div>

            {sectionHead('1', 'Bot-Zugang', 'Bot an/aus, Token und Discord-Server')}
            <div className="space-y-5 rounded-2xl border p-4">
                <SettingItem label="Discord Bot">
                    <SwitchText
                        id={cfg.botEnabled.eid}
                        checkedLabel="Aktiviert"
                        uncheckedLabel="Deaktiviert"
                        variant="checkedGreen"
                        checked={states.botEnabled}
                        onCheckedChange={cfg.botEnabled.state.set}
                        disabled={pageCtx.isReadOnly}
                    />
                    <SettingItemDesc>
                        Discord-Anbindung aktivieren (Status-Nachricht, Ankündigungen, Whitelist über Discord).
                    </SettingItemDesc>
                </SettingItem>
                <SettingItem label="Token" htmlFor={cfg.botToken.eid} required={states.botEnabled}>
                    <div className="flex gap-2">
                        <Input
                            id={cfg.botToken.eid}
                            ref={botTokenRef}
                            type={showToken ? 'text' : 'password'}
                            defaultValue={cfg.botToken.initialValue}
                            onInput={updatePageState}
                            disabled={pageCtx.isReadOnly}
                            placeholder={info?.tokenSet ? '•••••••• Token ist gesetzt' : 'xxxxxxxxxxxxxxxxxxxxxxxx.xxxxxx.xxxxxxxxxxxxxxxxxxxxxxxxxxx'}
                            maxLength={96}
                            autoComplete="off"
                            required
                        />
                        <Button type="button" variant="outline" size="icon" className="shrink-0"
                            onClick={() => setShowToken(!showToken)}
                            title={showToken ? 'Token verstecken' : 'Token anzeigen'}>
                            {showToken ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                        </Button>
                    </div>
                    <SettingItemDesc>
                        {info?.tokenSet ? 'Token ist gesetzt und wird maskiert gezeigt. ' : ''}
                        Token und Bot-Einladung: <TxAnchor href="https://discordjs.guide/legacy/preparations/app-setup">Bot-Anwendung einrichten</TxAnchor> und <TxAnchor href="https://discordjs.guide/legacy/preparations/adding-your-app">Bot zum Server hinzufügen</TxAnchor>. <br />
                        <strong>Wichtig:</strong> Denselben Token nicht für einen anderen Bot nutzen. Der Bot braucht das <strong>Server Members</strong> Intent im <TxAnchor href="https://discord.com/developers/applications">Discord Developer Portal</TxAnchor>.
                    </SettingItemDesc>
                </SettingItem>
                <SettingItem label="Server-ID (Guild)" htmlFor={cfg.discordGuild.eid} required={states.botEnabled}>
                    <Input
                        id={cfg.discordGuild.eid}
                        ref={discordGuildRef}
                        defaultValue={cfg.discordGuild.initialValue}
                        onInput={updatePageState}
                        disabled={pageCtx.isReadOnly}
                        placeholder='000000000000000000'
                        inputMode="numeric"
                    />
                    <SettingItemDesc>
                        ID deines Discord-Servers. In Discord den <TxAnchor href="https://support.discordapp.com/hc/article_attachments/115002742731/mceclip0.png">Entwicklermodus aktivieren</TxAnchor>, dann Rechtsklick aufs Server-Symbol → „ID kopieren“.
                    </SettingItemDesc>
                </SettingItem>
            </div>

            {sectionHead('2', 'Kanal & Test', 'Ankündigungs-Kanal einfach auswählen und testen')}
            <div className="space-y-5 rounded-2xl border p-4">
                <SettingItem label="Ankündigungs-Kanal" htmlFor={cfg.warningsChannel.eid} showOptional>
                    {info?.channels?.length ? (
                        <select
                            className="mb-2 h-10 w-full rounded-md border bg-background px-3 text-sm"
                            value={currentChannelId}
                            onChange={(e) => pickChannel(e.target.value)}
                            disabled={pageCtx.isReadOnly}
                        >
                            <option value="">— Kein Kanal (Ankündigungen aus) —</option>
                            {info.channels.map((c) => (
                                <option key={c.id} value={c.id}>#{c.name}</option>
                            ))}
                        </select>
                    ) : null}
                    <Input
                        id={cfg.warningsChannel.eid}
                        ref={warningsChannelRef}
                        defaultValue={cfg.warningsChannel.initialValue}
                        onInput={(e) => { setChannelId((e.target as HTMLInputElement).value); updatePageState(); }}
                        disabled={pageCtx.isReadOnly}
                        placeholder='Kanal-ID, z. B. 000000000000000000'
                        inputMode="numeric"
                    />
                    <SettingItemDesc>
                        {info?.channels?.length
                            ? 'Kanal einfach oben auswählen – die ID wird automatisch eingetragen. Danach unten speichern.'
                            : 'Kanal-ID für Ankündigungen (z. B. Server-Neustarts). Leer lassen = aus. Ist der Bot online, kannst du den Kanal hier direkt auswählen.'}
                        <br />ID finden: Entwicklermodus an, Rechtsklick auf den Kanal → „ID kopieren“.
                    </SettingItemDesc>
                    <div className="mt-2">
                        <Button type="button" size="sm" disabled={pageCtx.isReadOnly || busy === 'bot'}
                            onClick={() => sendTest('bot')} style={{ background: accentColor }}>
                            <SendIcon className="mr-1.5 h-4 w-4" />
                            {busy === 'bot' ? 'Sende …' : 'Testnachricht senden'}
                        </Button>
                        <span className="ml-2 text-xs text-muted-foreground">Sendet sofort eine Testnachricht in den gespeicherten Kanal.</span>
                    </div>
                </SettingItem>
                <SettingItem label="Webhook (optional)" showOptional>
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <Input
                            type="password"
                            value={webhookUrl}
                            onChange={(e) => setWebhookUrl(e.target.value)}
                            disabled={pageCtx.isReadOnly}
                            placeholder={info?.webhookSet ? '•••••••• Webhook ist gesetzt – neue URL zum Ändern' : 'https://discord.com/api/webhooks/…'}
                            autoComplete="off"
                        />
                        <div className="flex shrink-0 gap-2">
                            <Button type="button" size="sm" variant="outline"
                                disabled={pageCtx.isReadOnly || busy === 'webhookSave'} onClick={saveWebhook}>
                                {webhookUrl.trim() ? 'Webhook speichern' : 'Webhook entfernen'}
                            </Button>
                            <Button type="button" size="sm"
                                disabled={pageCtx.isReadOnly || busy === 'webhook' || !info?.webhookSet}
                                onClick={() => sendTest('webhook')} style={{ background: accentColor }}>
                                <SendIcon className="mr-1.5 h-4 w-4" />
                                {busy === 'webhook' ? 'Sende …' : 'Webhook-Test'}
                            </Button>
                        </div>
                    </div>
                    <SettingItemDesc>
                        Optionaler Discord-Webhook für Test-/Zusatz-Nachrichten. Die URL ist geheim, wird nur maskiert gezeigt und nie im Klartext angezeigt.
                        Erstellen: Discord-Servereinstellungen → Integrationen → Webhooks.
                    </SettingItemDesc>
                </SettingItem>
            </div>

            {sectionHead('3', 'Status-Nachricht', 'Vorschau auf Deutsch, JSON nur bei Bedarf öffnen')}
            <div className="space-y-5 rounded-2xl border p-4">
                <SettingItem label="Vorschau">
                    {preview.ok ? (
                        <div className="max-w-md rounded-lg bg-[#2b2d31] p-3 text-sm text-zinc-100 shadow" style={{ borderLeft: `4px solid ${accentColor}` }}>
                            {preview.title ? <div className="font-bold">{preview.title}</div> : null}
                            {preview.description ? <div className="mt-1 whitespace-pre-wrap text-zinc-300">{preview.description}</div> : null}
                            {preview.fields.length ? (
                                <div className="mt-2 grid grid-cols-2 gap-2">
                                    {preview.fields.map((f, i) => (
                                        <div key={i} className="min-w-0">
                                            <div className="truncate text-xs font-bold">{f.name}</div>
                                            <div className="whitespace-pre-wrap break-words text-xs text-zinc-300">{f.value.replace(/```/g, '')}</div>
                                        </div>
                                    ))}
                                </div>
                            ) : null}
                            <div className="mt-2 text-[11px] text-zinc-400">Vorschau mit Beispielwerten · echte Werte kommen vom Server</div>
                        </div>
                    ) : (
                        <div className="rounded-lg border border-destructive/50 p-3 text-sm text-destructive">
                            Embed-JSON ist ungültig – bitte unten prüfen oder Standard wiederherstellen.
                        </div>
                    )}
                    <SettingItemDesc>
                        So sieht die Status-Nachricht in Discord aus. Einrichten im Kanal mit dem Befehl <InlineCode>/status add</InlineCode> (Bot braucht dort Schreibrechte).
                    </SettingItemDesc>
                </SettingItem>
                <SettingItem label="Status Embed JSON" htmlFor={cfg.embedJson.eid} required={states.botEnabled}>
                    <Button type="button" variant="outline" size="sm" onClick={() => setShowEmbedJson(!showEmbedJson)}>
                        <ChevronDownIcon className={`mr-1.5 h-4 w-4 transition-transform ${showEmbedJson ? 'rotate-180' : ''}`} />
                        {showEmbedJson ? 'JSON ausblenden' : 'JSON bearbeiten'}
                    </Button>
                    {showEmbedJson ? (
                        <div className="mt-2 flex flex-col gap-2">
                            <Textarea
                                id={cfg.embedJson.eid}
                                placeholder='{}'
                                value={attemptBeautifyJsonString(states.embedJson ?? '')}
                                onChange={(e) => cfg.embedJson.state.set(e.target.value)}
                                autoComplete="off"
                                style={{ minHeight: 280 }}
                                disabled={pageCtx.isReadOnly}
                                spellCheck={false}
                            />
                            {jsonButtons('embedJson')}
                        </div>
                    ) : null}
                    <SettingItemDesc>
                        Aussehen der Status-Nachricht. Platzhalter wie <InlineCode>{'{{serverName}}'}</InlineCode> und <InlineCode>{'{{serverClients}}'}</InlineCode> werden automatisch ersetzt.
                    </SettingItemDesc>
                </SettingItem>
                <SettingItem label="Status Config JSON" htmlFor={cfg.embedConfigJson.eid} required={states.botEnabled}>
                    <Button type="button" variant="outline" size="sm" onClick={() => setShowConfigJson(!showConfigJson)}>
                        <ChevronDownIcon className={`mr-1.5 h-4 w-4 transition-transform ${showConfigJson ? 'rotate-180' : ''}`} />
                        {showConfigJson ? 'JSON ausblenden' : 'JSON bearbeiten'}
                    </Button>
                    {showConfigJson ? (
                        <div className="mt-2 flex flex-col gap-2">
                            <Textarea
                                id={cfg.embedConfigJson.eid}
                                placeholder='{}'
                                value={attemptBeautifyJsonString(states.embedConfigJson ?? '')}
                                onChange={(e) => cfg.embedConfigJson.state.set(e.target.value)}
                                autoComplete="off"
                                style={{ minHeight: 280 }}
                                disabled={pageCtx.isReadOnly}
                                spellCheck={false}
                            />
                            {jsonButtons('embedConfigJson')}
                        </div>
                    ) : null}
                    <SettingItemDesc>
                        Texte und Farben für Online/Teilweise/Offline in der Status-Nachricht.
                    </SettingItemDesc>
                </SettingItem>
            </div>

            {sectionHead('4', 'Rollen & Whitelist', 'Discord-Rollen für die Whitelist einfach kopieren')}
            <div className="space-y-4 rounded-2xl border p-4">
                {info?.roles?.length ? (
                    <div className="flex flex-wrap gap-2">
                        {info.roles.map((r) => (
                            <button key={r.id} type="button" onClick={() => copyRoleId(r.id)}
                                title={`Rollen-ID kopieren: ${r.id}`}
                                className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold hover:bg-muted">
                                <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color === '#000000' ? '#94a3b8' : r.color }} />
                                {r.name}
                                {copiedRole === r.id
                                    ? <CheckIcon className="h-3.5 w-3.5 text-green-500" />
                                    : <CopyIcon className="h-3.5 w-3.5 opacity-60" />}
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="text-sm text-muted-foreground">
                        Rollen erscheinen hier automatisch, sobald der Bot online ist. Bis dahin Rollen-ID in Discord kopieren (Entwicklermodus → Servereinstellungen → Rollen → Rechtsklick → „ID kopieren“).
                    </div>
                )}
                <SettingItemDesc>
                    <strong>So geht Whitelist über Discord:</strong> Rolle oben antippen (ID wird kopiert), dann in den{' '}
                    <TxAnchor href="/settings#allowlist">Whitelist-Einstellungen</TxAnchor> Modus „Discord Server Roles“ wählen und die ID bei „Allowlisted Discord Roles“ einfügen.
                    Spieler brauchen ihre Discord-ID mit FiveM verknüpft und die Rolle auf deinem Discord-Server.
                </SettingItemDesc>
            </div>
        </SettingsCardShell>
    )
}
