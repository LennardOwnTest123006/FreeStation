# Ein Spiel für FreeStation veröffentlichen

FreeStation zeigt **nur Gratis-Spiele**. Spiele sind Web-Spiele (HTML, JavaScript, Bilder, Ton) und laufen offline.

## 1. Ordner anlegen

```
mein-spiel/
  manifest.json
  index.html
  game.js ...
  icon.svg           (Kachel-Bild, quadratisch)
  fs-sdk.js          (optional, aus sdk/ kopieren)
```

## 2. manifest.json

```json
{
  "id": "mein-spiel",
  "title": { "en": "My Game", "de": "Mein Spiel" },
  "description": { "en": "Short text.", "de": "Kurzer Text." },
  "version": "1.0.0",
  "author": "Dein Name",
  "entry": "index.html",
  "free": true,
  "price": 0,
  "license": "MIT",
  "assetsLicense": "CC0-1.0",
  "ageRating": 0,
  "languages": ["en", "de"]
}
```

## 3. Regeln (werden automatisch geprüft)

| Regel | Prüfung |
|---|---|
| Gratis | `free: true` und `price: 0`, keine `inAppPurchases`, kein `ads` |
| Lizenz | MIT, Apache-2.0, BSD-2/3-Clause, ISC, Unlicense, CC0-1.0, CC-BY-4.0, CC-BY-SA-4.0, GPL-3.0, LGPL-3.0, MPL-2.0, Zlib oder Freeware-FreeStation |
| Altersangabe | `ageRating` ist 0, 6, 12, 16 oder 18 |
| Nur Web-Dateien | html, css, js, json, Bilder, Ton, Schriften, wasm. Keine .exe, .dll, .bat, Skripte, Symlinks |
| Keine Werbung, kein Tracking, keine Bezahlung | Code mit AdSense, Analytics, Stripe, PayPal usw. wird abgelehnt |
| Offline | Keine Internet-Adressen in Skripten und HTML. In der App ist das Internet für Spiele gesperrt |
| Größe | höchstens 100 MB |
| Eigene Rechte | Du darfst nur Spiele und Bilder/Töne einreichen, die du selbst gemacht hast oder die frei lizenziert sind |

## 4. Prüfen und hinzufügen

```bash
node tools/fs-publish.js validate mein-spiel        # prüft und erklärt Fehler
node tools/fs-publish.js pack mein-spiel            # baut dist-games/mein-spiel-1.0.0.fsgame
```

In der App: **Publish → Add a game** und den Ordner wählen.

## 5. SDK (optional)

`sdk/fs-sdk.js` gibt dir: `FS.t('score')` (Text in der Sprache des Spielers: score, best, start, gameOver, win),
`FS.saved` / `FS.save({...})` (Spielstand), `FS.pad()` (Gamepad). In der Sandbox gibt es kein `localStorage`,
nutze `FS.save`.
