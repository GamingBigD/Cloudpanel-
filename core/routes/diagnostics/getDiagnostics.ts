const modulename = 'WebServer:Diagnostics';
import { AuthedCtx } from '@modules/WebServer/ctxTypes';
import MemCache from '@lib/MemCache';
import * as diagnosticsFuncs from '@lib/diagnostics';
import consoleFactory from '@lib/console';
import type { DiagnosticsHealth, DiagnosticsPageData } from '@shared/diagnosticsTypes';
import type { GenericApiErrorResp } from '@shared/genericApiTypes';
import type { QuantileArray } from '@modules/Metrics/statsUtils';
const console = consoleFactory(modulename);
const cache = new MemCache<DiagnosticsPageData>(5);


//Helpers
const perfQuantiles = (perfData: QuantileArray) => {
    const result = perfData.result(true);
    if (!result.enoughData) return 'not enough data available';
    return {
        p5: `${result.p5}ms`,
        p25: `${result.p25}ms`,
        p50: `${result.p50}ms`,
        p75: `${result.p75}ms`,
        p95: `${result.p95}ms`,
        n: result.count,
    }
}


/**
 * Returns the diagnostics data
 */
export default async function GetDiagnosticsData(ctx: AuthedCtx) {
    const sendTypedResp = (data: DiagnosticsPageData | GenericApiErrorResp) => ctx.send(data);

    const cachedData = cache.get();
    if (cachedData) return sendTypedResp(cachedData);

    //Prepare data
    const timeStart = Date.now();
    const [runtimeData, databaseStats, hostData, processesData, diskNetworkData] = await Promise.all([
        diagnosticsFuncs.getRuntimeData(),
        txCore.database.stats.getDatabaseStats(), //not really a promise, but can throw
        diagnosticsFuncs.getHostData(),
        diagnosticsFuncs.getProcessesData(),
        diagnosticsFuncs.getDiskNetworkData(),
    ]);
    const data: DiagnosticsPageData = {
        runtime: {},
        host: {},
        server: {},
        processes: [],
        loadTime: Date.now() - timeStart,
    };

    //Runtime data
    data.runtime = {
        'Overview': {
            'Uptime': runtimeData.uptime,
            'Runtime': runtimeData.runtime,
            'Versions': {
                tx: runtimeData.txEnv.txaVersion,
                fx: runtimeData.txEnv.fxsVersionTag,
            },
            'Database': {
                file: runtimeData.databaseFileSize ?? '--',
                players: databaseStats.players,
                bans: databaseStats.bans,
                warns: databaseStats.warns,
            },
        },
        'Env Config': {
            'FXServer': runtimeData.txEnv.fxsPath,
            'Profile': runtimeData.txEnv.profilePath,
            'Defaults': runtimeData.txHostConfig.defaults.length > 0
                ? runtimeData.txHostConfig.defaults.join(', ')
                : '--',
            'Interface': runtimeData.txHostConfig.netInterface ?? '--',
            'Provider': runtimeData.txHostConfig.providerName ?? '--',
        },
        'Performance': {
            'BanCheck': perfQuantiles(runtimeData.performance.banCheck),
            'WhitelistCheck': perfQuantiles(runtimeData.performance.whitelistCheck),
            'PlayersTable': perfQuantiles(runtimeData.performance.playersTableSearch),
            'HistoryTable': perfQuantiles(runtimeData.performance.historyTableSearch),
            'DatabaseSave': perfQuantiles(runtimeData.performance.databaseSave),
            'PerfCollection': perfQuantiles(runtimeData.performance.perfCollection),
        },
        'Monitor': {
            'HB Fails': {
                HTTP: runtimeData.monitor.hbFails.http,
                FD3: runtimeData.monitor.hbFails.fd3,
            },
            'Restarts': {
                BT: runtimeData.monitor.restarts.bootTimeout,
                CL: runtimeData.monitor.restarts.close,
                HB: runtimeData.monitor.restarts.heartBeat,
                HC: runtimeData.monitor.restarts.healthCheck,
                BO: runtimeData.monitor.restarts.both,
            },
        },
        'Memory': {
            'Heap Used': `${runtimeData.memoryUsage.heap_used} (${runtimeData.memoryUsage.heap_pct}%)`,
            'Heap Limit': runtimeData.memoryUsage.heap_limit,
            'Physical': runtimeData.memoryUsage.physical,
            'Peak Alloc': runtimeData.memoryUsage.peak_malloced,
        },
        'Logger': {
            'Storage': {
                'Size': runtimeData.logger.storageSize.totalBytes,
                'Files': runtimeData.logger.storageSize.fileCount,
            },
            'Admin': runtimeData.logger.statusAdmin,
            'FXServer': runtimeData.logger.statusFXServer,
            'Server': runtimeData.logger.statusServer,
        },
    };

    //Host data
    if ('error' in hostData) {
        data.host = {
            'Error': hostData.error ?? 'unknown error',
        };
    } else {
        data.host = {
            'OS Distro': hostData.static.osDistro,
            'Username': hostData.static.username,
            'CPU Model': hostData.static.cpu.brand,
            'CPU Stats': `${hostData.static.cpu.physicalCores}c/${hostData.static.cpu.cores}t - ${hostData.static.cpu.speedMin} GHz`,
        };

        if (hostData.dynamic) {
            data.host['CPU Usage'] = `${hostData.dynamic.cpuUsage}%`;
            data.host['RAM Usage'] = `${hostData.dynamic.memory.usage}% (${hostData.dynamic.memory.used.toFixed(2)}/${hostData.dynamic.memory.total.toFixed(2)})`;
        }
    }

    //Server data
    const managerData = txManager.hostStatus;
    data.server = {
        'HashID': managerData.cfxId ?? '--',
        'Join Link': managerData.joinLink ?? '--',
        'CFG Path': managerData.cfgPath ?? '--',
        'Data Path': managerData.dataPath ?? '--',
        'Endpoint': txCore.fxRunner.child?.netEndpoint ?? '--',
        'Proj Name': managerData.projectName ?? '--',
    };

    //Processes data
    data.processes = processesData; //nothing to do here

    //CloudCore health overview (additive: all original diagnostics stay above)
    const dynamicHost = !('error' in hostData) ? hostData.dynamic : undefined;
    const cpuUsage = dynamicHost?.cpuUsage ?? null;
    const memoryUsage = dynamicHost?.memory.usage ?? null;
    const diskUsage = diskNetworkData.disk.usage;
    const panelProcess = processesData.find((proc) => proc.name === 'txAdmin');
    const gameProcess = processesData.find((proc) => proc.name === 'FXServer');
    const issues: DiagnosticsHealth['issues'] = [];
    const tips: string[] = [];

    if ('error' in hostData) {
        issues.push({ level: 'error', title: 'Host-Daten nicht lesbar', detail: hostData.error });
        tips.push('Panel-Log prüfen und Diagnose danach erneut laden.');
    }
    if (!panelProcess) {
        issues.push({ level: 'error', title: 'Panel-Prozess nicht gefunden', detail: 'Der txAdmin-/CloudCore-Prozess fehlt in der Prozessliste.' });
    }
    if (!gameProcess) {
        issues.push({ level: 'warn', title: 'FXServer-Prozess nicht gefunden', detail: 'Der Game-Server läuft möglicherweise nicht oder ist noch im Start.' });
        tips.push('Serverstatus und Live-Konsole prüfen, bevor du neu startest.');
    }
    if (cpuUsage !== null && cpuUsage >= 90) {
        issues.push({ level: 'error', title: 'CPU sehr hoch', detail: `Aktuelle CPU-Auslastung: ${cpuUsage} %.` });
        tips.push('Ressourcen nach Startzeit/Fehlern sortieren und schwere Scripts prüfen.');
    } else if (cpuUsage !== null && cpuUsage >= 75) {
        issues.push({ level: 'warn', title: 'CPU erhöht', detail: `Aktuelle CPU-Auslastung: ${cpuUsage} %.` });
    }
    if (memoryUsage !== null && memoryUsage >= 90) {
        issues.push({ level: 'error', title: 'RAM sehr hoch', detail: `Aktuelle RAM-Auslastung: ${memoryUsage} %.` });
        tips.push('Große Ressourcen, Logs und Cache prüfen; Neustart nur geplant und mit Backup.');
    } else if (memoryUsage !== null && memoryUsage >= 80) {
        issues.push({ level: 'warn', title: 'RAM erhöht', detail: `Aktuelle RAM-Auslastung: ${memoryUsage} %.` });
    }
    if (diskUsage !== null && diskUsage >= 90) {
        issues.push({ level: 'error', title: 'Festplatte fast voll', detail: `Belegung auf ${diskNetworkData.disk.mount}: ${diskUsage} %.` });
        tips.push('Alte Backups, Logs und Cache-Dateien prüfen und gezielt aufräumen.');
    } else if (diskUsage !== null && diskUsage >= 80) {
        issues.push({ level: 'warn', title: 'Festplatte wird voll', detail: `Belegung auf ${diskNetworkData.disk.mount}: ${diskUsage} %.` });
        tips.push('Freien Speicher im Blick behalten und alte Archive aussortieren.');
    }
    if (diskNetworkData.network.state !== 'up' && diskNetworkData.network.interfaceName !== '--') {
        issues.push({
            level: 'warn',
            title: 'Netzwerkzustand prüfen',
            detail: `${diskNetworkData.network.interfaceName} meldet: ${diskNetworkData.network.state}.`,
        });
    }
    const hbFails = runtimeData.monitor.hbFails.http + runtimeData.monitor.hbFails.fd3;
    if (hbFails > 0) {
        issues.push({ level: 'warn', title: 'Heartbeat-Fehler vorhanden', detail: `${hbFails} fehlgeschlagene Heartbeats in der Runtime-Statistik.` });
        tips.push('Bei Spieler-Lags Live-Konsole und Server-Log auf Fehler zur gleichen Zeit prüfen.');
    }
    if (!issues.length) tips.push('Alles im grünen Bereich. Diagnose nach Änderungen oder bei Lags erneut prüfen.');
    if (!tips.includes('Ressourcen nach Startzeit/Fehlern sortieren und schwere Scripts prüfen.')) {
        tips.push('Bei Problemen zuerst Ressourcen-Fehler und Live-Konsole prüfen.');
    }

    data.health = {
        status: issues.some((issue) => issue.level === 'error') ? 'error' : issues.length ? 'warn' : 'ok',
        checkedAt: new Date().toISOString(),
        cpu: {
            usage: cpuUsage,
            cores: diskNetworkData.cpuCount,
            load1: Math.round(diskNetworkData.load[0] * 100) / 100,
            load5: Math.round(diskNetworkData.load[1] * 100) / 100,
            load15: Math.round(diskNetworkData.load[2] * 100) / 100,
        },
        memory: {
            usage: memoryUsage,
            usedGb: dynamicHost ? Math.round(dynamicHost.memory.used * 100) / 100 : null,
            totalGb: dynamicHost ? Math.round(dynamicHost.memory.total * 100) / 100 : null,
            panelMb: Math.round(panelProcess?.memory || 0),
            gameMb: Math.round(gameProcess?.memory || 0),
        },
        disk: diskNetworkData.disk,
        network: diskNetworkData.network,
        issues,
        tips: [...new Set(tips)].slice(0, 4),
    };
    data.loadTime = Date.now() - timeStart;

    //Cache and send
    cache.set(data);
    return sendTypedResp(data);
};
