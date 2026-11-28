# TACTICAL OPS – spielbarer Browser-Prototyp

## Starten
- Python 3.11+ installieren (nur für den Server/Entwickler, nicht für Spieler).
- `pip install -r requirements.txt`
- `uvicorn server:app --host 127.0.0.1 --port 8000`
- Im Browser `http://127.0.0.1:8000` öffnen.
- Für schnelles Testen: „Ohne Konto testen“ anklicken. Steuerung: WASD, Shift, Space, Maus, Linksklick, R, H, E, 1/2/3, ESC.

## Konto
Backend unterstützt E-Mail-Code-Verifizierung, Login und serverseitiges Speichern von Level/XP/Progress. SMTP ist für echte E-Mail-Zustellung erforderlich. Ohne SMTP werden Codes nur im Server-Log ausgegeben. Vor öffentlichem Betrieb `APP_SECRET` setzen, HTTPS, Rate-Limits, Datenschutz/AGB, sichere E-Mail-Konfiguration und Datenbank-Backups einrichten.

## Umfang und Grenzen
Enthalten ist ein früher 3D-Third-Person-Prototyp mit Wüstenanlage, einfacher Spielfigur, drei Kontrollpunkten, einfacher Botbewegung/Angriff, drei Testwaffen, Munition, Spritzen, Leben/Respawn, Timer und HUD. Noch NICHT enthalten: echtes Netzwerk-Multiplayer, Matchmaking, vollwertige Animationen, authentische Waffenmodelle, echte Gebäudebegehbarkeit/Innenräume, vollständige Loot-/Inventarsysteme, Anti-Cheat, produktionsreife Persistenz der gesamten Matchstatistik. Die aktuelle KI und Trefferlogik sind Platzhalter für den gemeinsamen Spieltest.

Die 3D-Bibliothek wird über ein CDN geladen; beim Spielen ist daher eine Internetverbindung erforderlich. Dies ist ein Prototyp und kein fertiges USK-18-Spiel.
