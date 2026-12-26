import { useEffect, useMemo, useState } from 'react';
import { Activity, Clock, Crown, Pencil, Plus, Search, ShieldCheck, ShieldAlert, Trash2, UserPlus, X } from 'lucide-react';
import { useAuthedFetcher } from '@/hooks/fetch';

const fmtDate = (iso?: string | null) => iso
  ? new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
  : null;
const roleColor: Record<string, string> = {
  Master: 'bg-amber-400 text-amber-950', Administrator: 'bg-blue-500 text-white',
  Moderator: 'bg-cyan-500 text-cyan-950', Support: 'bg-emerald-500 text-emerald-950',
  Individuell: 'bg-indigo-500 text-white', 'Ohne Rechte': 'bg-slate-600 text-white',
};

export default function AdminsPage() {
  const fetcher = useAuthedFetcher();
  const [data, setData] = useState<any>(null);
  const [q, setQ] = useState(''); const [role, setRole] = useState('Alle');
  const [msg, setMsg] = useState(''); const [open, setOpen] = useState<any>(null);
  const [form, setForm] = useState<any>({ name: '', citizenfxID: '', discordID: '', permissions: [] as string[] });
  const [tempPw, setTempPw] = useState('');
  const load = async () => setData(await fetcher('/cloudcore/admins'));
  useEffect(() => { load().catch((e) => setMsg(String(e.message || e))); }, []);

  const admins = useMemo(() => (data?.admins || []).filter((a: any) => {
    const hay = `${a.name} ${a.role} ${a.identifiers.join(' ')} ${a.permissions.map((p: any) => p.label).join(' ')}`.toLowerCase();
    return hay.includes(q.toLowerCase()) && (role === 'Alle' || a.role === role);
  }), [data, q, role]);

  const startAdd = () => { setForm({ name: '', citizenfxID: '', discordID: '', permissions: [] }); setOpen({ isNew: true }); };
  const startEdit = (a: any) => { setForm({ name: a.name, citizenfxID: a.cfxId, discordID: a.discordId, permissions: [...a.permissionIds] }); setOpen({ isNew: false, admin: a }); };
  const togglePerm = (id: string) => setForm((f: any) => ({
    ...f, permissions: f.permissions.includes(id) ? f.permissions.filter((x: string) => x !== id) : [...f.permissions, id],
  }));
  const save = async () => {
    const action = open.isNew ? 'add' : 'edit';
    const d = await fetcher(`/adminManager/${action}`, { method: 'POST', body: {
      name: form.name.trim(), citizenfxID: form.citizenfxID.trim(), discordID: form.discordID.trim(),
      permissions: form.permissions.length ? form.permissions : false,
    }});
    if (d.type === 'showPassword') { setTempPw(d.password); setOpen(null); load(); }
    else if (d.type === 'danger' || d.error) setMsg(d.message || d.error);
    else { setMsg('Gespeichert'); setOpen(null); load(); }
  };
  const del = async (a: any) => {
    if (!window.confirm(`Admin „${a.name}“ wirklich löschen?`)) return;
    const d = await fetcher('/adminManager/delete', { method: 'POST', body: { name: a.name } });
    setMsg(d.message || d.error || 'Gelöscht'); load();
  };

  if (!data) return <div className="p-5 text-white">Admins laden… {msg}</div>;
  if (data.error) return <div className="p-5 text-white">{data.error}</div>;
  const s = data.stats;
  return <div className="flex w-full min-w-0 flex-col gap-4 pb-24 md:pb-4">
    <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-blue-950 p-5 text-white shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><div className="text-sm text-blue-100">CloudCore Panel</div>
          <div className="text-2xl font-extrabold">Admins &amp; Rechte</div>
          <div className="text-sm text-blue-100">{s.total} Admins · {s.masters} Master · {s.cfxLinked} mit Cfx-Login{s.tempPasswords ? ` · ${s.tempPasswords} mit temporärem Passwort` : ''}</div></div>
        <button onClick={startAdd} className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 font-extrabold text-blue-800 hover:bg-blue-100">
          <UserPlus className="h-5 w-5" />Admin hinzufügen</button>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-blue-950/70 px-3">
          <Search className="h-5 w-5 shrink-0 text-blue-300" />
          <input className="w-full bg-transparent p-3 outline-none placeholder:text-blue-300" placeholder="Admin, Rolle, ID oder Recht suchen…"
            value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select className="rounded-2xl bg-blue-950/70 p-3 font-semibold" value={role} onChange={(e) => setRole(e.target.value)}>
          {['Alle', 'Master', 'Administrator', 'Moderator', 'Support', 'Individuell', 'Ohne Rechte'].map((r) =>
            <option key={r} value={r}>{r === 'Alle' ? 'Alle Rollen' : r}</option>)}
        </select>
      </div>
    </div>
    {msg && <div className="rounded-2xl bg-blue-600 p-3 font-semibold text-white">{msg}</div>}
    {tempPw && <div className="rounded-2xl border border-emerald-400/50 bg-emerald-950/70 p-4 text-white">
      <b>Admin gespeichert!</b> Temporäres Passwort (nur jetzt sichtbar, sicher weitergeben):
      <div className="mt-2 flex gap-2"><input readOnly value={tempPw} className="min-w-0 flex-1 rounded-xl bg-black/60 p-3 font-mono" />
      <button className="rounded-xl bg-emerald-500 px-4 font-bold text-emerald-950" onClick={() => navigator.clipboard?.writeText(tempPw)}>Kopieren</button>
      <button className="rounded-xl bg-slate-800 px-3" onClick={() => setTempPw('')}><X className="h-5 w-5" /></button></div>
      <div className="mt-1 text-sm text-emerald-200">Beim ersten Login muss das Passwort geändert werden.</div></div>}
    {!admins.length && <div className="rounded-3xl bg-blue-950/60 p-6 text-center text-blue-100">Keine Admins gefunden.</div>}
    <div className="grid gap-4 lg:grid-cols-2">
      {admins.map((a: any) => <section key={a.name} className="rounded-3xl border border-blue-500/30 bg-blue-950/60 p-4 text-white shadow-xl shadow-blue-950/30">
        <div className="flex items-start gap-3">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-800 text-xl font-extrabold">
            {a.master ? <Crown className="h-7 w-7 text-amber-300" /> : a.name.slice(0, 2).toUpperCase()}</div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="break-all text-lg font-extrabold">{a.name}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${roleColor[a.role] || roleColor.Individuell}`}>{a.role}</span>
              {a.isSelf && <span className="rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-blue-800">Du</span>}
              {a.tempPassword && <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-extrabold">Temp. Passwort</span>}
            </div>
            <div className="mt-1 break-all text-xs text-blue-200">{a.identifiers.join(' · ') || 'Keine Cfx-/Discord-ID'}</div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-2xl bg-blue-900/50 p-3"><Clock className="mb-1 h-4 w-4 text-blue-300" />
            <div className="text-blue-200">Letzter Login</div>
            <b>{fmtDate(a.lastLogin) || (a.lastLoginLogTime ? `Heute ${a.lastLoginLogTime} Uhr (Log)` : 'Noch nicht erfasst')}</b>
            {a.lastLoginMethod && <div className="text-xs text-blue-200">via {a.lastLoginMethod === 'cfxre' ? 'Cfx.re' : 'Passwort'}{a.loginCount ? ` · ${a.loginCount}×` : ''}</div>}</div>
          <div className="rounded-2xl bg-blue-900/50 p-3">
            {a.cfxLinked ? <ShieldCheck className="mb-1 h-4 w-4 text-emerald-300" /> : <ShieldAlert className="mb-1 h-4 w-4 text-amber-300" />}
            <div className="text-blue-200">Sicherheit / 2FA</div><b>{a.security.label}</b>
            <div className="text-xs text-blue-200">{a.security.hint}</div></div>
        </div>
        <div className="mt-3">
          <div className="mb-1 text-sm font-bold text-blue-200">Rechte ({a.master ? 'alle (Master)' : a.permissions.length})</div>
          <div className="flex flex-wrap gap-1.5">
            {a.master ? <span className="rounded-full bg-amber-400 px-2 py-1 text-xs font-bold text-amber-950">Alle Rechte als Master</span>
              : a.permissions.length ? a.permissions.map((p: any) =>
                <span key={p.id} title={p.id} className="rounded-full bg-blue-600 px-2 py-1 text-xs font-semibold">{p.label}</span>)
              : <span className="text-sm text-blue-200">Keine Rechte vergeben</span>}
          </div>
        </div>
        <details className="mt-3 rounded-2xl bg-blue-900/40 p-3 text-sm">
          <summary className="cursor-pointer font-bold"><Activity className="mr-1 inline h-4 w-4 text-blue-300" />
            Aktivität ({a.activityCount} Einträge im Admin-Log)</summary>
          <div className="mt-2 space-y-1 text-blue-100">
            {a.lastActions.length ? a.lastActions.map((x: string, i: number) =>
              <div key={i} className="break-words rounded-lg bg-blue-950/60 px-2 py-1 text-xs">{x}</div>)
              : <div className="text-xs">Noch keine Aktivität im Log.</div>}
          </div>
        </details>
        <div className="mt-3 flex gap-2">
          {a.isSelf
            ? <div className="flex-1 rounded-xl bg-slate-800 p-3 text-center text-sm font-semibold">Eigenes Konto: oben rechts im Profil ändern</div>
            : <>
              <button disabled={a.disableEdit} onClick={() => startEdit(a)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-500 p-3 font-extrabold hover:bg-blue-400 disabled:opacity-40">
                <Pencil className="h-4 w-4" />Bearbeiten</button>
              <button disabled={a.disableDelete} onClick={() => del(a)}
                className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 font-extrabold hover:bg-red-500 disabled:opacity-40">
                <Trash2 className="h-4 w-4" />Löschen</button>
            </>}
        </div>
      </section>)}
    </div>

    {open && <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-3" onClick={() => setOpen(null)}>
      <div className="mx-auto my-4 w-full max-w-2xl rounded-3xl border border-blue-500/40 bg-blue-950 p-5 text-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{open.isNew ? 'Neuer Admin' : `Admin bearbeiten: ${form.name}`}</h2>
          <button onClick={() => setOpen(null)} className="rounded-xl bg-slate-800 p-2"><X className="h-5 w-5" /></button></div>
        <label className="mt-4 block text-sm font-bold">Benutzername {open.isNew && <span className="text-red-300">(Pflicht)</span>}
          <input className="mt-1 w-full rounded-xl bg-slate-950/70 p-3" value={form.name} readOnly={!open.isNew}
            onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="z. B. MaxMustermann" /></label>
        <label className="mt-3 block text-sm font-bold">Cfx.re Benutzername <span className="font-normal text-blue-200">(optional, für Cfx-Login)</span>
          <input className="mt-1 w-full rounded-xl bg-slate-950/70 p-3" value={form.citizenfxID}
            onChange={(e) => setForm({ ...form, citizenfxID: e.target.value })} /></label>
        <label className="mt-3 block text-sm font-bold">Discord User-ID <span className="font-normal text-blue-200">(optional)</span>
          <input className="mt-1 w-full rounded-xl bg-slate-950/70 p-3" inputMode="numeric" value={form.discordID}
            onChange={(e) => setForm({ ...form, discordID: e.target.value })} /></label>
        <div className="mt-4 text-sm font-bold">Rolle als Vorlage</div>
        <div className="mt-1 flex flex-wrap gap-2">
          {Object.entries(data.presets).map(([name, perms]: any) =>
            <button key={name} onClick={() => setForm({ ...form, permissions: [...perms] })}
              className="rounded-xl bg-blue-600 px-3 py-2 font-bold hover:bg-blue-500">{name}</button>)}
          <button onClick={() => setForm({ ...form, permissions: [] })} className="rounded-xl bg-slate-800 px-3 py-2 font-bold">Keine Rechte</button>
        </div>
        <div className="mt-4 text-sm font-bold">Rechte einzeln ({form.permissions.length} gewählt)</div>
        {['Panel & Server', 'Spieler & Menü'].map((group) => <div key={group} className="mt-2">
          <div className="text-xs font-extrabold uppercase tracking-wide text-blue-300">{group}</div>
          <div className="mt-1 grid gap-1.5 sm:grid-cols-2">
            {data.allPerms.filter((p: any) => p.group === group).map((p: any) =>
              <label key={p.id} title={p.id} className={`flex cursor-pointer items-center gap-2 rounded-xl p-2.5 text-sm font-semibold ${form.permissions.includes(p.id) ? 'bg-blue-600' : 'bg-blue-900/50'} ${p.dangerous ? 'ring-1 ring-red-400/60' : ''}`}>
                <input type="checkbox" className="h-4 w-4 shrink-0" checked={form.permissions.includes(p.id)} onChange={() => togglePerm(p.id)} />
                <span>{p.label}{p.dangerous && <span className="text-red-200"> ⚠</span>}</span></label>)}
          </div></div>)}
        <button onClick={save} className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-500 p-3 font-extrabold hover:bg-blue-400">
          <Plus className="h-5 w-5" />{open.isNew ? 'Admin erstellen' : 'Änderungen speichern'}</button>
      </div></div>}
  </div>;
}
