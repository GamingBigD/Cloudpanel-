import fs from 'node:fs';
import path from 'node:path';
import { txEnv } from '@core/globalData';
import { AuthedCtx } from '@modules/WebServer/ctxTypes';

const dataDir = () => txEnv.profileSubPath('data');
const cloudFile = () => path.join(dataDir(), 'cloudcore.json');
const legacySettingsFile = () => path.join(dataDir(), 'settings.json');
const readJson = (file: string, fallback: any) => {
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
};
const writeJson = (file: string, data: any) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, file);
};
const mask = (value?: string) => value ? `${value.slice(0, 4)}••••${value.slice(-4)}` : '';
const defaults = {
    serverName: '', logo: '', language: 'de', licenseKey: '', instanceId: '',
    security: { loginLock: true, ipWhitelist: false, twoFactorHint: true, auditLog: true },
};
function loadCloud() {
    const legacy = readJson(legacySettingsFile(), {});
    const cloud = readJson(cloudFile(), {});
    return {
        ...defaults, ...cloud,
        serverName: cloud.serverName || legacy.panelTitle || legacy.serverName || '',
        language: cloud.language || legacy.language || 'de',
        licenseKey: cloud.licenseKey || legacy.licenseKey || '',
        instanceId: cloud.instanceId || legacy.instanceId || '',
        security: { ...defaults.security, ...(cloud.security || {}) },
        legacyCache: legacy.licenseCache || null,
    };
}
async function validateLicense(cloud: any) {
    if (!cloud.licenseKey) return { valid: false, status: 'missing', message: 'Keine Lizenz hinterlegt' };
    const url = new URL('https://cloudcore-systems.de/api/licenses/validate');
    url.searchParams.set('key', cloud.licenseKey);
    url.searchParams.set('product', 'panel');
    if (cloud.instanceId) url.searchParams.set('instanceId', cloud.instanceId);
    if (cloud.serverName) url.searchParams.set('serverName', cloud.serverName);
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
        const data: any = await res.json().catch(() => ({}));
        const valid = Boolean(data.valid ?? data.ok ?? data.active ?? (res.ok && data.status === 'active'));
        return { valid, status: data.status || (valid ? 'active' : 'invalid'), plan: data.plan || data.product || null,
            customer: data.customer || null, expiresAt: data.expiresAt || data.expiry || null,
            daysLeft: data.daysLeft ?? null, isLifetime: Boolean(data.isLifetime), checkedAt: new Date().toISOString() };
    } catch {
        const cache = cloud.legacyCache;
        return { valid: Boolean(cache?.valid), status: cache ? 'offline-cache' : 'offline',
            plan: cache?.plan || null, customer: cache?.customer || null, expiresAt: cache?.expiresAt || null,
            daysLeft: cache?.daysLeft ?? null, isLifetime: Boolean(cache?.isLifetime), checkedAt: new Date().toISOString(),
            message: 'CloudCore API nicht erreichbar, Cache/Grace-Prüfung' };
    }
}
function economy() {
    const db = readJson(path.join(dataDir(), 'playersDB.json'), {});
    const players = Array.isArray(db.players) ? db.players : [];
    const num = (v: any) => Number.isFinite(Number(v)) ? Number(v) : 0;
    const richest = players.map((p: any) => ({ name: p.displayName || p.pureName || 'Spieler', cash: num(p.cash), bank: num(p.bank), total: num(p.cash) + num(p.bank) }))
        .sort((a: any, b: any) => b.total - a.total).slice(0, 5);
    return {
        players: players.length,
        cash: players.reduce((s: number, p: any) => s + num(p.cash), 0),
        bank: players.reduce((s: number, p: any) => s + num(p.bank), 0),
        blackMoney: players.reduce((s: number, p: any) => s + num(p.blackMoney ?? p.black_money), 0),
        richest,
        history: readJson(path.join(dataDir(), 'economy_history.json'), []).slice(-48),
    };
}
function performance() {
    const rows = readJson(path.join(dataDir(), 'performance_history.json'), []);
    return { history: Array.isArray(rows) ? rows.slice(-288) : [], latest: Array.isArray(rows) ? rows[rows.length - 1] || null : null };
}
function logFiles() {
    const dirs = [txEnv.profileSubPath('logs'), dataDir()];
    const out: string[] = [];
    for (const dir of dirs) {
        try { for (const name of fs.readdirSync(dir)) if (name.endsWith('.log')) out.push(path.join(dir, name)); } catch {}
    }
    return [...new Set(out)];
}
function readLogs(query = '', level = 'all', limit = 300) {
    const lines: string[] = [];
    for (const file of logFiles()) {
        try { lines.push(...fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).slice(-3000)); } catch {}
    }
    const q = query.toLowerCase();
    const filtered = lines.filter((line) => {
        const l = line.toLowerCase();
        if (q && !l.includes(q)) return false;
        if (level === 'error') return /(error|fehler|exception|failed)/i.test(line);
        if (level === 'warn') return /(warn|warning)/i.test(line);
        if (level === 'info') return !/(error|fehler|exception|failed|warn|warning)/i.test(line);
        return true;
    }).slice(-Math.min(Math.max(limit, 1), 1000));
    const groups = new Map<string, { message: string, count: number }>();
    for (const line of filtered.filter((x) => /(error|fehler|exception|failed)/i.test(x))) {
        const message = line.replace(/\d+/g, '#').slice(0, 180);
        const old = groups.get(message); groups.set(message, { message, count: (old?.count || 0) + 1 });
    }
    return { lines: filtered, errors: [...groups.values()].sort((a, b) => b.count - a.count).slice(0, 20), files: logFiles().map((f) => path.basename(f)) };
}
function archiveList() {
    const dir = path.join(dataDir(), 'cloudcore-logs');
    try { return fs.readdirSync(dir).filter((x) => x.endsWith('.log')).sort().reverse().slice(0, 14); } catch { return []; }
}

export async function cloudcore_status(ctx: AuthedCtx) {
    const cloud = loadCloud();
    const players = txCore.fxPlayerlist.getPlayerList();
    ctx.send({
        branding: { serverName: cloud.serverName, logo: cloud.logo, language: cloud.language },
        license: { ...(await validateLicense(cloud)), keyMasked: mask(cloud.licenseKey), hasKey: Boolean(cloud.licenseKey) },
        security: cloud.security,
        economy: economy(), performance: performance(),
        map: { players, note: 'Online-Spieler live; Koordinaten erscheinen, sobald die Resource sie meldet.' },
        whitelist: { href: '/allowlist' }, console: { href: '/server/console' },
        logs: { href: '/server/server-log', archive: archiveList() },
        credits: 'CloudCore Panel · basiert auf txAdmin (MIT) · © CloudCore Systems',
    });
}
export async function cloudcore_logs(ctx: AuthedCtx) {
    if (!ctx.admin.testPermission('console.view', 'CloudCoreLogs')) return ctx.send({ error: 'Keine Berechtigung' });
    const q = String(ctx.query.q || ''); const level = String(ctx.query.level || 'all');
    ctx.send(readLogs(q, level, Number(ctx.query.limit || 300)));
}
export async function cloudcore_archive(ctx: AuthedCtx) {
    if (!ctx.admin.testPermission('console.view', 'CloudCoreArchive')) return ctx.send({ error: 'Keine Berechtigung' });
    const dir = path.join(dataDir(), 'cloudcore-logs'); fs.mkdirSync(dir, { recursive: true });
    const name = `${new Date().toISOString().slice(0, 10)}.log`;
    fs.writeFileSync(path.join(dir, name), readLogs('', 'all', 1000).lines.join('\n'), { mode: 0o600 });
    const files = archiveList(); for (const old of files.slice(14)) fs.rmSync(path.join(dir, old), { force: true });
    ctx.admin.logAction('CloudCore Log-Archiv erstellt');
    ctx.send({ ok: true, archive: archiveList() });
}
export async function cloudcore_settings(ctx: AuthedCtx) {
    if (!ctx.admin.isMaster && !ctx.admin.testPermission('settings.write', 'CloudCoreSettings')) {
        return ctx.send({ error: 'Nur Master/Settings-Write darf CloudCore Einstellungen ändern' });
    }
    const body: any = ctx.request.body || {}; const cloud = loadCloud();
    if (typeof body.serverName === 'string') cloud.serverName = body.serverName.slice(0, 80);
    if (typeof body.logo === 'string' && body.logo.length < 700_000) cloud.logo = body.logo;
    if (['de','en','fr','es','nl','pl','tr'].includes(body.language)) cloud.language = body.language;
    if (typeof body.licenseKey === 'string' && body.licenseKey.trim()) cloud.licenseKey = body.licenseKey.trim();
    if (body.security && typeof body.security === 'object') {
        for (const key of Object.keys(defaults.security)) if (typeof body.security[key] === 'boolean') cloud.security[key] = body.security[key];
    }
    const { legacyCache, ...stored } = cloud; writeJson(cloudFile(), stored);
    ctx.admin.logAction('CloudCore Einstellungen gespeichert');
    ctx.send({ ok: true, branding: { serverName: cloud.serverName, logo: cloud.logo, language: cloud.language },
        security: cloud.security, license: { ...(await validateLicense(cloud)), keyMasked: mask(cloud.licenseKey), hasKey: Boolean(cloud.licenseKey) } });
}
