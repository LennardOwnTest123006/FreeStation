# Schutz vor Schummeln in FreeStation

**Ehrlich vorweg:** FreeStation läuft auf dem PC des Spielers, und der Quellcode ist öffentlich. Wer den Rechner und den Code kontrolliert, kann **nie zu 100 % ausgesperrt** werden. Das gilt für jedes Programm, bei dem nicht ein Server das Spiel mitrechnet. Deshalb gibt es mehrere Schichten. Die wichtigste liegt auf dem **Server** und lässt sich von der App aus nicht umgehen.

## Schichten

1. **Server als Richter (nicht umgehbar von der App aus)** – `fs_lb_submit`:
   - gültige Spielwerte je Spiel (`lb_min`, `lb_max`), höchste Punkte pro Sekunde (`lb_rate`), Mindest-Spielzeit (`lb_minsec`); bei „weniger ist besser“ (Züge) braucht jeder Zug Zeit,
   - höchstens 2 Sendungen je Gerät in 6 Stunden, höchstens 8 Spiele je Gerät, nur Top 100 je Spiel,
   - gesperrte Geräte (`fs_lb_ban`) werden abgewiesen.
   Selbst wenn jemand die Prüfungen in der App entfernt, lehnt der Server unmögliche Werte ab.
2. **Nur echte, unveränderte Spiele zählen:** Store-Spiele werden beim Installieren mit einer Prüfsumme ihrer Dateien registriert. Wird eine Datei verändert oder ist das Spiel selbst hinzugefügt, zählen seine Punkte nicht für die Weltrangliste. Ältere Installationen werden beim nächsten Start einmal neu aus dem Store geladen und geprüft.
3. **Punkte nur während das Spiel läuft**, mit passender Spielzeit und passenden Werten (`src/shared/anticheat.js`, dieselben Grenzen wie auf dem Server). Erfolge gibt es nur, solange das Spiel wirklich läuft.
4. **Signierte lokale Daten:** Spielstände, Erfolge, Statistik und Punkte sind mit einem geheimen Schlüssel signiert (Windows: durch die Benutzeranmeldung geschützt). Eine Änderung der Datei von außen oder ein gelöschter Schlüssel/Signatur wird erkannt: dann zählen frühere Punkte nicht mehr, und die App bietet an, die Ranglisten-Punkte zurückzusetzen.
5. **Updates sind doppelt geschützt:** Prüfsumme und Ed25519-Signatur des Herausgebers, bei jedem Start geprüft. Eine veränderte Update-Datei wird nicht geladen.
6. **Entwicklerwerkzeuge und Debug-Schnittstelle sind in der installierten App aus.**
7. **Moderation:** Verdächtige Einträge findet man mit `select * from fs_lb_suspects();`, Geräte sperrt man mit `select fs_lb_ban_device('<geräte-id>', 'Grund');` (löscht auch seine Einträge). Beides nur im Supabase-Dashboard (Admin).

## Was das nicht kann
- Es verhindert nicht, dass jemand mit viel Aufwand **plausible** Werte erfindet (z. B. 90 % des erlaubten Höchstwerts mit passender Spielzeit) oder die App selbst umbaut und alle clientseitigen Schichten entfernt. Serverseitige Grenzen, Sendebegrenzung und Moderation halten das klein, aber nicht auf null.
- Die lokalen Schichten schützen vor „mal eben die Datei ändern“, nicht vor einem Programmierer mit Zugriff auf den Quellcode.

## Mögliche nächste Schritte (nicht aktiviert, weil nicht auf Windows testbar)
- Electron-Sicherungen (Fuses), die das Verändern der installierten `app.asar` verhindern, und eine Code-Signatur des Installers (kostet Geld). Ein Fehler dabei kann die App für alle am Start hindern, deshalb nur mit Test auf Windows.
- Die Spiele serverseitig nachrechnen (Wiederholung der Eingaben prüfen): wirksam, aber für jedes Spiel einzeln aufwendig.
