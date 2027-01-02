import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
// @ts-ignore - no bundled types, already used by the deployer
import StreamZip from 'node-stream-zip';
import { txEnv } from '@core/globalData';
import { compareVersions } from '@lib/cloudcoreVersion';
import { AuthedCtx } from '@modules/WebServer/ctxTypes';

// CloudCore Panel Update-System (txAdmin-Fork, MIT, keine Lizenzprüfung).
// Quelle ist ausschließlich das offizielle GitHub-Repo GamingBigD/Cloudpanel-.
// Nur Master / Administrator (all_permissions) darf ein Update starten.
// Config/Admins/txdata bleiben unangetastet, server.cfg wird nie geändert,
// der monitor-Ordner bleibt an seinem Ort. Vor dem Ersetzen wird ein Backup
// angelegt, bei Fehlern wird daraus zurückgerollt. Kein automatischer Kill:
// nach dem Update muss FXServer/Panel neu gestartet werden (Hinweis in UI).

const REPO = 'GamingBigD/Cloudpanel-';
const API_URL = `https://api.github.com/repos/${REPO}/releases?per_page=10`; // intern höchste Version finden, ans Panel geht nur das neueste Changelog
const UA = 'CloudCore-Panel-UpdateChecker';

let applying = false;
let restartTimer: ReturnType<typeof setTimeout> | null = null;
let restartWarnTimer: ReturnType<typeof setTimeout> | null = null;
let restartAt = 0;
let restartVersion = '';
const RESTART_COUNTDOWN_SEC = 30;

const playerCount = () => {
    try { return txCore.fxPlayerlist.onlineCount || 0; } catch { return 0; }
};

function announce(message: string, author: string) {
    try { txCore.fxRunner.sendEvent('announcement', { message, author }); } catch { /* Server evtl. aus */ }
    try {
        txCore.fxRunner.sendEvent('scheduledRestart', {
            secondsRemaining: Math.max(0, Math.round((restartAt - Date.now()) / 1000)),
            translatedMessage: message,
        });
    } catch { /* ignore */ }
}

// Auto-Neustart nach Update: nur auf ausdrückliche Auswahl des Admins.
// Countdown ist abbrechbar, Spieler werden gewarnt. Danach wird der
// FXServer sauber gestoppt und der Panel-Prozess beendet, damit der
// Host (systemd/Docker/Hosting-Autostart) ihn mit der neuen Version
// wieder startet. Ohne Host-Autostart bleibt der Server aus – darauf
// warnt die UI, dann ist „ohne Neustart“ die richtige Wahl.
// Spezieller Exit-Code 75 nur für diesen gewollten Neustart.
// systemd: RestartForceExitStatus=75 (normales Beenden mit 0 startet nicht neu).
// Docker/Hosting: Restart-Policy muss Exit 75 als Neustart behandeln
// (z. B. restart: on-failure / unless-stopped), sonst bleibt Server aus.
function scheduleAutoRestart(version: string, author: string) {
    cancelAutoRestart(false);
    restartVersion = version;
    restartAt = Date.now() + RESTART_COUNTDOWN_SEC * 1000;
    announce(`CloudCore Panel Update auf ${version} installiert. Server startet in ${RESTART_COUNTDOWN_SEC} Sekunden neu.`, author);
    restartWarnTimer = setTimeout(() => {
        announce(`Server startet in 10 Sekunden neu (CloudCore Panel Update ${version}).`, author);
    }, (RESTART_COUNTDOWN_SEC - 10) * 1000);
    restartTimer = setTimeout(async () => {
        restartTimer = null; restartAt = 0;
        try {
            await txCore.fxRunner.killServer(`CloudCore Panel Update ${version}`, author, true);
        } catch { /* trotzdem beenden, Host startet neu */ }
        setTimeout(() => process.exit(75), 1500);
    }, RESTART_COUNTDOWN_SEC * 1000);
    return RESTART_COUNTDOWN_SEC;
}

function cancelAutoRestart(announceCancel = true, author = 'CloudCore Panel') {
    const was = !!restartTimer;
    if (restartTimer) clearTimeout(restartTimer);
    if (restartWarnTimer) clearTimeout(restartWarnTimer);
    restartTimer = null; restartWarnTimer = null; restartAt = 0;
    if (was && announceCancel) announce('Automatischer Neustart nach Panel-Update wurde abgebrochen.', author);
    return was;
}

// Version auf der Platte (monitor/fxmanifest.lua). Nach einem Update ohne
// Neustart ist sie neuer als die laufende Version -> Neustart nötig,
// und dieselbe Version darf nicht doppelt installiert werden.
function diskVersion(): string | null {
    try {
        const manifest = fs.readFileSync(path.join(txEnv.txaPath, 'fxmanifest.lua'), 'utf8');
        return manifest.match(/^version '([^']+)'/m)?.[1] || null;
    } catch { return null; }
}

const restartPending = () => restartTimer ? {
    version: restartVersion,
    secondsLeft: Math.max(0, Math.round((restartAt - Date.now()) / 1000)),
} : null;

let cache: { at: number; data: any } | null = null;

const canUpdate = (ctx: AuthedCtx) =>
    !!ctx.admin.isMaster || ctx.admin.permissions.includes('all_permissions');

async function fetchJson(url: string) {
    const resp = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) throw new Error(`GitHub antwortet mit HTTP ${resp.status}`);
    return resp.json();
}

async function latestRelease(force = false) {
    if (!force && cache && Date.now() - cache.at < 10 * 60 * 1000) return cache.data;
    const releases = await fetchJson(API_URL);
    const list = (Array.isArray(releases) ? releases : []).filter((r: any) => !r.draft);
    if (!list.length) throw new Error('Kein GitHub-Release gefunden');
    // Höchste Version gewinnt (Beta-Releases zählen mit).
    list.sort((a: any, b: any) => compareVersions(b.tag_name, a.tag_name));
    const rel = list[0];
    const assets = Array.isArray(rel.assets) ? rel.assets : [];
    const zip = assets.find((a: any) => /-monitor\.zip$/i.test(a.name || ''));
    const sha = assets.find((a: any) => /^SHA256SUMS\.txt$/i.test(a.name || ''));
    // Nur neuestes Changelog ans Panel schicken, kein Verlauf alter Versionen.
    const changelog = [{
        version: String(rel.tag_name || '').replace(/^v/, ''),
        tag: rel.tag_name,
        name: rel.name || rel.tag_name,
        prerelease: !!rel.prerelease,
        publishedAt: rel.published_at || null,
        releaseUrl: rel.html_url,
        notes: String(rel.body || '').slice(0, 30000),
    }];
    const data = {
        version: String(rel.tag_name || '').replace(/^v/, ''),
        tag: rel.tag_name,
        name: rel.name || rel.tag_name,
        prerelease: !!rel.prerelease,
        publishedAt: rel.published_at || null,
        releaseUrl: rel.html_url,
        notes: String(rel.body || '').slice(0, 30000),
        changelog,
        zipName: zip?.name || null,
        zipUrl: zip?.browser_download_url || null,
        zipSize: zip?.size || null,
        shaUrl: sha?.browser_download_url || null,
    };
    cache = { at: Date.now(), data };
    return data;
}

function assertOfficialDownload(url: string) {
    const u = new URL(url);
    const ok = u.protocol === 'https:' && u.hostname === 'github.com'
        && u.pathname.startsWith(`/${REPO}/releases/download/`);
    if (!ok) throw new Error('Download-URL ist nicht vom offiziellen Repo');
}

async function download(url: string, dest: string) {
    assertOfficialDownload(url);
    const resp = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(120000) });
    if (!resp.ok || !resp.body) throw new Error(`Download fehlgeschlagen: HTTP ${resp.status}`);
    const buf = Buffer.from(await resp.arrayBuffer());
    if (buf.length < 100000) throw new Error('Download zu klein, abgebrochen');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, buf);
    return buf;
}

const sha256 = (buf: Buffer) => crypto.createHash('sha256').update(buf).digest('hex');

async function verifySha(zipBuf: Buffer, zipName: string, shaUrl: string | null) {
    if (!shaUrl) return { checked: false, ok: true };
    assertOfficialDownload(shaUrl);
    const resp = await fetch(shaUrl, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    if (!resp.ok) throw new Error(`SHA256SUMS nicht ladbar: HTTP ${resp.status}`);
    const text = await resp.text();
    const line = text.split(/\r?\n/).find((l) => l.includes(zipName));
    const expected = line?.trim().split(/\s+/)[0]?.toLowerCase();
    if (!expected || !/^[0-9a-f]{64}$/.test(expected)) throw new Error('SHA256 für ZIP nicht gefunden');
    const actual = sha256(zipBuf);
    if (actual !== expected) throw new Error('SHA256 stimmt nicht, Update abgebrochen');
    return { checked: true, ok: true, sha256: actual };
}

async function extractZip(zipPath: string, destDir: string) {
    fs.mkdirSync(destDir, { recursive: true });
    const zip = new StreamZip.async({ file: zipPath });
    try {
        const entries = await zip.entries();
        for (const name of Object.keys(entries)) {
            const norm = name.replace(/\\/g, '/');
            if (norm.startsWith('/') || norm.split('/').includes('..')) {
                throw new Error(`Unsicherer ZIP-Pfad: ${name}`);
            }
        }
        await zip.extract(null, destDir);
    } finally { await zip.close().catch(() => {}); }
}

function validateStaged(monitorDir: string, version: string) {
    const must = ['fxmanifest.lua', 'entrypoint.js', 'core/index.js', 'panel/index.html'];
    for (const rel of must) {
        if (!fs.existsSync(path.join(monitorDir, rel))) throw new Error(`Update-Paket unvollständig: ${rel} fehlt`);
    }
    const manifest = fs.readFileSync(path.join(monitorDir, 'fxmanifest.lua'), 'utf8');
    const m = manifest.match(/^version '([^']+)'/m);
    if (!m || compareVersions(m[1], version) !== 0) {
        throw new Error(`Paket-Version (${m?.[1] || '?'}) passt nicht zum Release (${version})`);
    }
}

function copyTree(src: string, dest: string) {
    fs.mkdirSync(dest, { recursive: true });
    for (const name of fs.readdirSync(src)) {
        if (name === '.runtime') continue;
        fs.cpSync(path.join(src, name), path.join(dest, name), { recursive: true, force: true });
    }
}

function replaceMonitor(stagedMonitor: string, backupDir: string, version: string) {
    const target = txEnv.txaPath;
    // Backup des aktuellen monitor (ohne .runtime) in txdata ablegen.
    fs.mkdirSync(backupDir, { recursive: true });
    copyTree(target, backupDir);
    try {
        for (const name of fs.readdirSync(target)) {
            if (name === '.runtime') continue; // Laufzeitdaten/Branding bleiben
            fs.rmSync(path.join(target, name), { recursive: true, force: true });
        }
        copyTree(stagedMonitor, target);
        validateStaged(target, version);
    } catch (err) {
        // Rollback aus Backup
        for (const name of fs.readdirSync(target)) {
            if (name === '.runtime') continue;
            fs.rmSync(path.join(target, name), { recursive: true, force: true });
        }
        copyTree(backupDir, target);
        throw err;
    }
}

export async function cloudcore_update_check(ctx: AuthedCtx) {
    try {
        const latest = await latestRelease(ctx.query.force === '1');
        const current = txEnv.txaVersion;
        const disk = diskVersion();
        const restartNeeded = !!disk && compareVersions(disk, current) > 0;
        ctx.send({
            ok: true,
            currentVersion: current,
            diskVersion: disk,
            restartNeeded,
            latestVersion: latest.version,
            updateAvailable: compareVersions(latest.version, disk || current) > 0,
            canUpdate: canUpdate(ctx),
            applying,
            playerCount: playerCount(),
            restartPending: restartPending(),
            restartCountdownSec: RESTART_COUNTDOWN_SEC,
            release: latest,
            repo: REPO,
            note: 'Frei nutzbar (txAdmin-Fork, MIT). Keine Lizenzprüfung, kein Lizenzkey.',
        });
    } catch (err: any) {
        ctx.send({ ok: false, error: String(err?.message || err), currentVersion: txEnv.txaVersion, canUpdate: canUpdate(ctx) });
    }
}

export async function cloudcore_update_apply(ctx: AuthedCtx) {
    if (!canUpdate(ctx)) return ctx.send({ ok: false, error: 'Nur Master/Administrator darf Updates starten' });
    if (ctx.request.body?.confirm !== true) return ctx.send({ ok: false, error: 'Bestätigung fehlt' });
    if (applying) return ctx.send({ ok: false, error: 'Update läuft bereits' });
    applying = true;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const workDir = txEnv.profileSubPath('data', 'cloudcore-updates', stamp);
    const backupDir = txEnv.profileSubPath('data', 'cloudcore-updates', `backup-monitor-${stamp}`);
    try {
        const latest = await latestRelease(true);
        const current = txEnv.txaVersion;
        const disk = diskVersion();
        if (disk && compareVersions(latest.version, disk) <= 0) {
            return ctx.send({ ok: false, restartNeeded: compareVersions(disk, current) > 0, diskVersion: disk, error: compareVersions(disk, current) > 0 ? `${disk} ist schon installiert – bitte FXServer/Panel neu starten, damit sie aktiv wird. Doppeltes Installieren gesperrt.` : `Kein neueres Update vorhanden (installiert ${disk}, neuestes ${latest.version})` });
        }
        if (compareVersions(latest.version, current) <= 0) {
            return ctx.send({ ok: false, error: `Kein neueres Update vorhanden (aktuell ${current}, neuestes ${latest.version})` });
        }
        if (!latest.zipUrl || !latest.zipName) throw new Error('Release hat kein monitor-ZIP');
        const zipPath = path.join(workDir, latest.zipName);
        const zipBuf = await download(latest.zipUrl, zipPath);
        const sha = await verifySha(zipBuf, latest.zipName, latest.shaUrl);
        const extractDir = path.join(workDir, 'extracted');
        await extractZip(zipPath, extractDir);
        const stagedMonitor = path.join(extractDir, 'monitor');
        if (!fs.existsSync(stagedMonitor)) throw new Error('ZIP enthält keinen monitor-Ordner');
        validateStaged(stagedMonitor, latest.version);
        replaceMonitor(stagedMonitor, backupDir, latest.version);
        const restartMode = ctx.request.body?.restartMode === 'auto' ? 'auto' : 'manual';
        const restartInSeconds = restartMode === 'auto' ? scheduleAutoRestart(latest.version, ctx.admin.name) : null;
        ctx.admin.logAction(`CloudCore Panel Update auf ${latest.version} installiert (Backup: ${path.basename(backupDir)}, Neustart: ${restartMode})`);
        ctx.send({
            ok: true,
            fromVersion: current,
            toVersion: latest.version,
            shaChecked: sha.checked,
            backup: backupDir,
            restartRequired: restartMode !== 'auto',
            restartMode,
            restartInSeconds,
            playerCount: playerCount(),
            // Changelog der neuen Version mit zurückgeben, Panel zeigt ihn beim Update an.
            changelog: latest.changelog?.[0] || { version: latest.version, tag: latest.tag, notes: latest.notes, publishedAt: latest.publishedAt, releaseUrl: latest.releaseUrl },
            message: restartMode === 'auto'
                ? `Update installiert. Automatischer Neustart in ${restartInSeconds} Sekunden – im Panel abbrechbar. Spieler wurden gewarnt.`
                : 'Update installiert, ohne Neustart. Bitte FXServer/Panel später selber neu starten, damit die neue Version aktiv wird. Config/Admins/txdata blieben unverändert.',
        });
    } catch (err: any) {
        ctx.send({ ok: false, error: String(err?.message || err), backup: fs.existsSync(backupDir) ? backupDir : null });
    } finally {
        applying = false;
    }
}

export async function cloudcore_update_restart_cancel(ctx: AuthedCtx) {
    if (!canUpdate(ctx)) return ctx.send({ ok: false, error: 'Nur Master/Administrator darf den Neustart abbrechen' });
    const cancelled = cancelAutoRestart(true, ctx.admin.name);
    if (cancelled) ctx.admin.logAction('Automatischer Neustart nach Panel-Update abgebrochen');
    ctx.send({ ok: true, cancelled, message: cancelled ? 'Automatischer Neustart abgebrochen. Bitte später selber neu starten.' : 'Kein automatischer Neustart geplant.' });
}
