import { useEffect, useRef, useState } from 'react';
import ThreadPerfCard from './ThreadPerfCard';
import PlayerDropCard from './PlayerDropCard';
import FullPerfCard from './FullPerfCard';
import { useSetDashboardData } from './dashboardHooks';
import { getSocket } from '@/lib/utils';
import ServerStatsCard from './ServerStatsCard';
import { useAtomValue } from 'jotai';
import { txConfigStateAtom } from '@/hooks/status';
import { useLocation } from 'wouter';
import { TxConfigState } from '@shared/enums';
import { ModalTabMessage } from '@/components/modal-tabs';
import GenericSpinner from '@/components/GenericSpinner';
import { Link } from 'wouter';
import { TerminalSquare, Users, Settings, History, Gauge } from 'lucide-react';
import { useBranding } from '@/lib/cloudcoreBranding';
import MobileWidgets from './MobileWidgets';
import { useAuthedFetcher } from '@/hooks/fetch';


function DashboardPageInner() {
    const pageSocket = useRef<ReturnType<typeof getSocket> | null>(null);
    const setDashboardData = useSetDashboardData();
    const branding = useBranding();
    const fetcher = useAuthedFetcher();
    const [update, setUpdate] = useState<any>(null);
    useEffect(() => { fetcher('/cloudcore/update/check').then(setUpdate).catch(() => {}); }, []);

    //Runing on mount only
    useEffect(() => {
        pageSocket.current = getSocket(['dashboard']);
        pageSocket.current.on('connect', () => {
            console.log("Dashboard Socket.IO Connected.");
        });
        pageSocket.current.on('disconnect', (message) => {
            console.log("Dashboard Socket.IO Disonnected:", message);
        });
        pageSocket.current.on('error', (error) => {
            console.log('Dashboard Socket.IO', error);
        });
        pageSocket.current.on('dashboard', function (data) {
            setDashboardData(data);
        });

        return () => {
            pageSocket.current?.removeAllListeners();
            pageSocket.current?.disconnect();
        }
    }, []);

    return (
        <div className="w-full min-w-0 flex flex-col gap-4">
            <div className="rounded-3xl p-5 text-white shadow-xl" style={{ background: `linear-gradient(135deg, ${branding.accentColor}, #020617 130%)` }}>
                <div className="flex items-center gap-4">
                    {branding.logo && <img src={branding.logo} alt="Logo" className="h-16 w-16 rounded-2xl object-cover" />}
                    <div>
                        <div className="text-sm opacity-90">{branding.serverName || 'CloudCore Panel'}</div>
                        <div className="text-2xl font-extrabold">Dein Server. Volle Kontrolle.</div>
                        <div className="mt-1 text-[11px] opacity-75">© CloudCore Systems · basiert auf txAdmin (MIT)</div>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                    { href: '/server/console', label: 'Console', icon: TerminalSquare },
                    { href: '/players', label: 'Spieler', icon: Users },
                    { href: '/settings', label: 'Einstellungen', icon: Settings },
                    { href: '/history', label: 'Verlauf', icon: History },
                ].map(({ href, label, icon: Icon }) => (
                    <Link key={href} href={href} className="flex flex-col items-start gap-2 rounded-2xl border border-blue-500/30 bg-blue-950/60 p-4 font-semibold text-white transition hover:bg-blue-600">
                        <Icon className="h-6 w-6 text-blue-300" />{label}
                    </Link>
                ))}
            </div>

            {update?.updateAvailable && (
                <Link href="/settings#update" className="rounded-2xl border border-amber-400/50 bg-amber-500/15 p-4 font-semibold text-amber-200">
                    CloudCore Panel Update verfügbar: {update.latestVersion} (installiert {update.currentVersion}) – hier updaten
                </Link>
            )}
            <MobileWidgets />
            <div className="w-full grid grid-cols-1 sm:grid-cols-3 3xl:grid-cols-8 gap-4">
                <PlayerDropCard />
                <ServerStatsCard />
                <ThreadPerfCard />
            </div>
            <FullPerfCard />
        </div>
    );
}


export default function DashboardPage() {
    const txConfigState = useAtomValue(txConfigStateAtom);
    const setLocation = useLocation()[1];

    if (txConfigState === TxConfigState.Setup) {
        setLocation('/server/setup');
        return null;
    } else if (txConfigState === TxConfigState.Deployer) {
        setLocation('/server/deployer');
        return null;
    } else if (txConfigState !== TxConfigState.Ready) {
        return <div className='size-full'>
            <ModalTabMessage>
                <GenericSpinner msg={`Unknown Config State: ${String(txConfigState)}`} />
            </ModalTabMessage>
        </div>;
    } else {
        return <DashboardPageInner />;
    }
}
