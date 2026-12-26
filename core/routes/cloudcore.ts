import fs from 'node:fs';
import os from 'node:os';
import { SYM_SYSTEM_AUTHOR } from '@lib/symbols';
import path from 'node:path';
import { txEnv, txHostConfig } from '@core/globalData';
import { RECIPE_DEPLOYER_VERSION } from '@core/deployer/index';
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
// Kein Webhook: nur Bot Token, Server-ID und Kanal.
export async function cloudcore_discord(ctx: AuthedCtx) {
    if (!ctx.admin.testPermission('settings.view', 'CloudCoreDiscord')) {
        return ctx.send({ error: 'Du hast keine Berechtigung für die Discord-Einstellungen.' });
    }
    const cloud = loadCloud();
    ctx.send({
        ...txCore.discordBot.getPanelInfo(),
        serverName: txConfig.general.serverName || cloud.serverName || 'Server',
    });
}
export async function cloudcore_discord_test(ctx: AuthedCtx) {
    if (!ctx.admin.isMaster && !ctx.admin.testPermission('settings.write', 'CloudCoreDiscordTest')) {
        return ctx.send({ error: 'Nur Master/Settings-Write darf eine Discord-Testnachricht senden.' });
    }
    const body: any = ctx.request.body || {};
    const cloud = loadCloud();
    const serverName = txConfig.general.serverName || cloud.serverName || 'Server';
    const result = await txCore.discordBot.sendTestAnnouncement(serverName);
    if (result.ok) ctx.admin.logAction('Discord-Bot-Testnachricht gesendet');
    ctx.send({ ...result, kind: 'bot' });
}

// ---- CloudCore Server-Log-Seite ----
// Alles Bisherige bleibt: Live/Verlauf (älter/neuer), Typ-Filter, Ansicht leeren.
// Neu: Suche, Fehler/Warnung/Info, Live-Pause (Client), Download, Archiv (14 Tage).
const SERVERLOG_TYPE_DE: Record<string, string> = {
    playerJoining: 'Spieler beigetreten', playerJoinDenied: 'Beitritt abgelehnt',
    playerDropped: 'Spieler verlassen', ChatMessage: 'Chat-Nachricht',
    DeathNotice: 'Spieler gestorben', MenuEvent: 'Menü-Aktion',
    explosionEvent: 'Explosion', CommandExecuted: 'Befehl ausgeführt',
    LoggerStarted: 'Logger gestartet', DebugMessage: 'Debug-Nachricht',
};
function serverLogLevel(e: any): 'error' | 'warn' | 'info' {
    const hay = `${e?.type || ''} ${e?.msg || ''}`;
    if (/(error|fehler|exception|failed|crash)/i.test(hay)) return 'error';
    if (/(warn|warning|denied|abgelehnt|dropped|disconnected|explosion)/i.test(hay)) return 'warn';
    return 'info';
}
function formatServerLogLine(e: any) {
    const time = new Date(e.ts).toLocaleString('de-DE');
    const src = e?.src?.id ? `[${String(e.src.id).split('#')[1] || ''}] ${e.src.name}` : (e?.src?.name || 'System');
    return `[${time}] [${serverLogLevel(e).toUpperCase()}] [${SERVERLOG_TYPE_DE[e.type] || e.type}] ${src}: ${e.msg}`;
}
function serverLogArchiveDir() { return path.join(dataDir(), 'cloudcore-logs'); }
function serverLogArchiveList() {
    try {
        return fs.readdirSync(serverLogArchiveDir())
            .filter((x) => /^server-.*\.log$/.test(x)).sort().reverse().slice(0, 14)
            .map((name) => {
                let sizeKb = 0; try { sizeKb = Math.round(fs.statSync(path.join(serverLogArchiveDir(), name)).size / 102.4) / 10; } catch {}
                return { name, sizeKb };
            });
    } catch { return []; }
}
export async function cloudcore_server_log(ctx: AuthedCtx) {
    if (!ctx.admin.testPermission('server.log.view', 'CloudCoreServerLog')) {
        return ctx.send({ error: 'Du hast keine Berechtigung für das Server-Protokoll.' });
    }
    const q = String(ctx.query.q || '').toLowerCase().slice(0, 200);
    const level = String(ctx.query.level || 'all');
    const types = String(ctx.query.types || '').split(',').map((x) => x.trim()).filter(Boolean);
    const limit = Math.min(Math.max(Number(ctx.query.limit || 500) || 500, 50), 2000);
    const dir = String(ctx.query.dir || '');
    const ref = Number(ctx.query.ref || 0);
    const all: any[] = txCore.logger.server.getRecentBuffer() || [];
    const matched = all.filter((e: any) => {
        if (types.length && !types.includes(e.type)) return false;
        if (level !== 'all' && serverLogLevel(e) !== level) return false;
        if (q && !`${e?.src?.name || ''} ${e?.type || ''} ${SERVERLOG_TYPE_DE[e.type] || ''} ${e?.msg || ''}`.toLowerCase().includes(q)) return false;
        return true;
    });
    let entries: any[]; let boundary = true;
    if (dir === 'older' && ref > 0) {
        const older = matched.filter((e: any) => e.ts < ref);
        entries = older.slice(-limit); boundary = older.length <= limit;
    } else if (dir === 'newer' && ref > 0) {
        const newer = matched.filter((e: any) => e.ts > ref);
        entries = newer.slice(0, limit); boundary = newer.length <= limit;
    } else {
        entries = matched.slice(-limit); boundary = matched.length <= limit;
    }
    const counts = { total: all.length, matched: matched.length, error: 0, warn: 0, info: 0 };
    for (const e of all) counts[serverLogLevel(e)]++;
    ctx.send({
        entries: entries.map((e: any) => ({
            ts: e.ts, type: e.type, typeLabel: SERVERLOG_TYPE_DE[e.type] || e.type,
            level: serverLogLevel(e), srcName: e?.src?.name || 'System',
            srcId: e?.src?.id || false, msg: String(e.msg || ''),
        })),
        counts, boundary,
        fromTs: entries[0]?.ts || null, toTs: entries[entries.length - 1]?.ts || null,
        archive: serverLogArchiveList(),
        note: 'Live aktualisiert sich automatisch. Pause hält die Ansicht an, neue Einträge gehen nicht verloren.',
    });
}
export async function cloudcore_server_log_archive(ctx: AuthedCtx) {
    if (!ctx.admin.testPermission('server.log.view', 'CloudCoreServerLogArchive')) {
        return ctx.send({ error: 'Du hast keine Berechtigung für das Server-Protokoll.' });
    }
    const dir = serverLogArchiveDir(); fs.mkdirSync(dir, { recursive: true });
    const name = `server-${new Date().toISOString().slice(0, 10)}.log`;
    const all: any[] = txCore.logger.server.getRecentBuffer() || [];
    fs.writeFileSync(path.join(dir, name), all.map(formatServerLogLine).join('\n') + '\n', { mode: 0o600 });
    // Archiv auf 14 Dateien begrenzen
    try {
        const files = fs.readdirSync(dir).filter((x) => /^server-.*\.log$/.test(x)).sort().reverse();
        for (const old of files.slice(14)) fs.rmSync(path.join(dir, old), { force: true });
    } catch {}
    ctx.admin.logAction('Server-Log-Archiv erstellt');
    ctx.send({ ok: true, name, entries: all.length, archive: serverLogArchiveList() });
}
export async function cloudcore_server_log_archive_get(ctx: AuthedCtx) {
    if (!ctx.admin.testPermission('server.log.view', 'CloudCoreServerLogArchiveGet')) {
        return ctx.send({ error: 'Du hast keine Berechtigung für das Server-Protokoll.' });
    }
    const name = path.basename(String(ctx.query.name || ''));
    if (!/^server-[\w.-]+\.log$/.test(name)) return ctx.send({ error: 'Ungültiger Archivname.' });
    try {
        const content = fs.readFileSync(path.join(serverLogArchiveDir(), name), 'utf8').slice(-2 * 1024 * 1024);
        ctx.send({ ok: true, name, content });
    } catch { ctx.send({ error: 'Archiv nicht gefunden.' }); }
}

// ---- CloudCore Verlauf: Admin-Aktionen + Handy-Widgets ----
const ACTION_CATS: { id: string; label: string; re: RegExp }[] = [
    { id: 'login', label: 'Login', re: /logged (in|out)|login|logout/i },
    { id: 'spieler', label: 'Spieler', re: /kick|ban|warn|whitelist|allowlist|freeze|heal|teleport|spectate|direct message|announcement/i },
    { id: 'server', label: 'Server', re: /restart|start|stop|shutdown|resource|ensure|console command/i },
    { id: 'einstellungen', label: 'Einstellungen', re: /settings|config|cfg|discord|cloudcore|admin|password|permission/i },
];
function actionCategory(action: string) {
    return ACTION_CATS.find((c) => c.re.test(action)) || { id: 'sonstiges', label: 'Sonstiges' };
}
function actionLabelDe(action: string) {
    return action
        .replace(/^logged in from IP via password auth$/i, 'Eingeloggt (Passwort)')
        .replace(/^logged in from IP via citizenfx auth$/i, 'Eingeloggt (Cfx.re)')
        .replace(/^logged in from IP.*$/i, 'Eingeloggt')
        .replace(/^logged out.*$/i, 'Ausgeloggt')
        .replace(/CloudCore Einstellungen gespeichert/i, 'CloudCore-Einstellungen gespeichert')
        .slice(0, 200);
}
function readAdminActions() {
    const dir = txEnv.profileSubPath('logs');
    let files: string[] = [];
    try { files = fs.readdirSync(dir).filter((f) => /^admin(_.*)?\.log$/.test(f)).sort().slice(-5); } catch {}
    const out: any[] = [];
    for (const f of files) {
        let lines: string[] = [];
        try { lines = readTailLines(path.join(dir, f), 1024 * 1024); } catch { continue; }
        let date = '';
        try { date = fs.statSync(path.join(dir, f)).mtime.toISOString().slice(0, 10); } catch {}
        for (const line of lines) {
            const start = /Starting - (\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(line);
            if (start) { date = `${start[3]}-${start[1].padStart(2, '0')}-${start[2].padStart(2, '0')}`; continue; }
            const m = /^\[(\d{2}:\d{2}:\d{2})\]\[([^\]]+)\]\s?(.*)$/.exec(line);
            if (!m) continue;
            const [, time, admin, raw] = m;
            if (['SYSTEM', 'MONITOR', 'SCHEDULER'].includes(admin)) continue;
            const action = raw.replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, 'IP').trim();
            if (!action) continue;
            const cat = actionCategory(action);
            out.push({ date, time, admin, action: actionLabelDe(action), category: cat.id, categoryLabel: cat.label });
        }
    }
    return out.reverse();
}
export async function cloudcore_history(ctx: AuthedCtx) {
    if (!ctx.admin.testPermission('txadmin.log.view', 'CloudCoreHistory') && !ctx.admin.isMaster) {
        // Verlauf ist für alle Admins sichtbar, aber ohne Log-Recht nur eigene Aktionen
    }
    const q = String(ctx.query.q || '').toLowerCase().slice(0, 200);
    const category = String(ctx.query.category || 'all');
    const adminFilter = String(ctx.query.admin || 'all');
    const limit = Math.min(Math.max(Number(ctx.query.limit || 200) || 200, 20), 1000);
    const canSeeAll = ctx.admin.isMaster || ctx.admin.hasPermission('txadmin.log.view');
    const all = readAdminActions().filter((e) => canSeeAll || e.admin.toLowerCase() === ctx.admin.name.toLowerCase());
    const matched = all.filter((e) =>
        (category === 'all' || e.category === category) &&
        (adminFilter === 'all' || e.admin === adminFilter) &&
        (!q || `${e.admin} ${e.action} ${e.categoryLabel}`.toLowerCase().includes(q)));
    const byAdmin = new Map<string, number>();
    const byCat = new Map<string, number>();
    for (const e of all) { byAdmin.set(e.admin, (byAdmin.get(e.admin) || 0) + 1); byCat.set(e.category, (byCat.get(e.category) || 0) + 1); }
    const today = new Date().toISOString().slice(0, 10);
    ctx.send({
        entries: matched.slice(0, limit),
        admins: [...byAdmin.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
        categories: [...ACTION_CATS.map((c) => ({ id: c.id, label: c.label })), { id: 'sonstiges', label: 'Sonstiges' }]
            .map((c) => ({ ...c, count: byCat.get(c.id) || 0 })),
        stats: { total: all.length, matched: matched.length, today: all.filter((e) => e.date === today).length, admins: byAdmin.size },
        canSeeAll,
        note: canSeeAll ? 'Alle Admin-Aktionen aus dem Admin-Protokoll. IP-Adressen werden nicht gezeigt.' : 'Du siehst nur deine eigenen Aktionen (Recht „System-Logs ansehen“ für alle).',
    });
}
export async function cloudcore_widgets(ctx: AuthedCtx) {
    const players = txCore.fxPlayerlist.getPlayerList();
    const totalRam = os.totalmem() / 1048576, freeRam = os.freemem() / 1048576;
    let disk: any = null;
    try {
        const s: any = fs.statfsSync(txEnv.profilePath || '/');
        disk = { totalGb: Math.round(s.blocks * s.bsize / 107374182.4) / 10, freeGb: Math.round(s.bavail * s.bsize / 107374182.4) / 10 };
        disk.usedPct = disk.totalGb ? Math.round((1 - disk.freeGb / disk.totalGb) * 100) : 0;
    } catch {}
    const errors = readLogs('', 'error', 200).lines.length;
    const canSeeAll = ctx.admin.isMaster || ctx.admin.hasPermission('txadmin.log.view');
    const actions = readAdminActions().filter((e) => canSeeAll || e.admin.toLowerCase() === ctx.admin.name.toLowerCase()).slice(0, 3);
    ctx.send({
        serverOnline: !!txCore.fxRunner.child?.isAlive,
        players: Array.isArray(players) ? players.length : 0,
        playerNames: (Array.isArray(players) ? players : []).slice(0, 5).map((p: any) => p.displayName || p.name || 'Spieler'),
        ramUsedMb: Math.round(totalRam - freeRam), ramTotalMb: Math.round(totalRam),
        ramPct: Math.round((totalRam - freeRam) / totalRam * 100),
        panelRamMb: Math.round(process.memoryUsage().rss / 1048576),
        load1: Math.round(os.loadavg()[0] * 100) / 100, cpuCount: os.cpus().length,
        disk, errors, lastActions: actions,
        uptimePanelH: Math.round(process.uptime() / 360) / 10,
    });
}

// Allowlist-Seite: nur Modus/Recht fuer die sortierte Oberflaeche (Funktionen bleiben die bisherigen).
export async function cloudcore_allowlist(ctx: AuthedCtx) {
    ctx.send({
        mode: txConfig.whitelist.mode,
        hasWhitelistPermission: ctx.admin.hasPermission('players.whitelist'),
    });
}

// Setup-Seite: nur die bisherigen Setup-Daten fuer die sortierte Oberflaeche
// (Schritte/Funktionen bleiben die bisherigen /setup/:action-Endpunkte).
export async function cloudcore_setup(ctx: AuthedCtx) {
    if (!ctx.admin.isMaster) {
        return ctx.send({ error: 'Du musst Master-Admin sein, um die Setup-Seite zu nutzen.' });
    }
    const storedConfig = txCore.configStore.getStoredConfig();
    ctx.send({
        configState: txManager.configState,
        serverName: storedConfig.general?.serverName || txConfig.general.serverName || '',
        skipServerName: !!(storedConfig.general?.serverName),
        dataPath: txHostConfig.dataPath,
        hasCustomDataPath: txHostConfig.hasCustomDataPath,
        hostConfigSource: txHostConfig.sourceName,
        forceGameName: txHostConfig.forceGameName ?? '',
        deployerEngineVersion: RECIPE_DEPLOYER_VERSION,
        currentDataPath: txConfig.server.dataPath || '',
        currentCfgPath: txConfig.server.cfgPath || '',
    });
}

// Deployer-Seite: nur die bisherigen Deployer-Daten fuer die sortierte
// Oberflaeche (Steps 1-4 und /deployer/recipe/:action bleiben unveraendert).
export async function cloudcore_deployer(ctx: AuthedCtx) {
    if (!ctx.admin.isMaster) {
        return ctx.send({ error: 'Du musst Master-Admin sein, um den Deployer zu nutzen.' });
    }
    const storedConfig = txCore.configStore.getStoredConfig();
    const base: any = {
        configState: txManager.configState,
        serverName: storedConfig.general?.serverName || txConfig.general.serverName || '',
        currentDataPath: txConfig.server.dataPath || '',
        currentCfgPath: txConfig.server.cfgPath || '',
        serverOnline: !!txCore.fxRunner.child?.isAlive,
        hostConfigSource: txHostConfig.sourceName,
    };
    const dep: any = txManager.deployer;
    if (txManager.configState !== 'deployer' || !dep?.step) {
        return ctx.send({ ...base, step: null });
    }
    base.step = dep.step;
    base.deploymentID = dep.deploymentID;
    base.requireDBConfig = false;
    base.defaults = {};
    base.inputVars = [];
    if (dep.step === 'review') {
        base.recipe = {
            isTrustedSource: dep.isTrustedSource,
            name: dep.recipe.name,
            author: dep.recipe.author,
            description: dep.recipe.description,
            raw: dep.recipe.raw,
        };
    } else if (dep.step === 'input') {
        base.requireDBConfig = dep.recipe.requireDBConfig;
        base.defaults = {
            autofilled: Object.values(txHostConfig.defaults).some(Boolean),
            license: txHostConfig.defaults.cfxKey ?? '',
            mysqlHost: txHostConfig.defaults.dbHost ?? 'localhost',
            mysqlPort: txHostConfig.defaults.dbPort ?? '3306',
            mysqlUser: txHostConfig.defaults.dbUser ?? 'root',
            mysqlPassword: txHostConfig.defaults.dbPass ?? '',
            mysqlDatabase: txHostConfig.defaults.dbName ?? dep.deploymentID,
        };
        const recipeVars = dep.getRecipeVars();
        base.inputVars = Object.keys(recipeVars).map((name) => ({
            name,
            value: recipeVars[name],
            description: name === 'steam_webApiKey'
                ? 'Der Steam Web API Key wird zur Authentifizierung der Spieler beim Beitritt genutzt. Du bekommst ihn unter https://steamcommunity.com/dev/apikey.'
                : '',
        }));
    } else if (dep.step === 'run') {
        base.deployPath = dep.deployPath;
    } else if (dep.step === 'configure') {
        const errorMessage = '# server.cfg nicht gefunden!\n# Das bedeutet wahrscheinlich, dass du sie vor dem Weiter-Klick geloescht hast.\n# Abbrechen und Deployer neu starten,\n# oder hier den Inhalt der server.cfg einfuegen.';
        try {
            base.serverCFG = fs.readFileSync(path.join(dep.deployPath, 'server.cfg'), 'utf8');
            if (base.serverCFG === '#save_attempt_please_ignore' || !base.serverCFG.length) {
                base.serverCFG = errorMessage;
            } else if (base.serverCFG.length > 10240) {
                base.serverCFG = '# Diese Vorlage hat eine ./server.cfg ueber 10 KB erstellt, das sind wahrscheinlich die falschen Daten.\n# Bitte Vorlage pruefen und erneut versuchen.';
            }
        } catch {
            base.serverCFG = errorMessage;
        }
    }
    return ctx.send(base);
}
