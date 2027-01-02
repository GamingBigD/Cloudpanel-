#!/usr/bin/env bash
# CloudCore Panel – nginx Neustart-Seite automatisch einrichten (Linux)
# CloudCore Panel – install the nginx restart page automatically (Linux)
#
# Statt rohem "502 Bad Gateway" sehen Nutzer beim Panel-Neustart eine
# Warteseite, die automatisch neu laedt, sobald das Panel wieder da ist.
#
# Aufruf / Usage:
#   sudo bash install-restart-page.sh --domain panel.example.de
#   sudo bash install-restart-page.sh            (fragt nach der Domain)
#   bash install-restart-page.sh --domain panel.example.de --dry-run
#
# Sicher: Backup vor jeder Aenderung, idempotent (mehrfach ausfuehrbar),
# nginx -t vor Reload, bei Fehler automatisches Rollback.
set -u

DOMAIN=""
CONFIG=""
WEBROOT="/var/www/cloudcore-panel"
DRY_RUN=0
ASSUME_YES=0

# Ueberschreibbar fuer Tests / Sonderfaelle
NGINX_BIN="${CLOUDCORE_NGINX_BIN:-nginx}"
SYSTEMCTL_BIN="${CLOUDCORE_SYSTEMCTL_BIN:-systemctl}"
SNIPPET_PATH="${CLOUDCORE_SNIPPET_PATH:-/etc/nginx/snippets/cloudcore-panel-restart.conf}"
BACKUP_BASE="${CLOUDCORE_BACKUP_DIR:-/root/backups}"
SEARCH_DIRS="${CLOUDCORE_NGINX_SEARCH_DIRS:-/etc/nginx/sites-enabled /etc/nginx/conf.d /etc/nginx/sites-available}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HTML_SRC="$SCRIPT_DIR/cloudcore-panel-restart.html"

usage() {
  cat <<'EOF'
CloudCore Panel – nginx Neustart-Seite einrichten (statt 502)

  sudo bash install-restart-page.sh --domain panel.example.de
  sudo bash install-restart-page.sh                 Domain wird abgefragt

Optionen:
  --domain DOMAIN   Panel-Domain (nginx server_name), z. B. panel.example.de
  --config DATEI    nginx-Site-Datei direkt angeben (sonst Auto-Suche)
  --webroot PFAD    Zielordner fuer die HTML-Seite (Standard: /var/www/cloudcore-panel)
  --dry-run         Nur anzeigen, was passieren wuerde, nichts aendern
  --yes             Keine Rueckfrage
  --help            Diese Hilfe
EOF
}

die() { echo "FEHLER: $*" >&2; exit 1; }
info() { echo "$*"; }

while [ $# -gt 0 ]; do
  case "$1" in
    --domain) [ $# -ge 2 ] || die "--domain braucht einen Wert"; DOMAIN="$2"; shift 2 ;;
    --config) [ $# -ge 2 ] || die "--config braucht einen Wert"; CONFIG="$2"; shift 2 ;;
    --webroot) [ $# -ge 2 ] || die "--webroot braucht einen Wert"; WEBROOT="$2"; shift 2 ;;
    --dry-run) DRY_RUN=1; shift ;;
    --yes|-y) ASSUME_YES=1; shift ;;
    --help|-h) usage; exit 0 ;;
    *) die "Unbekannte Option: $1 (siehe --help)" ;;
  esac
done

# Domain abfragen, wenn nicht angegeben
if [ -z "$DOMAIN" ]; then
  if [ -t 0 ]; then
    printf 'Panel-Domain (z. B. panel.example.de): '
    read -r DOMAIN || true
  fi
fi
[ -n "$DOMAIN" ] || die "Keine Domain angegeben. Beispiel: sudo bash $0 --domain panel.example.de"

# Domain validieren (Hostname, keine URL/Pfade/Sonderzeichen)
if ! printf '%s' "$DOMAIN" | grep -Eq '^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+$'; then
  die "Ungueltige Domain: $DOMAIN (nur Hostname, ohne https:// und ohne Pfad)"
fi

[ -f "$HTML_SRC" ] || die "Neustart-Seite nicht gefunden: $HTML_SRC (Script muss neben cloudcore-panel-restart.html liegen)"

# nginx-Site-Datei finden: Datei mit server_name DOMAIN
find_config() {
  local dir f
  for dir in $SEARCH_DIRS; do
    [ -d "$dir" ] || continue
    for f in "$dir"/*; do
      [ -f "$f" ] || continue
      if grep -Eq "server_name[^;]*[[:space:]]${DOMAIN}([[:space:];]|$)" "$f" 2>/dev/null; then
        printf '%s\n' "$f"
      fi
    done
  done
}

if [ -z "$CONFIG" ]; then
  FOUND="$(find_config | sort -u)"
  COUNT="$(printf '%s\n' "$FOUND" | grep -c . || true)"
  if [ -z "$FOUND" ] || [ "$COUNT" -eq 0 ]; then
    die "Keine nginx-Site mit 'server_name $DOMAIN' gefunden in: $SEARCH_DIRS
Bitte Datei direkt angeben: --config /etc/nginx/sites-enabled/deine-datei"
  elif [ "$COUNT" -gt 1 ]; then
    info "Mehrere nginx-Sites mit server_name $DOMAIN gefunden:"
    printf '%s\n' "$FOUND" | sed 's/^/  /'
    die "Bitte die richtige Datei mit --config angeben."
  fi
  CONFIG="$FOUND"
fi
[ -f "$CONFIG" ] || die "nginx-Config nicht gefunden: $CONFIG"
grep -Eq "server_name[^;]*[[:space:]]${DOMAIN}([[:space:];]|$)" "$CONFIG" \
  || die "In $CONFIG steht kein 'server_name $DOMAIN'. Falsche Datei oder Domain?"

MARKER="# CloudCore Panel Neustart-Seite (install-restart-page.sh)"
INCLUDE_LINE="    include $SNIPPET_PATH; $MARKER"
ALREADY=0
grep -Fq "$MARKER" "$CONFIG" && ALREADY=1

info "CloudCore Panel – nginx Neustart-Seite"
info "  Domain:      $DOMAIN"
info "  nginx-Site:  $CONFIG"
info "  HTML-Ziel:   $WEBROOT/cloudcore-panel-restart.html"
info "  Snippet:     $SNIPPET_PATH"
if [ "$ALREADY" -eq 1 ]; then
  info "  Status:      schon eingerichtet – HTML/Snippet werden nur aktualisiert (idempotent)"
else
  info "  Status:      wird neu eingerichtet"
fi

if [ "$DRY_RUN" -eq 1 ]; then
  info ""
  info "DRY-RUN: Es wird nichts geaendert. Geplant:"
  info "  1. Backup von $CONFIG nach $BACKUP_BASE/cloudcore-panel-restart-<zeit>/"
  info "  2. HTML kopieren nach $WEBROOT/cloudcore-panel-restart.html"
  info "  3. Snippet schreiben: $SNIPPET_PATH"
  [ "$ALREADY" -eq 0 ] && info "  4. In den server-Block von $DOMAIN einfuegen: include $SNIPPET_PATH;"
  info "  5. $NGINX_BIN -t und nginx reload (bei Fehler Rollback)"
  exit 0
fi

if [ "$(id -u)" -ne 0 ] && [ -z "${CLOUDCORE_ALLOW_NONROOT:-}" ]; then
  die "Bitte mit sudo/root ausfuehren: sudo bash $0 --domain $DOMAIN"
fi
command -v "$NGINX_BIN" >/dev/null 2>&1 || die "nginx nicht gefunden ($NGINX_BIN). Ist nginx installiert?"

if [ "$ASSUME_YES" -eq 0 ] && [ -t 0 ]; then
  printf 'So einrichten? [j/N] '
  read -r ANSWER || true
  case "$ANSWER" in j|J|ja|Ja|y|Y|yes) ;; *) info "Abgebrochen, nichts geaendert."; exit 0 ;; esac
fi

# Backup
STAMP="$(date +%Y%m%d-%H%M%S)-$$"
BACKUP_DIR="$BACKUP_BASE/cloudcore-panel-restart-$STAMP"
mkdir -p "$BACKUP_DIR" || die "Backup-Ordner kann nicht angelegt werden: $BACKUP_DIR"
cp -a "$CONFIG" "$BACKUP_DIR/nginx-site.bak" || die "Backup der nginx-Site fehlgeschlagen"
[ -f "$SNIPPET_PATH" ] && cp -a "$SNIPPET_PATH" "$BACKUP_DIR/snippet.bak"
[ -f "$WEBROOT/cloudcore-panel-restart.html" ] && cp -a "$WEBROOT/cloudcore-panel-restart.html" "$BACKUP_DIR/restart.html.bak"
info "Backup: $BACKUP_DIR"

rollback() {
  info "Rollback: stelle Backup wieder her ..."
  cp -a "$BACKUP_DIR/nginx-site.bak" "$CONFIG"
  if [ -f "$BACKUP_DIR/snippet.bak" ]; then
    mkdir -p "$(dirname "$SNIPPET_PATH")" && cp -a "$BACKUP_DIR/snippet.bak" "$SNIPPET_PATH"
  else
    rm -f "$SNIPPET_PATH"
  fi
  if [ -f "$BACKUP_DIR/restart.html.bak" ]; then
    mkdir -p "$WEBROOT" && cp -a "$BACKUP_DIR/restart.html.bak" "$WEBROOT/cloudcore-panel-restart.html"
  else
    rm -f "$WEBROOT/cloudcore-panel-restart.html"
  fi
  "$NGINX_BIN" -t >/dev/null 2>&1 && { "$SYSTEMCTL_BIN" reload nginx >/dev/null 2>&1 || "$NGINX_BIN" -s reload >/dev/null 2>&1 || true; }
  info "Rollback fertig. Backup liegt in $BACKUP_DIR"
}

# HTML kopieren
mkdir -p "$WEBROOT" || { rollback; die "Webroot kann nicht angelegt werden: $WEBROOT"; }
cp "$HTML_SRC" "$WEBROOT/cloudcore-panel-restart.html" || { rollback; die "HTML kopieren fehlgeschlagen"; }
chmod 644 "$WEBROOT/cloudcore-panel-restart.html" 2>/dev/null || true

# Snippet schreiben
mkdir -p "$(dirname "$SNIPPET_PATH")" || { rollback; die "Snippet-Ordner kann nicht angelegt werden"; }
cat > "$SNIPPET_PATH" <<EOF
# CloudCore Panel – Neustart-Seite statt 502/503/504
# Erzeugt von install-restart-page.sh – nicht von Hand aendern, Script erneut ausfuehren.
error_page 502 503 504 /cloudcore-panel-restart.html;

location = /cloudcore-panel-restart.html {
    internal;
    root $WEBROOT;
    add_header Cache-Control "no-store, no-cache, must-revalidate" always;
    try_files /cloudcore-panel-restart.html =502;
}
EOF

# Include in den passenden server-Block einfuegen (falls noch nicht da)
if [ "$ALREADY" -eq 0 ]; then
  TMP="$(mktemp)" || { rollback; die "Temp-Datei fehlgeschlagen"; }
  # awk: server-Bloecke per Klammer-Tiefe erkennen, Block mit server_name DOMAIN
  # merken und include-Zeile vor dessen schliessende Klammer setzen.
  awk -v domain="$DOMAIN" -v inc="$INCLUDE_LINE" '
    function count(str, ch,   n, i) { n=0; for (i=1;i<=length(str);i++) if (substr(str,i,1)==ch) n++; return n }
    {
      line[NR]=$0
      code=$0; sub(/#.*/, "", code)
      if (!in_server && code ~ /(^|[[:space:]])server[[:space:]]*\{/) {
        in_server=1; depth=0; start=NR; match_domain=0; is_ssl=0
      }
      if (in_server) {
        if (code ~ ("server_name[^;]*[[:space:]]" domain "([[:space:];]|$)")) match_domain=1
        if (code ~ /listen[^;]*443/ || code ~ /ssl_certificate/) is_ssl=1
        depth += count(code, "{") - count(code, "}")
        if (depth<=0 && NR>start) {
          if (match_domain) {
            if (is_ssl && !ssl_end) ssl_end=NR
            if (!first_end) first_end=NR
          }
          in_server=0
        }
      }
    }
    END {
      # HTTPS-Block bevorzugen, sonst erster passender server-Block
      insert_before = ssl_end ? ssl_end : first_end
      if (!insert_before) exit 3
      for (i=1;i<=NR;i++) {
        if (i==insert_before) print inc
        print line[i]
      }
    }
  ' "$CONFIG" > "$TMP" || { rm -f "$TMP"; rollback; die "server-Block fuer $DOMAIN in $CONFIG nicht sicher gefunden – nichts geaendert (Rollback). Bitte Snippet von Hand einfuegen (README)."; }
  cat "$TMP" > "$CONFIG" || { rm -f "$TMP"; rollback; die "nginx-Site schreiben fehlgeschlagen"; }
  rm -f "$TMP"
fi

# Testen und reloaden, sonst Rollback
if ! "$NGINX_BIN" -t; then
  rollback
  die "nginx -t fehlgeschlagen – Rollback gemacht, alte Config ist wieder aktiv."
fi
if ! { "$SYSTEMCTL_BIN" reload nginx 2>/dev/null || "$NGINX_BIN" -s reload; }; then
  rollback
  die "nginx reload fehlgeschlagen – Rollback gemacht."
fi

info ""
info "Fertig: Neustart-Seite fuer $DOMAIN aktiv."
info "Beim Panel-Neustart sehen Nutzer jetzt eine Warteseite mit Auto-Reload statt 502."
info "Backup: $BACKUP_DIR"
