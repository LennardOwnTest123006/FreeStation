# FreeStation-Store: Spiele hochladen, freigeben, herunterladen

Der Store läuft auf dem Supabase-Projekt **playloop** (`fpuwmdlqhrsqmjzewywe`). Alles von FreeStation hat dort das Präfix `fs_`.

| Teil | Wo | Wer darf |
|---|---|---|
| Spieleliste | Tabelle `fs_games` | alle lesen (nur freigegebene), nur Admins schreiben |
| Einreichungen | Tabelle `fs_submissions`, Speicher `freestation/submissions/<user-id>/` | Entwickler: eigene; Admins: alle |
| Pakete und Bilder | Speicher `freestation/games/<id>/<version>/` | alle laden herunter, nur Admins laden hoch |
| App-Updates | Tabelle `fs_releases`, Speicher `freestation/releases/<version>/app.asar` | alle lesen, nur Admins veröffentlichen |
| Konten (ohne E-Mail) | Tabellen `fs_accounts`, `fs_sessions` | nur über die Server-Funktion `fs-api` |
| Cloud-Spielstände | Tabelle `fs_cloud_saves` | jeder nur seine eigenen (über `fs-api`) |
| Ranglisten, Online | Tabellen `fs_scores`, `fs_presence` | über `fs-api` |
| Admins | Spalte `fs_accounts.is_admin` | nur über SQL / Supabase-Dashboard |

Row Level Security ist überall an. Ohne Konto kann niemand hochladen oder etwas ändern.

## Konten

FreeStation-Konten brauchen **keine E-Mail**: Benutzername (3–20 Zeichen, a–z, 0–9, _), Name und Passwort (mind. 8 Zeichen).
Anlegen und Anmelden geht in der App (Profilbild oben rechts) oder mit dem Werkzeug. Passwörter werden mit PBKDF2
(210 000 Runden) gehasht gespeichert. Die App merkt sich nur ein Sitzungs-Token, nie das Passwort.
Login-Versuche sind gebremst (gegen Passwort-Raten).

## Für Spiele-Entwickler

1. Spiel bauen (siehe [PUBLISHING.md](PUBLISHING.md)) und lokal prüfen:
   ```bash
   node tools/fs-publish.js validate mein-spiel
   ```
2. Einmal ein Konto anlegen (oder in der App):
   ```bash
   node tools/fs-publish.js signup meinname "Mein Name" EinLangesPasswort
   ```
3. Einreichen (Windows PowerShell: `$env:FS_USER="meinname"; $env:FS_PASSWORD="…"`):
   ```bash
   FS_USER=meinname FS_PASSWORD=EinLangesPasswort node tools/fs-publish.js upload mein-spiel
   node tools/fs-publish.js submissions        # Status: pending, approved, rejected
   ```
4. Nach der Freigabe erscheint das Spiel in jeder FreeStation unter **Store**. Neue Version = `version` im Manifest erhöhen
   und erneut einreichen. Spieler sehen dann **Aktualisieren**.

## Für dich als Admin

Dein Admin-Konto heißt `lenny`. Weitere Admins im Supabase SQL-Editor (Projekt playloop):

```sql
update public.fs_accounts set is_admin = true where username = 'benutzername';
```

```bash
export FS_USER=lenny FS_PASSWORD='…'
node tools/fs-publish.js submissions                 # offene Einreichungen
node tools/fs-publish.js approve <einreichungs-id>   # lädt herunter, prüft erneut (gratis, Lizenz, offline …), veröffentlicht
node tools/fs-publish.js reject <einreichungs-id> "Grund"
node tools/fs-publish.js publish store-games/prism-stack   # eigenes Spiel direkt veröffentlichen
```

**Spiel ausblenden:** im SQL Editor `update public.fs_games set status = 'hidden' where id = 'spiel-id';`

## Cloud-Speicher und Online in der App

- **Automatisch gespeichert** wird alles: Spielstände (`FS.save`, `FS.autosave`), Erfolge und Spielzeit. Lokal sofort,
  in der Cloud beim Verlassen eines Spiels, beim Zurück zum Startbildschirm, beim Schließen von FreeStation und alle 5 Minuten.
- **Zusammenführen:** Erfolge werden vereinigt, sonst gewinnt der neuere Stand. So gehen auf zwei PCs keine Erfolge verloren.
- **Pro Spiel** (Spiel wählen → „…“): Vibration, Online/Rangliste und Automatisch speichern einzeln an oder aus.
- **Online:** Ranglisten pro Spiel (Bestwert aus `FS.save({ best })`), und im Schnellmenü, wer gerade online ist und was spielt.

## Was in der App passiert

Store öffnen → Liste kommt vom Server. **Herunterladen**: Paket laden, Größe und SHA-256 prüfen, sicher entpacken
(keine Pfade außerhalb des Ordners), Gratis-Prüfung erneut, dann nach `%APPDATA%\FreeStation\games\<id>` installieren.
Ist eine neuere Version im Store als installiert oder mitgeliefert, zeigt die Karte **Aktualisieren**.

Grenzen: Ein Paket darf höchstens 50 MB groß sein (Speichergrenze des Supabase-Free-Plans).
