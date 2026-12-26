import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangleIcon, GavelIcon, History as HistoryIcon, Search, Download, RefreshCw } from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';
import PageCalloutRow, { PageCalloutProps } from '@/components/PageCalloutRow';
import {
    HistorySearchBox,
    HistorySearchBoxReturnStateType,
    SEARCH_ANY_STRING,
    availableSearchTypes,
} from './HistorySearchBox';
import HistoryTable from './HistoryTable';
import { HistoryStatsResp, HistoryTableSearchType } from '@shared/historyApiTypes';
import { useBackendApi } from '@/hooks/fetch';
import { createRandomHslColor } from '@/lib/utils';


//Memoized components
const HistorySearchBoxMemo = memo(HistorySearchBox);
const HistoryTableMemo = memo(HistoryTable);
const PageCalloutRowMemo = memo(PageCalloutRow);

//Helpers for storing search and filters in URL
const updateUrlSearchParams = (
    search: HistoryTableSearchType,
    filterbyType: string | undefined,
    filterbyAdmin: string | undefined,
) => {
    const newUrl = new URL(window.location.toString());
    if (search && search.type && search.value) {
        newUrl.searchParams.set("searchType", search.type);
        newUrl.searchParams.set("searchQuery", search.value);
    } else {
        newUrl.searchParams.delete("searchType");
        newUrl.searchParams.delete("searchQuery");
    }
    if (filterbyType && filterbyType !== '!any') {
        newUrl.searchParams.set("filterbyType", filterbyType);
    } else {
        newUrl.searchParams.delete("filterbyType");
    }
    if (filterbyAdmin && filterbyAdmin !== '!any') {
        newUrl.searchParams.set("filterbyAdmin", filterbyAdmin);
    } else {
        newUrl.searchParams.delete("filterbyAdmin");
    }
    window.history.replaceState({}, "", newUrl);
}
const getInitialState = () => {
    const params = new URLSearchParams(window.location.search);
    //NOTE: unlike the PlayersPage, I'm not really validating the filters here
    const validSearchTypes = availableSearchTypes.map(f => f.value) as string[];
    const searchType = params.get('searchType');
    const searchQuery = params.get('searchQuery');
    return {
        search: searchQuery && searchType && validSearchTypes.includes(searchType) ? {
            type: searchType,
            value: searchQuery,
        } : {
            type: availableSearchTypes[0].value,
            value: '',
        },
        filterbyType: params.get('filterbyType') ?? SEARCH_ANY_STRING,
        filterbyAdmin: params.get('filterbyAdmin') ?? SEARCH_ANY_STRING,
    } satisfies HistorySearchBoxReturnStateType;
}



// ---- CloudCore: Verlauf Admin-Aktionen (alles Bisherige bleibt darunter) ----
function AdminActionsSection() {
    const fetcher = useAuthedFetcher();
    const [data, setData] = useState<any>(null);
    const [q, setQ] = useState('');
    const [category, setCategory] = useState('all');
    const [admin, setAdmin] = useState('all');
    const load = useCallback(async () => {
        try {
            const params = new URLSearchParams({ q, category, admin, limit: '200' });
            setData(await fetcher(`/cloudcore/history?${params.toString()}`));
        } catch (e: any) { setData({ error: String(e.message || e) }); }
    }, [q, category, admin]);
    useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);
    const download = () => {
        const lines = (data?.entries || []).map((e: any) => `[${e.date} ${e.time}] [${e.admin}] [${e.categoryLabel}] ${e.action}`);
        const url = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' }));
        const a = document.createElement('a'); a.href = url; a.download = `admin-verlauf-${new Date().toISOString().slice(0, 10)}.txt`; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    };
    if (!data) return <div className="rounded-3xl bg-primary p-5 font-semibold text-primary-foreground">Admin-Verlauf laden…</div>;
    if (data.error) return <div className="rounded-3xl bg-primary p-5 font-semibold text-primary-foreground">{data.error}</div>;
    const stats = data.stats || { total: 0, matched: 0, today: 0, admins: 0 };
    return <section className="flex flex-col gap-3">
        <div className="rounded-3xl bg-primary p-5 text-primary-foreground shadow-xl">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <div className="text-sm opacity-80">CloudCore Panel</div>
                    <h1 className="flex items-center gap-2 text-2xl font-extrabold"><HistoryIcon className="h-7 w-7" />Verlauf · Admin-Aktionen</h1>
                    <div className="text-sm opacity-90">{stats.matched} von {stats.total} Aktionen · {stats.today} heute · {stats.admins} Admins</div>
                    <div className="text-xs opacity-80">{data.note}</div>
                </div>
                <div className="flex gap-2">
                    <button onClick={load} className="flex items-center gap-2 rounded-2xl bg-black/30 px-4 py-3 font-extrabold"><RefreshCw className="h-5 w-5" />Aktualisieren</button>
                    <button onClick={download} className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 font-extrabold text-slate-900"><Download className="h-5 w-5" />Download</button>
                </div>
            </div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <label className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-black/30 px-3">
                    <Search className="h-5 w-5 shrink-0" />
                    <input className="w-full bg-transparent p-3 outline-none placeholder:text-white/70" placeholder="Admin oder Aktion suchen…" value={q} onChange={(e) => setQ(e.target.value)} />
                </label>
                <select className="rounded-2xl bg-black/30 p-3 font-semibold" value={admin} onChange={(e) => setAdmin(e.target.value)}>
                    <option value="all">Alle Admins</option>
                    {(data.admins || []).map((a: any) => <option key={a.name} value={a.name}>{a.name} ({a.count})</option>)}
                </select>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
                <button onClick={() => setCategory('all')} className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${category === 'all' ? 'bg-white text-slate-900' : 'bg-black/30 opacity-80'}`}>Alle ({stats.total})</button>
                {(data.categories || []).map((c: any) => <button key={c.id} onClick={() => setCategory(category === c.id ? 'all' : c.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${category === c.id ? 'bg-white text-slate-900' : 'bg-black/30 opacity-80'}`}>{c.label} ({c.count})</button>)}
            </div>
        </div>
        <div className="rounded-3xl border border-primary/30 bg-card p-3 text-card-foreground shadow-xl sm:p-4">
            {!(data.entries || []).length && <div className="p-6 text-center">Keine Admin-Aktionen gefunden. Suche oder Filter anpassen.</div>}
            <div className="space-y-1.5">
                {(data.entries || []).map((e: any, i: number) => <div key={i} className="flex flex-col gap-1 rounded-2xl bg-muted/60 p-3 text-sm sm:flex-row sm:items-start sm:gap-3">
                    <span className="shrink-0 font-mono text-xs opacity-70">{e.date} {e.time}</span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary font-extrabold text-primary-foreground">{String(e.admin).slice(0, 1).toUpperCase()}</span>
                    <span className="min-w-0 break-words"><b>{e.admin}</b> · {e.action}</span>
                    <span className="w-fit shrink-0 rounded-full bg-primary/20 px-2 py-0.5 text-[11px] font-bold text-primary sm:ml-auto">{e.categoryLabel}</span>
                </div>)}
            </div>
        </div>
        <h2 className="mt-2 text-lg font-extrabold">Spieler-Verlauf (Warnungen & Bans)</h2>
    </section>;
}

export default function HistoryPage() {
    const [calloutData, setCalloutData] = useState<HistoryStatsResp | undefined>(undefined);
    const [searchBoxReturn, setSearchBoxReturn] = useState<HistorySearchBoxReturnStateType | undefined>(undefined);
    const statsApi = useBackendApi<HistoryStatsResp>({
        method: 'GET',
        path: '/history/stats',
        abortOnUnmount: true,
    });

    //Callout data
    useEffect(() => {
        statsApi({
            success(data, toastId) {
                setCalloutData(data);
            },
        })
    }, []);

    //HistorySearchBox handlers
    const doSearch = useCallback((
        search: HistoryTableSearchType,
        filterbyType: string | undefined,
        filterbyAdmin: string | undefined
    ) => {
        setSearchBoxReturn({ search, filterbyType, filterbyAdmin });
        updateUrlSearchParams(search, filterbyType, filterbyAdmin);
    }, []);
    const initialState = useMemo(getInitialState, []);

    const calloutRowData = useMemo(() => {
        const hasCalloutData = calloutData && !('error' in calloutData);
        return [
            {
                label: 'Total Warns',
                value: hasCalloutData ? calloutData.totalWarns : false,
                icon: <AlertTriangleIcon />,
            },
            {
                label: 'New Warns Last 7d',
                value: hasCalloutData ? calloutData.warnsLast7d : false,
                icon: <AlertTriangleIcon />,
                prefix: '+'
            },
            {
                label: 'Total Bans',
                value: hasCalloutData ? calloutData.totalBans : false,
                icon: <GavelIcon />,
            },
            {
                label: 'New Bans Last 7d',
                value: hasCalloutData ? calloutData.bansLast7d : false,
                icon: <GavelIcon />,
                prefix: '+'
            }
        ] satisfies PageCalloutProps[];
    }, [calloutData]);

    return (<div
        className='flex flex-col gap-4 w-full min-w-0 pb-24 md:pb-4'
    >
        {/* <div
            //DEBUG component state
            className='w-full bg-black p-2'
            style={{ color: createRandomHslColor() }}
        >{JSON.stringify(searchBoxReturn)}</div> */}

        <AdminActionsSection />
        <PageCalloutRowMemo callouts={calloutRowData} />

        {calloutData && !('error' in calloutData) ? (
            <HistorySearchBoxMemo
                doSearch={doSearch}
                initialState={initialState}
                adminStats={calloutData.groupedByAdmins}
            />
        ) : null}

        {searchBoxReturn ? (
            <HistoryTableMemo
                search={searchBoxReturn.search}
                filterbyType={searchBoxReturn.filterbyType}
                filterbyAdmin={searchBoxReturn.filterbyAdmin}
            />
        ) : null}
    </div>);
}
