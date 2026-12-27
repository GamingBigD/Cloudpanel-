import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Activity, AlertTriangle, CheckCircle2, Cpu, HardDrive, Lightbulb,
    MemoryStick, Network, RefreshCw, Server, XCircle,
} from "lucide-react";
import { ProcessTree } from "@/pages/Diagnostics/process-tree";
import { numberToLocaleString } from "@/lib/utils";
import { DiagnosticsInfoTree } from "./info-tree";
import { DiagnosticsInfoList } from "./info-list";
import { ReportDialog } from "./report-dialog";
import type { DiagnosticsDataApiResp, DiagnosticsHealth } from "@shared/diagnosticsTypes";
import useSWR from "swr";
import { useBackendApi } from "@/hooks/fetch";
import { useState } from "react";
import CardContentOverlay from "@/components/CardContentOverlay";

const fmt = (value: number | null | undefined, suffix = '') => (
    value === null || value === undefined || !Number.isFinite(value)
        ? '–'
        : `${value.toLocaleString('de-DE', { maximumFractionDigits: 2 })}${suffix}`
);
const fmtRate = (bytes: number | null | undefined) => {
    if (bytes === null || bytes === undefined) return '–';
    if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toLocaleString('de-DE', { maximumFractionDigits: 2 })} MB/s`;
    if (bytes >= 1024) return `${(bytes / 1024).toLocaleString('de-DE', { maximumFractionDigits: 1 })} KB/s`;
    return `${bytes} B/s`;
};
const barColor = (usage: number | null | undefined) => (
    usage === null || usage === undefined ? 'bg-muted-foreground'
        : usage >= 90 ? 'bg-red-500'
        : usage >= 75 ? 'bg-amber-400'
        : 'bg-emerald-500'
);

function MetricCard({ icon, title, value, detail, usage }: {
    icon: React.ReactNode; title: string; value: string; detail: string; usage?: number | null;
}) {
    return (
        <section className="min-w-0 rounded-3xl border border-primary/30 bg-card p-4 text-card-foreground shadow-xl">
            <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">{icon}</span>
                {title}
            </div>
            <div className="mt-3 break-words text-2xl font-extrabold">{value}</div>
            <div className="mt-1 break-words text-sm text-muted-foreground">{detail}</div>
            {usage !== undefined && (
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-muted" aria-label={`${title} ${fmt(usage, ' %')}`}>
                    <div
                        className={`h-full rounded-full transition-all ${barColor(usage)}`}
                        style={{ width: `${Math.min(100, Math.max(0, usage || 0))}%` }}
                    />
                </div>
            )}
        </section>
    );
}

function HealthOverview({ health, loadTime, refreshing, onRefresh, onReport }: {
    health?: DiagnosticsHealth;
    loadTime: number;
    refreshing: boolean;
    onRefresh: () => void;
    onReport: () => void;
}) {
    if (!health) {
        return (
            <section className="rounded-3xl bg-primary p-5 text-primary-foreground shadow-xl">
                <h1 className="text-2xl font-extrabold">Diagnose</h1>
                <p className="mt-1 text-sm opacity-90">Übersicht wird nach dem nächsten Panel-Update geladen. Alle bisherigen Diagnosewerte stehen unten.</p>
            </section>
        );
    }
    const status = health.status === 'ok'
        ? { label: 'Alles in Ordnung', detail: 'Keine kritischen Probleme gefunden.', icon: <CheckCircle2 className="h-8 w-8" />, classes: 'bg-emerald-500' }
        : health.status === 'warn'
            ? { label: 'Bitte prüfen', detail: `${health.issues.length} Hinweis${health.issues.length === 1 ? '' : 'e'} gefunden.`, icon: <AlertTriangle className="h-8 w-8" />, classes: 'bg-amber-400 text-amber-950' }
            : { label: 'Problem gefunden', detail: `${health.issues.length} Problem${health.issues.length === 1 ? '' : 'e'} gefunden.`, icon: <XCircle className="h-8 w-8" />, classes: 'bg-red-500' };
    const checkedAt = new Date(health.checkedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    return (
        <div className="space-y-4">
            <section className="rounded-3xl bg-primary p-5 text-primary-foreground shadow-xl">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                        <div className="text-sm opacity-80">CloudCore Panel</div>
                        <h1 className="text-2xl font-extrabold">Diagnose</h1>
                        <div className="text-sm opacity-90">Geprüft um {checkedAt} · Ladezeit {numberToLocaleString(loadTime)} ms</div>
                    </div>
                    <button
                        onClick={onRefresh}
                        disabled={refreshing}
                        className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 font-extrabold text-slate-900 disabled:opacity-60"
                    >
                        <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
                        Aktualisieren
                    </button>
                </div>
                <div className="mt-4 flex items-center gap-3 rounded-3xl bg-black/25 p-4">
                    <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full text-white ${status.classes}`}>{status.icon}</span>
                    <div className="min-w-0">
                        <div className="text-xl font-extrabold">Status: {status.label}</div>
                        <div className="text-sm opacity-90">{status.detail}</div>
                    </div>
                    <div className="ml-auto flex shrink-0 gap-1.5" aria-label={`Status ${status.label}`}>
                        <span className={`h-4 w-4 rounded-full ${health.status === 'error' ? 'bg-red-500 ring-2 ring-white' : 'bg-red-500/30'}`} />
                        <span className={`h-4 w-4 rounded-full ${health.status === 'warn' ? 'bg-amber-400 ring-2 ring-white' : 'bg-amber-400/30'}`} />
                        <span className={`h-4 w-4 rounded-full ${health.status === 'ok' ? 'bg-emerald-400 ring-2 ring-white' : 'bg-emerald-400/30'}`} />
                    </div>
                </div>
            </section>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                    icon={<MemoryStick className="h-5 w-5" />}
                    title="RAM"
                    value={fmt(health.memory.usage, ' %')}
                    detail={`${fmt(health.memory.usedGb, ' GB')} von ${fmt(health.memory.totalGb, ' GB')} · Panel ${fmt(health.memory.panelMb, ' MB')} · Game ${fmt(health.memory.gameMb, ' MB')}`}
                    usage={health.memory.usage}
                />
                <MetricCard
                    icon={<Cpu className="h-5 w-5" />}
                    title="CPU"
                    value={fmt(health.cpu.usage, ' %')}
                    detail={`${health.cpu.cores} Kerne · Last 1/5/15 Min.: ${fmt(health.cpu.load1)} / ${fmt(health.cpu.load5)} / ${fmt(health.cpu.load15)}`}
                    usage={health.cpu.usage}
                />
                <MetricCard
                    icon={<HardDrive className="h-5 w-5" />}
                    title="Festplatte"
                    value={fmt(health.disk.usage, ' %')}
                    detail={`${fmt(health.disk.usedGb, ' GB')} von ${fmt(health.disk.totalGb, ' GB')} · frei ${fmt(health.disk.availableGb, ' GB')} · ${health.disk.mount}`}
                    usage={health.disk.usage}
                />
                <MetricCard
                    icon={<Network className="h-5 w-5" />}
                    title="Netzwerk"
                    value={`↓ ${fmtRate(health.network.rxBytesPerSecond)} · ↑ ${fmtRate(health.network.txBytesPerSecond)}`}
                    detail={`Download / Upload · ${health.network.interfaceName} · ${health.network.state === 'up' ? 'aktiv' : health.network.state === 'down' ? 'getrennt' : health.network.state} · gesamt ↓ ${fmt(health.network.rxTotalGb, ' GB')} · ↑ ${fmt(health.network.txTotalGb, ' GB')}`}
                />
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <section className="rounded-3xl border border-primary/30 bg-card p-4 text-card-foreground shadow-xl">
                    <h2 className="flex items-center gap-2 text-lg font-extrabold">
                        <AlertTriangle className="h-5 w-5 text-primary" /> Fehler & Hinweise
                    </h2>
                    {health.issues.length ? (
                        <div className="mt-3 space-y-2">
                            {health.issues.map((issue, index) => (
                                <div key={`${issue.title}-${index}`} className={`rounded-2xl p-3 text-sm ${issue.level === 'error' ? 'bg-red-500/15' : 'bg-amber-400/15'}`}>
                                    <b>{issue.level === 'error' ? 'Fehler' : 'Hinweis'}: {issue.title}</b>
                                    <div className="mt-1 break-words opacity-85">{issue.detail}</div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="mt-3 flex items-center gap-2 rounded-2xl bg-emerald-500/15 p-3 text-sm font-semibold">
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Keine Fehler oder Warnungen gefunden.
                        </div>
                    )}
                    <Button variant="outline" className="mt-3 w-full sm:w-auto" onClick={onReport}>
                        Diagnosebericht ansehen
                    </Button>
                </section>

                <section className="rounded-3xl border border-primary/30 bg-card p-4 text-card-foreground shadow-xl">
                    <h2 className="flex items-center gap-2 text-lg font-extrabold">
                        <Lightbulb className="h-5 w-5 text-primary" /> Tipps
                    </h2>
                    <ul className="mt-3 space-y-2 text-sm">
                        {health.tips.map((tip) => (
                            <li key={tip} className="flex gap-2 rounded-2xl bg-muted p-3">
                                <Activity className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                <span>{tip}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </div>
    );
}

export default function DiagnosticsPage() {
    const [reportDialogOpen, setReportDialogOpen] = useState(false);

    const getDataApi = useBackendApi<DiagnosticsDataApiResp>({
        method: 'GET',
        path: '/diagnostics/getDiagnostics',
    });

    const swr = useSWR('/diagnostics/getDiagnostics', async () => {
        const data = await getDataApi({});
        if (!data) throw new Error('empty_response');
        if ('error' in data) throw new Error(data.error);
        return data;
    }, { revalidateOnFocus: false, refreshInterval: 5000, refreshWhenHidden: false });


    if (!swr.data) {
        return (
            <div className="w-full h-1/3 relative">
                <CardContentOverlay
                    error={swr.error?.message}
                    loading={swr.isValidating ? 'Loading...' : false}
                    className="bg-transparent dark:bg-transparent"
                />
            </div>
        )
    }
    return (
        <div className="w-full min-w-0 space-y-4 pb-24 md:pb-4">
            <HealthOverview
                health={swr.data.health}
                loadTime={swr.data.loadTime}
                refreshing={swr.isValidating}
                onRefresh={() => { void swr.mutate(); }}
                onReport={() => setReportDialogOpen(true)}
            />

            <div className="flex items-center gap-2 pt-1 text-lg font-extrabold">
                <Server className="h-5 w-5 text-primary" /> Alle Diagnosewerte
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <div className="min-w-0 space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Runtime</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 overflow-x-auto">
                            {Object.entries(swr.data.runtime).map(([key, value]) => (
                                <DiagnosticsInfoTree key={key} title={key} tree={value} />
                            ))}
                        </CardContent>
                    </Card>
                </div>

                <div className="min-w-0 space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Host</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 overflow-x-auto">
                            <DiagnosticsInfoList list={swr.data.host} />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Server</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 overflow-x-auto">
                            <DiagnosticsInfoList list={swr.data.server} />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Prozesse</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ProcessTree processes={swr.data.processes} />
                        </CardContent>
                    </Card>

                    <div className="italic text-center text-sm text-muted-foreground">
                        Geladen in {numberToLocaleString(swr.data.loadTime)} ms
                    </div>
                </div>
            </div>

            <ReportDialog
                open={reportDialogOpen}
                onOpenChange={setReportDialogOpen}
            />
        </div>
    )
}
