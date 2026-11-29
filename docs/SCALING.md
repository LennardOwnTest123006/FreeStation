# FreeStation: wie viele Nutzer gehen mit 0 €?

Stand: Update 1.1.1. Alle Zahlen sind **Schätzungen** (aus den Grenzen des kostenlosen Supabase-Tarifs und eigenen kleinen Tests), nicht an echten Nutzern gemessen. Nach dem Start im Supabase-Dashboard unter *Usage* nachsehen.

## Was unbegrenzt ist
Alles, was lokal läuft oder vom CDN kommt: Spielen, installierte Spiele, Store-Katalog, Spiele-Downloads, App-Updates, Neuigkeiten (`cdn/`, ausgeliefert über jsDelivr und GitHub). Wer **kein Konto** hat, kostet nichts.

## Was Grenzen hat (nur Konto, Cloud-Spielstände, Bestenlisten, Online-Status, Benachrichtigungen)

| Grenze (kostenloser Tarif, aus dem Gedächtnis) | Reicht für |
|---|---|
| Datenverkehr ca. 5 GB/Monat | ca. 50.000 bis 100.000 aktive Spieler pro Tag |
| Datenbank ca. 500 MB, davon etwa 400 MB nutzbar | ca. 200.000 bis 300.000 registrierte Konten (mit Winterschlaf), ca. 80.000 ohne |
| Server-Funktion ca. 500.000 Aufrufe/Monat (nur Anmelden/Registrieren) | ca. 500.000 Neuanmeldungen/Monat |
| Rechenleistung (kleine Instanz) | getestet: ca. 100 Aufrufe/s fehlerfrei |

## Was eingebaut ist, um das Maximum herauszuholen
- Häufige Aufrufe als Datenbank-Funktionen (`fs_presence`, `fs_saves_*`, `fs_notifs*`, …) statt Server-Funktion.
- Online-Meldung nur 44 Byte; Namensliste nur auf Abruf; Spielstände nur, was sich geändert hat (`synced_at`).
- Rückdruck: Alle Online-Meldungen zusammen bleiben bei etwa 4 Aufrufen pro Sekunde, egal wie viele online sind. Der Server sagt der App, wie selten sie sich melden soll: im Leerlauf 15 Minuten bis 24 Stunden (Intervall = Zahl der Online-Spieler / 4 Sekunden), im Spiel dreimal so oft. Zufallsanteil gegen gleichzeitigen Ansturm. Bei Störung pausiert die App ihre Online-Aufrufe (2 Minuten bis 6 Stunden).
- Zwischengespeicherte Zahlen (`fs_stats`, jede Minute), tägliches Aufräumen (abgelaufene Anmeldungen, alte Zähler, entschiedene Anfragen nach 60 Tagen, gelesene Benachrichtigungen nach 90 Tagen).
- Größenlimits: Spielstand 20 kB je Spiel und 200 kB je Konto, Einreichungen 25 MB, höchstens 5 offene Anfragen je Konto.
- **Winterschlaf:** Konten ohne Aktivität seit 90 Tagen werden jede Nacht (`fs-hibernate`) verpackt: alle Spielstände eines Kontos kommen in **eine** komprimierte Zeile (`fs_archive`), die vielen Einzelzeilen samt Indizes verschwinden. Nichts wird gelöscht. Beim nächsten Anmelden (Trigger auf `last_login`) oder bei der ersten Online-Meldung/Spielstand-Abfrage wird alles automatisch und verlustfrei zurückgeholt (`fs_wake`). Getestet: Spielstände, Erfolge, Statistik und Zeitstempel sind danach identisch.

## Wenn mehr nötig ist
1. Supabase Pro (ca. 25 $/Monat): grob 10- bis 50-fache Grenzen.
2. Cloud-Spielstände nur auf Wunsch (spart pro Konto den größten Teil).
3. Zweites kostenloses Backend (z. B. Cloudflare D1, 5 GB) für Konten: mehr Platz, aber ein größerer Umbau.

## Endstand (Update 1.1.3): Rhythmus ist am Anschlag
- **Im Leerlauf macht die App keinen einzigen Online-Aufruf.** Eine geöffnete, aber ruhende FreeStation kostet nichts. „Dauernd aktiv“ ist damit praktisch unbegrenzt.
- **Beim Start genau ein Aufruf** (`fs_boot`): aufwecken, neue Spielstände, Bibliothek, Online-Meldung, ungelesene Benachrichtigungen. Vorher waren es vier bis fünf.
- **Nur im Spiel** gibt es Online-Meldungen, alle 5 Minuten bis zu mehreren Stunden (vom Server je nach Andrang gestreckt, Ziel: alle Spieler zusammen ca. 4 Aufrufe/s).
- Spielstände: beim Beenden eines Spiels und nur das, was sich geändert hat.
- Typischer Tag eines Spielers: etwa 3 bis 6 Aufrufe, ca. 2 bis 5 kB Datenverkehr.

**Grenze (kostenloser Tarif):** Datenverkehr ca. 5 GB/Monat ⇒ grob **40.000 bis 100.000 aktive Spieler pro Tag** mit Konto. Danach ist in diesem Aufbau nichts mehr herauszuholen; weiter geht es nur mit Pro oder einem zweiten Backend. Gleichzeitig spielende Spieler: je nach Andrang mehrere 100.000 (die Meldungen werden entsprechend gestreckt).

## Lokal zuerst (Update 1.2.0)
- **Lokales Profil:** Jeder hat sofort ein Profil auf dem eigenen PC (Name, Spielstände, Erfolge, beste Punkte, Bestenliste „Dieser PC“). Das braucht **keinen Server, kein Konto und keine Anmeldung**.
- **Online-Konto ist freiwillig** und nur für die Weltrangliste, „wer ist online“ und Benachrichtigungen zu Anfragen nötig.
- **Cloud-Spielstände sind standardmäßig aus.** Stattdessen: tägliche lokale Sicherung (die letzten 7), Export/Import als eine kleine Datei (Cloud-Ordner oder USB-Stick). Ein Online-Konto ohne Cloud-Spielstände braucht nur etwa 0,5 kB.
- **Konto löschen** in der App (löscht alles auf dem Server, lokal bleibt alles).

### Reichweite nach Nutzungsart (kostenloser Tarif, Schätzung)
| Nutzung | Server-Last | Reichweite |
|---|---|---|
| Nur lokal (Standard) | keine | **unbegrenzt** |
| Online-Konto ohne Cloud-Spielstände | ca. 0,5 kB je Konto, wenige kB Datenverkehr pro Tag | ca. 500.000+ Konten, ca. 100.000 aktive pro Tag |
| Online-Konto mit Cloud-Spielständen (mit Winterschlaf) | ca. 1 bis 6 kB je Konto | ca. 200.000 bis 300.000 Konten, ca. 40.000 bis 100.000 aktive pro Tag |

## Endgültig (Update 1.3.0): lokales Konto, Server nur selten
- **Es gibt keine Server-Konten mehr für Spieler.** Das Profil (Name, Spielstände, Erfolge, beste Punkte) ist **lokal**. Registrieren entfällt. Nur Admin-Konten (Veröffentlichen, Prüfen) gibt es weiter.
- **Der Server wird nur für die Weltrangliste kurz gebraucht:** höchstens alle 12 Stunden werden die besten Punkte gesammelt gesendet (anonyme Geräte-Kennung + Profilname, kein Konto, kein Passwort). Die App sendet nur, wenn die Punkte in die Top 100 kommen könnten.
- **Der Server speichert nur die besten 100 je Spiel** (`fs_lb`). Der Speicher wächst nicht mit der Zahl der Spieler: 8 Spiele × 100 Einträge sind weniger als 100 kB, egal ob 1.000 oder 10 Millionen Spieler.
- Die Rangliste wird beim Öffnen eines Spiels geholt und 6 Stunden zwischengespeichert (ca. 1 kB).
- Vorschläge für Spiele/Medien laufen über GitHub-Anfragen (kostenlos, keine Server-Last).
- Grenzen der Weltrangliste: Sie beruht auf Vertrauen (ohne Konto kann man nicht prüfen, ob Punkte echt sind); höchstens 2 Sendungen je Gerät in 6 Stunden. Fälschungen kann der Admin per Datenbank löschen.

**Reichweite:** praktisch **unbegrenzt viele Spieler** (auch gleichzeitig), weil pro Spieler nur wenige hundert Byte alle 12 Stunden anfallen. Die Obergrenze ist dann nur noch der Datenverkehr der Rangliste: etwa 1 bis 2 kB pro Spieler und Tag, also grob **mehrere Millionen aktive Spieler pro Monat** bei 5 GB, sofern nur wenige täglich die Rangliste öffnen. (Schätzung, nicht gemessen.)

## Cloud-Sync (freiwillig, ab Update 1.5)
- Kein Konto, kein Passwort: ein zufälliger **Sync-Code** (100 Bit, z. B. `T4EKT-S5AWN-1X8VA-2C2MR`) verbindet Geräte. Daraus entstehen auf dem Gerät Kennung, Schreib-Token und AES-256-Schlüssel.
- Der Server (`fs_sync`) speichert pro Spieler **eine** verschlüsselte, gepackte Zeile (höchstens 90 kB, typisch 1 bis 5 kB), die er nicht lesen kann. Ohne Code kann niemand lesen oder schreiben; Direktzugriff auf die Tabelle ist gesperrt.
- Aufrufe: 1× beim Start (fast immer „unverändert“, ca. 100 Byte), Hochladen frühestens 5 Minuten nach einer Änderung und beim Beenden, nie im Leerlauf. Server begrenzt zusätzlich (ein Schreiben je 20 s je Konto, Neuanlagen 30/min).
- Lokal zuerst: alles läuft weiter offline; die Cloud ist nur Abgleich (neuerer Spielstand je Spiel gewinnt, Erfolge werden vereinigt).
- Gegen Schummeln: veränderte lokale Daten (`integrity = modified`) werden nie hochgeladen; Punkte der Weltrangliste kommen nie aus der Cloud (nur Spielstände, Erfolge, Statistik); Sperren des Auto-Ban-Bots gelten für alle Geräte desselben Cloud-Kontos (Gerätekennungen werden verknüpft). Ehrlich: Wer den Code kennt, kann seine **eigenen** Spielstände ändern; das zählt aber nie für die Weltrangliste.
- Speicher: ca. 1 bis 5 kB je Spieler; ohne Nutzung seit 2 Jahren wird die Zeile gelöscht. Bei 400 MB nutzbar: weit über 100.000 Cloud-Konten (Schätzung).

## Drop Four online und Warteschlange (Update 1.5.1)
- Partien laufen direkt zwischen den PCs (P2P); der Server vermittelt nur die ersten 10 bis 20 Sekunden (ca. 8 bis 12 kleine Aufrufe, 5 bis 8 kB je Partie).
- **Warteschlange:** Mehr als 120 neue Suchen in 10 Sekunden (ca. 12 Partien/s) nimmt der Server nicht an und antwortet `busy`. Auch bei Netzausfall wartet die App automatisch (8 bis 60 s Pause mit Zufallsanteil, bis 5 Minuten) und zeigt „Du bist in der Warteschlange“. Getestet mit zwei Apps bei künstlich vollem Server: warten, dann verbinden, dann Partie.
- **Reichweite (Schätzung, nicht gemessen):** ca. 5.000 bis 6.000 gleichzeitige Spieler (ca. 2.500 bis 3.000 Partien), ca. 20.000 bis 30.000 Partien/Tag im kostenlosen Tarif.
- **Wecker:** Datenbank-Jobs (Statistik jede Minute, Wach-Job alle 6 h) und täglicher GitHub-Wecker (Spiele, Rangliste, Cloud-Sync, Server-Funktion).

## Drop Four: maximal ausgereizt (Update 1.5.2)
- **Weniger Aufrufe je Partie:** Suche und Angebot in einem Aufruf (`fs_mm_find` mit Angebot), nur der Gastgeber schließt den Raum. Je Partie jetzt ca. 6 bis 8 kleine Aufrufe statt 10 bis 12. Zwei, die im selben Moment suchen, verpassen sich nicht mehr.
- **Schnellere Datenbank:** Räume und Zähler liegen in flüchtigen Tabellen ohne Schreibprotokoll (`UNLOGGED`) mit passenden Indizes. Inhalt ist nur kurzlebig und darf bei einem Neustart verloren gehen.
- **Gemessen (echter Server, über Proxy):** 60 Partien in 5 Sekunden (216 Aufrufe, ca. 43 Aufrufe/s), 0 Fehler, Antwortzeit Median 0,3 s, 95 % unter 0,65 s. Darüber greift die Warteschlange (150 Suchen je 10 s ≈ 15 Partien/s).
- **Reichweite (Schätzung aus diesen Werten, nicht über längere Zeit gemessen):** bei 5 Minuten je Partie ca. 4.000 laufende Partien gleichzeitig (ca. 8.000 Spieler); Datenverkehr reicht für ca. 1 Mio. Partien/Monat (ca. 30.000 bis 40.000 am Tag). Das ist die Grenze des kostenlosen Tarifs.
