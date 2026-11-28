[English](README.md) · **Deutsch**

# FreeStation

<img src="logo.svg" width="96" align="right" alt="FreeStation FS Logo">

Die Gratis-Spielekonsole als Windows-App. Oberfläche in Schwarz, Grau und Weiß wie ein Konsolen-Startbildschirm,
mit kleinen Akzenten in Orange, Lila und Grün.

- **Nur Gratis-Spiele.** Jedes Spiel wird geprüft: Preis 0, freie Lizenz, keine Werbung, keine Käufe, kein Tracking, kein Internet.
- **Läuft als App auf dem Windows-Desktop** (kein Betriebssystem-Wechsel), startet im **Vollbild**. Spiele laufen **direkt im Fenster**.
- **GPU-Grafik mit WebGPU** für 2D, 2.5D und 3D (kein WebGL). WebGPU nutzt je nach PC Vulkan oder Direct3D 12.
- **44 Sprachen** plus **System-Standard** (folgt Windows automatisch, auch ohne Neustart), auch Rechts-nach-links (Arabisch, Hebräisch, Persisch, Urdu).
- **Steuerung** per Controller, Tastatur oder Maus. **Einführung** beim ersten Start.
- **Uhr** nach Windows-Zeitzone und -Format (24 h oder 12 h), umschaltbar unter Anzeige & Grafik. Großes Datum und Uhrzeit im Schnellmenü.
- **Controller:** Erkennt Controller automatisch (USB oder Bluetooth) mit Meldung oben rechts. Die Seite **Einstellungen → Controller** hat einen Live-Tastentest
  und einen Vibrationstest. Die Tasten-Symbole passen sich an (A/B oder ✕/○).
- **Vibration:** Alle Spiele vibrieren bei Treffern, Punkten und Sprüngen. Die Stärke ist einstellbar (schwach, mittel, stark), dazu kommt auf Wunsch ein leichtes Vibrieren in den Menüs.
- **Erfolge und Spielzeit:** Jedes Spiel hat Erfolge mit Popup beim Freischalten und Fortschritt auf dem Startbildschirm.
  Die Spiele-Reihe ist nach „zuletzt gespielt“ sortiert.
- **Store (Supabase):** Spiele herunterladen und aktualisieren, mit Prüfsummen- und Gratis-Prüfung. Entwickler reichen Spiele mit
  einem Befehl ein, du gibst sie frei. Siehe [docs/STORE.md](docs/STORE.md).
- **Updates:** FreeStation aktualisiert sich selbst (signiert, mit automatischem Zurückfallen). Siehe [docs/RELEASE.md](docs/RELEASE.md).
- **Konto ohne E-Mail** (Benutzername, Name, Passwort), **Cloud-Speicher** für alle Spiele (automatisch), **Ranglisten** und
  **wer ist online**. Pro Spiel: Vibration, Online, Auto-Speichern an/aus.
- **Medien:** YouTube (TV-Oberfläche, Controller), Twitch und ein Browser direkt in FreeStation. Netflix, Disney+, Prime Video
  und Spotify brauchen Kopierschutz (Widevine-DRM), den Electron nicht hat, und öffnen deshalb im normalen Browser.
- **3D-Startbildschirm:** schwebende Würfel mit WebGPU im Hintergrund, ruhige Linienwellen, weiche Übergänge.
- **Medien:** startet [chiaki-ng](https://github.com/chiaki-ng/chiaki-ng) (PS4/PS5 Remote Play), wenn es installiert ist.

## Starten

```bash
npm install
npm start          # App im Vollbild (F11 = Vollbild an/aus)
npm test           # 41 Tests
npm run validate   # alle Spiele in games/ prüfen
```

### Windows-Installer (FreeStation-Setup.exe / .zip)

```bash
npm run dist       # baut dist/FreeStation-Setup.exe und dist/FreeStation-Setup.zip (läuft auf Windows, Linux und macOS, kein Wine nötig)
```

Der Installer hat einen modernen Assistenten in über 40 Sprachen (automatisch nach Windows), installiert **ohne Admin-Rechte**
nach `%LOCALAPPDATA%\Programs\FreeStation`, legt Desktop- und Startmenü-Verknüpfung an, erscheint unter „Apps & Features“
und hat ein Deinstallationsprogramm. Einstellungen und Spielstände in `%APPDATA%\FreeStation` bleiben beim Deinstallieren erhalten.

Automatisch auf GitHub: Jeder Push baut den Installer (Actions → „Windows-Installer bauen“ → Artefakt **FreeStation-Setup**).
Ein Tag `v0.4.0` macht daraus ein Release mit Download.

Da der Installer nicht digital signiert ist, zeigt Windows SmartScreen beim ersten Start „Der Computer wurde durch Windows geschützt“.
Dann auf **Weitere Informationen → Trotzdem ausführen** klicken.

## Bedienung

| Aktion | Tastatur | Controller | Maus |
|---|---|---|---|
| Bewegen | Pfeiltasten | Steuerkreuz / linker Stick | zeigen |
| Auswählen / Spielen | Enter | A | klicken |
| Zurück | Esc | B | ‹-Knopf |
| Spiele / Medien | Bild hoch / runter | L1 / R1 | Reiter klicken |
| Schnellmenü (auch im Spiel) | F1 oder Pos1 | Guide-Taste oder Start | Profilbild |
| Spiel verlassen | Esc halten | Select + Start halten | Schnellmenü → Spiel beenden |
| Vollbild | F11 | | |

Das **Schnellmenü** pausiert das laufende Spiel (Fortsetzen, Spiel beenden, Ton, Vollbild, Sprache, Remote Play).

## Grafik: WebGPU, Vulkan, Leistung

- Alle Spiele zeichnen mit **WebGPU** über `sdk/fs-gpu.js`: 2D-Formen mit weichen Kanten und Leuchten, 3D-Würfelwelten mit Licht,
  Nebel und 4x-Kantenglättung, perspektivisch (3D) oder isometrisch (2.5D).
- Unter Windows wählt WebGPU selbst Direct3D 12 oder Vulkan. Ein direkter Vulkan-Zugriff ist in einer App wie dieser nicht möglich,
  dafür bräuchte jedes Spiel nativen Code, und den lässt die Sicherheitsprüfung absichtlich nicht zu.
- **Einstellungen → Anzeige & Grafik → Vulkan** schaltet zusätzlich Chromiums eigene Grafik (ANGLE und Compositor) auf Vulkan.
  Der Bereich zeigt an, was auf dem PC wirklich aktiv ist.
- **Maximale Leistung** (Standard: an): leistungsstarke Grafikkarte bevorzugen, keine Drosselung im Hintergrund.
- Hat ein PC kein WebGPU, laufen die 2D-Spiele mit einer Canvas2D-Notlösung weiter. Die 3D-Spiele brauchen WebGPU.

## Sprachen

- Die Sprache ist **System-Standard** (folgt Windows) oder eine der 44 Sprachen. Texte: `src/shared/locales/`.
- **Spieltitel sind Namen** (z. B. „Vektor Run“) und werden nie übersetzt.
- Spiele **müssen nichts übersetzen**: FreeStation gibt jedem Spiel die gewählte Sprache und Standardtexte mit
  (Punkte, Bestwert, Start, Game over, Gewonnen, Level, Leben, Züge, Pause).
- Spiele **können** sich selbst übersetzen: `locales/<sprache>.json` im Spiele-Ordner. FreeStation wählt automatisch die
  Datei zur eingestellten Sprache und zeigt in der Spiel-Info „Vom Spiel übersetzt“ oder „Nutzt FreeStation-Texte“.

## chiaki-ng (Remote Play)

chiaki-ng ist ein eigenes, freies Programm unter der AGPL-3.0. FreeStation enthält **keinen Code** daraus. Es sucht das
installierte Programm (`C:\Program Files\chiaki-ng\chiaki.exe`, Flatpak unter Linux) oder du wählst es unter
**Medien → Programm wählen**. Dann startet FreeStation es wie ein Startmenü und kommt nach dem Beenden zurück.
Remote Play braucht eine eigene PS4 oder PS5.

## Aufbau

```
src/main/        Electron-Hauptprozess (Vollbild, Grafik-Schalter, Spiele-Sandbox, Prüfung, chiaki-ng-Start)
src/renderer/    Oberfläche (Startbildschirm, Bibliothek, Einstellungen, Schnellmenü, Einführung)
src/shared/      Spiele-Prüfung und Übersetzungen
games/           5 mitgelieferte Gratis-Spiele (2D: Neon Snake, Orbit Breaker, Pair Pop · 2.5D: Hop Isle · 3D: Vektor Run)
store-games/     Spiele nur im Store (Prism Stack, 3D)
sdk/             fs-sdk.js (Sprache, Speichern, Controller, Pause) und fs-gpu.js (WebGPU 2D/3D)
tools/           fs-publish.js (prüfen, packen, hochladen, freigeben), release.js (signierte Updates), build-installer.js
```

## Stand und Grenzen

- Getestet unter Linux mit Xvfb und WebGPU über SwiftShader (Software-Vulkan): Start, Einführung, Startbildschirm, alle 5 Spiele,
  Schnellmenü mit Pause, Esc-Halten zum Verlassen, Bibliothek, Einstellungen, Arabisch (rechts nach links), Hinzufügen und Ablehnen von Spielen.
- **Nicht getestet:** der echte Windows-Installer, ein echter Controller, echte Grafikkarten, chiaki-ng auf einem PC mit PlayStation.
- Die Übersetzungen stammen von einer KI und sollten von Muttersprachlern geprüft werden.
- Aussehen und Aufbau orientieren sich an Konsolen-Oberflächen. Es werden keine Logos, Symbole, Schriften oder Bilder von Sony oder Microsoft verwendet.
  Vor einer Veröffentlichung den Namen „FreeStation“ auf Markenkonflikte prüfen.
