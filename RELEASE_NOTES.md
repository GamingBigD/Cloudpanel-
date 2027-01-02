# CloudCore Panel v8.0.0-beta.14 🧪

🇩🇪 Deutsch unten · 🇬🇧 English below

---

## 🇩🇪 Deutsch

Vierzehnte öffentliche **Beta** vom **CloudCore Panel** — ein Fork von txAdmin mit kräftigem Blau, App-Karten und komplett deutscher Oberfläche. **Frei nutzbar, keine Lizenzprüfung, kein Lizenzkey, kein Abo, keine Sperre, Beta läuft nie ab** (MIT, txAdmin-Credits bleiben).

Basis: txAdmin 8.1.3. CloudCore hat eine eigene Versionsnummer (Beta.14).

### 🛠️ Neu in Beta.14
- **Install-Script gegen 502 (Linux)**: `docs/nginx/install-restart-page.sh` richtet die nginx-Neustart-Seite automatisch ein – Domain angeben oder abfragen lassen, nginx-Site wird gefunden, Backup, Seite kopieren, Snippet in den HTTPS-`server { }`-Block, `nginx -t`, Reload und Rollback bei Fehlern. Mehrfach ausführen ok (idempotent), `--dry-run` zeigt erst nur den Plan.
- **Hilfe direkt im Panel**: Einstellungen → Update hat jetzt den Abschnitt „Keine 502-Seite beim Neustart“ mit Install-Befehl und Kopieren-Button, dazu kurze Anleitung für Windows und Docker.
- **README erweitert**: Install-Script als empfohlener Weg (Deutsch/Englisch), Hand-Anleitung bleibt als Alternative, Windows-/Docker-Hinweise dazu.

### 🔄 Neu in Beta.13
- **Keine 502-Seite beim Neustart (für alle Nutzer)**: Fertige nginx-Neustart-Seite liegt bei (`docs/nginx/cloudcore-panel-restart.html`, auch in der ZIP unter `monitor/docs/nginx/`). Mit `error_page 502 503 504` sehen Nutzer beim Update/Neustart eine schöne Warteseite, die automatisch neu lädt, sobald das Panel wieder da ist – statt rohem „502 Bad Gateway“.
- **Anleitung + Beispiel**: README (Deutsch/Englisch) erklärt die Einrichtung in 3 Schritten, dazu Snippet `cloudcore-panel-restart.nginx.conf` und komplettes Beispiel `cloudcore-panel.example.nginx.conf`.
- **Hinweis im Panel**: Beim Auto-Neustart steht jetzt der Tipp zur nginx-Neustart-Seite direkt in der Update-Bestätigung.

### ⚙️ Neu in Beta.12
- **Update jetzt als Tab in den Einstellungen**: Update & Changelog ist kein eigener Menüpunkt mehr, sondern ein normaler Tab unter Einstellungen → Update, wie General/FXServer/Discord. Komplette Funktion bleibt: nur neuestes Changelog, zuklappbar, Update im Panel ausführen, Auto-Neustart mit Auswahl, Spielerwarnung und Countdown.
- **Alte Adresse leitet um**: `/update` geht automatisch zu `/settings#update`. Dashboard-Banner und Warnhinweis zeigen direkt in den Update-Tab. Sidebar-Eintrag Panel-Update entfernt.

### 🔄 Neu in Beta.11
- **Auto-Neustart Fix Exit-Code 75**: Gewollter Auto-Neustart endet jetzt mit Code 75 statt sauber/1. systemd mit `RestartForceExitStatus=75` startet dann neu, normales Beenden (0) nicht. Docker/Hosting Restart-Policy on-failure/unless-stopped. UI und README erklären die Einstellung, inkl. screen-Wrapper-Warnung (screen schluckt Exit-Code).

### 🔄 Neu in Beta.10
- **Neustart nötig wird klar angezeigt**: Ist eine neue Version schon installiert, läuft aber noch die alte, zeigt das Panel „Neustart nötig“ mit laufender und installierter Version.
- **Doppeltes Installieren gesperrt**: Dieselbe Version kann nicht zweimal installiert werden, das Backend prüft die Version auf der Platte.
- **Auto-Neustart mit Auswahl bleibt**: Update + automatisch Neustart oder ohne Neustart, Spielerwarnung, 30-Sekunden-Countdown, abbrechbar.

### 🔄 Neu in Beta.9
- **Auto-Neustart mit Auswahl**: Beim Update entscheidest du selber: „Update + automatisch Neustart“ oder „Update ohne Neustart“ (später selber neu starten). Sicher für andere Nutzer, nichts startet ungefragt neu.
- **Spielerwarnung und Countdown**: Sind Spieler online, warnt das Panel vorher. Auto-Neustart läuft mit 30-Sekunden-Countdown, Spieler werden im Spiel gewarnt, Neustart ist im Panel abbrechbar.
- **Ehrlich zum Host**: Auto-Neustart braucht Host-Autostart (systemd/Docker/Hosting), der den Server wieder startet. Ohne Autostart „ohne Neustart“ wählen und selber starten. Changelog wird beim Update mit eingefügt, nur neuestes Changelog, zuklappbar.

### 🧪 Neu in Beta.8
- **Test-Update fürs Panel**: Beta.8 war als Update von Beta.7 gedacht, damit das Update direkt im Panel getestet werden kann.
- **Klarer Test-Hinweis auf der Update-Seite** und nur neuestes Changelog, zuklappbar.

### 🛠️ Neu in Beta.7
- **Neuestes Changelog auf/zu klappbar**: Die Release-Karte lässt sich komplett zu- und wieder aufklappen (Button „Zuklappen/Aufklappen“), nur die neueste Version, keine alten Changelogs.
- **Update direkt im Panel ausführen**: „Jetzt updaten“ öffnet die Bestätigung im Panel, „Update jetzt ausführen“ startet echt Backup, Download von GitHub, SHA256-Prüfung, Installieren und Rollback bei Fehlern – nur Master/Administrator, danach Neustart-Hinweis.
- **Changelog wird beim Update mit eingefügt**: In Bestätigung, Fortschritt und nach dem Update steht der Changelog-Text der neuen Version direkt im Panel.
- **Design wie Vorschau Mischung 1+2**: Oben App-Store-Karte mit grünem Update-Button und Chips, darunter „Was ist neu?“-Karten und die Release-Karte, kräftiges Blau, Handy und PC.

### 📰 Neu in Beta.6
- **Nur neuestes Changelog im Panel**: Die Update-Seite zeigt nur noch das Changelog der neuesten Version. Alte Release-Karten und der Changelog-Verlauf sind raus – auch wenn kein Update verfügbar ist, steht dort nur die aktuelle neueste Version.
- **Alte Abschnitte werden ausgeblendet**: Aus den Release Notes wird im Panel nur der Abschnitt der neuesten Version angezeigt, ältere Beta-Abschnitte erscheinen nicht mehr. Das Backend schickt ebenfalls nur noch das neueste Changelog ans Panel.
- **Design bleibt Mischung 1+2**: Oben App-Store-Update-Karte mit „Was ist neu?“, Icons und Update-Fortschritt, darunter eine große Release-Karte der neuesten Version mit Neu/Fix/Verbessert-Chips und aufklappbaren Release Notes. Handy und PC lesbar, kräftiges Blau, sicher gerendert ohne fremdes HTML.

### 🎨 Neu in Beta.5
- **Update & Changelog neu gestaltet (App-Store + Release-Karten)**: Oben eine große Update-Karte mit installierter → neuer Version, „Was ist neu?“ mit Icons und großem Update-Button inklusive Fortschritts-Schritten (Backup, Download, SHA-Prüfung, Installieren, Neustart).
- **Release-Karten**: Jede Version als eigene Karte mit Neu/Fix/Verbessert-Chips, Kurzliste der Änderungen und aufklappbaren Release Notes direkt im Panel, sicher gerendert ohne fremdes HTML. Handy und PC lesbar, kräftiges Blau.

### 📰 Neu in Beta.4
- **Changelog direkt im Panel**: Die Update-Seite zeigt aktuelle und verfügbare Version plus Changelog-Verlauf mehrerer GitHub-Releases sauber gerendert im Panel, nicht nur auf GitHub. Handy und PC lesbar, sicher ohne fremdes HTML.

### 🚫 Neu in Beta.3
- **Falsches txAdmin-Update-Banner entfernt**: Der Vergleich mit Original-txAdmin zeigte fälschlich „Update auf 8.1.3“ an, obwohl die Fork-Basis schon txAdmin 8.1.3 ist. Banner und Konsolen-Warnung sind weg.
- **Nur CloudCore-Updates im Panel**: Panel-Updates kommen ausschließlich über die Panel-Update-Seite aus den offiziellen CloudCore-GitHub-Releases. Original-txAdmin nicht darüber installieren, sonst wird CloudCore überschrieben.
- **FXServer-Hinweis bleibt**: Bei neuem FXServer-Artifact warnt das Panel weiter und erinnert daran, CloudCore danach erneut einzuspielen, weil das Artifact den `monitor`-Ordner ersetzt.

### ⬇️ Neu in Beta.2
- **Panel-Update im Panel**: Update-Prüfung gegen die offiziellen CloudCore-GitHub-Releases, Banner auf dem Dashboard („CloudCore Panel Update verfügbar“), eigene Update-Seite.
- Update nur für Master/Administrator, mit Bestätigung.
- Ablauf: Backup vom alten `monitor`-Ordner, ZIP nur von offizieller GitHub-Release-URL laden, SHA256-Prüfung, Paket/Version validieren, Dateien ersetzen, Config/Admins/`txdata` bleiben, Fehler-Rollback, danach Neustart-Hinweis. Kein automatischer Server-Kill, nichts wird in die `server.cfg` eingetragen.
- **CloudCore Live** (`/live`, alle 3 Sekunden): Team-Dienstplan mit Online-Status im Spiel, Server-Gesundheits-Score 0–100 aus echten Werten, Wetter und Uhrzeit im Spiel steuern (14 Wetter, Zeit einfrieren, GTA-Reset).
- **Verlauf**: Admin-Aktionen mit Suche, Filtern und Download, dazu anpassbare Handy-Widgets auf dem Dashboard.
- **Allowlist** neu sortiert: offene Anfragen, Freigaben und Modus als deutsche Karten, alle Funktionen bleiben.
- **Server-Setup** neu sortiert: Schritte mit Fortschrittsbalken, alle Optionen und Prüfungen bleiben.
- **Recipe Deployer** neu sortiert: Steps 1 bis 4 bleiben (Vorlage prüfen, Parameter, ausführen, server.cfg).
- **Performance**: Panel-RAM frisch ca. 217 MB, App-Chunk 2,01 MB → 0,60 MB, Vendor-Chunk bleibt im Browser-Cache, sparsameres Polling.
- **Netzwerk-Diagnose gefixt**: echte Download-/Upload-Raten alle 5 Sekunden, ohne IP-Anzeige.
- CloudCore-Support-Seite entfernt, README kurz Deutsch/Englisch.

### ✨ Was CloudCore Panel seit Beta.1 kann

**Design & Sprache**
- Kräftiges Blau mit App-Karten statt txAdmin-Standard-Look, Dashboard mit Hero und App-Kacheln, Login im CloudCore-Branding.
- Komplett deutsche Oberfläche (949 deutsche Übersetzungen), Sprache nur in Einstellungen → Allgemein, Deutsch ist Standard.
- Servername, Logo-Upload und Panel-Farbe in Einstellungen → Allgemein einstellbar. © CloudCore Systems und „basiert auf txAdmin (MIT)“ bleiben klein sichtbar.
- Handy-Ansicht wie eine App: Bottom-Navigation, anpassbare Handy-Widgets, ohne Zoomen lesbar. PC-Ansicht normal breit.

**Dashboard & Live**
- Dashboard mit Server-Status, Spielern, Ressourcen und Schnellzugriff als App-Karten.
- Live-Karte mit Spielern auf der Karte.
- CloudCore Live (`/live`): Echtzeit alle 3 Sekunden, Team-Dienstplan, Gesundheits-Score, Wetter-/Uhrzeit-Steuerung.
- Wirtschaft-Seite mit Server-Wirtschaftsübersicht.
- Performance-Seite und Diagnose mit echten Werten (u. a. Netzwerk alle 5 Sekunden).

**Console, Logs & Verlauf**
- Console Pro mit Live-Konsole und Logs.
- Server-Log mit 14-Tage-Archiv.
- Admin-Aktionsverlauf mit Suche, Filtern und Download.

**Spieler, Admins & Sicherheit**
- Whitelist/Allowlist verbessert und sortiert, alle Schritte erhalten.
- Admins-Seite mit Rollen und Rechte-Chips.
- 8 deutsche Ban-Vorlagen.
- Discord-Einstellungen ohne Webhook: nur Bot-Token, Server-ID und Ankündigungs-Kanal.

**Ressourcen & Config**
- Ressourcen-Verwaltung mit Kategorien 1–6.
- CFG-Editor: erkennt alle `.cfg`-Dateien, Secrets werden maskiert angezeigt.
- Server-Setup und Recipe Deployer nur verbessert/sortiert, keine Schritte entfernt.

**In-Game**
- In-Game-Menü mit `/cloudcore` bzw. `/cpanel`, blauer Glow-Rahmen.

**Update & Installation**
- Kein `ensure monitor` in der `server.cfg` nötig, wie bei txAdmin/sxPanel. `monitor`-Ordner bleibt an seinem Ort.
- Updates direkt im Panel über GitHub-Releases (siehe Beta.2), Download auch direkt als ZIP von GitHub oder über cloudcore-systems.de.

### 📦 Installation
1. `cloudcore-panel-v8.0.0-beta.14-monitor.zip` herunterladen und entpacken
2. Den `monitor`-Ordner ersetzen: `alpine/opt/cfx-server/citizen/system_resources/monitor`
3. `txdata` behalten (Admins/Config bleiben), **kein** `ensure monitor` in die `server.cfg`
4. FXServer **ohne** `+exec` starten → Panel auf **Port 40120**
5. ⚠️ Nach FXServer-Artifact-Update wird `monitor` ersetzt — Backup machen / ZIP erneut einspielen oder Panel-Update nutzen

### 🧪 Ehrlich: noch offen
- Beta: Feedback und Fehler gern als GitHub-Issue.
- Echter Login mit Kunden-Zugangsdaten/Cfx und In-Game-Test (`/cloudcore`, `/cpanel`, Live-Karte, Wetter/Zeit) mit Spieler online sind auf dem eigenen Server noch nicht endgetestet.
- Discord-Bot in den Panel-Einstellungen ist deaktiviert/nicht eingerichtet; Kanal-Dropdown/Rollen erst mit Token + Server-ID und Bot online.

---

## 🇬🇧 English

Fourteenth public **beta** of the **CloudCore Panel** — a txAdmin fork with strong blue design, app cards and a fully German UI (language switch in Settings → General). **Free to use, no license check, no license key, no subscription, no lock, beta never expires** (MIT, txAdmin credits remain).

Base: txAdmin 8.1.3. CloudCore has its own version number (Beta.14).

### 🛠️ New in Beta.14
- **Anti-502 install script (Linux)**: `docs/nginx/install-restart-page.sh` sets up the nginx restart page automatically – pass or enter your domain, the nginx site is found, backup, copy page, insert snippet into the HTTPS `server { }` block, `nginx -t`, reload and rollback on errors. Safe to re-run (idempotent), `--dry-run` previews the plan.
- **Help inside the panel**: Settings → Update now has a “No 502 page during restart” section with the install command and copy button, plus short Windows and Docker guidance.
- **README extended**: install script as the recommended path (German/English), manual steps kept as alternative, Windows/Docker notes added.

### 🔄 New in Beta.13
- **No 502 page during restart (for all users)**: ready-made nginx restart page included (`docs/nginx/cloudcore-panel-restart.html`, also in the ZIP under `monitor/docs/nginx/`). With `error_page 502 503 504`, users see a nice waiting page during update/restart that auto-reloads as soon as the panel is back – instead of a raw “502 Bad Gateway”.
- **Guide + example**: README (German/English) explains setup in 3 steps, plus snippet `cloudcore-panel-restart.nginx.conf` and full example `cloudcore-panel.example.nginx.conf`.
- **Hint in the panel**: the auto-restart confirmation now mentions the nginx restart page tip.

### ⚙️ New in Beta.12
- **Update is now a Settings tab**: Update & changelog moved from its own menu entry to Settings → Update, like General/FXServer/Discord. Full function kept: newest changelog only, collapsible, in-panel update, auto-restart choice, player warning and countdown.
- **Old URL redirects**: `/update` goes to `/settings#update`; dashboard banner and warning link directly to the tab; sidebar entry removed.

### 🔄 New in Beta.11
- **Auto-restart fix exit code 75**: intentional auto-restart exits 75, systemd `RestartForceExitStatus=75` restarts, normal exit 0 does not. Docker/hosting restart policy on-failure/unless-stopped. UI/README explain setup incl. screen wrapper warning.

### 🔄 New in Beta.10
- **Restart needed shown clearly**: If a new version is installed but the old one still runs, the panel shows restart needed with running and installed versions.
- **Duplicate install blocked**: The same version cannot be installed twice; backend checks the on-disk version.
- **Auto-restart choice kept**: Update with auto-restart or without, player warning, 30s countdown, cancellable.

### 🔄 New in Beta.9
- **Auto-restart with choice**: You decide: "update + automatic restart" or "update without restart" (restart yourself later). Safe for other users, nothing restarts unasked.
- **Player warning and countdown**: Online players are warned in the panel and in game, 30-second countdown, cancellable in the panel.
- **Honest host note**: Auto-restart needs host autostart (systemd/Docker/hosting) to bring the server back. Without it, choose no-restart. Changelog inserted during update, newest only, collapsible.

### 🧪 New in Beta.8
- **Test update** from Beta.7 inside the panel, clear test hint, newest changelog only.

### 🛠️ New in Beta.7
- **Newest changelog collapsible**: The release card fully collapses and expands again, newest version only, no old changelogs.
- **Run updates inside the panel**: "Jetzt updaten" opens in-panel confirmation, "Update jetzt ausführen" really runs backup, GitHub download, SHA256 check, install and rollback on errors – master/admin only, restart notice afterwards.
- **Changelog inserted during update**: Confirmation, progress and post-update view show the new version changelog text directly in the panel.
- **Design like proposal mix 1+2**: App-store card with green update button and chips on top, "Was ist neu?" cards and release card below, strong blue, mobile and PC.

### 📰 New in Beta.6
- **Only the newest changelog in the panel**: The update page now shows only the changelog of the newest version. Old release cards and the changelog history are gone – even when no update is available, only the current newest version is shown.
- **Old sections are hidden**: The panel displays only the newest version's section from the release notes; older beta sections no longer appear. The backend also sends only the newest changelog to the panel.
- **Design stays mix 1+2**: App-store update card on top with "What's new?", icons and update progress, below it one large release card for the newest version with New/Fix/Improved chips and expandable release notes. Readable on mobile and PC, strong blue, safely rendered without foreign HTML.

### 🎨 New in Beta.5
- **Update & changelog redesigned (app store + release cards)**: A large update card on top with installed → new version, "What's new?" with icons and a big update button including progress steps (backup, download, SHA check, install, restart).
- **Release cards**: Every version as its own card with New/Fix/Improved chips, a short list of changes and expandable release notes directly in the panel, safely rendered without foreign HTML. Readable on mobile and PC, strong blue.

### 📰 New in Beta.4
- **Changelog directly in the panel**: The update page shows current and available version plus a changelog history of several GitHub releases, cleanly rendered in the panel, not only on GitHub. Readable on mobile and PC, safe without foreign HTML.

### 🚫 New in Beta.3
- **False txAdmin update banner removed**: Comparing against stock txAdmin falsely reported an "update to 8.1.3", although the fork base already is txAdmin 8.1.3. Banner and console warning are gone.
- **CloudCore updates only**: Panel updates come exclusively from the official CloudCore GitHub releases via the in-panel update page. Do not install stock txAdmin over it, or CloudCore will be overwritten.
- **FXServer notice kept**: The panel still warns about new FXServer artifacts and reminds you to re-apply CloudCore afterwards, because artifacts replace the `monitor` folder.

### ⬇️ New in Beta.2
- **In-panel updates**: Update check against the official CloudCore GitHub releases, dashboard banner ("CloudCore Panel Update verfügbar"), dedicated update page.
- Updates for master/admin only, with confirmation.
- Flow: backup of the old `monitor` folder, ZIP only from the official GitHub release URL, SHA256 verification, package/version validation, file replacement, config/admins/`txdata` preserved, rollback on errors, restart notice afterwards. No automatic server kill, nothing is written into `server.cfg`.
- **CloudCore Live** (`/live`, every 3 seconds): team roster with in-game online status, server health score 0–100 from real values, in-game weather and clock control (14 weather types, freeze time, GTA reset).
- **History**: admin actions with search, filters and download, plus customizable mobile dashboard widgets.
- **Allowlist** reorganized: open requests, approvals and mode as German cards, all functions kept.
- **Server setup** reorganized: steps with progress bar, all options and validations kept.
- **Recipe deployer** reorganized: steps 1 to 4 kept (review recipe, parameters, run, server.cfg).
- **Performance**: fresh panel RAM around 217 MB, app chunk 2.01 MB → 0.60 MB, vendor chunk stays in browser cache, lighter polling.
- **Network diagnostics fixed**: real download/upload rates every 5 seconds, no IP shown.
- CloudCore support page removed, short German/English README.

### ✨ What CloudCore Panel can do since Beta.1

**Design & language**
- Strong blue with app cards instead of the stock txAdmin look, dashboard with hero and app tiles, CloudCore-branded login.
- Fully German UI (949 German translations), language only in Settings → General, German is the default.
- Server name, logo upload and panel color in Settings → General. © CloudCore Systems and "based on txAdmin (MIT)" stay visible in small print.
- Mobile view like an app: bottom navigation, customizable mobile widgets, readable without zooming. Normal wide PC view.

**Dashboard & live**
- Dashboard with server status, players, resources and quick access as app cards.
- Live map with players on the map.
- CloudCore Live (`/live`): realtime every 3 seconds, team roster, health score, weather/clock control.
- Economy page with server economy overview.
- Performance page and diagnostics with real values (including network every 5 seconds).

**Console, logs & history**
- Console Pro with live console and logs.
- Server log with 14-day archive.
- Admin action history with search, filters and download.

**Players, admins & security**
- Whitelist/allowlist improved and reorganized, all steps kept.
- Admins page with roles and permission chips.
- 8 German ban templates.
- Discord settings without webhook: bot token, server ID and announcement channel only.

**Resources & config**
- Resource management with categories 1–6.
- CFG editor: detects all `.cfg` files, secrets are masked.
- Server setup and recipe deployer only improved/reorganized, no steps removed.

**In-game**
- In-game menu via `/cloudcore` or `/cpanel`, blue glow frame.

**Updates & installation**
- No `ensure monitor` in `server.cfg` needed, like txAdmin/sxPanel. The `monitor` folder stays in place.
- Updates directly in the panel via GitHub releases (see Beta.2), download also as ZIP from GitHub or via cloudcore-systems.de.

### 📦 Installation
1. Download and unzip `cloudcore-panel-v8.0.0-beta.14-monitor.zip`
2. Replace the `monitor` folder: `alpine/opt/cfx-server/citizen/system_resources/monitor`
3. Keep `txdata` (admins/config stay), **no** `ensure monitor` in `server.cfg`
4. Start FXServer **without** `+exec` → panel on **port 40120**
5. ⚠️ FXServer artifact updates replace `monitor` — keep a backup / re-apply the ZIP or use the in-panel update

### 🧪 Honestly: still open
- Beta: feedback and bugs welcome as GitHub issues.
- Real login with customer credentials/Cfx and in-game test (`/cloudcore`, `/cpanel`, live map, weather/clock) with a player online are not yet end-tested on our own server.
- The Discord bot in panel settings is disabled/not configured; channel dropdown/roles only with token + server ID and bot online.

---

**Lizenz / License:** MIT · basiert auf / based on [txAdmin](https://github.com/tabarra/txAdmin) · © CloudCore Systems
