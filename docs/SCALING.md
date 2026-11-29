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
- Rückdruck: Der Server sagt der App, wie selten sie sich melden soll (5 Minuten bis 1 Stunde). Im Leerlauf alle 15 Minuten. Zufallsanteil gegen gleichzeitigen Ansturm. Bei Störung pausiert die App ihre Online-Aufrufe (2 Minuten bis 6 Stunden).
- Zwischengespeicherte Zahlen (`fs_stats`, jede Minute), tägliches Aufräumen (abgelaufene Anmeldungen, alte Zähler, entschiedene Anfragen nach 60 Tagen, gelesene Benachrichtigungen nach 90 Tagen).
- Größenlimits: Spielstand 20 kB je Spiel und 200 kB je Konto, Einreichungen 25 MB, höchstens 5 offene Anfragen je Konto.
- **Winterschlaf:** Konten ohne Aktivität seit 90 Tagen werden jede Nacht (`fs-hibernate`) verpackt: alle Spielstände eines Kontos kommen in **eine** komprimierte Zeile (`fs_archive`), die vielen Einzelzeilen samt Indizes verschwinden. Nichts wird gelöscht. Beim nächsten Anmelden (Trigger auf `last_login`) oder bei der ersten Online-Meldung/Spielstand-Abfrage wird alles automatisch und verlustfrei zurückgeholt (`fs_wake`). Getestet: Spielstände, Erfolge, Statistik und Zeitstempel sind danach identisch.

## Wenn mehr nötig ist
1. Supabase Pro (ca. 25 $/Monat): grob 10- bis 50-fache Grenzen.
2. Cloud-Spielstände nur auf Wunsch (spart pro Konto den größten Teil).
3. Zweites kostenloses Backend (z. B. Cloudflare D1, 5 GB) für Konten: mehr Platz, aber ein größerer Umbau.
