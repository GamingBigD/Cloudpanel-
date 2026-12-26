import { useEffect, useState } from 'react';
import { cloudLanguages, getCloudLanguage, setCloudLanguage, type CloudLanguage } from '@/lib/cloudcoreI18n';
import { useAuthedFetcher } from '@/hooks/fetch';

// Small flags top-right, own row, no dropdown (Daniel's preference).
export default function LanguageFlags() {
    const [lang, setLang] = useState<CloudLanguage>(getCloudLanguage());
    const fetcher = useAuthedFetcher();

    useEffect(() => {
        const onChange = (e: Event) => setLang((e as CustomEvent).detail);
        window.addEventListener('cloudcore-language', onChange);
        return () => window.removeEventListener('cloudcore-language', onChange);
    }, []);

    const choose = (code: CloudLanguage) => {
        setLang(code);
        setCloudLanguage(code);
        // Persist server-side too when logged in; on the login page the
        // localStorage choice applies and is saved after login via CloudCore.
        fetcher('/cloudcore/settings', { method: 'POST', body: { language: code } }).catch(() => {});
    };

    return (
        <div data-no-translate className="fixed right-2 top-2 z-[60] flex gap-0.5 rounded-full border border-blue-400/40 bg-blue-950/85 px-1.5 py-1 shadow-lg backdrop-blur">
            {cloudLanguages.map(([code, flag, name]) => (
                <button
                    key={code}
                    type="button"
                    title={name}
                    aria-label={name}
                    onClick={() => choose(code)}
                    className={`rounded-full px-1 text-base leading-none transition ${lang === code ? 'bg-white/25 ring-2 ring-white' : 'opacity-60 hover:opacity-100'}`}
                >
                    {flag}
                </button>
            ))}
        </div>
    );
}
