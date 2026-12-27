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
CloudCore Support & Updates sind optional.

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

### Links

- [Releases / Download](https://github.com/GamingBigD/Cloudpanel-/releases)
- [Issues / Feedback](https://github.com/GamingBigD/Cloudpanel-/issues)
- [CloudCore Systems](https://cloudcore-systems.de)
- [txAdmin (Basis)](https://github.com/tabarra/txAdmin)

---

## English

**Free to use, no license check, no lock** – the panel runs without a license key.
CloudCore support & updates are optional.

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

### Links

- [Releases / Download](https://github.com/GamingBigD/Cloudpanel-/releases)
- [Issues / Feedback](https://github.com/GamingBigD/Cloudpanel-/issues)
- [CloudCore Systems](https://cloudcore-systems.de)
- [txAdmin (base)](https://github.com/tabarra/txAdmin)

---

**Lizenz / License:** [MIT](LICENSE) · basiert auf / based on [txAdmin](https://github.com/tabarra/txAdmin) · © CloudCore Systems
