import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { txEnv } from '@core/globalData';
import { AuthedCtx } from '@modules/WebServer/ctxTypes';

// CloudCore Live: 1 Team-Dienstplan (wer ist online), 8 Server-Gesundheit
// (Score aus echten Werten), 7 Wetter/Zeit im Spiel steuern (Realtime).
// Keine Fake-Werte: alles aus Playerlist, Admins, Host-Metriken, Logs.
const dataDir = () => txEnv.profileSubPath('data');
const cloudFile = () => path.join(dataDir(), 'cloudcore.json');
const runtimeDir = () => path.join(txEnv.txaPath, '.runtime');
const worldFile = () => path.join(runtimeDir(), 'cloudcore-world.json');
const worldAckFile = () => path.join(runtimeDir(), 'cloudcore-world-ack.json');

const readJson = (file: string, fallback: any) => {
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
};
const writeJsonAtomic = (file: string, data: any) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, file);
};
const loadCloud = () => readJson(cloudFile(), {});
const saveCloud = (cloud: any) => {
    const { licenseKey, licenseCache, instanceId, ...stored } = cloud;
    writeJsonAtomic(cloudFile(), stored);
};

export const WEATHERS = [
    'EXTRASUNNY', 'CLEAR', 'CLOUDS', 'OVERCAST', 'RAIN', 'THUNDER',
    'CLEARING', 'SMOG', 'FOGGY', 'SNOWLIGHT', 'SNOW', 'BLIZZARD', 'XMAS', 'HALLOWEEN',
];

function errorCount() {
    const dirs = [txEnv.profileSubPath('logs'), dataDir()];
    let count = 0;
    for (const dir of dirs) {
        let names: string[] = [];
        try { names = fs.readdirSync(dir).filter((n) => n.endsWith('.log')); } catch { continue; }
        for (const name of names) {
            try {
                const file = path.join(dir, name);
                const fd = fs.openSync(file, 'r');
                try {
                    const size = fs.fstatSync(fd).size;
                    const start = Math.max(0, size - 512 * 1024);
                    const buf = Buffer.alloc(size - start);
                    fs.readSync(fd, buf, 0, buf.length, start);
                    count += buf.toString('utf8').split(/\r?\n/)
                        .filter((l) => /(error|fehler|exception|failed)/i.test(l)).length;
                } finally { fs.closeSync(fd); }
            } catch {}
        }
    }
    return count;
}

function health() {
    const online = !!txCore.fxRunner.child?.isAlive;
    const players = txCore.fxPlayerlist.getPlayerList();
    const totalRam = os.totalmem() / 1048576, freeRam = os.freemem() / 1048576;
    const ramPct = Math.round((totalRam - freeRam) / totalRam * 100);
    const cpuCount = os.cpus().length;
    const load1 = Math.round(os.loadavg()[0] * 100) / 100;
    const cpuPct = Math.min(100, Math.round(load1 / Math.max(cpuCount, 1) * 100));
    let diskPct: number | null = null, diskFreeGb: number | null = null, diskTotalGb: number | null = null;
    try {
        const s: any = fs.statfsSync(txEnv.profilePath || '/');
        diskTotalGb = Math.round(s.blocks * s.bsize / 107374182.4) / 10;
        diskFreeGb = Math.round(s.bavail * s.bsize / 107374182.4) / 10;
        diskPct = diskTotalGb ? Math.round((1 - diskFreeGb / diskTotalGb) * 100) : null;
    } catch {}
    const errors = errorCount();
    // Score transparent: Abzüge je echtem Wert, Aufschlüsselung wird gezeigt.
    const parts: { label: string; value: string; deduction: number }[] = [];
    const add = (label: string, value: string, deduction: number) =>
        parts.push({ label, value, deduction: Math.round(deduction) });
    add('Server', online ? 'Online' : 'Offline', online ? 0 : 60);
    add('RAM', `${ramPct} % von ${Math.round(totalRam / 102.4) / 10} GB`,
        ramPct > 90 ? 25 : ramPct > 80 ? 15 : ramPct > 70 ? 8 : ramPct > 60 ? 3 : 0);
    add('CPU-Last', `${load1} auf ${cpuCount} Kernen (${cpuPct} %)`,
        cpuPct > 90 ? 20 : cpuPct > 75 ? 12 : cpuPct > 60 ? 6 : cpuPct > 45 ? 2 : 0);
    add('Festplatte', diskPct === null ? 'Nicht lesbar' : `${diskPct} % voll, ${diskFreeGb} GB frei`,
        diskPct === null ? 0 : diskPct > 95 ? 20 : diskPct > 90 ? 12 : diskPct > 85 ? 6 : diskPct > 75 ? 2 : 0);
    add('Fehler im Log', `${errors} Zeilen (letzte 512 KB je Log)`,
        errors > 200 ? 15 : errors > 100 ? 10 : errors > 50 ? 6 : errors > 20 ? 3 : errors > 0 ? 1 : 0);
    const score = Math.max(0, Math.min(100, 100 - parts.reduce((s, p) => s + p.deduction, 0)));
    return {
        score,
        label: score >= 90 ? 'Sehr gut' : score >= 75 ? 'Gut' : score >= 55 ? 'Bitte prüfen' : 'Problem',
        parts, serverOnline: online, players: Array.isArray(players) ? players.length : 0,
        ramPct, ramUsedMb: Math.round(totalRam - freeRam), ramTotalMb: Math.round(totalRam),
        panelRamMb: Math.round(process.memoryUsage().rss / 1048576),
        load1, cpuCount, cpuPct, diskPct, diskFreeGb, diskTotalGb, errors,
        uptimePanelH: Math.round(process.uptime() / 360) / 10,
        note: 'Score aus echten Werten: Server, RAM, CPU-Last, Festplatte, Fehler im Log. Abzüge stehen daneben.',
    };
}

function team() {
    const players: any[] = txCore.fxPlayerlist.getPlayerList() || [];
    const licenses = new Set(players.map((p) => String(p.license || '').toLowerCase()));
    const names = new Set(players.flatMap((p) => [p.displayName, p.pureName])
        .filter(Boolean).map((n: string) => String(n).toLowerCase()));
    const raw = txCore.adminStore.getRawAdminsList();
    const members = raw.map((admin: any) => {
        const ids = [admin.providers?.citizenfx?.identifier, admin.providers?.discord?.identifier]
            .filter(Boolean).map((x: string) => String(x).toLowerCase());
        const byId = ids.some((id) => licenses.has(id) || licenses.has(id.replace(/^license:/, '')));
        const byName = names.has(String(admin.name).toLowerCase());
        const player = players.find((p) =>
            ids.includes(String(p.license || '').toLowerCase())
            || String(p.displayName || '').toLowerCase() === String(admin.name).toLowerCase());
        return {
            name: admin.name, master: !!admin.master,
            role: admin.master ? 'Master' : (admin.permissions || []).includes('all_permissions') ? 'Administrator' : 'Team',
            onlineIngame: byId || byName,
            match: byId ? 'ID' : byName ? 'Name' : '',
            ingameName: player ? (player.displayName || player.pureName || '') : '',
            netid: player ? player.netid : null,
        };
    }).sort((a: any, b: any) => Number(b.onlineIngame) - Number(a.onlineIngame) || a.name.localeCompare(b.name));
    const cloud = loadCloud();
    const shifts = Array.isArray(cloud.teamShifts) ? cloud.teamShifts : [];
    return {
        members, shifts,
        onlineCount: members.filter((m: any) => m.onlineIngame).length,
        playersOnline: players.length,
        note: 'Online = Admin ist gerade im Spiel (Abgleich über ID, sonst Name). Dienstplan unten pflegst du selbst.',
    };
}

function worldState() {
    const cloud = loadCloud();
    const world = cloud.world && typeof cloud.world === 'object' ? cloud.world : null;
    const ack = readJson(worldAckFile(), null);
    return {
        world,
        ack: ack && world && ack.seq === world.seq ? ack : null,
        weathers: WEATHERS,
        note: world
            ? 'Wird im Spiel innerhalb weniger Sekunden übernommen (Resource prüft alle 2 Sekunden).'
            : 'Noch nichts gesetzt – im Spiel gilt GTA-Standard, bis du hier Wetter/Zeit setzt.',
    };
}

export async function cloudcore_live(ctx: AuthedCtx) {
    ctx.send({
        ts: Date.now(),
        team: team(),
        health: health(),
        ...worldState(),
        canEditTeam: ctx.admin.isMaster || ctx.admin.hasPermission('manage.admins') || ctx.admin.hasPermission('settings.write'),
        canEditWorld: ctx.admin.isMaster || ctx.admin.hasPermission('console.write') || ctx.admin.hasPermission('settings.write'),
    });
}

export async function cloudcore_team(ctx: AuthedCtx) {
    if (!ctx.admin.isMaster && !ctx.admin.testPermission('manage.admins', 'CloudCoreTeam')
        && !ctx.admin.hasPermission('settings.write')) {
        return ctx.send({ error: 'Nur Master/Admins-Verwalten darf den Dienstplan ändern.' });
    }
    const body: any = ctx.request.body || {};
    const cloud = loadCloud();
    const shifts = Array.isArray(cloud.teamShifts) ? cloud.teamShifts : [];
    if (body.action === 'add') {
        const name = String(body.name || '').trim().slice(0, 60);
        const day = String(body.day || '').trim().slice(0, 30);
        const from = String(body.from || '').trim().slice(0, 5);
        const to = String(body.to || '').trim().slice(0, 5);
        const role = String(body.role || '').trim().slice(0, 40);
        if (!name || !day || !/^\d{2}:\d{2}$/.test(from) || !/^\d{2}:\d{2}$/.test(to)) {
            return ctx.send({ error: 'Bitte Name, Tag und Zeit (von/bis) ausfüllen.' });
        }
        shifts.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name, day, from, to, role });
    } else if (body.action === 'delete') {
        const idx = shifts.findIndex((s: any) => s.id === body.id);
        if (idx < 0) return ctx.send({ error: 'Dienst nicht gefunden.' });
        shifts.splice(idx, 1);
    } else {
        return ctx.send({ error: 'Unbekannte Aktion.' });
    }
    cloud.teamShifts = shifts.slice(0, 200);
    saveCloud(cloud);
    ctx.admin.logAction('Team-Dienstplan geändert');
    ctx.send({ ok: true, team: team() });
}

export async function cloudcore_world(ctx: AuthedCtx) {
    if (!ctx.admin.isMaster && !ctx.admin.testPermission('console.write', 'CloudCoreWorld')
        && !ctx.admin.hasPermission('settings.write')) {
        return ctx.send({ error: 'Nur Master/Konsole-Schreiben darf Wetter und Zeit ändern.' });
    }
    const body: any = ctx.request.body || {};
    const cloud = loadCloud();
    if (body.action === 'reset') {
        cloud.world = null;
        saveCloud(cloud);
        try { fs.rmSync(worldFile(), { force: true }); } catch {}
        ctx.admin.logAction('Wetter/Zeit auf GTA-Standard zurückgesetzt');
        return ctx.send({ ok: true, ...worldState() });
    }
    const weather = String(body.weather || 'EXTRASUNNY').toUpperCase();
    if (!WEATHERS.includes(weather)) return ctx.send({ error: 'Unbekanntes Wetter.' });
    const hour = Math.min(23, Math.max(0, Math.floor(Number(body.hour) || 0)));
    const minute = Math.min(59, Math.max(0, Math.floor(Number(body.minute) || 0)));
    const world = {
        weather, hour, minute,
        freezeTime: !!body.freezeTime,
        seq: Date.now(),
        setBy: ctx.admin.name,
        setAt: new Date().toISOString(),
    };
    cloud.world = world;
    saveCloud(cloud);
    writeJsonAtomic(worldFile(), world);
    ctx.admin.logAction(`Wetter/Zeit gesetzt: ${weather} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}${world.freezeTime ? ' (Zeit eingefroren)' : ''}`);
    ctx.send({ ok: true, ...worldState() });
}
