const modulename = 'WebServer:DiagnosticsFuncs';
import os from 'node:os';
import fs from 'node:fs/promises';
import getOsDistro from '@lib/host/getOsDistro.js';
import getHostUsage from '@lib/host/getHostUsage';
import pidUsageTree from '@lib/host/pidUsageTree.js';
import { txEnv, txHostConfig } from '@core/globalData';
import si from 'systeminformation';
import consoleFactory from '@lib/console';
import getProcessMemory from '@lib/host/getProcessMemory';
import bytes from 'bytes';
import { msToShortishDuration } from './misc';
import type { ProcessInfo } from '@shared/diagnosticsTypes';
const console = consoleFactory(modulename);


//Helpers
const MEGABYTE = 1024 * 1024;
type HostStaticDataType = {
    nodeVersion: string,
    username: string,
    osDistro: string,
    cpu: {
        manufacturer: string;
        brand: string;
        speedMin: number;
        speedMax: number;
        physicalCores: number;
        cores: number;
    },
};
type HostDynamicDataType = {
    cpuUsage: number;
    memory: {
        usage: number;
        used: number;
        total: number;
    },
};
type HostDataReturnType = {
    static: HostStaticDataType,
    dynamic?: HostDynamicDataType
} | { error: string };
let _hostStaticDataCache: HostStaticDataType;


/**
 * Gets the Processes Data.
 * FIXME: migrate to use gwmi on windows by default
 */
export const getProcessesData = async () => {
    const procList: ProcessInfo[] = [];
    try {
        const txProcessId = process.pid;
        const processes = await pidUsageTree(txProcessId);

        for (const [pid, proc] of Object.entries(processes)) {
            //NOTE: Cleaning invalid proccesses that might show up in Linux
            if (!pid || !proc) continue;
            const currPidInt = parseInt(pid);

            let procName;
            if (currPidInt === txProcessId) {
                procName = 'txAdmin';
            } else if (proc.memory <= 10 * MEGABYTE) {
                procName = 'MiniDump';
            } else {
                procName = 'FXServer';
            }

            procList.push({
                pid: currPidInt,
                parent: proc.ppid,
                name: procName,
                cpu: proc.cpu,
                memory: proc.memory / MEGABYTE,
            });
        }
    } catch (error) {
        if ((error as any).code = 'ENOENT') {
            console.error('Failed to get processes tree usage data.');
            if (txEnv.isWindows) {
                console.error('This is probably because the `wmic` command is not available in your system.');
                console.error('If you are on Windows 11 or Windows Server 2025, you can enable it in the "Windows Features" settings.');
            } else {
                console.error('This is probably because the `ps` command is not available in your system.');
                console.error('This command is part of the `procps` package in most Linux distributions.');
            }
        } else {
            console.error('Error getting processes tree usage data.');
            console.verbose.dir(error);
        }
    }

    return procList;
}


/**
 * Gets the Host Data.
 */
export const getHostData = async (): Promise<HostDataReturnType> => {
    //Get and cache static information
    if (!_hostStaticDataCache) {
        //This errors out on pterodactyl egg
        let osUsername = 'unknown';
        try {
            const userInfo = os.userInfo();
            osUsername = userInfo.username;
        } catch (error) { }

        try {
            const cpuStats = await si.cpu();
            _hostStaticDataCache = {
                nodeVersion: process.version,
                username: osUsername,
                osDistro: await getOsDistro(),
                cpu: {
                    manufacturer: cpuStats.manufacturer,
                    brand: cpuStats.brand,
                    speedMin: cpuStats.speedMin ?? cpuStats.speed,
                    speedMax: cpuStats.speedMax,
                    physicalCores: cpuStats.physicalCores,
                    cores: cpuStats.cores,
                }
            }
        } catch (error) {
            console.error('Error getting Host static data.');
            console.verbose.dir(error);
            return { error: 'Failed to retrieve host static data. Check the terminal for more information (if verbosity is enabled).' };
        }
    }

    //Get dynamic info (mem/cpu usage) and prepare output
    try {
        const stats = await Promise.race([
            getHostUsage(),
            new Promise<null>((_, reject) => setTimeout(() => reject(new Error('Timeout')), 2500))
        ]);
        if (stats) {
            return {
                static: _hostStaticDataCache,
                dynamic: {
                    cpuUsage: stats.cpu.usage,
                    memory: {
                        usage: stats.memory.usage,
                        used: stats.memory.used,
                        total: stats.memory.total,
                    }
                }
            };
        } else {
            return {
                static: _hostStaticDataCache,
            };
        }
    } catch (error) {
        console.error('Error getting Host dynamic data.');
        console.verbose.dir(error);
        return { error: 'Failed to retrieve host dynamic data. Check the terminal for more information (if verbosity is enabled).' };
    }
}


type NetworkDataType = {
    interfaceName: string; state: string;
    rxBytesPerSecond: number | null; txBytesPerSecond: number | null;
    rxTotalGb: number | null; txTotalGb: number | null;
};
type NetSample = { iface: string; rx: number; tx: number; at: number };
let _lastNetSample: NetSample | null = null;

const readNetCounters = async (): Promise<{ iface: string; rx: number; tx: number; state: string } | null> => {
    // Standard-Interface aus der Default-Route (keine IP wird gelesen/ausgegeben)
    let defaultIface: string | null = null;
    try {
        const route = await fs.readFile('/proc/net/route', 'utf8');
        for (const line of route.split('\n').slice(1)) {
            const cols = line.trim().split(/\s+/);
            if (cols[1] === '00000000' && cols[0]) { defaultIface = cols[0]; break; }
        }
    } catch { /* kein Linux /proc */ }

    const dev = await fs.readFile('/proc/net/dev', 'utf8');
    const entries: { iface: string; rx: number; tx: number }[] = [];
    for (const line of dev.split('\n').slice(2)) {
        const match = line.match(/^\s*([^:]+):\s*(.*)$/);
        if (!match) continue;
        const nums = match[2].trim().split(/\s+/).map(Number);
        if (nums.length < 16 || !Number.isFinite(nums[0]) || !Number.isFinite(nums[8])) continue;
        entries.push({ iface: match[1].trim(), rx: nums[0], tx: nums[8] });
    }
    const nonLoopback = entries.filter((e) => e.iface !== 'lo');
    const chosen = nonLoopback.find((e) => e.iface === defaultIface)
        || [...nonLoopback].sort((a, b) => (b.rx + b.tx) - (a.rx + a.tx))[0]
        || entries[0];
    if (!chosen) return null;

    let state = 'unbekannt';
    try {
        state = (await fs.readFile(`/sys/class/net/${chosen.iface}/operstate`, 'utf8')).trim() || 'unbekannt';
    } catch { /* Zustand bleibt unbekannt */ }
    return { ...chosen, state };
};

/**
 * Echte Netzwerkwerte: Download/Upload pro Sekunde aus zwei Messungen
 * der Kernel-Zaehler (/proc/net/dev), Interface + Zustand, keine IPs.
 * systeminformation lieferte rx_sec/tx_sec beim ersten Aufruf als -1,
 * darum wurde im Panel nur "–" angezeigt.
 */
const getNetworkData = async (gb: (v: number | null | undefined) => number | null): Promise<NetworkDataType> => {
    const empty: NetworkDataType = {
        interfaceName: '--', state: 'unbekannt',
        rxBytesPerSecond: null, txBytesPerSecond: null,
        rxTotalGb: null, txTotalGb: null,
    };
    if (process.platform === 'linux') {
        let current = await readNetCounters();
        if (!current) return empty;
        let rxPerSecond: number | null = null;
        let txPerSecond: number | null = null;
        const now = Date.now();
        const prev = _lastNetSample;
        if (prev && prev.iface === current.iface && now - prev.at >= 800 && now - prev.at <= 60000
            && current.rx >= prev.rx && current.tx >= prev.tx) {
            const seconds = (now - prev.at) / 1000;
            rxPerSecond = Math.round((current.rx - prev.rx) / seconds);
            txPerSecond = Math.round((current.tx - prev.tx) / seconds);
        } else {
            // Erster Aufruf / zu alt: kurz selbst messen, damit sofort echte Raten da sind
            const first = current;
            await new Promise((resolve) => setTimeout(resolve, 600));
            const second = await readNetCounters();
            if (second && second.iface === first.iface && second.rx >= first.rx && second.tx >= first.tx) {
                rxPerSecond = Math.round((second.rx - first.rx) / 0.6);
                txPerSecond = Math.round((second.tx - first.tx) / 0.6);
                current = second;
            }
        }
        _lastNetSample = { iface: current.iface, rx: current.rx, tx: current.tx, at: Date.now() };
        return {
            interfaceName: current.iface,
            state: current.state,
            rxBytesPerSecond: rxPerSecond,
            txBytesPerSecond: txPerSecond,
            rxTotalGb: gb(current.rx),
            txTotalGb: gb(current.tx),
        };
    }

    // Fallback fuer Nicht-Linux
    const stats = await si.networkStats();
    const preferred = [...stats]
        .filter((item) => item.iface && item.iface !== 'lo')
        .sort((a, b) => ((b.rx_bytes || 0) + (b.tx_bytes || 0)) - ((a.rx_bytes || 0) + (a.tx_bytes || 0)))[0]
        || stats[0];
    if (!preferred) return empty;
    return {
        interfaceName: preferred.iface || '--',
        state: preferred.operstate || 'unbekannt',
        rxBytesPerSecond: typeof preferred.rx_sec === 'number' && preferred.rx_sec >= 0
            ? Math.round(preferred.rx_sec) : null,
        txBytesPerSecond: typeof preferred.tx_sec === 'number' && preferred.tx_sec >= 0
            ? Math.round(preferred.tx_sec) : null,
        rxTotalGb: gb(preferred.rx_bytes),
        txTotalGb: gb(preferred.tx_bytes),
    };
};


/**
 * Echte Disk- und Netzwerkwerte fuer die CloudCore-Diagnose-Uebersicht.
 * Keine IP-Adressen: nur Interface-Name, Zustand, Raten und Summen.
 */
export const getDiskNetworkData = async () => {
    const gb = (bytesValue: number | null | undefined) => (
        typeof bytesValue === 'number' && Number.isFinite(bytesValue)
            ? Math.round((bytesValue / 1024 / 1024 / 1024) * 100) / 100
            : null
    );
    let disk: {
        usage: number | null; usedGb: number | null; totalGb: number | null;
        availableGb: number | null; mount: string;
    } = { usage: null, usedGb: null, totalGb: null, availableGb: null, mount: '--' };
    let network: {
        interfaceName: string; state: string;
        rxBytesPerSecond: number | null; txBytesPerSecond: number | null;
        rxTotalGb: number | null; txTotalGb: number | null;
    } = {
        interfaceName: '--', state: 'unbekannt',
        rxBytesPerSecond: null, txBytesPerSecond: null,
        rxTotalGb: null, txTotalGb: null,
    };

    try {
        const filesystems = await si.fsSize();
        const preferred = filesystems.find((item) => item.mount === '/')
            || [...filesystems].sort((a, b) => b.size - a.size)[0];
        if (preferred) {
            disk = {
                usage: Math.round(preferred.use * 10) / 10,
                usedGb: gb(preferred.used),
                totalGb: gb(preferred.size),
                availableGb: gb(preferred.available),
                mount: preferred.mount || '--',
            };
        }
    } catch (error) {
        console.verbose.error('Failed to get disk diagnostics.');
        console.verbose.dir(error);
    }

    try {
        network = await getNetworkData(gb);
    } catch (error) {
        console.verbose.error('Failed to get network diagnostics.');
        console.verbose.dir(error);
    }

    return { disk, network, load: os.loadavg(), cpuCount: os.cpus().length };
}


/**
 * Gets the Host Static Data from cache.
 */
export const getHostStaticData = (): HostStaticDataType => {
    if (!_hostStaticDataCache) {
        throw new Error(`hostStaticDataCache not yet ready`);
    }
    return _hostStaticDataCache;
}


/**
 * Gets txAdmin Data
 */
export const getRuntimeData = async () => {
    const stats = txCore.metrics.txRuntime; //shortcut
    const memoryUsage = getProcessMemory();

    let hostApiTokenState = 'not configured';
    if (txHostConfig.hostApiToken === 'disabled') {
        hostApiTokenState = 'disabled';
    } else if (txHostConfig.hostApiToken) {
        hostApiTokenState = 'configured';
    }

    let runtime = 'Unknown runtime';
    if ('Bun' in globalThis) {
        //@ts-ignore bun types not installed, just futureproofing
        runtime = `Bun v${Bun.version}`;
    } else if ('node' in process.versions && process.versions.node) {
        runtime = `Node.js v${process.versions.node}`;
    }

    const defaultFlags = Object.entries(txHostConfig.defaults).filter(([k, v]) => Boolean(v)).map(([k, v]) => k);
    return {
        txEnv,
        runtime,
        uptime: msToShortishDuration(process.uptime() * 1000),
        databaseFileSize: bytes(txCore.database.fileSize),
        txHostConfig: {
            ...txHostConfig,
            dataSubPath: undefined,
            hostApiToken: hostApiTokenState,
            defaults: defaultFlags,
        },
        monitor: {
            hbFails: stats.monitorStats.healthIssues,
            restarts: stats.monitorStats.restartReasons,
        },
        performance: {
            banCheck: stats.banCheckTime,
            whitelistCheck: stats.whitelistCheckTime,
            playersTableSearch: stats.playersTableSearchTime,
            historyTableSearch: stats.historyTableSearchTime,
            databaseSave: stats.databaseSaveTime,
            perfCollection: stats.perfCollectionTime,
        },
        logger: {
            storageSize: await txCore.logger.getStorageSize(),
            statusAdmin: txCore.logger.admin.getUsageStats(),
            statusFXServer: txCore.logger.fxserver.getUsageStats(),
            statusServer: txCore.logger.server.getUsageStats(),
        },
        memoryUsage: {
            heap_used: memoryUsage.heapUsed,
            heap_limit: memoryUsage.heapLimit,
            heap_pct: memoryUsage.heapPct.toFixed(2),
            physical: memoryUsage.physical,
            peak_malloced: memoryUsage.peakMalloced,
        },
    };
}
