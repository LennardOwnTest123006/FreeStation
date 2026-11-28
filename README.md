**English** · [Deutsch](README.de.md)

# FreeStation

<img src="logo.svg" width="96" align="right" alt="FreeStation FS logo">

The free game console for Windows. A black, grey and white console-style home screen with small orange, purple and green accents.

## Download

Get **FreeStation-Setup.zip** from the [latest release](../../releases/latest), unzip it and run **FreeStation-Setup.exe**.
The setup shows no version number: FreeStation installs the newest version by itself on first start and keeps itself up to date.

Windows SmartScreen may warn because the setup is not code-signed. Click **More info → Run anyway**.

## Features

- **Free games only.** Every game is checked: price 0, free license, no ads, no purchases, no tracking, no internet.
- **Runs as a desktop app** (no OS switch), starts fullscreen. Games play right inside the window.
- **WebGPU graphics** (Vulkan or Direct3D 12, no WebGL) for 2D, 2.5D and 3D.
- **44 languages.** The language follows Windows by default and falls back to **English** if yours is not available. Right-to-left languages are supported.
- **Controller, keyboard or mouse**, a first-run tutorial and a quick menu (F1) that pauses the game.
- **Vibration, achievements, play time**, per-game options (vibration, online, auto-save).
- **Account without email** (username, name, password), **automatic cloud saves**, leaderboards and who is online.
- **Store** with downloads and updates; developers submit games, admins approve them.
- **Self-updates**: newest version is installed during startup, signed and with automatic rollback.
- **Media:** YouTube (TV interface), Twitch and a browser inside FreeStation. Netflix, Disney+, Prime Video and Spotify need DRM and open in your normal browser. [chiaki-ng](https://github.com/chiaki-ng/chiaki-ng) (PS4/PS5 Remote Play) is launched as a separate program.

## Build from source

```bash
npm install
npm start          # run the app (F11 toggles fullscreen)
npm test           # automated tests
npm run validate   # check all games in games/
npm run dist       # dist/FreeStation-Setup.exe and dist/FreeStation-Setup.zip (Windows, Linux or macOS)
```

## Controls

| Action | Keyboard | Controller | Mouse |
|---|---|---|---|
| Move | Arrow keys | D-pad / left stick | point |
| Select / play | Enter | A | click |
| Back | Esc | B | ‹ button |
| Games / Media | Page up / down | L1 / R1 | click the tab |
| Quick menu (also in games) | F1 or Home | Guide or Start | profile picture |
| Leave a game | hold Esc | hold Select + Start | quick menu → Quit game |
| Fullscreen | F11 | | |

## For developers

- Publishing games: [docs/PUBLISHING.md](docs/PUBLISHING.md)
- Store, accounts, cloud saves: [docs/STORE.md](docs/STORE.md)
- Releasing FreeStation updates: [docs/RELEASE.md](docs/RELEASE.md)

The full German documentation is in [README.de.md](README.de.md).

## Layout

```
src/main/        Electron main process (fullscreen, sandbox, store, accounts, updates, media)
src/renderer/    UI (home, library, store, settings, quick menu, tutorial)
src/shared/      game validation, translations (44 languages), zip, store config
games/           bundled free games · store-games/  store-only games
sdk/             fs-sdk.js and fs-gpu.js for game developers
supabase/        server function (accounts, cloud saves, leaderboards)
tools/           fs-publish.js, release.js, build-installer.js
```

## Notes

- Name and logo are original. No Sony or Microsoft logos, icons, fonts or images are used. Check the name "FreeStation" for trademark conflicts before a public launch.
- Translations were written by an AI and should be reviewed by native speakers.
