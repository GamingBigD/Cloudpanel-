function parseVersion(v: string) {
    const m = String(v || '').trim().replace(/^v/, '').match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/);
    if (!m) return null;
    return { core: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] ? m[4].split('.') : [] };
}
export function compareVersions(a: string, b: string): number {
    const pa = parseVersion(a); const pb = parseVersion(b);
    if (!pa || !pb) return 0;
    for (let i = 0; i < 3; i++) if (pa.core[i] !== pb.core[i]) return pa.core[i] - pb.core[i];
    if (!pa.pre.length && !pb.pre.length) return 0;
    if (!pa.pre.length) return 1; // Release > Prerelease
    if (!pb.pre.length) return -1;
    const len = Math.max(pa.pre.length, pb.pre.length);
    for (let i = 0; i < len; i++) {
        const x = pa.pre[i]; const y = pb.pre[i];
        if (x === undefined) return -1;
        if (y === undefined) return 1;
        const nx = /^\d+$/.test(x) ? Number(x) : null;
        const ny = /^\d+$/.test(y) ? Number(y) : null;
        if (nx !== null && ny !== null) { if (nx !== ny) return nx - ny; }
        else if (nx !== null) return -1;
        else if (ny !== null) return 1;
        else if (x !== y) return x < y ? -1 : 1;
    }
    return 0;
}

