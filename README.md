# FreeStation

<img src="logo.svg" width="96" align="right" alt="FreeStation FS Logo">

Die Gratis-Spielekonsole als Windows-App. Orange, Lila, Grün.

- **Nur Gratis-Spiele.** Jedes Spiel wird geprüft: Preis 0, freie Lizenz, keine Werbung, keine Käufe, kein Tracking.
- **Läuft als App auf dem Windows-Desktop** (kein Betriebssystem-Wechsel), startet im **Vollbild**.
- **44 Sprachen** in der Oberfläche, auch Rechts-nach-links (Arabisch, Hebräisch, Persisch, Urdu).
- **Steuerung** per Gamepad, Tastatur oder Maus.
- Spiele laufen in einer **Sandbox ohne Internet**.

## Starten

```bash
npm install
npm start          # App im Vollbild (F11 = Vollbild an/aus)
npm test           # 25 Tests
npm run validate   # alle Spiele in games/ prüfen
```

### Windows-Installer bauen

Der Installer (`FreeStation Setup x.y.z.exe`) und eine Portable-Version entstehen automatisch auf GitHub:
Actions → „Windows-Installer bauen“ → Artefakt **FreeStation-Windows**. Mit einem Tag `v0.1.0` wird daraus ein Release.
Lokal auf Windows: `npm run dist` (Ergebnis im Ordner `dist/`).

## Steuerung

| Aktion | Tastatur | Gamepad |
|---|---|---|
| Bewegen | Pfeiltasten | Steuerkreuz / linker Stick |
| Auswählen | Enter | A |
| Zurück | Esc | B |
| Reiter wechseln | Bild hoch / runter | L1 / R1 |
| Spiel verlassen | Esc halten | Select + Start halten |
| Vollbild | F11 | |

## Spiele veröffentlichen

Siehe [docs/PUBLISHING.md](docs/PUBLISHING.md). Kurz: Ordner mit `manifest.json` und `index.html` bauen,
`node tools/fs-publish.js validate mein-spiel` ausführen, in der App unter **Publish** hinzufügen.

## Sprachen

Alle Texte stehen in `src/shared/locales/`. Eine neue Sprache = ein neuer Block mit allen Schlüsseln aus `en`.
`npm test` prüft, dass keine Sprache etwas vergisst. Fehlt ein Schlüssel, nutzt die App Englisch.
Die Sprache wird beim ersten Start aus Windows übernommen und lässt sich in den Einstellungen ändern.

## Aufbau

```
src/main/        Electron-Hauptprozess (Vollbild, Spiele-Sandbox, Prüfung beim Hinzufügen)
src/renderer/    Oberfläche (Menü, Hintergrund, Ton, Gamepad)
src/shared/      Spiele-Prüfung und Übersetzungen
games/           mitgelieferte Gratis-Spiele (Neon Snake, Orbit Breaker, Pair Pop)
sdk/             fs-sdk.js für Spiele-Entwickler
tools/           fs-publish.js (prüfen und .fsgame-Paket bauen)
```

## Stand und Grenzen

- Der Windows-Installer wird auf GitHub gebaut. Auf Linux getestet: Start, Vollbild-Oberfläche, Spiele, Sandbox (Internet blockiert),
  Hinzufügen und Ablehnen von Spielen, gepackte App. **Nicht getestet:** der echte Windows-Installer und ein echtes Gamepad.
- Es gibt noch **keinen Online-Store**. Spiele kommen als Ordner in die App. Ein Server für Konten und Uploads ist der nächste Schritt.
- „Jede Sprache“: 44 Sprachen sind drin. Es gibt rund 7.000 Sprachen, deshalb ist das System auf Erweiterung ausgelegt.
  Die Übersetzungen stammen von einer KI und sollten von Muttersprachlern geprüft werden.
- Die Spiele-Prüfung findet verbotene Inhalte per Stichwort-Suche. Sie ersetzt keine menschliche Prüfung bei einem öffentlichen Store.
- Name und Logo sind eigene Entwürfe. Vor einer Veröffentlichung den Namen „FreeStation“ auf Markenkonflikte prüfen.
