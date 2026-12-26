import { Input } from "@/components/ui/input"
import { SettingItem, SettingItemDesc } from '../settingsItems'
import { useEffect, useRef, useMemo, useReducer, useState } from "react"
import { getConfigEmptyState, getConfigAccessors, SettingsCardProps, getPageConfig, configsReducer, getConfigDiff } from "../utils"
import SettingsCardShell from "../SettingsCardShell"
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import InlineCode from "@/components/InlineCode"
import TxAnchor from "@/components/TxAnchor"
import { txToast } from "@/components/TxToaster"
import { cloudLanguages, setCloudLanguage, type CloudLanguage } from "@/lib/cloudcoreI18n"
import { useAuthedFetcher } from "@/hooks/fetch"
import { applyBranding, fetchBranding, fileToLogo } from "@/lib/cloudcoreBranding"


const detectBrowserLanguage = () => {
    const txTopLocale = Array.isArray(window.txBrowserLocale)
        ? window.txBrowserLocale[0]
        : window.txBrowserLocale;
    try {
        return new Intl.Locale(txTopLocale).language
    } catch (error) { }
    try {
        if (txTopLocale.includes('-')) {
            return txTopLocale.split('-')[0];
        }
    } catch (error) { }
    return undefined;
}


export const pageConfigs = {
    serverName: getPageConfig('general', 'serverName'),
    language: getPageConfig('general', 'language'),
} as const;

export default function ConfigCardGeneral({ cardCtx, pageCtx }: SettingsCardProps) {
    const cloudFetcher = useAuthedFetcher();
    const [states, dispatch] = useReducer(
        configsReducer<typeof pageConfigs>,
        null,
        () => getConfigEmptyState(pageConfigs),
    );
    const cfg = useMemo(() => {
        return getConfigAccessors(cardCtx.cardId, pageConfigs, pageCtx.apiData, dispatch);
    }, [pageCtx.apiData, dispatch]);

    //Effects - handle changes and reset advanced settings
    useEffect(() => {
        updatePageState();
    }, [states]);

    //Refs for configs that don't use state
    const serverNameRef = useRef<HTMLInputElement | null>(null);
    // CloudCore Branding (Logo + Farbe), Servername oben gilt fuer alles
    const [logo, setLogo] = useState('');
    const [accentColor, setAccentColor] = useState('#2563eb');
    const [brandingDirty, setBrandingDirty] = useState(false);
    useEffect(() => {
        fetchBranding().then((b) => { setLogo(b.logo || ''); setAccentColor(b.accentColor || '#2563eb'); }).catch(() => {});
    }, []);
    const markBrandingDirty = () => { setBrandingDirty(true); pageCtx.setCardPendingSave(cardCtx); };
    const onLogoFile = async (file?: File) => { if (!file) return; setLogo(await fileToLogo(file)); markBrandingDirty(); };

    //Processes the state of the page and sets the card as pending save if needed
    const updatePageState = () => {
        const overwrites = {
            serverName: serverNameRef.current?.value,
        };

        const res = getConfigDiff(cfg, states, overwrites, false);
        pageCtx.setCardPendingSave((res.hasChanges || brandingDirty) ? cardCtx : null);
        return res;
    }

    //Validate changes (for UX only) and trigger the save API
    const handleOnSave = async () => {
        const { hasChanges, localConfigs } = updatePageState();
        if (!hasChanges && !brandingDirty) return;
        const nameValue = serverNameRef.current?.value?.trim() || '';
        if (brandingDirty || hasChanges) {
            try {
                const d: any = await cloudFetcher('/cloudcore/settings', {
                    method: 'POST',
                    body: { serverName: nameValue, logo, accentColor },
                });
                if (d?.error) return txToast.error(d.error);
                if (d?.branding) applyBranding(d.branding);
                setBrandingDirty(false);
                if (!hasChanges) { pageCtx.setCardPendingSave(null); return txToast.success('Branding gespeichert'); }
            } catch (e: any) { return txToast.error(e?.message || 'Branding konnte nicht gespeichert werden'); }
        }
        if (!hasChanges) return;

        if (!localConfigs.general?.serverName) {
            return txToast.error('The Server Name is required.');
        }
        if (localConfigs.general?.serverName?.length > 18) {
            return txToast.error('The Server Name is too big.');
        }
        pageCtx.saveChanges(cardCtx, localConfigs);
        // Panel language follows this Settings language (German by default).
        // The choice is saved locally and in the CloudCore settings on the server.
        const lang = localConfigs.general?.language;
        if (cloudLanguages.some(([code]) => code === lang)) {
            setCloudLanguage(lang as CloudLanguage);
            cloudFetcher('/cloudcore/settings', { method: 'POST', body: { language: lang } }).catch(() => {});
        }
    }

    //Small QOL to hoist the detected browser language to the top of the list
    const localeData = useMemo(() => {
        if (!pageCtx.apiData?.locales) return null;
        const browserLanguage = detectBrowserLanguage();
        let enData;
        let browserData;
        let otherData = [];
        for (const lang of pageCtx.apiData?.locales) {
            if (lang.code === 'en') {
                enData = lang;
            } else if (lang.code === browserLanguage) {
                browserData = {
                    code: lang.code,
                    label: `${lang.label} (browser)`
                };
            } else {
                otherData.push(lang);
            }
        }
        return [
            enData,
            browserData,
            'sep1',
            ...otherData,
            'sep2',
            { code: 'custom', label: 'Custom (txData/locale.json)' }
        ].filter(Boolean);
    }, [pageCtx.apiData]);

    return (
        <SettingsCardShell
            cardCtx={cardCtx}
            pageCtx={pageCtx}
            onClickSave={handleOnSave}
        >
            <SettingItem label="Server Name" htmlFor={cfg.serverName.eid} required>
                <Input
                    id={cfg.serverName.eid}
                    ref={serverNameRef}
                    defaultValue={cfg.serverName.initialValue}
                    placeholder={'Example RP'}
                    onInput={updatePageState}
                    disabled={pageCtx.isReadOnly}
                />
                <SettingItemDesc>
                    Kurzer Servername für Panel (Login, Dashboard), In-Game-Menü und Server-/Discord-Nachrichten. 1 bis 18 Zeichen.
                    © CloudCore Systems bleibt klein sichtbar.
                </SettingItemDesc>
            </SettingItem>
            <SettingItem label="Logo">
                <div className="flex flex-wrap items-center gap-3">
                    {logo
                        ? <img src={logo} alt="Server-Logo" className="h-16 w-16 rounded-2xl object-cover" />
                        : <div className="grid h-16 w-16 place-items-center rounded-2xl border border-dashed text-xs opacity-70">Kein Logo</div>}
                    <input type="file" accept="image/*" disabled={pageCtx.isReadOnly}
                        onChange={(e) => onLogoFile(e.target.files?.[0])} className="max-w-full text-sm" />
                    {logo && <button type="button" disabled={pageCtx.isReadOnly}
                        onClick={() => { setLogo(''); markBrandingDirty(); }}
                        className="rounded-lg bg-red-600 px-3 py-2 text-sm font-bold text-white">Logo entfernen</button>}
                </div>
                <SettingItemDesc>Logo für Login, Dashboard und In-Game-Menü. Wird automatisch klein gerechnet (max. 256px).</SettingItemDesc>
            </SettingItem>
            <SettingItem label="Panel-Farbe">
                <div className="flex flex-wrap items-center gap-2">
                    {['#2563eb', '#0891b2', '#059669', '#7c3aed', '#db2777', '#ea580c', '#dc2626', '#0f172a'].map((c) => (
                        <button key={c} type="button" aria-label={`Farbe ${c}`} disabled={pageCtx.isReadOnly}
                            onClick={() => { setAccentColor(c); applyBranding({ accentColor: c }); markBrandingDirty(); }}
                            className="h-10 w-10 rounded-full border-2"
                            style={{ background: c, borderColor: accentColor === c ? '#fff' : 'transparent', boxShadow: accentColor === c ? `0 0 0 2px ${c}` : undefined }} />
                    ))}
                    <input type="color" value={accentColor} disabled={pageCtx.isReadOnly}
                        onChange={(e) => { setAccentColor(e.target.value); applyBranding({ accentColor: e.target.value }); markBrandingDirty(); }}
                        className="h-10 w-16 cursor-pointer rounded bg-transparent" />
                    <span className="text-sm">{accentColor}</span>
                </div>
                <div className="mt-3 flex items-center gap-3 rounded-2xl p-4 text-white" style={{ background: `linear-gradient(135deg, ${accentColor}, #020617 130%)` }}>
                    {logo && <img src={logo} alt="" className="h-12 w-12 rounded-xl object-cover" />}
                    <div>
                        <div className="font-extrabold">{serverNameRef.current?.value || 'Dein Server'}</div>
                        <div className="text-[11px] opacity-75">Vorschau · © CloudCore Systems · basiert auf txAdmin (MIT)</div>
                    </div>
                </div>
                <SettingItemDesc>Farbe für Login, Dashboard und den Rahmen im In-Game-Menü. Danach unten speichern.</SettingItemDesc>
            </SettingItem>
            <SettingItem label="Language" htmlFor={cfg.language.eid} required>
                {/* TODO: add a "Edit xxx" button besides the language for easy custom.json locale */}
                <Select
                    value={states.language}
                    onValueChange={cfg.language.state.set as any}
                    disabled={pageCtx.isReadOnly}
                >
                    <SelectTrigger id={cfg.language.eid}>
                        <SelectValue placeholder="Select..." />
                    </SelectTrigger>
                    <SelectContent>
                        {localeData?.map((locale) => (
                            typeof locale === 'object'
                                ? <SelectItem key={locale.code} value={locale.code}>{locale.label}</SelectItem>
                                : <SelectSeparator key={locale} />
                        ))}
                    </SelectContent>
                </Select>
                <SettingItemDesc>
                    The language to use in the panel and on Chat/Discord messages. German is the default. <br />
                    You can customize the phrases/words by using the <InlineCode>Custom</InlineCode> option. <br />
                    For more information, please read the <TxAnchor href="https://github.com/tabarra/txAdmin/blob/master/docs/translation.md">documentation</TxAnchor>.
                </SettingItemDesc>
            </SettingItem>
        </SettingsCardShell>
    )
}
