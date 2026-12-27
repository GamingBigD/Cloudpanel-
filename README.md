<p align="center">
  <img src="docs/screenshots/login-desktop-deutsch.png" alt="CloudCore Panel – Login" width="900">
</p>

<h1 align="center">CloudCore Panel</h1>

<p align="center">
  <b>Deutsches FiveM-/RedM-Server-Panel in kräftigem Blau · German FiveM/RedM server panel in strong blue</b><br>
  App-Karten, Handy-Navigation, Admins, Ressourcen, Diagnose, Discord und CloudCore-Seite –<br>
  als Fork von <a href="https://github.com/tabarra/txAdmin">txAdmin</a> (MIT) · fork of txAdmin (MIT).
</p>

<p align="center">
  <img alt="Lizenz: MIT" src="https://img.shields.io/badge/Lizenz-MIT-blue">
  <img alt="Panel frei nutzbar / free to use" src="https://img.shields.io/badge/Panel-frei%20nutzbar%20%2F%20free-brightgreen">
  <img alt="Keine Lizenzsperre / no license lock" src="https://img.shields.io/badge/Keine%20Lizenzsperre-no%20license%20lock-brightgreen">
  <img alt="Sprache: Deutsch / English" src="https://img.shields.io/badge/Sprache-Deutsch%20%2F%20English-blue">
  <img alt="Port 40120" src="https://img.shields.io/badge/Port-40120-blue">
</p>

<p align="center"><b><a href="#deutsch">🇩🇪 Deutsch</a> · <a href="#english">🇬🇧 English</a></b></p>

---

## Deutsch

> **Frei nutzbar, keine Lizenzsperre:** Das CloudCore Panel basiert auf txAdmin und steht unter der
> [MIT-Lizenz](LICENSE). Es gibt **keine Lizenzprüfung und keine Sperre** – das Panel läuft ohne
> Lizenzkey. CloudCore Support & Updates sind optional und ändern daran nichts.

### Screenshots

| Login (Handy) | Dashboard (App-Karten) | Admins |
| :---: | :---: | :---: |
| <img src="docs/screenshots/login-handy.png" alt="Login Handy Deutsch" width="260"> | <img src="docs/screenshots/dashboard-handy-app-karten.png" alt="Dashboard Handy App-Karten" width="260"> | <img src="docs/screenshots/admins-handy.png" alt="Admins Handy" width="260"> |

| Ressourcen | Diagnose | Discord-Einstellungen |
| :---: | :---: | :---: |
| <img src="docs/screenshots/ressourcen-handy.png" alt="Ressourcen Handy" width="260"> | <img src="docs/screenshots/diagnose-handy.png" alt="Diagnose Handy" width="260"> | <img src="docs/screenshots/discord-handy.png" alt="Discord Einstellungen Handy" width="260"> |

| Einstellungen (Branding) | Ban-Vorlagen | In-Game-Menü |
| :---: | :---: | :---: |
| <img src="docs/screenshots/einstellungen-handy.png" alt="Einstellungen Handy" width="260"> | <img src="docs/screenshots/ban-vorlagen-handy.png" alt="Ban-Vorlagen Handy" width="260"> | <img src="docs/screenshots/ingame-rahmen-blau.png" alt="In-Game Panel blauer Rahmen" width="260"> |

| CFG-Editor | Server-Protokoll | RAM-Optimierung |
| :---: | :---: | :---: |
| <img src="docs/screenshots/cfg-editor-handy.png" alt="CFG-Editor Handy" width="260"> | <img src="docs/screenshots/server-log-handy.png" alt="Server-Protokoll Handy" width="260"> | <img src="docs/screenshots/ram-optimierung.png" alt="RAM Vergleich" width="320"> |

| Verlauf (Admin-Aktionen) | Handy-Widgets | Allowlist |
| :---: | :---: | :---: |
| <img src="docs/screenshots/verlauf-handy.png" alt="Verlauf Admin-Aktionen Handy" width="260"> | <img src="docs/screenshots/widgets-handy.png" alt="Handy-Widgets Startseite" width="260"> | <img src="docs/screenshots/allowlist-handy.png" alt="Allowlist Handy" width="260"> |

| Server-Setup | Recipe-Deployer | CloudCore Live |
| :---: | :---: | :---: |
| <img src="docs/screenshots/setup-handy.png" alt="Server-Setup Handy" width="260"> | <img src="docs/screenshots/deployer-handy.png" alt="Recipe-Deployer Handy" width="260"> | <img src="docs/screenshots/live-handy.png" alt="CloudCore Live Handy" width="260"> |

### Features

#### CloudCore-Erweiterungen
- **Kräftiges Blau & App-Karten:** Dashboard mit Hero-Karte und App-Kacheln
  (Konsole / Spieler / Einstellungen / Verlauf) statt großer Kästen.
- **Komplett Deutsch:** Über 900 übersetzte Texte – Login, Übersicht, Spieler, Konsole,
  Einstellungen, Dialoge, Fehlermeldungen und Handy-Navigation. Deutsch ist Standard,
  die Sprache wird in **Einstellungen → Allgemein → Sprache** gewählt (keine Flaggen oben).
- **Verlauf Admin-Aktionen:** Suche, Kategorie-Filter (Login / Spieler / Server /
  Einstellungen), Admin-Filter, Download – IP-Adressen werden nicht gezeigt;
  Spieler-Verlauf (Warnungen & Bans) bleibt darunter.
- **Handy-Widgets:** Spieler online, Server-Status, RAM, CPU-Last, Festplatte,
  Fehler im Log und letzte Admin-Aktionen auf der Startseite – ein-/ausblendbar.
- **Handy wie eine App:** Bottom-Navigation, ohne Zoomen lesbar, PC-Ansicht bleibt erhalten.
- **Branding in Einstellungen → Allgemein:** Servername, Logo-Upload und Panel-Farbe
  (8 Farbkreise + eigener Farbpicker, Live-Vorschau). Wirkt auf Login, Dashboard und
  In-Game-Menü; „© CloudCore Systems · basiert auf txAdmin (MIT)“ bleibt klein sichtbar.
- **Admins-Seite neu:** Admin-Karten mit Rolle (Master / Administrator / Moderator / Support /
  Individuell), Suche und Rollen-Filter, Rechte einzeln als deutsche Chips,
  Rollen-Vorlagen im Bearbeiten-Dialog, Aktivität aus dem echten Admin-Log,
  letzter Login (Datum, Methode, Anzahl) und ehrlicher Sicherheits-Status
  („Cfx-Login verknüpft“ oder „Nur Passwort“ – kein Fake-2FA).
- **Ressourcen-Seite neu:** Karten mit Status (Läuft / Gestoppt / Startet / Fehler),
  Suche, Filter, Favoriten (Stern), Start / Stop / Restart mit Bestätigung,
  Fehler-Log pro Resource. Ehrlich: kein Fake-RAM/CPU pro Resource – echte Server-Werte
  oben, pro Karte Startzeit und Ordnergröße.
- **Diagnose-Seite verbessert:** Status-Ampel, RAM-/CPU-/Festplatten-/Netzwerk-Karten
  mit Balken und echten Werten, Fehler & Hinweise und deutsche Tipps –
  alle bisherigen Diagnose-Abschnitte bleiben darunter vorhanden. Netzwerk misst
  Download/Upload echt über die Kernel-Zähler (Interface + Zustand, keine IP)
  und aktualisiert sich alle 5 Sekunden.
- **Discord-Einstellungen verbessert:** Bot-Status-Karte, nummerierte Gruppen
  (Bot-Zugang, Kanal & Test, Status-Nachricht, Rollen & Whitelist),
  Testnachricht über den Bot (kein Webhook nötig), Kanal-Dropdown, deutsche Nachrichten-Vorschau,
  Rollen-Chips zum Kopieren der Rollen-ID. Token wird nie im Klartext gezeigt.
- **CFG-Editor für alle .cfg:** erkennt automatisch jede `.cfg` im Server-Datenpfad
  (server.cfg, permissions.cfg, voice.cfg …), Liste mit Suche, Editor mit Farben und
  Zeilennummern, Backup vor jedem Speichern, Fehlerprüfung (Anführungszeichen,
  fehlende exec-Dateien, `ensure monitor`-Warnung), Secret-Werte maskiert,
  Handy-tauglich, Recht `server.cfg.editor`.
- **Server-Protokoll verbessert:** Suche, Fehler-/Warnung-/Info-Filter mit Zählern,
  Typ-Filter (Beitritt, Chat, Tod, Menü, Explosionen, Befehle, System), Live mit
  Pause, Verlauf (älter/neuer), Ansicht leeren, Download der gefilterten Einträge
  und Archiv (max. 14 Tage) – alles Bisherige bleibt, Deutsch, Handy, Panel-Farbe.
- **Allowlist sortiert:** Anfragen und Freigaben als Karten auf Deutsch, Suche, Seitenwechsel, Freigeben/Ablehnen und Freigabe hinzufügen/entfernen — alle bisherigen Funktionen, Handy-tauglich, folgt der Panel-Farbe.
- **Recipe-Deployer sortiert:** Steps 1 bis 4 bleiben (Vorlage prüfen, Parameter eingeben, Vorlage ausführen, server.cfg konfigurieren) — Auswahl, Datenbank-Optionen, eigene Variablen, Fortschritt/Log und Abbrechen wie bisher, nur nativ statt Legacy-Iframe, Deutsch, Handy-tauglich, folgt der Panel-Farbe. Läuft kein Deployer, zeigt die Seite den aktuellen Stand mit Serverdaten-Ordner und CFG, ohne Config oder Verzeichnis zu ändern.
- **CloudCore Live (`/live`, Realtime alle 3 Sekunden):** Team-Dienstplan mit Online-Status im Spiel (ID-/Name-Abgleich), Server-Gesundheit-Score 0–100 aus echten Werten (Server, RAM, CPU-Last, Festplatte, Fehler im Log, Abzüge transparent), Wetter & Zeit im Spiel steuern (14 Wetter, Uhrzeit, Zeit einfrieren, Übernahme alle 2 Sekunden, Bestätigung mit Spielerzahl) – Deutsch, Handy, Panel-Farbe, keine Fake-Werte.
- **Server-Setup sortiert:** Ersteinrichtung als native Seite statt Legacy-Iframe — 5 Schritte (Servername, Art der Einrichtung, Vorlage/Pfad, Daten-Speicherort/CFG, Fertig) als Karten auf Deutsch mit Fortschrittsbalken, alle bisherigen Optionen (beliebte Vorlagen, vorhandene Serverdaten, Vorlage per URL, eigene Vorlage), Handy-tauglich, folgt der Panel-Farbe. Ist der Server schon eingerichtet, zeigt die Seite den aktuellen Stand.
- **Ban-Vorlagen auf Deutsch:** 8 Standard-Vorlagen (RDM, VDM, Fail RP, Beleidigung,
  Bugusing, Cheating, Werbung, Combat Logging) mit Zeiten – greifen nur, wenn noch
  keine eigenen Vorlagen gespeichert sind; vorhandene werden nie überschrieben.
- **CloudCore-Seite (`/cloudcore`):** Console Pro / Logs mit Suche und Fehler-Filtern,
  Wirtschaft (Cash / Bank / Schwarzgeld, reichste Spieler), Live-Karte,
  Performance (CPU / RAM / Spieler mit Verlauf) und Whitelist-Link.
- **In-Game-Menü:** `/cloudcore` und `/cpanel` öffnen das Admin-Menü im Spiel –
  mit kräftig blauem Glow-Rahmen, Karten und CloudCore-Branding, komplett Deutsch.
- **Performance-optimiert:** keine Source-Map im Live-Build, Polling mit Pause bei
  verstecktem Tab und In-Flight-Schutz, JSON-Cache, Logs nur als Tail lesen,
  begrenzte Console-Buffer und Graphen-Historie, Core-Bundle stärker minifiziert
  (**6,75 MB → 5,21 MB**), Panel-App-Chunk nur **0,60 MB** (Vendor-Chunk bleibt
  immutable im Browser-Cache), gehashte Assets mit 1-Jahr-Cache, gzip-9.
  Gemessen auf dem Live-Server: Panel ca. **304 MB → 217 MB** RSS (frisch nach
  Neustart), Server gesamt ca. **1338 MB → 1232 MB**, Panel-Antwort ca. 2 ms lokal.
- **Login:** Benutzername/Passwort oder „Mit Cfx.re anmelden“.
  Bestehende txAdmin-Konten aus `txdata/admins.json` werden übernommen –
  kein neues PIN-Setup nötig, wenn schon ein Master existiert.

#### txAdmin-Basis (unverändert enthalten)
- Server per Recipe in unter 60 Sekunden deployen ([docs/recipe.md](docs/recipe.md))
- Server und Resources starten / stoppen / neustarten
- Volles In-Game-Admin-Menü: NoClip, God, Teleport, Fahrzeuge, Heilen, Ankündigungen,
  Spieler-IDs, Spieler suchen, Go To / Bring / Spectate / Freeze, Ban / Warn / DM
- Zugriffskontrolle: Cfx.re- oder Passwort-Login, Admin-Rechtesystem
  ([docs/permissions.md](docs/permissions.md)), Aktions-Logging
- Discord-Integration: Status-Embed, Whitelist- und Spielerinfo-Befehle
- Monitoring: Auto-Restart bei Crash/Hang, CPU-/RAM-Anzeige, Live-Konsole mit Suche,
  Performance-Graphen, Server-Aktivitätslog
- Spieler-Manager: Warn-/Ban-System, Whitelist, Notizen, Spielzeit, eigene Spieler-Datenbank
  (kein MySQL nötig)
- Geplante Neustarts mit Warnungen ([docs/events.md](docs/events.md))
- `server.cfg`-Editor mit Validierung, Echtzeit-Spielerliste

### Installation

Das Panel läuft wie txAdmin als **`monitor`-Resource** direkt im FXServer.
Es wird **nichts** in die `server.cfg` eingetragen – kein `ensure monitor`.

#### Voraussetzungen
- FXServer (FiveM oder RedM), Linux oder Windows
- Freier TCP-Port **40120** (Panel), Game-Port wie gewohnt (z. B. 30120)

#### Schritte
1. **Backup machen:** alten `monitor`-Ordner und `txdata` sichern, Server stoppen
   (am besten, wenn keine Spieler online sind).
2. **Monitor ersetzen:** den gebauten Panel-Ordner an die Stelle des alten `monitor` kopieren:
   ```text
   <fxserver>/citizen/system_resources/monitor
   ```
   Beispiel Linux:
   ```text
   /home/FiveM/server/alpine/opt/cfx-server/citizen/system_resources/monitor
   ```
3. **txdata behalten:** `txdata/admins.json` (Admin-Konten) und
   `txdata/default/config.json` (Server-Auswahl, Sprache `de`) bleiben bestehen.
   Existiert schon ein Master-Konto, kommt **kein** PIN-Setup.
   Nur bei komplett neuer Installation zeigt das Panel die PIN-Ersteinrichtung.
4. **FXServer ohne `+exec` starten**, damit die native Monitor-Komponente das Panel startet:
   ```bash
   # richtig: ohne +exec server.cfg
   ./run.sh
   ```
   Das Panel startet dann selbst den Game-Server mit der gewählten `server.cfg`.
5. **Panel öffnen:**
   ```text
   http://<server-ip>:40120
   ```
   Mit Master-Konto (Benutzername/Passwort) oder Cfx.re einloggen.

> **Wichtig bei FXServer-Updates:** Ein Artifact-Update kann den `monitor`-Ordner
> durch das Standard-txAdmin ersetzen. Lege deshalb eine Backup-Kopie des
> CloudCore-`monitor` außerhalb des FXServer-Ordners ab und stelle sie nach
> einem Update wieder her.

#### Konfiguration
- Die meisten Einstellungen stehen im Panel unter **Einstellungen**
  (Sprache, Servername, Logo und Panel-Farbe unter Allgemein).
- Port/Interface und `txData`-Pfad lassen sich über `TXHOST_*`-Umgebungsvariablen
  setzen, siehe [docs/env-config.md](docs/env-config.md).
  Standard-Port ist **40120** (`TXHOST_TXA_PORT`).
- Server-Events für eigene Resources: [docs/events.md](docs/events.md)

#### Aus dem Quellcode bauen
```bash
git clone https://github.com/GamingBigD/Cloudpanel-.git
cd Cloudpanel-
npm install
npm run build
```
Der Build landet in `dist/` und wird als `monitor`-Ordner deployt
(siehe [docs/development.md](docs/development.md)).

### Support & Updates (optional)
Das Panel ist frei und ohne Lizenzkey nutzbar. Wer möchte, bekommt über
[CloudCore Systems](https://cloudcore-systems.de) optional Support, Hilfe bei der
Einrichtung und Update-Hinweise. Das ist ein Zusatzangebot – ohne Support läuft
das Panel genauso weiter.

---

## English

> **Free to use, no license lock:** The CloudCore Panel is based on txAdmin and licensed under
> [MIT](LICENSE). There is **no license check and no lock** – the panel runs without a license
> key. CloudCore support & updates are optional and don't change that.

### Screenshots

| Login (mobile) | Dashboard (app cards) | Admins |
| :---: | :---: | :---: |
| <img src="docs/screenshots/login-handy.png" alt="Login mobile" width="260"> | <img src="docs/screenshots/dashboard-handy-app-karten.png" alt="Dashboard mobile app cards" width="260"> | <img src="docs/screenshots/admins-handy.png" alt="Admins mobile" width="260"> |

| Resources | Diagnostics | Discord settings |
| :---: | :---: | :---: |
| <img src="docs/screenshots/ressourcen-handy.png" alt="Resources mobile" width="260"> | <img src="docs/screenshots/diagnose-handy.png" alt="Diagnostics mobile" width="260"> | <img src="docs/screenshots/discord-handy.png" alt="Discord settings mobile" width="260"> |

| Settings (branding) | Ban templates | In-game menu |
| :---: | :---: | :---: |
| <img src="docs/screenshots/einstellungen-handy.png" alt="Settings mobile" width="260"> | <img src="docs/screenshots/ban-vorlagen-handy.png" alt="Ban templates mobile" width="260"> | <img src="docs/screenshots/ingame-rahmen-blau.png" alt="In-game panel blue frame" width="260"> |

| History (admin actions) | Mobile widgets | Allowlist |
| :---: | :---: | :---: |
| <img src="docs/screenshots/verlauf-handy.png" alt="History admin actions mobile" width="260"> | <img src="docs/screenshots/widgets-handy.png" alt="Mobile widgets home" width="260"> | <img src="docs/screenshots/allowlist-handy.png" alt="Allowlist mobile" width="260"> |

| Server setup | Recipe deployer | CloudCore Live |
| :---: | :---: | :---: |
| <img src="docs/screenshots/setup-handy.png" alt="Server setup mobile" width="260"> | <img src="docs/screenshots/deployer-handy.png" alt="Recipe deployer mobile" width="260"> | <img src="docs/screenshots/live-handy.png" alt="CloudCore Live mobile" width="260"> |

### Features

#### CloudCore additions
- **Strong blue & app cards:** dashboard with hero card and app tiles
  (console / players / settings / history) instead of big boxes.
- **Fully German UI:** 900+ translated strings – login, dashboard, players, console,
  settings, dialogs, error messages and mobile navigation. German is the default;
  the language is chosen in **Settings → General → Language** (no flags on top).
- **Admin action history:** search, category filters (login / players / server /
  settings), admin filter, download – IP addresses are never shown; the player
  history (warnings & bans) remains below.
- **Mobile widgets:** players online, server status, RAM, CPU load, disk, log
  errors and latest admin actions on the home page – toggleable.
- **Mobile like an app:** bottom navigation, readable without zooming, desktop view kept.
- **Branding in Settings → General:** server name, logo upload and panel color
  (8 color circles + custom color picker, live preview). Applies to login, dashboard and
  the in-game menu; "© CloudCore Systems · based on txAdmin (MIT)" stays visible in small print.
- **New admins page:** admin cards with role (master / administrator / moderator / support /
  custom), search and role filter, individual permissions as German chips, role templates
  in the edit dialog, activity from the real admin log, last login (date, method, count)
  and an honest security status ("Cfx login linked" or "password only" – no fake 2FA).
- **New resources page:** cards with status (running / stopped / starting / error),
  search, filters, favorites (star), start / stop / restart with confirmation,
  per-resource error log. Honest: no fake RAM/CPU per resource – real server values
  on top, start time and folder size per card.
- **Improved diagnostics page:** status traffic light, RAM/CPU/disk/network cards
  with bars and real values, errors & hints and German tips –
  all previous diagnostics sections remain below. Network measures real
  download/upload via kernel counters (interface + state, no IP)
  and refreshes every 5 seconds.
- **Improved Discord settings:** bot status card, numbered groups
  (bot access, channel & test, status message, roles & whitelist),
  bot test message (no webhook needed), channel dropdown, German message preview,
  role chips to copy role IDs. Token is never shown in plain text.
- **CFG editor for every .cfg:** auto-detects any `.cfg` in the server data path
  (server.cfg, permissions.cfg, voice.cfg …), searchable list, editor with syntax
  colors and line numbers, backup before every save, error checks (quotes, missing
  exec files, `ensure monitor` warning), secret values masked, mobile-friendly,
  `server.cfg.editor` permission.
- **Improved server log:** search, error/warning/info filters with counters,
  type filters (joins, chat, deaths, menu, explosions, commands, system), live
  with pause, history (older/newer), clear view, download of filtered entries
  and archive (max. 14 days) – everything previous remains, German, mobile, panel color.
- **Tidy allowlist:** requests and approvals as German cards, search, pagination, approve/deny and add/remove approvals — all existing functions, mobile-friendly, follows the panel color.
- **Tidy recipe deployer:** steps 1 to 4 remain (review recipe, input parameters, run recipe, configure server.cfg) — selection, database options, custom variables, progress/log and cancel as before, just native instead of the legacy iframe, German, mobile-friendly, follows the panel color. If no deployer is running, the page shows the current state with data folder and CFG without changing config or directory.
- **CloudCore Live (`/live`, realtime every 3 seconds):** team roster/shift plan with in-game online status (ID/name match), server health score 0–100 from real values (server, RAM, CPU load, disk, log errors, transparent deductions), control in-game weather & time (14 weathers, clock, freeze time, applied every 2 seconds, confirmation with player count) – German, mobile, panel color, no fake values.
- **Tidy server setup:** first-time setup as a native page instead of the legacy iframe — 5 steps (server name, setup type, template/path, data location/CFG, finish) as German cards with a progress bar, all existing options (popular templates, existing server data, template via URL, custom template), mobile-friendly, follows the panel color. If the server is already set up, the page shows the current state.
- **German ban templates:** 8 default templates (RDM, VDM, fail RP, insults,
  bug abuse, cheating, advertising, combat logging) with durations – only applied
  when no custom templates are saved yet; existing ones are never overwritten.
- **CloudCore page (`/cloudcore`):** console pro / logs with search and error filters,
  economy (cash / bank / dirty money, richest players), live map,
  performance (CPU / RAM / players with history) and whitelist link.
- **In-game menu:** `/cloudcore` and `/cpanel` open the admin menu in game –
  strong blue glow frame, cards and CloudCore branding, fully German.
- **Performance-optimized:** no source map in the live build, polling pauses on
  hidden tabs with in-flight guard, JSON cache, logs read as tail only, capped
  console buffers and graph history, stronger core minification
  (**6.75 MB → 5.21 MB**), panel app chunk only **0.60 MB** (vendor chunk stays
  immutable in the browser cache), hashed assets cached for 1 year, gzip-9.
  Measured on the live server: panel approx. **304 MB → 217 MB** RSS (fresh after
  restart), server total approx. **1338 MB → 1232 MB**, panel response ~2 ms locally.
- **Login:** username/password or "Sign in with Cfx.re".
  Existing txAdmin accounts from `txdata/admins.json` are kept –
  no new PIN setup needed if a master already exists.

#### txAdmin base (included unchanged)
- Deploy a server via recipe in under 60 seconds ([docs/recipe.md](docs/recipe.md))
- Start / stop / restart server and resources
- Full in-game admin menu: noclip, god, teleport, vehicles, heal, announcements,
  player IDs, player search, go to / bring / spectate / freeze, ban / warn / DM
- Access control: Cfx.re or password login, admin permission system
  ([docs/permissions.md](docs/permissions.md)), action logging
- Discord integration: status embed, whitelist and player-info commands
- Monitoring: auto-restart on crash/hang, CPU/RAM display, live console with search,
  performance graphs, server activity log
- Player manager: warn/ban system, whitelist, notes, playtime, built-in player database
  (no MySQL needed)
- Scheduled restarts with warnings ([docs/events.md](docs/events.md))
- `server.cfg` editor with validation, real-time player list

### Installation

The panel runs like txAdmin as the **`monitor` resource** inside FXServer.
**Nothing** is written into `server.cfg` – no `ensure monitor`.

#### Requirements
- FXServer (FiveM or RedM), Linux or Windows
- Free TCP port **40120** (panel), game port as usual (e.g. 30120)

#### Steps
1. **Make a backup:** save the old `monitor` folder and `txdata`, stop the server
   (ideally while no players are online).
2. **Replace monitor:** copy the built panel folder over the old `monitor` location:
   ```text
   <fxserver>/citizen/system_resources/monitor
   ```
   Linux example:
   ```text
   /home/FiveM/server/alpine/opt/cfx-server/citizen/system_resources/monitor
   ```
3. **Keep txdata:** `txdata/admins.json` (admin accounts) and
   `txdata/default/config.json` (server selection, language `de`) stay in place.
   If a master account already exists, there is **no** PIN setup.
   Only a completely fresh install shows the PIN first-time setup.
4. **Start FXServer without `+exec`** so the native monitor component starts the panel:
   ```bash
   # correct: without +exec server.cfg
   ./run.sh
   ```
   The panel then starts the game server itself with the selected `server.cfg`.
5. **Open the panel:**
   ```text
   http://<server-ip>:40120
   ```
   Sign in with the master account (username/password) or Cfx.re.

> **Important for FXServer updates:** an artifact update can replace the `monitor` folder
> with stock txAdmin. Keep a backup copy of the CloudCore `monitor` outside the FXServer
> folder and restore it after an update.

#### Configuration
- Most settings live in the panel under **Settings**
  (language, server name, logo and panel color under General).
- Port/interface and `txData` path can be set via `TXHOST_*` environment variables,
  see [docs/env-config.md](docs/env-config.md). Default port is **40120** (`TXHOST_TXA_PORT`).
- Server events for your own resources: [docs/events.md](docs/events.md)

#### Build from source
```bash
git clone https://github.com/GamingBigD/Cloudpanel-.git
cd Cloudpanel-
npm install
npm run build
```
The build lands in `dist/` and is deployed as the `monitor` folder
(see [docs/development.md](docs/development.md)).

### Support & updates (optional)
The panel is free and works without a license key. If you want, [CloudCore Systems](https://cloudcore-systems.de)
offers optional support, setup help and update notes. That's an extra offer – without support
the panel keeps running just the same.

---

## Lizenz & Credits / License & Credits
- **CloudCore Panel** ist ein Fork von **[txAdmin](https://github.com/tabarra/txAdmin)**
  von André Tabarra und den txAdmin-Mitwirkenden. Alle txAdmin-Credits bleiben erhalten. /
  **CloudCore Panel** is a fork of **[txAdmin](https://github.com/tabarra/txAdmin)**
  by André Tabarra and the txAdmin contributors. All txAdmin credits remain.
- Lizenz / License: **[MIT](LICENSE)** – Copyright (c) 2019–2025 Take-Two Interactive Software, Inc.
  Nutzung, Änderung und Weitergabe sind unter den MIT-Bedingungen erlaubt;
  Copyright- und Lizenzhinweis müssen in Kopien enthalten bleiben. /
  Use, modification and redistribution are allowed under the MIT terms;
  copyright and license notices must remain in copies.
- ["Kick"-Button-Icons](https://www.flaticon.com/free-icon/users-avatar_8188385)
  von / by __SeyfDesigner__ ([flaticon.com](https://www.flaticon.com))
- Warn-Sounds ([1](https://freesound.org/people/Ultranova105/sounds/136756/) /
  [2](https://freesound.org/people/Ultranova105/sounds/136754/))
  von / by __Ultranova105__, [CC 3.0 BY](http://creativecommons.org/licenses/by/3.0/)
- [Ankündigungs-Sound / Announcement sound](https://freesound.org/people/IENBA/sounds/545495/)
  von / by __IENBA__, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Nachrichten-Sound / Message sound](https://freesound.org/people/Divinux/sounds/198414/)
  von / by __Divinux__, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
- Danke an alle, die zu txAdmin beigetragen haben – und an die Discord-Community
  für den Support. / Thanks to everyone who contributed to txAdmin – and to the
  Discord community for the support.
