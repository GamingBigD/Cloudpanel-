import fs from 'node:fs';
import path from 'node:path';
import { AuthedCtx } from '@modules/WebServer/ctxTypes';
import { validateModifyServerConfig } from '@lib/fxserver/fxsConfigHelper';

// CloudCore CFG-Editor: erkennt alle .cfg im Server-Datenpfad.
// Sicherheit: nur innerhalb dataPath, keine Symlinks, keine resources/cache,
// Secret-Werte werden maskiert angezeigt und beim Speichern wiederhergestellt.
const MAX_FILES = 200;
const MAX_SIZE = 1024 * 1024;
const SKIP_DIRS = new Set(['resources', 'cache', 'node_modules', '.git', 'txdata', 'logs']);
const SECRET_RE = /^(\s*(?:set|sets|setr|add_ace|add_principal)?\s*(?:sv_licenseKey|steam_webApiKey|mysql_connection_string|[A-Za-z0-9_.-]*(?:password|passwd|secret|token|api[_-]?key|licensekey)[A-Za-z0-9_.-]*)\s+)(.+)$/i;
const MASK = '"••••••••"';

function dataRoot(): string | null {
    const p = txConfig.server.dataPath;
    if (!p || typeof p !== 'string') return null;
    try { return fs.realpathSync(p); } catch { return null; }
}
function mainCfgRel(root: string): string {
    const cfg = txConfig.server.cfgPath || 'server.cfg';
    const abs = path.isAbsolute(cfg) ? path.normalize(cfg) : path.resolve(root, cfg);
    return path.relative(root, abs).split(path.sep).join('/');
}
function scan(root: string) {
    const out: { rel: string; size: number; mtimeMs: number }[] = [];
    const walk = (dir: string, depth: number) => {
        if (depth > 4 || out.length >= MAX_FILES) return;
        let entries: fs.Dirent[] = [];
        try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
        for (const e of entries) {
            if (out.length >= MAX_FILES) return;
            const full = path.join(dir, e.name);
            if (e.isSymbolicLink()) continue;
            if (e.isDirectory()) {
                if (!SKIP_DIRS.has(e.name.toLowerCase()) && !e.name.startsWith('.')) walk(full, depth + 1);
            } else if (e.isFile() && /\.cfg$/i.test(e.name)) {
                try {
                    const st = fs.statSync(full);
                    if (st.size <= MAX_SIZE) out.push({ rel: path.relative(root, full).split(path.sep).join('/'), size: st.size, mtimeMs: st.mtimeMs });
                } catch {}
            }
        }
    };
    walk(root, 0);
    return out;
}
function safeResolve(root: string, rel: string): string | null {
    if (!rel || rel.includes('\0') || path.isAbsolute(rel)) return null;
    const abs = path.resolve(root, rel);
    if (abs !== root && !abs.startsWith(root + path.sep)) return null;
    if (!/\.cfg$/i.test(abs)) return null;
    try {
        if (fs.lstatSync(abs).isSymbolicLink()) return null;
        const real = fs.realpathSync(abs);
        if (!real.startsWith(root + path.sep)) return null;
        return real;
    } catch { return null; }
}
export function maskSecrets(content: string): { masked: string; count: number } {
    let count = 0;
    const masked = content.split(/\r?\n/).map((line) => {
        if (/^\s*#/.test(line)) return line;
        const m = SECRET_RE.exec(line);
        if (!m) return line;
        count++;
        return m[1] + MASK;
    }).join('\n');
    return { masked, count };
}
function restoreSecrets(newContent: string, oldContent: string): string {
    // Maskierte Zeilen: Originalwert aus alter Datei übernehmen (per Schlüssel).
    const oldByKey = new Map<string, string>();
    for (const line of oldContent.split(/\r?\n/)) {
        const m = SECRET_RE.exec(line);
        if (m) oldByKey.set(m[1].trim().toLowerCase(), line);
    }
    return newContent.split(/\r?\n/).map((line) => {
        const m = SECRET_RE.exec(line);
        if (m && m[2].trim() === MASK) {
            return oldByKey.get(m[1].trim().toLowerCase()) ?? line;
        }
        return line;
    }).join('\n');
}
export function checkCfg(content: string, root: string, rel: string) {
    const errors: string[] = [];
    const warnings: string[] = [];
    const lines = content.split(/\r?\n/);
    lines.forEach((line, i) => {
        const t = line.trim();
        if (!t || t.startsWith('#')) return;
        const quotes = (line.match(/(?<!\\)"/g) || []).length;
        if (quotes % 2 === 1) errors.push(`Zeile ${i + 1}: Anführungszeichen nicht geschlossen.`);
        if (/^ensure\s+monitor\b/i.test(t)) warnings.push(`Zeile ${i + 1}: „ensure monitor“ gehört nicht in die CFG (Panel startet nativ).`);
        const exec = /^exec\s+"?([^"\s]+)"?/i.exec(t);
        if (exec) {
            const target = path.resolve(root, path.dirname(rel), exec[1]);
            if (!target.startsWith(root + path.sep) || !fs.existsSync(target)) {
                warnings.push(`Zeile ${i + 1}: exec-Datei „${exec[1]}“ wurde nicht gefunden.`);
            }
        }
        if (/^(sv_licenseKey|steam_webApiKey)\s+("?)\s*\1?\s*$/i.test(t)) {
            warnings.push(`Zeile ${i + 1}: Wert fehlt (Platzhalter?).`);
        }
    });
    return { errors, warnings };
}
function perm(ctx: AuthedCtx) {
    return ctx.admin.testPermission('server.cfg.editor', 'CloudCoreCfgEditor');
}
export async function cloudcore_cfg_list(ctx: AuthedCtx) {
    if (!perm(ctx)) return ctx.send({ error: 'Du hast keine Berechtigung für den CFG-Editor.' });
    const root = dataRoot();
    if (!root) return ctx.send({ error: 'Server-Datenpfad ist nicht konfiguriert. Bitte zuerst in den Einstellungen setzen.' });
    const main = mainCfgRel(root);
    const files = scan(root).map((f) => ({
        ...f, name: path.basename(f.rel), main: f.rel === main,
        lines: undefined as number | undefined,
    })).sort((a, b) => Number(b.main) - Number(a.main) || a.rel.localeCompare(b.rel));
    ctx.send({ files, main, note: 'Alle .cfg im Server-Datenpfad (ohne resources/cache). Secret-Werte werden maskiert.' });
}
export async function cloudcore_cfg_get(ctx: AuthedCtx) {
    if (!perm(ctx)) return ctx.send({ error: 'Du hast keine Berechtigung für den CFG-Editor.' });
    const root = dataRoot();
    if (!root) return ctx.send({ error: 'Server-Datenpfad ist nicht konfiguriert.' });
    const rel = String(ctx.query.file || '');
    const abs = safeResolve(root, rel);
    if (!abs) return ctx.send({ error: 'Datei nicht gefunden oder Pfad nicht erlaubt.' });
    const st = fs.statSync(abs);
    if (st.size > MAX_SIZE) return ctx.send({ error: 'Datei ist zu groß für den Editor (max. 1 MB).' });
    const raw = fs.readFileSync(abs, 'utf8');
    const { masked, count } = maskSecrets(raw);
    ctx.send({
        file: rel, name: path.basename(rel), main: rel === mainCfgRel(root),
        content: masked, maskedSecrets: count, size: st.size, mtimeMs: st.mtimeMs,
        check: checkCfg(raw, root, rel),
    });
}
export async function cloudcore_cfg_save(ctx: AuthedCtx) {
    if (!perm(ctx)) return ctx.send({ error: 'Du hast keine Berechtigung für den CFG-Editor.' });
    const root = dataRoot();
    if (!root) return ctx.send({ error: 'Server-Datenpfad ist nicht konfiguriert.' });
    const body: any = ctx.request.body || {};
    const rel = String(body.file || '');
    const content = body.content;
    if (typeof content !== 'string' || content.length > MAX_SIZE) return ctx.send({ error: 'Ungültiger Inhalt.' });
    const abs = safeResolve(root, rel);
    if (!abs) return ctx.send({ error: 'Datei nicht gefunden oder Pfad nicht erlaubt.' });
    const st = fs.statSync(abs);
    if (body.mtimeMs && Math.abs(Number(body.mtimeMs) - st.mtimeMs) > 1) {
        return ctx.send({ error: 'Datei wurde zwischenzeitlich geändert. Bitte neu laden, damit nichts überschrieben wird.', conflict: true });
    }
    const old = fs.readFileSync(abs, 'utf8');
    const restored = restoreSecrets(content, old);
    const check = checkCfg(restored, root, rel);
    if (check.errors.length) return ctx.send({ error: 'Nicht gespeichert – Fehler in der CFG:', check });
    const isMain = rel === mainCfgRel(root);
    if (isMain) {
        // Haupt-CFG: volle txAdmin-Validierung inkl. Backup (.bkp) wie bisher.
        try {
            const result: any = await validateModifyServerConfig(restored, txConfig.server.cfgPath, root);
            if (result.errors) return ctx.send({ error: 'Nicht gespeichert – Validierung fehlgeschlagen:', check: { errors: [String(result.errors)], warnings: check.warnings } });
            ctx.admin.logAction(`CFG bearbeitet: ${rel}`);
            const now = fs.statSync(abs);
            return ctx.send({ ok: true, file: rel, mtimeMs: now.mtimeMs, backup: `${path.basename(rel)}.bkp`, check: { errors: [], warnings: [...check.warnings, ...(result.warnings ? [String(result.warnings)] : [])] } });
        } catch (e: any) {
            return ctx.send({ error: `Nicht gespeichert: ${e.message}` });
        }
    }
    // Andere .cfg: Zeitstempel-Backup, dann atomar schreiben.
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupName = `${path.basename(rel)}.${stamp}.bkp`;
    try {
        fs.copyFileSync(abs, path.join(path.dirname(abs), backupName));
        const tmp = `${abs}.tmp-${process.pid}`;
        fs.writeFileSync(tmp, restored, { mode: st.mode });
        fs.renameSync(tmp, abs);
    } catch (e: any) {
        return ctx.send({ error: `Nicht gespeichert: ${e.message}` });
    }
    ctx.admin.logAction(`CFG bearbeitet: ${rel}`);
    const now = fs.statSync(abs);
    ctx.send({ ok: true, file: rel, mtimeMs: now.mtimeMs, backup: backupName, check });
}
