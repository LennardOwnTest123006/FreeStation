[English](README.md) · **Deutsch**

# FreeStation

<img src="logo.svg" width="96" align="right" alt="FreeStation FS Logo">

Die Gratis-Spielekonsole als Windows-App. Oberfläche in Schwarz, Grau und Weiß wie ein Konsolen-Startbildschirm,
mit kleinen Akzenten in Orange, Lila und Grün.

- **Nur Gratis-Spiele.** Jedes Spiel wird geprüft: Preis 0, freie Lizenz, keine Werbung, keine Käufe, kein Tracking, kein Internet.
  Ein Spiel ist vorinstalliert (Hop Isle), 9 Spiele gibt es im Store, alle komplett selbst geschrieben.
- **Windows.** Am PC als App im Vollbild (kein Betriebssystem-Wechsel), am Handy als App mit Touch-Steuerung.
- **Offline:** ohne Internet ist der Store ausgeblendet, installierte Spiele laufen weiter.
- **PC-Spiele:** Es werden nur Spiele angezeigt (Steam, Epic, Roblox, Minecraft und andere), mit Suche. Sie starten als eigenes Programm; FreeStation kommt zurück, wenn du sie schließt.
- **PC-Spiele streamen:** PC-Spiele > *PC-Spiele streamen*: Installiere Sunshine (oder NVIDIA GameStream) auf deinem Spiele-PC, gib seine Adresse ein, koppel einmal. Seine Spiele werden mit Moonlight (im Windows-Setup enthalten) nach FreeStation übertragen.
- **Virenscan:** jedes geladene oder hinzugefügte Spiel wird vorher mit Microsoft Defender geprüft. Scanner können sich irren (Fehlalarm), deshalb warnt FreeStation und du entscheidest.
- **Steuerung** per Controller, Tastatur, Maus oder Touch. **Einführung** mit Auswahl der Steuerung (automatisch erkannt).
  **Bildschirmtastatur** (QWERTZ/QWERTY/AZERTY wie das System) öffnet sich bei Textfeldern automatisch, wenn du mit Controller spielst.
- **Controller:** Vibration direkt im Spiel (Stärke einstellbar), Ton-Ausgabe auf den PlayStation-Controller umschaltbar (per USB), Anleitung zum Koppeln per Bluetooth.
- **Fernseher:** HDMI-Bildmodus (nur TV, duplizieren, erweitern), kabellos (Miracast / Windows + K), TV-Modus mit größerer Schrift und Overscan-Rand.
- **Netzwerk:** WLAN suchen und mit Passwort verbinden.
- **Konto ohne E-Mail** (Benutzername, Name, Passwort) mit **Wiederherstellungscode** (16 Zeichen, einmal angezeigt, gilt einmal, danach neuer Code) für „Passwort vergessen“.
  **Cloud-Speicher** automatisch, **Ranglisten**, **wer ist online**. Pro Spiel: Vibration, Online, Auto-Speichern an/aus.
- **Store (Supabase)** mit Filtern (Handy, nur PC, Touch, Controller, Tastatur & Maus). Siehe [docs/STORE.md](docs/STORE.md).
- **Updates:** FreeStation aktualisiert sich selbst (signiert, mit automatischem Zurückfallen). Siehe [docs/RELEASE.md](docs/RELEASE.md).
- **Medien:** nur noch **YouTube** (TV-Oberfläche, mit Controller). **chiaki-ng** (PS4/PS5 Remote Play) wird mit dem Windows-Setup mitgeliefert.
- **44 Sprachen** plus System-Standard, Englisch als Rückfall. **WebGPU**-Grafik für 2D, 2.5D und 3D.
- **Konsolen-Modus:** mit Windows starten, Anleitung für Shell Launcher / Kiosk in [docs/OS.md](docs/OS.md).
- **Impressum, Datenschutz, Danksagungen:** in der App unter Einstellungen → Über und in [LEGAL.md](LEGAL.md).

## Download

Alle Dateien stehen im [neuesten Release](../../releases/latest): **Windows** (FreeStation-Setup.exe), **Linux** (.AppImage oder .deb), **macOS** (.dmg, nicht signiert: erster Start per Rechtsklick, Öffnen) und **FreeStation-OS-….iso** zum Starten von USB-Stick oder in einer virtuellen Maschine (FreeStation startet im Vollbild, es wird nichts installiert; Fortschritt per Cloud-Sync-Code sichern). Windows hat die meisten Funktionen (PC-Spiele-Erkennung, PS Remote Play); unter Linux und macOS laufen Spiele, Store, Online-Spiel und Sync.

## Regeln für Spiele und Medien / Bedienung

- **Bedienung:** FreeStation funktioniert mit **Controller** oder **Handy-Fernbedienung**, nicht mit Maus und Tastatur (die Bildschirmtastatur bedienst du mit dem Controller).
- **Spiele:** gratis, **keine Werbung, keine Käufe mit echtem Geld**, Controller-Unterstützung Pflicht (`controls` muss `gamepad` enthalten).
- **Medien:** die einzige Ausnahme: Dienste wie **YouTube** dürfen Werbung zeigen oder ein Premium-Abo anbieten, weil sie keine Spiele sind.
- **PC-Spiele:** Es werden nur Spiele angezeigt (Steam, Epic, Roblox, Minecraft und andere), mit Suche. Sie starten als eigenes Programm; FreeStation kommt zurück, wenn du sie schließt.
- **Mods:** Aussehen ändern (Hintergrundbild, Akzentfarbe) unter Einstellungen → Mods. Mods enthalten nur Daten, nie Programmcode.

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
Dann auf **Weitere Informationen → Trotzdem ausführen** klicken. Manche Virenscanner melden unsignierte Installer fälschlich (Fehlalarm).
Nur vom offiziellen Release laden; Fehlalarme kann man dem Hersteller melden (Microsoft: https://www.microsoft.com/wdsi/filesubmission).
Das Setup beendet keine Programme mehr hart (kein `taskkill`), das vermeidet einen häufigen Fehlalarm.


## Bedienung

| Aktion | Tastatur | Controller | Maus |
|---|---|---|---|
| Bewegen | Pfeiltasten | Steuerkreuz / linker Stick | zeigen |
| Auswählen / Spielen | Enter | A | klicken |
| Zurück | Esc | B | ‹-Knopf |
| Spiele / PC / YouTube | Bild hoch / runter | L1 / R1 | Reiter klicken |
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

## Lizenz und Credits

© 2026 **Lennard Pahl** · **CC BY-NC 4.0** ([LICENSE](LICENSE)): kostenlos nutzen, verändern und weitergeben **mit Credits** („FreeStation von Lennard Pahl“) und **nicht für Geld** (keine kommerzielle Nutzung).
Das ist eine „source-available“-Lizenz, keine OSI-Open-Source-Lizenz. Programme anderer behalten ihre eigene Lizenz, siehe [LEGAL.md](LEGAL.md) (Credits).
