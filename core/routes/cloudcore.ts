import fs from 'node:fs';
import os from 'node:os';
import { SYM_SYSTEM_AUTHOR } from '@lib/symbols';
import path from 'node:path';
import { txEnv } from '@core/globalData';
import { AuthedCtx } from '@modules/WebServer/ctxTypes';

const dataDir = () => txEnv.profileSubPath('data');
const cloudFile = () => path.join(dataDir(), 'cloudcore.json');
const legacySettingsFile = () => path.join(dataDir(), 'settings.json');
// RAM/CPU: JSON nur neu parsen, wenn sich die Datei geaendert hat (mtime-Cache)
const jsonCache = new Map<string, { mtimeMs: number, data: any }>();
const readJson = (file: string, fallback: any) => {
    try {
        const mtimeMs = fs.statSync(file).mtimeMs;
        const hit = jsonCache.get(file);
        if (hit && hit.mtimeMs === mtimeMs) return hit.data;
        const data = JSON.parse(fs.readFileSync(file, 'utf8'));
        jsonCache.set(file, { mtimeMs, data });
        return data;
    } catch { return fallback; }
};
// RAM: von Log-Dateien nur die letzten 512KB lesen statt komplett
const readTailLines = (file: string, maxBytes = 512 * 1024) => {
    const fd = fs.openSync(file, 'r');
    try {
        const size = fs.fstatSync(fd).size;
        const start = Math.max(0, size - maxBytes);
        const buf = Buffer.alloc(size - start);
        fs.readSync(fd, buf, 0, buf.length, start);
        const lines = buf.toString('utf8').split(/\r?\n/).filter(Boolean);
        return start > 0 ? lines.slice(1) : lines;
    } finally { fs.closeSync(fd); }
};
const writeJson = (file: string, data: any) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, file);
};
const defaults = {
    serverName: '', logo: '', accentColor: '#2563eb', language: 'de',
    security: { loginLock: true, ipWhitelist: false, twoFactorHint: true, auditLog: true },
};
function loadCloud() {
    const legacy = readJson(legacySettingsFile(), {});
    const cloud = readJson(cloudFile(), {});
    return {
        ...defaults, ...cloud,
        serverName: cloud.serverName || legacy.panelTitle || legacy.serverName || '',
        language: cloud.language || legacy.language || 'de',
        security: { ...defaults.security, ...(cloud.security || {}) },
    };
}
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
export function brandingOf(cloud: any) {
    return {
        serverName: cloud.serverName || '',
        logo: typeof cloud.logo === 'string' && cloud.logo.startsWith('data:image/') ? cloud.logo : '',
        accentColor: HEX_RE.test(cloud.accentColor || '') ? cloud.accentColor : '#2563eb',
        language: cloud.language || 'de',
        copyright: '© CloudCore Systems · basiert auf txAdmin (MIT)',
    };
}
let lastRuntimeBranding = '';
function syncRuntimeBranding(cloud: any) {
    // In-Game-Menue (Resource) liest diese Datei aus dem monitor-Ordner.
    try {
        const content = JSON.stringify(brandingOf(cloud));
        if (content === lastRuntimeBranding) return;
        lastRuntimeBranding = content;
        const dir = path.join(txEnv.txaPath, '.runtime');
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'cloudcore-branding.json'), content);
    } catch {}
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
    return { history: Array.isArray(rows) ? rows.slice(-120) : [], latest: Array.isArray(rows) ? rows[rows.length - 1] || null : null };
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
        try { lines.push(...readTailLines(file).slice(-2000)); } catch {}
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
        branding: brandingOf(cloud),
        support: {
            free: true,
            note: 'Dieses Panel ist frei nutzbar (txAdmin, MIT). Kein Lizenzkey, keine Lizenzprüfung, keine Sperre. CloudCore Support und Updates sind optional.',
            supportUrl: 'https://cloudcore-systems.de',
            updateUrl: 'https://github.com/GamingBigD/Cloudpanel-',
        },
        security: cloud.security,
        economy: economy(), performance: performance(),
        map: { players, note: 'Online-Spieler live; Koordinaten erscheinen, sobald die Resource sie meldet.' },
        whitelist: { href: '/allowlist' }, console: { href: '/server/console' },
        logs: { href: '/server/server-log', archive: archiveList() },
        credits: 'CloudCore Panel · basiert auf txAdmin (MIT) · © CloudCore Systems',
    });
}
// Oeffentlich (Login-Seite): nur Name/Logo/Farbe, keine sensiblen Daten.
export async function cloudcore_branding(ctx: any) {
    const cloud = loadCloud();
    syncRuntimeBranding(cloud);
    ctx.send({ branding: brandingOf(cloud) });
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
    if (typeof body.logo === 'string' && body.logo.length < 700_000 && (body.logo === '' || body.logo.startsWith('data:image/'))) cloud.logo = body.logo;
    if (typeof body.accentColor === 'string' && HEX_RE.test(body.accentColor)) cloud.accentColor = body.accentColor.toLowerCase();
    if (['de','en','fr','es','nl','pl','tr'].includes(body.language)) cloud.language = body.language;
    if (body.security && typeof body.security === 'object') {
        for (const key of Object.keys(defaults.security)) if (typeof body.security[key] === 'boolean') cloud.security[key] = body.security[key];
    }
    // Alte Lizenzfelder aus früheren Versionen nie wieder speichern/auswerten.
    const { licenseKey, licenseCache, instanceId, legacyCache, ...stored } = cloud;
    writeJson(cloudFile(), stored);
    syncRuntimeBranding(cloud);
    ctx.admin.logAction('CloudCore Einstellungen gespeichert');
    ctx.send({ ok: true, branding: brandingOf(cloud),
        security: cloud.security,
        support: { free: true, note: 'Panel frei nutzbar (MIT) – keine Lizenzprüfung, keine Sperre.' } });
}

// ---- CloudCore Admins-Seite ----
import { readAdminActivity } from '@lib/adminActivity';
const PERM_DE: Record<string, string> = {
    'all_permissions': 'Alle Rechte', 'manage.admins': 'Admins verwalten',
    'settings.view': 'Einstellungen ansehen', 'settings.write': 'Einstellungen ändern',
    'console.view': 'Konsole ansehen', 'console.write': 'Konsole schreiben',
    'control.server': 'Server starten/stoppen + Zeitplan', 'announcement': 'Ankündigungen senden',
    'commands.resources': 'Resources starten/stoppen', 'server.cfg.editor': 'server.cfg bearbeiten',
    'txadmin.log.view': 'System-Logs ansehen', 'server.log.view': 'Server-Logs ansehen',
    'players.remove_ids': 'Spieler-IDs entfernen', 'menu.vehicle': 'Fahrzeuge spawnen/reparieren',
    'menu.clear_area': 'Gebiet zurücksetzen', 'menu.viewids': 'Spieler-IDs im Spiel sehen',
    'players.direct_message': 'Direktnachricht', 'players.whitelist': 'Allowlist',
    'players.warn': 'Warnen', 'players.kick': 'Kicken', 'players.ban': 'Bannen',
    'players.freeze': 'Spieler einfrieren', 'players.heal': 'Heilen',
    'players.playermode': 'NoClip / God Mode', 'players.spectate': 'Zuschauen',
    'players.teleport': 'Teleportieren', 'players.troll': 'Troll-Aktionen',
};
const MOD_PERMS = ['players.warn','players.kick','players.ban','players.freeze','players.heal','players.direct_message','players.whitelist','players.spectate','menu.viewids'];
const SUPPORT_PERMS = ['console.view','server.log.view','txadmin.log.view','players.direct_message','players.warn'];
function roleOf(admin: any): string {
    if (admin.master) return 'Master';
    const p: string[] = admin.permissions || [];
    if (p.includes('all_permissions')) return 'Administrator';
    const same = (preset: string[]) => p.length === preset.length && preset.every((x) => p.includes(x));
    if (same(MOD_PERMS)) return 'Moderator';
    if (same(SUPPORT_PERMS)) return 'Support';
    return p.length ? 'Individuell' : 'Ohne Rechte';
}
function adminLogActivity() {
    // Aktivität aus dem echten Admin-Log: [HH:MM:SS][Name] Aktion
    const byName = new Map<string, { count: number; last: string[]; lastLoginTime?: string }>();
    const dir = txEnv.profileSubPath('logs');
    let files: string[] = [];
    try { files = fs.readdirSync(dir).filter((f) => /^admin(_.*)?\.log$/.test(f)).sort().slice(-3); } catch {}
    for (const f of files) {
        let lines: string[] = [];
        try { lines = readTailLines(path.join(dir, f), 1024 * 1024); } catch { continue; }
        for (const line of lines.slice(-8000)) {
            const m = /^\[(\d{2}:\d{2}:\d{2})\]\[([^\]]+)\]\s?(.*)$/.exec(line);
            if (!m) continue;
            const [, time, name, actionRaw] = m;
            if (['SYSTEM','MONITOR','SCHEDULER'].includes(name)) continue;
            const action = actionRaw.replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, 'IP').slice(0, 160);
            const e = byName.get(name) || { count: 0, last: [] };
            e.count++;
            e.last.push(`${time} · ${action}`);
            if (e.last.length > 5) e.last.shift();
            if (/^logged in/.test(action)) e.lastLoginTime = time;
            byName.set(name, e);
        }
    }
    return byName;
}
export async function cloudcore_admins(ctx: AuthedCtx) {
    if (!ctx.admin.testPermission('manage.admins', 'CloudCoreAdmins')) {
        return ctx.send({ error: 'Du hast keine Berechtigung für die Admins-Seite.' });
    }
    const activity = readAdminActivity();
    const logAct = adminLogActivity();
    const raw = txCore.adminStore.getRawAdminsList();
    const admins = raw.map((admin: any) => {
        const act = activity[admin.name] || {};
        const log = logAct.get(admin.name);
        const cfx = admin.providers?.citizenfx;
        const discord = admin.providers?.discord;
        return {
            name: admin.name, master: !!admin.master, role: roleOf(admin),
            isSelf: ctx.admin.name.toLowerCase() === String(admin.name).toLowerCase(),
            permissions: (admin.permissions || []).map((id: string) => ({ id, label: PERM_DE[id] || id })),
            permissionIds: admin.permissions || [],
            identifiers: [cfx?.identifier, discord?.identifier].filter(Boolean),
            cfxId: cfx?.id || '', discordId: discord?.id || '',
            cfxLinked: !!cfx, discordLinked: !!discord,
            tempPassword: typeof admin.password_temporary !== 'undefined',
            // Ehrlich: txAdmin hat kein eigenes TOTP-2FA. Cfx-Login = zweiter Weg über Cfx-Konto.
            security: {
                twoFactor: false,
                label: cfx ? 'Cfx-Login verknüpft' : 'Nur Passwort',
                hint: cfx
                    ? 'Login über Cfx.re möglich. Eigenes 2FA (TOTP) bietet txAdmin nicht an.'
                    : 'Kein Cfx-Konto verknüpft – nur Passwort-Login. Für mehr Sicherheit Cfx-ID eintragen.',
            },
            lastLogin: act.lastLogin || null,
            lastLoginMethod: act.lastMethod || null,
            lastLoginLogTime: (!act.lastLogin && log?.lastLoginTime) ? log.lastLoginTime : null,
            loginCount: act.loginCount || 0,
            activityCount: log?.count || 0,
            lastActions: (log?.last || []).slice().reverse(),
            disableEdit: !ctx.admin.isMaster && !!admin.master,
            disableDelete: !!admin.master || ctx.admin.name.toLowerCase() === String(admin.name).toLowerCase(),
        };
    });
    const allPerms = Object.entries(txCore.adminStore.getPermissionsList()).map(([id, desc]: any) => ({
        id, label: PERM_DE[id] || desc, dangerous: ['all_permissions','manage.admins','console.write','settings.write'].includes(id),
        group: (id.startsWith('players.') || id.startsWith('menu.')) ? 'Spieler & Menü' : 'Panel & Server',
    }));
    ctx.send({
        admins, allPerms,
        presets: { Moderator: MOD_PERMS, Support: SUPPORT_PERMS, Administrator: ['all_permissions'] },
        stats: {
            total: admins.length,
            masters: admins.filter((a: any) => a.master).length,
            admins: admins.filter((a: any) => a.role === 'Administrator').length,
            cfxLinked: admins.filter((a: any) => a.cfxLinked).length,
            tempPasswords: admins.filter((a: any) => a.tempPassword).length,
        },
    });
}

// ---- CloudCore Ressourcen-Seite ----
const sizeCache = new Map<string,{ts:number,mb:number}>();
function folderSizeMb(dir:string): number|null {
  const hit=sizeCache.get(dir); if(hit && Date.now()-hit.ts<60000) return hit.mb;
  let bytes=0, files=0;
  const walk=(d:string,depth:number)=>{ if(depth>6||files>4000) return; let entries:any[]=[]; try{entries=fs.readdirSync(d,{withFileTypes:true})}catch{return}
    for(const e of entries){ const f=path.join(d,e.name); if(e.isDirectory()) walk(f,depth+1); else if(e.isFile()){files++; try{bytes+=fs.statSync(f).size}catch{}} } };
  walk(dir,0); const mb=Math.round(bytes/104857.6)/10; sizeCache.set(dir,{ts:Date.now(),mb}); return mb;
}
export async function cloudcore_resources(ctx: AuthedCtx) {
  if (!txCore.fxRunner.child?.isAlive) return ctx.send({error:'Ressourcen sind nur verfügbar, wenn der Server läuft.'});
  txCore.fxRunner.sendCommand('txaReportResources', [], SYM_SYSTEM_AUTHOR);
  const started=Date.now();
  while(Date.now()-started<2500){
    const report=txCore.fxResources.resourceReport;
    if(report && Date.now()-new Date(report.ts).getTime()<=2500 && Array.isArray(report.resources)) break;
    await new Promise(r=>setTimeout(r,100));
  }
  const raw=txCore.fxResources.resourceReport?.resources||[];
  const boot=new Map<string,number>(); for(const b of (txCore.fxResources.latestBootLog||[])) if(b.duration>=0) boot.set(b.resource,b.duration);
  const errorLines=readLogs('','error',1000).lines;
  const resources=raw.filter((r:any)=>r?.name&&r?.status).map((r:any)=>{
    const name=String(r.name); const resPath=String(r.path||'');
    const group=resPath.includes('system_resources')?'System':(resPath.split('/resources/')[1]?.split('/').slice(0,-1).join('/')||'Hauptordner');
    const errors=errorLines.filter((line:string)=>line.includes(`[${name}]`)||line.toLowerCase().includes(name.toLowerCase())).slice(-5);
    return {name,status:String(r.status),group,version:String(r.version||'').trim(),author:String(r.author||'').trim(),description:String(r.description||'').trim().slice(0,240),bootMs:boot.has(name)?boot.get(name):null,sizeMb:resPath?folderSizeMb(resPath):null,errorCount:errors.length,errors};
  }).sort((a:any,b:any)=>a.name.localeCompare(b.name));
  const totalRam=os.totalmem()/1048576, freeRam=os.freemem()/1048576;
  ctx.send({resources,canControl:ctx.admin.hasPermission('commands.resources'),stats:{
    total:resources.length,started:resources.filter((r:any)=>r.status==='started').length,stopped:resources.filter((r:any)=>r.status!=='started').length,
    errors:resources.filter((r:any)=>r.errorCount>0).length,totalSizeMb:Math.round(resources.reduce((s:number,r:any)=>s+(r.sizeMb||0),0)*10)/10,
    hostRamTotalMb:Math.round(totalRam),hostRamUsedMb:Math.round(totalRam-freeRam),panelRamMb:Math.round(process.memoryUsage().rss/1048576),
    load1:Math.round(os.loadavg()[0]*100)/100,cpuCount:os.cpus().length,
    note:'FXServer liefert kein echtes RAM/CPU pro Resource; gezeigt werden Serverwerte, Startzeit und Ordnergröße.'
  }});
}

// ---- CloudCore Discord-Einstellungen ----
// Webhook-URL ist ein Secret: wird nur maskiert (gesetzt ja/nein) zurückgegeben,
// gespeichert in cloudcore.json (600), nie im Klartext ans Panel.
const WEBHOOK_RE = /^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\/\d{17,20}\/[\w-]{20,}$/;
function discordWebhookOf(cloud: any): string {
    return typeof cloud.discordWebhook === 'string' && WEBHOOK_RE.test(cloud.discordWebhook)
        ? cloud.discordWebhook : '';
}
export async function cloudcore_discord(ctx: AuthedCtx) {
    if (!ctx.admin.testPermission('settings.view', 'CloudCoreDiscord')) {
        return ctx.send({ error: 'Du hast keine Berechtigung für die Discord-Einstellungen.' });
    }
    const cloud = loadCloud();
    ctx.send({
        ...txCore.discordBot.getPanelInfo(),
        webhookSet: !!discordWebhookOf(cloud),
        serverName: txConfig.general.serverName || cloud.serverName || 'Server',
    });
}
export async function cloudcore_discord_webhook(ctx: AuthedCtx) {
    if (!ctx.admin.isMaster && !ctx.admin.testPermission('settings.write', 'CloudCoreDiscordWebhook')) {
        return ctx.send({ error: 'Nur Master/Settings-Write darf den Discord-Webhook ändern.' });
    }
    const body: any = ctx.request.body || {};
    const cloud = loadCloud();
    const url = typeof body.webhookUrl === 'string' ? body.webhookUrl.trim() : '';
    if (url && !WEBHOOK_RE.test(url)) {
        return ctx.send({ error: 'Das ist keine gültige Discord-Webhook-URL (https://discord.com/api/webhooks/…).' });
    }
    if (url) cloud.discordWebhook = url; else delete cloud.discordWebhook;
    const { licenseKey, licenseCache, instanceId, legacyCache, ...stored } = cloud;
    writeJson(cloudFile(), stored);
    ctx.admin.logAction(url ? 'Discord-Webhook gespeichert' : 'Discord-Webhook entfernt');
    ctx.send({ ok: true, webhookSet: !!url });
}
export async function cloudcore_discord_test(ctx: AuthedCtx) {
    if (!ctx.admin.isMaster && !ctx.admin.testPermission('settings.write', 'CloudCoreDiscordTest')) {
        return ctx.send({ error: 'Nur Master/Settings-Write darf eine Discord-Testnachricht senden.' });
    }
    const body: any = ctx.request.body || {};
    const cloud = loadCloud();
    const serverName = txConfig.general.serverName || cloud.serverName || 'Server';
    if (body.kind === 'webhook') {
        const url = discordWebhookOf(cloud);
        if (!url) return ctx.send({ error: 'Kein Webhook gespeichert. Erst Webhook-URL eintragen und speichern.' });
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    username: 'CloudCore Panel',
                    embeds: [{
                        title: '✅ CloudCore Panel Webhook-Test',
                        description: `Testnachricht von **${serverName}** – Webhook funktioniert.`,
                        color: 0x2563eb,
                    }],
                }),
            });
            if (!res.ok) return ctx.send({ error: `Discord hat den Webhook-Test abgelehnt (HTTP ${res.status}). URL prüfen.` });
            ctx.admin.logAction('Discord-Webhook-Test gesendet');
            return ctx.send({ ok: true, kind: 'webhook' });
        } catch {
            return ctx.send({ error: 'Webhook-Test fehlgeschlagen (Netzwerk). URL prüfen.' });
        }
    }
    const result = await txCore.discordBot.sendTestAnnouncement(serverName);
    if (result.ok) ctx.admin.logAction('Discord-Bot-Testnachricht gesendet');
    ctx.send({ ...result, kind: 'bot' });
}
