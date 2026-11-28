**English** · [Deutsch](README.de.md)

# FreeStation

<img src="logo.svg" width="96" align="right" alt="FreeStation FS logo">

The free game console for **Windows** and **Android**. A black, grey and white console-style home screen with small orange, purple and green accents.

## Download

- **Windows:** get **FreeStation-Setup.zip** from the [latest release](../../releases/latest), unzip it and run **FreeStation-Setup.exe**.
  The setup shows no version number: FreeStation installs the newest version by itself on first start and keeps itself up to date.
- **Android:** **FreeStation-Mobile.apk** from the same release (allow "install unknown apps"). The Google Play bundle (AAB) is not published here; build and sign it yourself (`cd mobile/android && ./gradlew bundleRelease`).

## Features

- **Free games only.** Every store game is checked: price 0, free license, no ads, no purchases, no tracking, no internet.
  One game is preinstalled (Hop Isle); 9 games are in the store, including open-source classics (2048, Block Fall, Hextris).
- **Offline:** without internet the store is hidden and installed games keep working.
- **PC games:** Steam, Epic and Minecraft Launcher are found automatically. Add your own `.exe` or copy a whole game folder from a laptop or USB stick.
- **Virus scan:** every downloaded or added game is checked with Microsoft Defender first. Scanners can be wrong (false alarm),
  so FreeStation warns and lets you decide.
- **Controller, keyboard, mouse or touch.** A tutorial where you pick your controls (auto-detected), an **on-screen keyboard**
  (QWERTZ/QWERTY/AZERTY like your system) that opens by itself for text fields when you use a controller.
- **Controller vibration and sound:** vibration inside games, strength setting; sound output can be switched to a PlayStation controller (USB).
- **TV:** HDMI picture modes (only TV, duplicate, extend), wireless display (Miracast / Windows + K), TV mode with bigger text and an overscan border.
- **Network:** Wi-Fi search and connect with password, Bluetooth controller pairing guide.
- **Account without email** (username, name, password) with a **one-time recovery code** for "forgot password",
  **automatic cloud saves**, leaderboards and who is online.
- **Store** with downloads, updates and filters (mobile, PC only, touch, controller, keyboard & mouse).
- **YouTube** (TV interface, controller-friendly). **chiaki-ng** (PS4/PS5 Remote Play) is shipped with the Windows setup.
- **44 languages**, system language by default, English as fallback.
- **Self-updates** (signed, automatic rollback), **WebGPU** graphics for 2D, 2.5D and 3D.
- **Android:** the same interface with touch controls, a virtual controller and a desktop mode for PC-only games
  (portrait, keyboard + touchpad in the lower half).

## Controls

| Action | Keyboard | Controller | Mouse / touch |
|---|---|---|---|
| Move | Arrow keys | D-pad / left stick | point / swipe |
| Select / play | Enter | A | click / tap |
| Back | Esc | B | ‹ button / Android back |
| Games / PC / YouTube | Page up / down | L1 / R1 | tap the tab |
| Quick menu (also in games) | F1 or Home | Guide / PS or Start | ☰ |
| Leave a game | hold Esc | hold Select + Start | ✕ |
| Fullscreen | F11 | | |

## Antivirus warnings

The Windows setup is not code-signed, so SmartScreen may warn: click **More info → Run anyway**. Some antivirus programs flag
unsigned installers by mistake (false positive). Download only from the official release, and if your scanner complains,
you can report the file as a false positive to the vendor (e.g. Microsoft: https://www.microsoft.com/wdsi/filesubmission).
The setup no longer force-closes running programs (no `taskkill`), which avoids a common false alarm.

## Build from source

```bash
npm install
npm start          # run the app (F11 toggles fullscreen)
npm test           # automated tests
npm run validate   # check all games
npm run dist       # dist/FreeStation-Setup.exe and dist/FreeStation-Setup.zip
cd mobile && npm install && npm run android:init && cd android && ./gradlew assembleDebug   # Android APK
```

GitHub Actions builds the Windows setup and the Android APK on every push. A commit message with `[release]` publishes a GitHub release.

## Docs

- Publishing games: [docs/PUBLISHING.md](docs/PUBLISHING.md)
- Store, accounts, cloud saves: [docs/STORE.md](docs/STORE.md)
- Releasing FreeStation updates: [docs/RELEASE.md](docs/RELEASE.md)
- FreeStation as a console (OS mode, kiosk): [docs/OS.md](docs/OS.md)
- Legal notice, privacy and credits: [LEGAL.md](LEGAL.md)

## Notes

- Name and logo are original. No Sony or Microsoft logos, icons, fonts or images are used. FreeStation cannot be installed on a PlayStation or Xbox.
- Translations were written by an AI and should be reviewed by native speakers.
- Legal notice: Lennard Pahl, lenny.to.p@proton.me (postal address: see LEGAL.md, placeholders must be filled in before a public launch).

## License and credits

© 2026 **Lennard Pahl** · **CC BY-NC 4.0** ([LICENSE](LICENSE)): free to use, change and share **with credit** ("FreeStation by Lennard Pahl") and **not for money** (no commercial use).
This is a source-available, non-commercial license, not an OSI open-source license. Third-party parts keep their own licenses, see [LEGAL.md](LEGAL.md) (credits).
