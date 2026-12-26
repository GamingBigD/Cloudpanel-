import { useEffect, useState } from 'react';

// CloudCore Branding: Servername, Logo, Farbe.
// Eingestellt in Einstellungen -> Allgemein, wirkt auf Login, Dashboard und (ueber Core) In-Game.
// Copyright CloudCore Systems bleibt immer klein sichtbar.
export interface CloudBranding {
    serverName: string;
    logo: string;
    accentColor: string;
    language?: string;
    copyright?: string;
}
export const DEFAULT_BRANDING: CloudBranding = {
    serverName: '', logo: '', accentColor: '#2563eb',
    copyright: '© CloudCore Systems · basiert auf txAdmin (MIT)',
};
const KEY = 'cloudcore-branding';
let current: CloudBranding = (() => {
    try { return { ...DEFAULT_BRANDING, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
    catch { return DEFAULT_BRANDING; }
})();

const hexToHsl = (hex: string) => {
    const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return '217 100% 55%';
    const n = parseInt(m[1], 16);
    const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return `0 0% ${Math.round(l * 100)}%`;
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return `${Math.round(h * 60)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
};

export function applyBranding(b: Partial<CloudBranding>) {
    current = { ...DEFAULT_BRANDING, ...current, ...b };
    if (!/^#[0-9a-f]{6}$/i.test(current.accentColor)) current.accentColor = DEFAULT_BRANDING.accentColor;
    const root = document.documentElement;
    const hsl = hexToHsl(current.accentColor);
    const hue = hsl.split(' ')[0];
    root.style.setProperty('--cc-accent', current.accentColor);
    root.style.setProperty('--cc-accent-hsl', hsl);
    // Wichtig: nicht nur --accent, sonst bleiben Buttons/Hintergrund fest blau.
    root.style.setProperty('--primary', hsl);
    root.style.setProperty('--accent', hsl);
    root.style.setProperty('--ring', hsl);
    if (root.classList.contains('dark')) {
        root.style.setProperty('--background', `${hue} 65% 7%`);
        root.style.setProperty('--card', `${hue} 55% 13%`);
        root.style.setProperty('--popover', `${hue} 60% 10%`);
        root.style.setProperty('--secondary', `${hue} 45% 22%`);
        root.style.setProperty('--muted', `${hue} 50% 16%`);
        root.style.setProperty('--border', `${hue} 60% 28%`);
        root.style.setProperty('--input', `${hue} 45% 24%`);
    } else {
        root.style.setProperty('--background', `${hue} 33% 97%`);
        root.style.setProperty('--card', `${hue} 16% 95%`);
        root.style.setProperty('--popover', `${hue} 33% 97%`);
        root.style.setProperty('--secondary', `${hue} 7% 86%`);
        root.style.setProperty('--muted', `${hue} 5% 85%`);
        root.style.setProperty('--border', `${hue} 20% 78%`);
        root.style.setProperty('--input', `${hue} 7% 86%`);
    }
    document.title = current.serverName ? `${current.serverName} · CloudCore Panel` : 'CloudCore Panel';
    try { localStorage.setItem(KEY, JSON.stringify(current)); } catch {}
    window.dispatchEvent(new CustomEvent('cloudcore-branding', { detail: current }));
    return current;
}
export const getBranding = () => current;

export async function fetchBranding() {
    try {
        const base = window.txConsts?.isWebInterface ? '' : 'https://monitor/WebPipe';
        const resp = await fetch(`${base}/cloudcore/branding?t=${Date.now()}`, { cache: 'no-store' });
        const data = await resp.json();
        if (data?.branding) return applyBranding(data.branding);
    } catch {}
    return applyBranding({});
}
export const initBranding = () => {
    applyBranding({});
    fetchBranding();
    // Hell/Dunkel-Wechsel setzt Klassen neu -> Farbflaechen danach wieder anwenden.
    new MutationObserver(() => applyBranding({}))
        .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
};

export function useBranding() {
    const [b, setB] = useState<CloudBranding>(current);
    useEffect(() => {
        const on = (e: any) => setB(e.detail);
        window.addEventListener('cloudcore-branding', on);
        fetchBranding();
        return () => window.removeEventListener('cloudcore-branding', on);
    }, []);
    return b;
}

// Logo klein halten (max 256px), damit es ueberall schnell laedt.
export function fileToLogo(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
            URL.revokeObjectURL(url);
            const scale = Math.min(1, 256 / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/png'));
        };
        img.onerror = reject;
        img.src = url;
    });
}
