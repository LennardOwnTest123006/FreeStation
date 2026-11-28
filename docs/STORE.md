# FreeStation-Store: Spiele hochladen, freigeben, herunterladen

Der Store läuft auf dem Supabase-Projekt **playloop** (`fpuwmdlqhrsqmjzewywe`). Alles von FreeStation hat dort das Präfix `fs_`.

| Teil | Wo | Wer darf |
|---|---|---|
| Spieleliste | Tabelle `fs_games` | alle lesen (nur freigegebene), nur Admins schreiben |
| Einreichungen | Tabelle `fs_submissions`, Speicher `freestation/submissions/<user-id>/` | Entwickler: eigene; Admins: alle |
| Pakete und Bilder | Speicher `freestation/games/<id>/<version>/` | alle laden herunter, nur Admins laden hoch |
| App-Updates | Tabelle `fs_releases`, Speicher `freestation/releases/<version>/app.asar` | alle lesen, nur Admins veröffentlichen |
| Admins | Tabelle `fs_admins` | nur über SQL / Supabase-Dashboard |

Row Level Security ist überall an. Ohne Konto kann niemand hochladen oder etwas ändern.

## Für Spiele-Entwickler

1. Spiel bauen (siehe [PUBLISHING.md](PUBLISHING.md)) und lokal prüfen:
   ```bash
   node tools/fs-publish.js validate mein-spiel
   ```
2. Einmal ein Entwicklerkonto anlegen und die Bestätigungs-E-Mail anklicken:
   ```bash
   node tools/fs-publish.js signup du@example.com EinLangesPasswort
   ```
3. Einreichen (Windows PowerShell: `$env:FS_EMAIL="…"`; macOS/Linux: `export FS_EMAIL=…`):
   ```bash
   FS_EMAIL=du@example.com FS_PASSWORD=EinLangesPasswort node tools/fs-publish.js upload mein-spiel
   node tools/fs-publish.js submissions        # Status: pending, approved, rejected
   ```
4. Nach der Freigabe erscheint das Spiel in jeder FreeStation unter **Store**. Neue Version = `version` im Manifest erhöhen
   und erneut einreichen. Spieler sehen dann **Aktualisieren**.

## Für dich als Admin

**Einmalig: dich zum Admin machen.** Konto mit `signup` anlegen, E-Mail bestätigen, dann im Supabase-Dashboard
(SQL Editor, Projekt playloop) ausführen:

```sql
insert into public.fs_admins (user_id) select id from auth.users where email = 'deine@email.de';
```

**Einreichungen prüfen:**

```bash
node tools/fs-publish.js submissions                 # alle offenen
node tools/fs-publish.js approve <einreichungs-id>   # lädt herunter, prüft erneut (gratis, Lizenz, offline …), veröffentlicht
node tools/fs-publish.js reject <einreichungs-id> "Grund"
```

**Eigenes Spiel direkt veröffentlichen:** `node tools/fs-publish.js publish store-games/prism-stack`

**Spiel ausblenden:** im SQL Editor `update public.fs_games set status = 'hidden' where id = 'spiel-id';`

## Was in der App passiert

Store öffnen → Liste kommt vom Server. **Herunterladen**: Paket laden, Größe und SHA-256 prüfen, sicher entpacken
(keine Pfade außerhalb des Ordners), Gratis-Prüfung erneut, dann nach `%APPDATA%\FreeStation\games\<id>` installieren.
Ist eine neuere Version im Store als installiert oder mitgeliefert, zeigt die Karte **Aktualisieren**.

Grenzen: Ein Paket darf höchstens 50 MB groß sein (Speichergrenze des Supabase-Free-Plans).
