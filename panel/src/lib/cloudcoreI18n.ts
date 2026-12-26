// CloudCore UI language layer.
// txAdmin's own panel UI is hard-coded English (locale/*.json only covers
// chat/Discord messages), so CloudCore translates the visible UI here.
// Default language is German. The language is changed only in Settings
// (General > Language); the choice persists in localStorage and on the server.
import { germanUi } from './cloudcoreGerman';

export const cloudLanguages = [
    ['de', 'Deutsch'],
    ['en', 'English'],
    ['fr', 'Français'],
    ['es', 'Español'],
    ['nl', 'Nederlands'],
    ['pl', 'Polski'],
    ['tr', 'Türkçe'],
] as const;
export type CloudLanguage = typeof cloudLanguages[number][0];
const codes = cloudLanguages.map(([c]) => c) as string[];
const storageKey = 'cloudcore-language';

export function getCloudLanguage(): CloudLanguage {
    try {
        const saved = localStorage.getItem(storageKey);
        if (saved && codes.includes(saved)) return saved as CloudLanguage;
    } catch { /* ignore */ }
    return 'de';
}

export function setCloudLanguage(lang: CloudLanguage) {
    try { localStorage.setItem(storageKey, lang); } catch { /* ignore */ }
    document.documentElement.lang = lang;
    window.txBrowserLocale = lang;
    applyTranslations();
    window.dispatchEvent(new CustomEvent('cloudcore-language', { detail: lang }));
}

// English source string -> translations. German is complete for the main UI;
// other languages cover navigation/login/dashboard, rest falls back to English.
type Dict = Record<string, Partial<Record<CloudLanguage, string>>>;
const dict: Dict = {
    // Login / auth
    'Login to continue': { de: 'Anmelden, um fortzufahren', fr: 'Connectez-vous pour continuer', es: 'Inicia sesión para continuar', nl: 'Log in om verder te gaan', pl: 'Zaloguj się, aby kontynuować', tr: 'Devam etmek için giriş yapın' },
    'please login to continue': { de: 'bitte anmelden, um fortzufahren', fr: 'veuillez vous connecter pour continuer', es: 'inicia sesión para continuar', nl: 'log in om verder te gaan', pl: 'zaloguj się, aby kontynuować', tr: 'devam etmek için giriş yapın' },
    'Welcome to txAdmin!': { de: 'Willkommen im CloudCore Panel!', fr: 'Bienvenue dans le panneau CloudCore !', es: '¡Bienvenido al panel CloudCore!', nl: 'Welkom bij het CloudCore-paneel!', pl: 'Witamy w panelu CloudCore!', tr: 'CloudCore Paneline hoş geldiniz!' },
    'Username': { de: 'Benutzername', fr: "Nom d'utilisateur", es: 'Usuario', nl: 'Gebruikersnaam', pl: 'Nazwa użytkownika', tr: 'Kullanıcı adı' },
    'username': { de: 'Benutzername', fr: "nom d'utilisateur", es: 'usuario', nl: 'gebruikersnaam', pl: 'nazwa użytkownika', tr: 'kullanıcı adı' },
    'Password': { de: 'Passwort', fr: 'Mot de passe', es: 'Contraseña', nl: 'Wachtwoord', pl: 'Hasło', tr: 'Şifre' },
    'password': { de: 'Passwort', fr: 'mot de passe', es: 'contraseña', nl: 'wachtwoord', pl: 'hasło', tr: 'şifre' },
    'Login': { de: 'Anmelden', fr: 'Connexion', es: 'Iniciar sesión', nl: 'Inloggen', pl: 'Zaloguj', tr: 'Giriş yap' },
    'Login with Cfx.re': { de: 'Mit Cfx.re anmelden', fr: 'Connexion avec Cfx.re', es: 'Iniciar sesión con Cfx.re', nl: 'Inloggen met Cfx.re', pl: 'Zaloguj przez Cfx.re', tr: 'Cfx.re ile giriş yap' },
    'Wrong username or password!': { de: 'Falscher Benutzername oder falsches Passwort!', fr: "Nom d'utilisateur ou mot de passe incorrect !", es: '¡Usuario o contraseña incorrectos!', nl: 'Verkeerde gebruikersnaam of wachtwoord!', pl: 'Błędna nazwa użytkownika lub hasło!', tr: 'Yanlış kullanıcı adı veya şifre!' },
    'Logged Out.': { de: 'Abgemeldet.', fr: 'Déconnecté.', es: 'Sesión cerrada.', nl: 'Uitgelogd.', pl: 'Wylogowano.', tr: 'Çıkış yapıldı.' },
    'Session Expired.': { de: 'Sitzung abgelaufen.', fr: 'Session expirée.', es: 'Sesión caducada.', nl: 'Sessie verlopen.', pl: 'Sesja wygasła.', tr: 'Oturum süresi doldu.' },
    'No admins set up.': { de: 'Keine Admins eingerichtet.', fr: 'Aucun admin configuré.', es: 'Sin administradores configurados.', nl: 'Geen admins ingesteld.', pl: 'Brak skonfigurowanych adminów.', tr: 'Admin ayarlanmamış.' },
    'Redirecting...': { de: 'Weiterleitung…', fr: 'Redirection…', es: 'Redirigiendo…', nl: 'Doorsturen…', pl: 'Przekierowanie…', tr: 'Yönlendiriliyor…' },
    'Master account already configured.': { de: 'Master-Konto bereits eingerichtet.' },
    'basiert auf txAdmin (MIT)': { en: 'based on txAdmin (MIT)', fr: 'basé sur txAdmin (MIT)', es: 'basado en txAdmin (MIT)', nl: 'gebaseerd op txAdmin (MIT)', pl: 'oparte na txAdmin (MIT)', tr: 'txAdmin tabanlı (MIT)' },
    // Navigation / layout
    'Dashboard': { de: 'Übersicht', fr: 'Tableau de bord', es: 'Panel', nl: 'Dashboard', pl: 'Pulpit', tr: 'Panel' },
    'Start': { en: 'Home', fr: 'Accueil', es: 'Inicio', nl: 'Start', pl: 'Start', tr: 'Başlangıç' },
    'Console': { de: 'Konsole', fr: 'Console', es: 'Consola', nl: 'Console', pl: 'Konsola', tr: 'Konsol' },
    'Live Console': { de: 'Live-Konsole', fr: 'Console en direct', es: 'Consola en vivo', nl: 'Live console', pl: 'Konsola na żywo', tr: 'Canlı konsol' },
    'Console Log': { de: 'Konsolen-Protokoll', fr: 'Journal de console', es: 'Registro de consola', nl: 'Consolelog', pl: 'Dziennik konsoli', tr: 'Konsol günlüğü' },
    'Server Log': { de: 'Server-Protokoll', fr: 'Journal du serveur', es: 'Registro del servidor', nl: 'Serverlog', pl: 'Dziennik serwera', tr: 'Sunucu günlüğü' },
    'Players': { de: 'Spieler', fr: 'Joueurs', es: 'Jugadores', nl: 'Spelers', pl: 'Gracze', tr: 'Oyuncular' },
    'Player': { de: 'Spieler', fr: 'Joueur', es: 'Jugador', nl: 'Speler', pl: 'Gracz', tr: 'Oyuncu' },
    'Spieler': { en: 'Players', fr: 'Joueurs', es: 'Jugadores', nl: 'Spelers', pl: 'Gracze', tr: 'Oyuncular' },
    'Settings': { de: 'Einstellungen', fr: 'Paramètres', es: 'Ajustes', nl: 'Instellingen', pl: 'Ustawienia', tr: 'Ayarlar' },
    'Einstellungen': { en: 'Settings', fr: 'Paramètres', es: 'Ajustes', nl: 'Instellingen', pl: 'Ustawienia', tr: 'Ayarlar' },
    'History': { de: 'Verlauf', fr: 'Historique', es: 'Historial', nl: 'Geschiedenis', pl: 'Historia', tr: 'Geçmiş' },
    'Verlauf': { en: 'History', fr: 'Historique', es: 'Historial', nl: 'Geschiedenis', pl: 'Historia', tr: 'Geçmiş' },
    'Resources': { de: 'Ressourcen', fr: 'Ressources', es: 'Recursos', nl: 'Resources', pl: 'Zasoby', tr: 'Kaynaklar' },
    'Allowlist': { de: 'Whitelist', fr: 'Liste blanche', es: 'Lista blanca', nl: 'Whitelist', pl: 'Biała lista', tr: 'Beyaz liste' },
    'Whitelist': { fr: 'Liste blanche', es: 'Lista blanca', pl: 'Biała lista', tr: 'Beyaz liste' },
    'Admins': { de: 'Admins', fr: 'Admins', es: 'Administradores', nl: 'Admins', pl: 'Admini', tr: 'Adminler' },
    'Your Account': { de: 'Dein Konto', fr: 'Votre compte', es: 'Tu cuenta', nl: 'Je account', pl: 'Twoje konto', tr: 'Hesabın' },
    'Logout': { de: 'Abmelden', fr: 'Déconnexion', es: 'Cerrar sesión', nl: 'Uitloggen', pl: 'Wyloguj', tr: 'Çıkış yap' },
    'Log Out': { de: 'Abmelden', fr: 'Déconnexion', es: 'Cerrar sesión', nl: 'Uitloggen', pl: 'Wyloguj', tr: 'Çıkış yap' },
    'players connected': { de: 'Spieler verbunden', fr: 'joueurs connectés', es: 'jugadores conectados', nl: 'spelers verbonden', pl: 'graczy połączonych', tr: 'oyuncu bağlı' },
    'Socket connection lost.': { de: 'Verbindung verloren.' },
    'Server Menu': { de: 'Server-Menü', fr: 'Menu serveur', es: 'Menú del servidor', nl: 'Servermenu', pl: 'Menu serwera', tr: 'Sunucu menüsü' },
    'Global Menu': { de: 'Globales Menü' },
    'In Game Menu': { de: 'In-Game-Menü', fr: 'Menu en jeu', es: 'Menú en el juego', nl: 'In-game menu', pl: 'Menu w grze', tr: 'Oyun içi menü' },
    'Game Menu': { de: 'Spiel-Menü' },
    'Announcements': { de: 'Ankündigungen', fr: 'Annonces', es: 'Anuncios', nl: 'Aankondigingen', pl: 'Ogłoszenia', tr: 'Duyurular' },
    'Send Announcement': { de: 'Ankündigung senden' },
    'Restart Server': { de: 'Server neu starten', fr: 'Redémarrer le serveur', es: 'Reiniciar servidor', nl: 'Server herstarten', pl: 'Restart serwera', tr: 'Sunucuyu yeniden başlat' },
    'Stop Server': { de: 'Server stoppen', fr: 'Arrêter le serveur', es: 'Detener servidor', nl: 'Server stoppen', pl: 'Zatrzymaj serwer', tr: 'Sunucuyu durdur' },
    'Start Server': { de: 'Server starten', fr: 'Démarrer le serveur', es: 'Iniciar servidor', nl: 'Server starten', pl: 'Uruchom serwer', tr: 'Sunucuyu başlat' },
    'Kick All Players': { de: 'Alle Spieler kicken', fr: 'Expulser tous les joueurs', es: 'Expulsar a todos', nl: 'Alle spelers kicken', pl: 'Wyrzuć wszystkich graczy', tr: 'Tüm oyuncuları at' },
    'Add Restart Time': { de: 'Neustart-Zeit hinzufügen' },
    'Restart Schedule': { de: 'Neustart-Zeitplan' },
    'Admin-only (maintenance mode)': { de: 'Nur Admins (Wartungsmodus)' },
    'Loading...': { de: 'Lädt…', fr: 'Chargement…', es: 'Cargando…', nl: 'Laden…', pl: 'Ładowanie…', tr: 'Yükleniyor…' },
    'Loading': { de: 'Lädt', fr: 'Chargement', es: 'Cargando', nl: 'Laden', pl: 'Ładowanie', tr: 'Yükleniyor' },
    // Dashboard
    'Dein Server. Volle Kontrolle.': { en: 'Your server. Full control.', fr: 'Votre serveur. Contrôle total.', es: 'Tu servidor. Control total.', nl: 'Jouw server. Volledige controle.', pl: 'Twój serwer. Pełna kontrola.', tr: 'Sunucun. Tam kontrol.' },
    'Median Players 24h': { de: 'Spieler (Median, 24 Std.)', fr: 'Joueurs médians 24 h', es: 'Jugadores (mediana 24 h)', nl: 'Spelers mediaan 24u', pl: 'Gracze (mediana 24h)', tr: 'Oyuncu medyanı 24 sa' },
    'Uptime 24h': { de: 'Laufzeit 24 Std.', fr: 'Disponibilité 24 h', es: 'Actividad 24 h', nl: 'Uptime 24u', pl: 'Czas działania 24h', tr: 'Çalışma süresi 24 sa' },
    'Player drop cause (last 6h)': { de: 'Spieler-Abbrüche (letzte 6 Std.)' },
    'There is not enough data to display the chart just yet.': { de: 'Noch nicht genug Daten für das Diagramm.' },
    'FXServer Memory': { de: 'FXServer-Speicher' },
    'Node.js Memory': { de: 'Node.js-Speicher' },
    'Performance': { fr: 'Performance', es: 'Rendimiento', nl: 'Prestaties', pl: 'Wydajność', tr: 'Performans' },
    'Diagnostics': { de: 'Diagnose', fr: 'Diagnostic', es: 'Diagnóstico', nl: 'Diagnose', pl: 'Diagnostyka', tr: 'Tanılama' },
    'Diagnose': { en: 'Diagnostics', fr: 'Diagnostic', es: 'Diagnóstico', nl: 'Diagnose', pl: 'Diagnostyka', tr: 'Tanılama' },
    'Advanced': { de: 'Erweitert', fr: 'Avancé', es: 'Avanzado', nl: 'Geavanceerd', pl: 'Zaawansowane', tr: 'Gelişmiş' },
    'System Log': { de: 'System-Protokoll' },
    // Players / history
    'Filter by Name or ID': { de: 'Nach Name oder ID filtern' },
    'Filter by admin': { de: 'Nach Admin filtern' },
    'Filter by Tag': { de: 'Nach Tag filtern' },
    'Clear the filter to show all players.': { de: 'Filter löschen, um alle Spieler zu zeigen.' },
    'Sort by': { de: 'Sortieren nach' },
    'Join Date': { de: 'Beitrittsdatum' },
    'Join Order': { de: 'Beitrittsreihenfolge' },
    'Last Connection': { de: 'Letzte Verbindung' },
    'Play Time': { de: 'Spielzeit' },
    'Session Time': { de: 'Sitzungsdauer' },
    'Identifiers': { de: 'Kennungen' },
    'Discord ID': { de: 'Discord-ID' },
    'Discord identifier': { de: 'Discord-Kennung' },
    'FiveM identifier': { de: 'FiveM-Kennung' },
    'Bans': { de: 'Banns', fr: 'Bannissements', es: 'Baneos', nl: 'Bans', pl: 'Bany', tr: 'Yasaklar' },
    'Warns': { de: 'Verwarnungen' },
    'Sanctions': { de: 'Sanktionen' },
    'Watch List': { de: 'Beobachtungsliste' },
    'Expiration': { de: 'Ablauf' },
    'Never': { de: 'Nie', fr: 'Jamais', es: 'Nunca', nl: 'Nooit', pl: 'Nigdy', tr: 'Asla' },
    'Revoked': { de: 'Widerrufen' },
    'Remove': { de: 'Entfernen', fr: 'Retirer', es: 'Eliminar', nl: 'Verwijderen', pl: 'Usuń', tr: 'Kaldır' },
    'Save Note': { de: 'Notiz speichern' },
    'Note:': { de: 'Hinweis:' },
    'Warning:': { de: 'Warnung:' },
    'Error!': { de: 'Fehler!' },
    'Try again?': { de: 'Erneut versuchen?' },
    'Yes': { de: 'Ja', fr: 'Oui', es: 'Sí', nl: 'Ja', pl: 'Tak', tr: 'Evet' },
    'No': { de: 'Nein', fr: 'Non', es: 'No', nl: 'Nee', pl: 'Nie', tr: 'Hayır' },
    'Cancel': { de: 'Abbrechen', fr: 'Annuler', es: 'Cancelar', nl: 'Annuleren', pl: 'Anuluj', tr: 'İptal' },
    'Confirm': { de: 'Bestätigen', fr: 'Confirmer', es: 'Confirmar', nl: 'Bevestigen', pl: 'Potwierdź', tr: 'Onayla' },
    'Save': { de: 'Speichern', fr: 'Enregistrer', es: 'Guardar', nl: 'Opslaan', pl: 'Zapisz', tr: 'Kaydet' },
    'Saved': { de: 'Gespeichert', fr: 'Enregistré', es: 'Guardado', nl: 'Opgeslagen', pl: 'Zapisano', tr: 'Kaydedildi' },
    'Add': { de: 'Hinzufügen', fr: 'Ajouter', es: 'Añadir', nl: 'Toevoegen', pl: 'Dodaj', tr: 'Ekle' },
    'Clear': { de: 'Leeren', fr: 'Effacer', es: 'Limpiar', nl: 'Wissen', pl: 'Wyczyść', tr: 'Temizle' },
    'Search': { de: 'Suchen', fr: 'Rechercher', es: 'Buscar', nl: 'Zoeken', pl: 'Szukaj', tr: 'Ara' },
    'View': { de: 'Ansehen', fr: 'Voir', es: 'Ver', nl: 'Bekijken', pl: 'Zobacz', tr: 'Görüntüle' },
    'Disabled': { de: 'Deaktiviert', fr: 'Désactivé', es: 'Desactivado', nl: 'Uitgeschakeld', pl: 'Wyłączone', tr: 'Devre dışı' },
    'Enabled': { de: 'Aktiviert', fr: 'Activé', es: 'Activado', nl: 'Ingeschakeld', pl: 'Włączone', tr: 'Etkin' },
    'Custom': { de: 'Benutzerdefiniert' },
    'System Default': { de: 'Systemstandard' },
    'Select...': { de: 'Auswählen…' },
    'Date/Time': { de: 'Datum/Uhrzeit' },
    'Timestamp': { de: 'Zeitstempel' },
    // Settings
    'Language': { de: 'Sprache', fr: 'Langue', es: 'Idioma', nl: 'Taal', pl: 'Język', tr: 'Dil' },
    'Server Name': { de: 'Servername', fr: 'Nom du serveur', es: 'Nombre del servidor', nl: 'Servernaam', pl: 'Nazwa serwera', tr: 'Sunucu adı' },
    'Autostart': { de: 'Autostart', fr: 'Démarrage auto', es: 'Inicio automático', nl: 'Autostart', pl: 'Autostart', tr: 'Otomatik başlat' },
    'CFG File Path': { de: 'CFG-Dateipfad' },
    'Server Data Folder': { de: 'Server-Datenordner' },
    'Startup Arguments': { de: 'Start-Argumente' },
    'Discord Bot': { de: 'Discord-Bot' },
    'Guild/Server ID': { de: 'Gilden-/Server-ID' },
    'Warnings Channel ID': { de: 'Warnungen-Kanal-ID' },
    'Allowlist Mode': { de: 'Whitelist-Modus' },
    'Allowlist Instructions': { de: 'Whitelist-Anleitung' },
    'Allowlisted Discord Roles': { de: 'Discord-Rollen auf der Whitelist' },
    'Ban Checking': { de: 'Bann-Prüfung' },
    'Ban Rejection Message': { de: 'Bann-Ablehnungsnachricht' },
    'Ban Templates': { de: 'Bann-Vorlagen' },
    'Disable HWID Bans': { de: 'HWID-Banns deaktivieren' },
    'Hide Admin Name In Messages': { de: 'Admin-Name in Nachrichten verstecken' },
    'Hide Admin Name In Punishments': { de: 'Admin-Name bei Strafen verstecken' },
    'Hide Announcement Notifications': { de: 'Ankündigungs-Benachrichtigungen verstecken' },
    'Hide Direct Message Notification': { de: 'Direktnachrichten-Benachrichtigung verstecken' },
    'Hide Scheduled Restart Warnings': { de: 'Geplante-Neustart-Warnungen verstecken' },
    'Hide Warning Notification': { de: 'Warn-Benachrichtigung verstecken' },
    'Quiet Mode': { de: 'Stiller Modus' },
    'Menu Page Switch Key': { de: 'Menü-Seitenwechsel-Taste' },
    'Align Menu Right': { de: 'Menü rechts ausrichten' },
    'Player Mode Change Effect': { de: 'Effekt beim Spieler-Moduswechsel' },
    'Resource Starting Tolerance': { de: 'Ressourcen-Start-Toleranz' },
    'Required Ban HWID Matches': { de: 'Erforderliche HWID-Übereinstimmungen für Bann' },
    'Current Password': { de: 'Aktuelles Passwort' },
    'New Password': { de: 'Neues Passwort' },
    'Confirm Password': { de: 'Passwort bestätigen' },
    'Enter current password': { de: 'Aktuelles Passwort eingeben' },
    'Enter new password': { de: 'Neues Passwort eingeben' },
    'Repeat new password': { de: 'Neues Passwort wiederholen' },
    'Make sure to take note of your new password before saving.': { de: 'Merke dir dein neues Passwort, bevor du speicherst.' },
    'No Cfx.re account linked': { de: 'Kein Cfx.re-Konto verknüpft' },
    'Not yet': { de: 'Noch nicht' },
    'Documentation': { de: 'Dokumentation' },
    'Live Console Settings': { de: 'Live-Konsolen-Einstellungen' },
    'Display Options': { de: 'Anzeigeoptionen' },
    'Copy Options': { de: 'Kopieroptionen' },
    'Font Size': { de: 'Schriftgröße' },
    'Small': { de: 'Klein', fr: 'Petit', es: 'Pequeño', nl: 'Klein', pl: 'Mały', tr: 'Küçük' },
    'Medium': { de: 'Mittel', fr: 'Moyen', es: 'Mediano', nl: 'Gemiddeld', pl: 'Średni', tr: 'Orta' },
    'Large': { de: 'Groß', fr: 'Grand', es: 'Grande', nl: 'Groot', pl: 'Duży', tr: 'Büyük' },
    'Scrollback': { de: 'Verlauf (Zeilen)' },
    'Search Filters': { de: 'Suchfilter' },
    'Search Type': { de: 'Suchtyp' },
    'Include Channel': { de: 'Kanal einbeziehen' },
    'Include Timestamp': { de: 'Zeitstempel einbeziehen' },
    'Force 12h Mode': { de: '12-Std.-Modus erzwingen' },
    'Force 24h Mode': { de: '24-Std.-Modus erzwingen' },
    'Tag Priority': { de: 'Tag-Priorität' },
    'OPTIONAL': { de: 'OPTIONAL' },
    'REQUIRED': { de: 'ERFORDERLICH' },
    // CloudCore page (German source -> other languages)
    'CloudCore Support & Updates': { en: 'CloudCore Support & Updates', fr: 'Support et mises à jour CloudCore', es: 'Soporte y actualizaciones de CloudCore', nl: 'CloudCore-ondersteuning en updates', pl: 'Wsparcie i aktualizacje CloudCore', tr: 'CloudCore Destek ve Güncellemeler' },
    'Panel frei nutzbar · MIT': { en: 'Panel free to use · MIT', fr: 'Panel libre d’utilisation · MIT', es: 'Panel de uso libre · MIT', nl: 'Panel vrij te gebruiken · MIT', pl: 'Panel do swobodnego użytku · MIT', tr: 'Panel ücretsiz kullanılabilir · MIT' },
    'CloudCore Support (optional)': { en: 'CloudCore Support (optional)', fr: 'Support CloudCore (optionnel)', es: 'Soporte de CloudCore (opcional)', nl: 'CloudCore-ondersteuning (optioneel)', pl: 'Wsparcie CloudCore (opcjonalnie)', tr: 'CloudCore Destek (isteğe bağlı)' },
    'Updates ansehen': { en: 'View updates', fr: 'Voir les mises à jour', es: 'Ver actualizaciones', nl: 'Updates bekijken', pl: 'Zobacz aktualizacje', tr: 'Güncellemeleri gör' },
    'Wirtschaft': { en: 'Economy', fr: 'Économie', es: 'Economía', nl: 'Economie', pl: 'Ekonomia', tr: 'Ekonomi' },
    'Live-Karte': { en: 'Live map', fr: 'Carte en direct', es: 'Mapa en vivo', nl: 'Live kaart', pl: 'Mapa na żywo', tr: 'Canlı harita' },
    'Schnellzugriff': { en: 'Quick access', fr: 'Accès rapide', es: 'Acceso rápido', nl: 'Snelle toegang', pl: 'Szybki dostęp', tr: 'Hızlı erişim' },
    'Logo, Servername & Sicherheit': { en: 'Logo, server name & security', fr: 'Logo, nom du serveur et sécurité', es: 'Logo, nombre del servidor y seguridad', nl: 'Logo, servernaam & beveiliging', pl: 'Logo, nazwa serwera i bezpieczeństwo', tr: 'Logo, sunucu adı ve güvenlik' },
    'Speichern & prüfen': { en: 'Save & check', fr: 'Enregistrer et vérifier', es: 'Guardar y comprobar', nl: 'Opslaan & controleren', pl: 'Zapisz i sprawdź', tr: 'Kaydet ve kontrol et' },
    'Kein Spieler online': { en: 'No player online', fr: 'Aucun joueur en ligne', es: 'Ningún jugador en línea', nl: 'Geen speler online', pl: 'Brak graczy online', tr: 'Çevrimiçi oyuncu yok' },
    'Logs suchen': { en: 'Search logs', fr: 'Rechercher dans les journaux', es: 'Buscar registros', nl: 'Logs zoeken', pl: 'Szukaj w dziennikach', tr: 'Günlüklerde ara' },
    'Alle': { en: 'All', fr: 'Tous', es: 'Todos', nl: 'Alle', pl: 'Wszystkie', tr: 'Tümü' },
    'Fehler': { en: 'Errors', fr: 'Erreurs', es: 'Errores', nl: 'Fouten', pl: 'Błędy', tr: 'Hatalar' },
    'Archiv': { en: 'Archive', fr: 'Archive', es: 'Archivo', nl: 'Archief', pl: 'Archiwum', tr: 'Arşiv' },
    'Dein Server': { en: 'Your server', fr: 'Votre serveur', es: 'Tu servidor', nl: 'Jouw server', pl: 'Twój serwer', tr: 'Sunucun' },
    'CloudCore lädt…': { en: 'CloudCore loading…', fr: 'CloudCore charge…', es: 'CloudCore cargando…', nl: 'CloudCore laden…', pl: 'CloudCore ładuje…', tr: 'CloudCore yükleniyor…' },
};

// Longer fragments replaced inside sentences (German only, safe phrases).
const fragments: [string, string][] = [
    ['Wrong username or password', 'Falscher Benutzername oder falsches Passwort'],
    ['The language to use on Chat/Discord messages.', 'Die Sprache für Panel, Chat und Discord-Nachrichten. Standard ist Deutsch.'],
    ['Your server timezone is set to', 'Deine Server-Zeitzone ist'],
    ['It is recommended that you configure at least one.', 'Es wird empfohlen, mindestens eine zu konfigurieren.'],
    ['The player will be able to rejoin the server.', 'Der Spieler kann dem Server wieder beitreten.'],
    ['The player will not be notified of the revocation.', 'Der Spieler wird über den Widerruf nicht benachrichtigt.'],
    ['The revocation cannot be undone!', 'Der Widerruf kann nicht rückgängig gemacht werden!'],
    ['Invite some friends to join in!', 'Lade Freunde ein, mitzuspielen!'],
    ['Do not reuse the same token for another bot.', 'Verwende denselben Token nicht für einen anderen Bot.'],
    ['players connected', 'Spieler verbunden'],
    ['No players online.', 'Keine Spieler online.'],
    ['No players to show.', 'Keine Spieler anzuzeigen.'],
    ['You have reached the end of the list.', 'Du hast das Ende der Liste erreicht.'],
    ['No actions found.', 'Keine Aktionen gefunden.'],
    ['ahead', 'vor'],
    ['behind', 'hinter'],
];

const originalText = new WeakMap<Text, string>();
const originalAttr = new WeakMap<Element, Record<string, string>>();

// Patterns for dynamic sentences, e.g. "Kick Max" or "Expires in 2 days.".
const germanPatterns: [RegExp, string][] = Object.entries(germanUi)
    .filter(([en]) => en.includes('{}'))
    .map(([en, de]) => {
        const rx = en.split('{}').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)');
        return [new RegExp(`^${rx}$`), de] as [RegExp, string];
    });

const dynamicGerman: [RegExp, (...m: string[]) => string][] = [
    [/^(\d+)\s+players?\s+connected$/, (n) => `${n} Spieler verbunden`],
    [/^(\d+)\s+players?\s+online$/, (n) => `${n} Spieler online`],
    [/^(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago$/, (n, u) => `vor ${n} ${({ second: 'Sekunden', minute: 'Minuten', hour: 'Stunden', day: 'Tagen', week: 'Wochen', month: 'Monaten', year: 'Jahren' } as Record<string,string>)[u]}`],
    [/^(\d+)\s+(seconds|minutes|hours|days|weeks|months|years)$/, (n, u) => `${n} ${({ seconds: 'Sekunden', minutes: 'Minuten', hours: 'Stunden', days: 'Tage', weeks: 'Wochen', months: 'Monate', years: 'Jahre' } as Record<string,string>)[u]}`],
    [/^Invalid CitizenFX ID\d*$/, () => 'Ungültige CitizenFX-ID'],
    [/^Invalid IDs:\s*(.+)$/, (ids) => `Ungültige IDs: ${ids}`],
    [/^Error running command:\s*(.+)$/, (e) => `Fehler beim Ausführen des Befehls: ${e}`],
];

function translateString(value: string, lang: CloudLanguage): string {
    const trimmed = value.trim();
    if (!trimmed) return value;
    if (lang === 'de') {
        const direct = germanUi[trimmed];
        if (direct) return value.replace(trimmed, direct);
        for (const [rx, de] of germanPatterns) {
            const m = trimmed.match(rx);
            if (m) {
                let i = 0;
                return value.replace(trimmed, de.replace(/\{\}/g, () => m[++i] ?? ''));
            }
        }
        for (const [rx, fn] of dynamicGerman) {
            const m = trimmed.match(rx);
            if (m) return value.replace(trimmed, fn(...m.slice(1)));
        }
    }
    const entry = dict[trimmed];
    if (entry) {
        const translated = lang === 'de' && !entry.de && /[äöüÄÖÜß]/.test(trimmed)
            ? trimmed
            : entry[lang];
        if (translated) return value.replace(trimmed, translated);
        if (lang === 'en') return value;
    }
    if (lang === 'de') {
        let out = value;
        for (const [en, de] of fragments) out = out.split(en).join(de);
        return out;
    }
    return value;
}

export function translateCloudString(value: string): string {
    return translateString(value, getCloudLanguage());
}

function isSkipped(node: Node): boolean {
    let el = node.parentElement;
    while (el) {
        const tag = el.tagName;
        if (tag === 'PRE' || tag === 'CODE' || tag === 'TEXTAREA' || tag === 'SCRIPT' || tag === 'STYLE') return true;
        if (el.hasAttribute('data-no-translate')) return true;
        el = el.parentElement;
    }
    return false;
}

export function applyTranslations(root: ParentNode = document.body) {
    if (!root) return;
    const lang = getCloudLanguage();
    document.documentElement.lang = lang;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    while (walker.nextNode()) texts.push(walker.currentNode as Text);
    for (const node of texts) {
        if (isSkipped(node)) continue;
        if (!originalText.has(node)) originalText.set(node, node.nodeValue ?? '');
        const original = originalText.get(node)!;
        // React may have updated the node since; if current value is neither
        // the original nor its translation, treat current as new original.
        const current = node.nodeValue ?? '';
        const expected = translateString(original, lang);
        if (current !== original && current !== expected) {
            originalText.set(node, current);
        }
        const next = translateString(originalText.get(node)!, lang);
        if (node.nodeValue !== next) node.nodeValue = next;
    }
    const els = (root as Element).querySelectorAll
        ? (root as Element).querySelectorAll('[placeholder],[title],[aria-label]')
        : [];
    els.forEach((el) => {
        if (isSkipped(el)) return;
        const store = originalAttr.get(el) ?? {};
        for (const attr of ['placeholder', 'aria-label', 'title']) {
            const current = el.getAttribute(attr);
            if (current === null) continue;
            if (!(attr in store)) store[attr] = current;
            const expected = translateString(store[attr], lang);
            if (current !== store[attr] && current !== expected) store[attr] = current;
            const next = translateString(store[attr], lang);
            if (current !== next) el.setAttribute(attr, next);
        }
        originalAttr.set(el, store);
    });
}

let started = false;
export function initCloudLanguage() {
    const lang = getCloudLanguage();
    document.documentElement.lang = lang;
    window.txBrowserLocale = lang;
    if (started) return;
    started = true;
    const run = () => applyTranslations();
    if (document.body) run();
    else document.addEventListener('DOMContentLoaded', run);
    let queued = false;
    const observer = new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; applyTranslations(); });
    });
    const startObserver = () => observer.observe(document.body, {
        childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'],
    });
    if (document.body) startObserver();
    else document.addEventListener('DOMContentLoaded', startObserver);
}
