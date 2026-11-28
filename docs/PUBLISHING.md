# Ein Spiel für FreeStation veröffentlichen

FreeStation zeigt **nur Gratis-Spiele**. Spiele sind Web-Spiele (HTML, JavaScript, Bilder, Ton), zeichnen mit **WebGPU**
und laufen offline in einer Sandbox.

## 1. Ordner anlegen

```
mein-spiel/
  manifest.json
  index.html
  game.js
  fs-sdk.js          aus sdk/ kopieren (Sprache, Speichern, Controller, Pause)
  fs-gpu.js          aus sdk/ kopieren (WebGPU 2D / 2.5D / 3D)
  icon.svg           Cover, quadratisch (Kachel)
  banner.svg         Banner 16:9 (Hintergrund auf dem Startbildschirm)
  logo.svg           Schriftzug des Spielnamens
  locales/           optional: eigene Übersetzungen, z. B. de.json, ja.json
```

## 2. manifest.json

```json
{
  "id": "windit",
  "title": "WindIt",
  "description": { "en": "Short text.", "de": "Kurzer Text." },
  "version": "1.0.0",
  "author": "Dein Name",
  "entry": "index.html",
  "free": true,
  "price": 0,
  "license": "MIT",
  "assetsLicense": "CC0-1.0",
  "ageRating": 0,
  "graphics": { "api": "webgpu", "dimensions": "3d" },
  "icon": "icon.svg",
  "banner": "banner.svg",
  "logo": "logo.svg",
  "languages": ["en", "de"],
  "controls": ["gamepad", "keyboard", "mouse"],
  "achievements": [
    { "id": "first-win", "name": { "en": "First win", "de": "Erster Sieg" }, "description": { "en": "Win once.", "de": "Gewinne einmal." } }
  ]
}
```

- `title` ist der **Name** des Spiels und wird nie übersetzt (ein Text, kein Objekt).
- `description` darf übersetzt sein (Objekt mit Sprachcodes) oder ein einfacher Text.
- `graphics.dimensions`: `2d`, `2.5d` oder `3d`. `graphics.api`: `webgpu` (empfohlen), `canvas2d` oder `dom`.

## 3. Sprache: nichts tun müssen, alles können

Du **musst nicht übersetzen**. FreeStation gibt deinem Spiel die eingestellte Sprache und diese Standardtexte mit:
`score`, `best`, `start`, `gameOver`, `win`, `level`, `lives`, `moves`, `paused`.

Du **kannst** übersetzen: Lege `locales/<code>.json` an, z. B. `locales/de.json` mit `{ "jump": "Springen" }`.
FreeStation lädt automatisch die Datei zur Sprache des Spielers.

```js
FS.ready(() => {
  title.textContent = FS.t('start');   // FreeStation-Standardtext
  hint.textContent = FS.t('jump');     // deine Übersetzung, sonst locales/en.json
  console.log(FS.lang);                // z. B. "de"
});
```

## 4. Vibration, Erfolge, Pause

```js
FS.rumble(1, 0.6, 300);   // stark, schwach, Millisekunden (0..1). FreeStation beachtet die Einstellung des Spielers.
FS.award('first-win');    // Erfolg aus manifest.json freischalten, FreeStation zeigt das Popup
if (FS.paused) return;    // Schnellmenü offen: Spiel anhalten (FreeStation zeigt "Pause" an)
```

## 5. Grafik mit fs-gpu.js

```js
FSGPU.create2D(canvas).then((R) => {             // 2D (mit Canvas2D-Notlösung ohne WebGPU)
  R.begin('#0b0b10'); R.rect(10, 10, 100, 40, '#ff8a1f', 8, 12); R.circle(200, 60, 20, '#3ddc84', 16); R.end();
});
FSGPU.create3D(canvas).then((R) => {             // 3D oder 2.5D (ortho)
  R.begin({ eye: [0, 3, 8], target: [0, 0, 0], fov: 60, bg: '#0b0b12', fog: [20, 80] });
  R.cube(0, 0, 0, 1, 1, 1, '#8b5cf6', 0.2, angle); R.end();
});
```

## 6. Regeln (werden automatisch geprüft)

| Regel | Prüfung |
|---|---|
| Gratis | `free: true` und `price: 0`, keine `inAppPurchases`, kein `ads` |
| Lizenz | MIT, Apache-2.0, BSD-2/3-Clause, ISC, Unlicense, CC0-1.0, CC-BY-4.0, CC-BY-SA-4.0, GPL-3.0, LGPL-3.0, MPL-2.0, Zlib oder Freeware-FreeStation |
| Name | `title` ist ein fester Text, höchstens 40 Zeichen |
| Bilder | `icon`, `banner`, `logo` müssen im Ordner liegen (png, jpg, webp, svg) |
| Übersetzungen | `locales/<code>.json` mit nur Texten |
| Erfolge | höchstens 50, jede `id` nur a-z, 0-9, `-`, jeder Erfolg mit `name` |
| Nur Web-Dateien | html, css, js, json, wgsl, Bilder, Ton, Schriften, wasm. Keine .exe, .dll, Skripte, Symlinks |
| Keine Werbung, kein Tracking, keine Bezahlung | Code mit AdSense, Analytics, Stripe, PayPal usw. wird abgelehnt |
| Offline | Keine Internet-Adressen. In der App ist das Internet für Spiele gesperrt |
| Größe | höchstens 100 MB |

## 7. Prüfen und hinzufügen

```bash
node tools/fs-publish.js validate mein-spiel
node tools/fs-publish.js pack mein-spiel            # baut dist-games/mein-spiel-1.0.0.fsgame
```

In der App: **+ (Veröffentlichen) → Spiel hinzufügen** und den Ordner wählen.
