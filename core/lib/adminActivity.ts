import fs from 'node:fs';
import path from 'node:path';
import { txEnv } from '@core/globalData';

// CloudCore: Letzter Login pro Admin (keine Passwörter, keine IPs speichern).
const file = () => path.join(txEnv.profileSubPath('data'), 'admin_activity.json');
export type AdminActivity = { lastLogin?: string; lastMethod?: string; loginCount?: number };
export function readAdminActivity(): Record<string, AdminActivity> {
    try { const d = JSON.parse(fs.readFileSync(file(), 'utf8')); return (d && typeof d === 'object') ? d : {}; }
    catch { return {}; }
}
export function recordAdminLogin(name: string, method: 'password' | 'cfxre') {
    try {
        const all = readAdminActivity();
        const prev = all[name] || {};
        all[name] = { lastLogin: new Date().toISOString(), lastMethod: method, loginCount: (prev.loginCount || 0) + 1 };
        fs.mkdirSync(path.dirname(file()), { recursive: true });
        const tmp = `${file()}.tmp`;
        fs.writeFileSync(tmp, JSON.stringify(all, null, 2), { mode: 0o600 });
        fs.renameSync(tmp, file());
    } catch { /* Login darf nie an der Statistik scheitern */ }
}
