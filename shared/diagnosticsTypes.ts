import type { GenericApiErrorResp } from "genericApiTypes";

export type InfoTree = {
    [key: string]: string | number | { [key: string]: string | number };
}

export type InfoList = {
    [key: string]: string | number;
}

export type ProcessInfo = {
    pid: number;
    parent: number;
    name: string;
    cpu: number;
    memory: number;
}

export type DiagnosticsHealth = {
    status: 'ok' | 'warn' | 'error';
    checkedAt: string;
    cpu: { usage: number | null; cores: number; load1: number; load5: number; load15: number };
    memory: { usage: number | null; usedGb: number | null; totalGb: number | null; panelMb: number; gameMb: number };
    disk: { usage: number | null; usedGb: number | null; totalGb: number | null; availableGb: number | null; mount: string };
    network: {
        interfaceName: string;
        state: string;
        rxBytesPerSecond: number | null;
        txBytesPerSecond: number | null;
        rxTotalGb: number | null;
        txTotalGb: number | null;
    };
    issues: { level: 'warn' | 'error'; title: string; detail: string }[];
    tips: string[];
};

export type DiagnosticsPageData = {
    runtime: {
        [key: string]: InfoTree;
    };
    host: InfoList;
    server: InfoList;
    processes: ProcessInfo[];
    loadTime: number;
    health?: DiagnosticsHealth;
}


export type DiagnosticsDataApiResp = DiagnosticsPageData | GenericApiErrorResp
