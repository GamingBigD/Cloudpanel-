import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Download, RefreshCw, ShieldCheck, TriangleAlert } from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';

// CloudCore Panel Update: Prüfung gegen offizielles GitHub-Repo,
// Update nur für Master/Administrator, keine Lizenzprüfung (MIT).
export default function UpdatePage() {
  const fetcher = useAuthedFetcher();
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const load = useCallback(async (force = false) => {
    setBusy(true);
    try {
      const d = await fetcher(`/cloudcore/update/check${force ? '?force=1' : ''}`);
      setData(d);
      if (d?.error) setMsg(d.error);
    } catch (e: any) { setMsg(String(e.message || e)); }
    finally { setBusy(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const apply = async () => {
    if (!confirm) { setMsg('Bitte erst bestätigen, dass du das Update starten willst.'); return; }
    setBusy(true); setMsg('Update wird geladen, geprüft und installiert…');
    try {
      const d = await fetcher('/cloudcore/update/apply', { method: 'POST', body: { confirm: true } });
      setMsg(d?.message || d?.error || 'Fertig.');
      if (d?.ok) await load(true);
    } catch (e: any) { setMsg(String(e.message || e)); }
    finally { setBusy(false); }
  };

  const card = 'rounded-2xl border bg-card p-4 shadow-sm';
  const btn = 'rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50';
  const rel = data?.release;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-4 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Download className="h-6 w-6 text-primary" />Panel-Update
        </h1>
        <button className="flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm" disabled={busy} onClick={() => load(true)}>
          <RefreshCw className="h-4 w-4" />Prüfen
        </button>
      </div>

      {msg && <div className="rounded-xl border bg-card p-3 text-sm">{msg}</div>}
      {!data && <div className={card}>Update-Status laden…</div>}

      {data && (
        <>
          <section className={card}>
            {data.updateAvailable ? (
              <div className="flex items-start gap-3">
                <TriangleAlert className="mt-1 h-8 w-8 shrink-0 text-amber-500" />
                <div>
                  <h2 className="text-xl font-bold">Update verfügbar: {data.latestVersion}</h2>
                  <p className="text-sm text-muted-foreground">
                    Installiert: <b>{data.currentVersion}</b> · Neu: <b>{data.latestVersion}</b>
                    {rel?.publishedAt ? ` · veröffentlicht ${new Date(rel.publishedAt).toLocaleDateString('de-DE')}` : ''}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-1 h-8 w-8 shrink-0 text-green-500" />
                <div>
                  <h2 className="text-xl font-bold">Panel ist aktuell</h2>
                  <p className="text-sm text-muted-foreground">
                    Installiert: <b>{data.currentVersion}</b>
                    {data.latestVersion ? <> · Neuestes Release: <b>{data.latestVersion}</b></> : null}
                  </p>
                </div>
              </div>
            )}
            <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-green-500" />
              {data.note || 'Frei nutzbar (txAdmin-Fork, MIT). Keine Lizenzprüfung, kein Lizenzkey.'}
              <br />CloudCore-Version und txAdmin-Basis sind getrennt: Diese Seite zeigt nur CloudCore-Updates. Original-txAdmin nicht darüber installieren, sonst wird CloudCore überschrieben.
            </p>
            {rel?.releaseUrl && (
              <p className="mt-2 text-sm">
                Quelle: <a className="text-primary underline" href={rel.releaseUrl} target="_blank" rel="noreferrer">
                  GitHub GamingBigD/Cloudpanel- {rel.tag}
                </a>
              </p>
            )}
          </section>

          <section className={card}>
            <h2 className="mb-2 text-lg font-bold">So läuft das Update</h2>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Backup vom aktuellen monitor-Ordner wird angelegt</li>
              <li>ZIP wird von GitHub geladen und per SHA256 geprüft</li>
              <li>Dateien werden ersetzt, Config/Admins/txdata bleiben</li>
              <li>Bei Fehlern wird automatisch zurückgerollt</li>
              <li>Danach FXServer/Panel neu starten (kein automatischer Kill)</li>
            </ol>

            {data.updateAvailable && data.canUpdate && (
              <div className="mt-4 space-y-3">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />
                  Ich will jetzt auf {data.latestVersion} updaten und danach neu starten
                </label>
                <button className={btn} disabled={busy || !confirm} onClick={apply}>
                  {busy ? 'Update läuft…' : `Jetzt auf ${data.latestVersion} updaten`}
                </button>
              </div>
            )}
            {data.updateAvailable && !data.canUpdate && (
              <p className="mt-3 text-sm text-muted-foreground">Nur Master/Administrator darf das Update starten.</p>
            )}
          </section>

          {rel?.notes && (
            <section className={card}>
              <h2 className="mb-2 text-lg font-bold">Release-Notes</h2>
              <pre className="max-h-96 overflow-auto whitespace-pre-wrap text-sm text-muted-foreground">{rel.notes}</pre>
            </section>
          )}
          <p className="text-xs text-muted-foreground">© CloudCore Systems · basiert auf txAdmin (MIT) · Credits bleiben</p>
        </>
      )}
    </div>
  );
}
