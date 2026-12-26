<p align="center">
  <img src="docs/screenshots/login-desktop-deutsch.png" alt="CloudCore Panel – Login auf Deutsch" width="900">
</p>

<h1 align="center">CloudCore Panel</h1>

<p align="center">
  <b>Deutsches FiveM-/RedM-Server-Panel in kräftigem Blau</b><br>
  App-Karten, Handy-Navigation, Admins-Verwaltung und CloudCore-Zusatzseite –<br>
  als Fork von <a href="https://github.com/tabarra/txAdmin">txAdmin</a> (MIT).
</p>

<p align="center">
  <img alt="Lizenz: MIT" src="https://img.shields.io/badge/Lizenz-MIT-blue">
  <img alt="Panel frei nutzbar" src="https://img.shields.io/badge/Panel-frei%20nutzbar-brightgreen">
  <img alt="Keine Lizenzsperre" src="https://img.shields.io/badge/Keine-Lizenzsperre-brightgreen">
  <img alt="Sprache: Deutsch" src="https://img.shields.io/badge/Sprache-Deutsch-blue">
  <img alt="Port 40120" src="https://img.shields.io/badge/Port-40120-blue">
</p>

> **Frei nutzbar, keine Lizenzsperre:** Das CloudCore Panel basiert auf txAdmin und steht unter der
> [MIT-Lizenz](LICENSE). Es gibt **keine Lizenzprüfung und keine Sperre** – das Panel läuft ohne
> Lizenzkey. CloudCore Support & Updates sind optional und ändern daran nichts.

---

## Screenshots

| Dashboard (Handy, App-Karten) | Admins (Handy) | RAM-Optimierung |
| :---: | :---: | :---: |
| <img src="docs/screenshots/dashboard-handy-app-karten.png" alt="Dashboard Handy App-Karten" width="260"> | <img src="docs/screenshots/admins-handy.png" alt="Admins Handy" width="260"> | <img src="docs/screenshots/ram-optimierung.png" alt="RAM Vergleich" width="260"> |

## Features

### CloudCore-Erweiterungen
- **Kräftiges Blau & App-Karten:** Dashboard mit Hero-Karte und App-Kacheln
  (Konsole / Spieler / Einstellungen / Verlauf) statt großer Kästen.
- **Komplett Deutsch:** Über 900 übersetzte Texte – Login, Übersicht, Spieler, Konsole,
  Einstellungen, Dialoge, Fehlermeldungen und Handy-Navigation. Deutsch ist Standard,
  die Sprache wird in **Einstellungen → Allgemein → Sprache** gewählt (keine Flaggen oben).
- **Handy wie eine App:** Bottom-Navigation, ohne Zoomen lesbar, PC-Ansicht bleibt erhalten.
- **Admins-Seite neu:** Admin-Karten mit Rolle (Master / Administrator / Moderator / Support /
  Individuell), Suche und Rollen-Filter, Rechte einzeln als deutsche Chips,
  Rollen-Vorlagen im Bearbeiten-Dialog, Aktivität aus dem echten Admin-Log,
  letzter Login (Datum, Methode, Anzahl) und ehrlicher Sicherheits-Status
  („Cfx-Login verknüpft“ oder „Nur Passwort“ – kein Fake-2FA).
- **CloudCore-Seite (`/cloudcore`):** Console Pro / Logs mit Suche und Fehler-Filtern,
  Wirtschaft (Cash / Bank / Schwarzgeld, reichste Spieler), Live-Karte,
  Performance (CPU / RAM / Spieler mit Verlauf), Whitelist-Link, Logo-Upload und Servername.
- **In-Game-Menü:** `/cloudcore` und `/cpanel` öffnen das Admin-Menü im Spiel.
- **RAM-optimiert:** keine Source-Map im Live-Build, Polling mit Pause bei verstecktem Tab,
  JSON-Cache, Logs nur als Tail lesen, begrenzte Console-Buffer und Graphen-Historie.
  Gemessen auf dem Live-Server: Panel ca. **303 MB → 226 MB** RSS,
  Server gesamt ca. **1268 MB → 1154 MB**.
- **Login:** Benutzername/Passwort oder „Mit Cfx.re anmelden“.
  Bestehende txAdmin-Konten aus `txdata/admins.json` werden übernommen –
  kein neues PIN-Setup nötig, wenn schon ein Master existiert.

### txAdmin-Basis (unverändert enthalten)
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

## Installation

Das Panel läuft wie txAdmin als **`monitor`-Resource** direkt im FXServer.
Es wird **nichts** in die `server.cfg` eingetragen – kein `ensure monitor`.

### Voraussetzungen
- FXServer (FiveM oder RedM), Linux oder Windows
- Freier TCP-Port **40120** (Panel), Game-Port wie gewohnt (z. B. 30120)

### Schritte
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

### Konfiguration
- Die meisten Einstellungen stehen im Panel unter **Einstellungen**
  (u. a. Sprache unter Allgemein, Servername und Logo auf der CloudCore-Seite).
- Port/Interface und `txData`-Pfad lassen sich über `TXHOST_*`-Umgebungsvariablen
  setzen, siehe [docs/env-config.md](docs/env-config.md).
  Standard-Port ist **40120** (`TXHOST_TXA_PORT`).
- Server-Events für eigene Resources: [docs/events.md](docs/events.md)

### Aus dem Quellcode bauen
```bash
git clone https://github.com/GamingBigD/Cloudpanel-.git
cd Cloudpanel-
npm install
npm run build
```
Der Build landet in `dist/` und wird als `monitor`-Ordner deployt
(siehe [docs/development.md](docs/development.md)).

## Support & Updates (optional)
Das Panel ist frei und ohne Lizenzkey nutzbar. Wer möchte, bekommt über
[CloudCore Systems](https://cloudcore-systems.de) optional Support, Hilfe bei der
Einrichtung und Update-Hinweise. Das ist ein Zusatzangebot – ohne Support läuft
das Panel genauso weiter.

## Lizenz & Credits
- **CloudCore Panel** ist ein Fork von **[txAdmin](https://github.com/tabarra/txAdmin)**
  von André Tabarra und den txAdmin-Mitwirkenden. Alle txAdmin-Credits bleiben erhalten.
- Lizenz: **[MIT](LICENSE)** – Copyright (c) 2019–2025 Take-Two Interactive Software, Inc.
  Nutzung, Änderung und Weitergabe sind unter den MIT-Bedingungen erlaubt;
  Copyright- und Lizenzhinweis müssen in Kopien enthalten bleiben.
- ["Kick"-Button-Icons](https://www.flaticon.com/free-icon/users-avatar_8188385)
  von __SeyfDesigner__ ([flaticon.com](https://www.flaticon.com))
- Warn-Sounds ([1](https://freesound.org/people/Ultranova105/sounds/136756/) /
  [2](https://freesound.org/people/Ultranova105/sounds/136754/))
  von __Ultranova105__, [CC 3.0 BY](http://creativecommons.org/licenses/by/3.0/)
- [Ankündigungs-Sound](https://freesound.org/people/IENBA/sounds/545495/)
  von __IENBA__, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Nachrichten-Sound](https://freesound.org/people/Divinux/sounds/198414/)
  von __Divinux__, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
- Danke an alle, die zu txAdmin beigetragen haben – und an die Discord-Community
  für den Support.
