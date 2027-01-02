<h1 align="center">CloudCore Panel</h1>

<p align="center">
  <b>Deutsches FiveM-/RedM-Server-Panel · German FiveM/RedM server panel</b><br>
  Fork von <a href="https://github.com/tabarra/txAdmin">txAdmin</a> (MIT) · fork of txAdmin (MIT)
</p>

<p align="center">
  <img alt="Lizenz: MIT" src="https://img.shields.io/badge/Lizenz-MIT-blue">
  <img alt="Frei nutzbar / free to use" src="https://img.shields.io/badge/Frei%20nutzbar-free-brightgreen">
  <img alt="Keine Lizenzsperre / no license lock" src="https://img.shields.io/badge/Keine%20Lizenzsperre-no%20license%20lock-brightgreen">
  <img alt="Port 40120" src="https://img.shields.io/badge/Port-40120-blue">
</p>

<p align="center"><b><a href="#deutsch">🇩🇪 Deutsch</a> · <a href="#english">🇬🇧 English</a> · <a href="https://github.com/GamingBigD/Cloudpanel-/releases">Download</a></b></p>

<p align="center">
  <img src="docs/screenshots/login-desktop-deutsch.png" alt="CloudCore Panel – Login" width="900">
</p>

| Dashboard | Admins | Diagnose |
| :---: | :---: | :---: |
| <img src="docs/screenshots/dashboard-handy-app-karten.png" alt="Dashboard Handy" width="260"> | <img src="docs/screenshots/admins-handy.png" alt="Admins Handy" width="260"> | <img src="docs/screenshots/diagnose-handy.png" alt="Diagnose Handy" width="260"> |

---

## Deutsch

**Frei nutzbar, keine Lizenzprüfung, keine Sperre** – das Panel läuft ohne Lizenzkey.

### Features

- 🎨 Kräftiges Blau, App-Karten-Dashboard, Handy-Navigation wie eine App
- 🇩🇪 Komplett Deutsch (949 Texte), Sprache in Einstellungen → Allgemein
- 🏷️ Branding: Servername, Logo und Panel-Farbe (Login, Dashboard, In-Game)
- 👥 Admins: Karten, Rollen, Rechte einzeln, Suche, Aktivität, letzter Login
- 🧩 Ressourcen: Status-Karten, Suche, Favoriten, Start/Stop/Restart, Fehler-Log
- 🩺 Diagnose: Status-Ampel, RAM/CPU/Festplatte/Netzwerk mit echten Werten
- 📄 CFG-Editor für alle `.cfg`, mit Backup, Fehlerprüfung, Secrets maskiert
- 📜 Server-Log: Suche, Fehler-/Warnung-Filter, Live-Pause, Download, Archiv
- 💬 Discord: Bot-Status, Kanal-Auswahl, Vorschau – kein Webhook nötig
- 🚫 8 deutsche Ban-Vorlagen (RDM, VDM, Fail RP, Cheating …)
- 🎮 In-Game-Menü `/cloudcore` mit blauem Glow-Rahmen, Deutsch
- 🔴 CloudCore Live: Team-Dienstplan, Gesundheits-Score, Wetter/Zeit im Spiel
- ⚡ RAM-optimiert (Panel ca. 304 → 217 MB), Login ohne PIN-Setup bei vorhandenen Admins

### Installation

1. [Release-ZIP herunterladen](https://github.com/GamingBigD/Cloudpanel-/releases) und entpacken
2. `monitor`-Ordner ersetzen: `alpine/opt/cfx-server/citizen/system_resources/monitor`
3. `txdata` behalten (Admins/Config bleiben), **kein** `ensure monitor` in die `server.cfg`
4. FXServer **ohne** `+exec` starten → Panel auf **Port 40120**
5. ⚠️ Nach FXServer-Artifact-Update wird `monitor` ersetzt – Backup machen / ZIP erneut einspielen

### Auto-Neustart nach Panel-Update

Nur wenn du im Panel **„Update + automatisch Neustart“** wählst, beendet sich FXServer/Panel mit speziellem **Exit-Code 75**. Normales Beenden (Exit 0) startet nicht neu.

- **systemd:** in der Unit `RestartForceExitStatus=75` eintragen (z. B. zusammen mit `Restart=on-failure`), danach `systemctl daemon-reload`. Achtung: Ein `screen`-Wrapper schluckt den Exit-Code (screen endet mit 0) – dann muss der Wrapper den Code des Servers weitergeben oder FXServer direkt als Hauptprozess laufen.
- **Docker:** Restart-Policy `on-failure` oder `unless-stopped`, damit Exit 75 neu startet.
- **Hosting:** Autostart/Restart bei Exit 75 aktivieren, sonst „Update ohne Neustart“ wählen und selber starten.

### Keine 502-Seite beim Neustart (nginx)

Läuft das Panel hinter einer Domain mit nginx, zeigt nginx beim Neustart sonst kurz **502 Bad Gateway**. Dafür liegt eine fertige Neustart-Seite bei – sie lädt automatisch neu, sobald das Panel wieder da ist.

**Linux – automatisch mit Install-Script (empfohlen):**

```bash
sudo bash monitor/docs/nginx/install-restart-page.sh --domain panel.example.de
```

Domain anpassen (Pfad ab dem FXServer-Ordner mit `monitor/` darin). Das Script fragt sonst nach der Domain, findet die nginx-Site selbst, macht ein **Backup**, kopiert die Seite, trägt das Snippet in den HTTPS-`server { }`-Block ein, testet mit `nginx -t`, lädt nginx neu und macht bei Fehlern ein **Rollback**. Mehrfach ausführen ist ok (idempotent). Erst nur ansehen: `--dry-run` anhängen. Der Befehl steht auch im Panel unter Einstellungen → Update mit Kopieren-Button.

**Von Hand (Alternative):**

1. `docs/nginx/cloudcore-panel-restart.html` nach `/var/www/cloudcore-panel/` kopieren (Ordner ggf. anlegen)
2. Inhalt von `docs/nginx/cloudcore-panel-restart.nginx.conf` in den HTTPS-`server { }`-Block der Panel-Domain einfügen (`error_page 502 503 504 …`)
3. `nginx -t && systemctl reload nginx`

**Windows:** Kein nginx nötig – Panel direkt über Port 40120 öffnen, der Browser wartet beim Neustart einfach. Mit Reverse-Proxy (IIS/Apache) `cloudcore-panel-restart.html` als Fehlerseite für 502/503/504 eintragen.

**Docker:** Restart-Policy `on-failure`/`unless-stopped` (Exit-Code 75). Läuft nginx als eigener Container davor, Script dort ausführen oder Snippet + HTML aus `docs/nginx/` ins nginx-Volume kopieren und `error_page 502 503 504` setzen.

Komplettes Beispiel: `docs/nginx/cloudcore-panel.example.nginx.conf`. Die Dateien liegen auch in der Release-ZIP unter `monitor/docs/nginx/`. Direkt über Port 40120 (ohne nginx) gibt es keine 502-Seite, der Browser wartet einfach.

### Links

- [Releases / Download](https://github.com/GamingBigD/Cloudpanel-/releases)
- [Issues / Feedback](https://github.com/GamingBigD/Cloudpanel-/issues)
- [CloudCore Systems](https://cloudcore-systems.de)
- [txAdmin (Basis)](https://github.com/tabarra/txAdmin)

---

## English

**Free to use, no license check, no lock** – the panel runs without a license key.

### Features

- 🎨 Strong blue, app-card dashboard, mobile navigation like an app
- 🇩🇪 Fully German UI (949 texts), language in Settings → General
- 🏷️ Branding: server name, logo and panel color (login, dashboard, in-game)
- 👥 Admins: cards, roles, individual permissions, search, activity, last login
- 🧩 Resources: status cards, search, favorites, start/stop/restart, error log
- 🩺 Diagnostics: status traffic light, RAM/CPU/disk/network with real values
- 📄 CFG editor for every `.cfg`, with backup, error checks, masked secrets
- 📜 Server log: search, error/warning filters, live pause, download, archive
- 💬 Discord: bot status, channel picker, preview – no webhook needed
- 🚫 8 German ban templates (RDM, VDM, Fail RP, cheating …)
- 🎮 In-game menu `/cloudcore` with blue glow frame, German
- 🔴 CloudCore Live: team roster, health score, in-game weather/time
- ⚡ RAM optimized (panel approx. 304 → 217 MB), login without PIN setup for existing admins

### Installation

1. [Download the release ZIP](https://github.com/GamingBigD/Cloudpanel-/releases) and unzip it
2. Replace the `monitor` folder: `alpine/opt/cfx-server/citizen/system_resources/monitor`
3. Keep `txdata` (admins/config stay), **no** `ensure monitor` in `server.cfg`
4. Start FXServer **without** `+exec` → panel on **port 40120**
5. ⚠️ FXServer artifact updates replace `monitor` – keep a backup / re-apply the ZIP

### Auto-restart after panel update

Only if you choose **update + auto-restart** in the panel does FXServer/panel exit with special **exit code 75**. Normal exit (0) does not restart.

- **systemd:** add `RestartForceExitStatus=75` to the unit (e.g. with `Restart=on-failure`), then `systemctl daemon-reload`. Note: a `screen` wrapper swallows the exit code (screen exits 0) – the wrapper must forward the server exit code, or FXServer must be the main process.
- **Docker:** restart policy `on-failure` or `unless-stopped` so exit 75 restarts.
- **Hosting:** enable restart on exit 75, otherwise choose update without restart and start manually.

### No 502 page during restart (nginx)

If the panel runs behind a domain with nginx, nginx otherwise shows a short **502 Bad Gateway** during restart. A ready-made restart page is included – it auto-reloads as soon as the panel is back.

**Linux – automatic install script (recommended):**

```bash
sudo bash monitor/docs/nginx/install-restart-page.sh --domain panel.example.de
```

Use your domain (path from the FXServer folder containing `monitor/`). The script asks for the domain if omitted, finds the nginx site itself, makes a **backup**, copies the page, inserts the snippet into the HTTPS `server { }` block, tests with `nginx -t`, reloads nginx and **rolls back** on errors. Safe to run multiple times (idempotent). Preview only: append `--dry-run`. The command is also in the panel under Settings → Update with a copy button.

**Manual (alternative):**

1. Copy `docs/nginx/cloudcore-panel-restart.html` to `/var/www/cloudcore-panel/` (create the folder if needed)
2. Put the contents of `docs/nginx/cloudcore-panel-restart.nginx.conf` into the HTTPS `server { }` block of your panel domain (`error_page 502 503 504 …`)
3. `nginx -t && systemctl reload nginx`

**Windows:** no nginx needed – open the panel directly on port 40120, the browser simply waits during restart. With a reverse proxy (IIS/Apache), register `cloudcore-panel-restart.html` as the error page for 502/503/504.

**Docker:** restart policy `on-failure`/`unless-stopped` (exit code 75). If nginx runs as its own container in front, run the script there or copy snippet + HTML from `docs/nginx/` into the nginx volume and set `error_page 502 503 504`.

Full example: `docs/nginx/cloudcore-panel.example.nginx.conf`. The files are also in the release ZIP under `monitor/docs/nginx/`. Directly via port 40120 (no nginx) there is no 502 page, the browser simply waits.

### Links

- [Releases / Download](https://github.com/GamingBigD/Cloudpanel-/releases)
- [Issues / Feedback](https://github.com/GamingBigD/Cloudpanel-/issues)
- [CloudCore Systems](https://cloudcore-systems.de)
- [txAdmin (base)](https://github.com/tabarra/txAdmin)

---

**Lizenz / License:** [MIT](LICENSE) · basiert auf / based on [txAdmin](https://github.com/tabarra/txAdmin) · © CloudCore Systems
