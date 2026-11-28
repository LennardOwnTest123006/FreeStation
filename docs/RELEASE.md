# FreeStation veröffentlichen

Es gibt zwei Wege, wie FreeStation zu den Leuten kommt:

1. **Installer** (`FreeStation-Setup-x.y.z.exe`) für neue Nutzer.
2. **Updates** über den Store-Server für alle, die FreeStation schon haben. Ohne Installer, automatisch.

## Was du brauchst

| Was | Wofür | Wo |
|---|---|---|
| Node.js 22 und `npm install` | bauen | dein PC oder GitHub Actions |
| `freestation-release-key.pem` | Updates signieren | **nur bei dir**, niemals ins Repo oder weitergeben |
| Admin-Konto (`lenny`) | Updates und Spiele hochladen | siehe [STORE.md](STORE.md) |
| GitHub-Repo | Installer automatisch bauen und als Download anbieten | Actions → „Windows-Installer bauen“ |

Der öffentliche Schlüssel steht in `src/shared/store-config.js`. Nur Updates, die mit dem passenden privaten
Schlüssel signiert sind, werden installiert. Geht der private Schlüssel verloren, neues Paar erzeugen, den öffentlichen
Schlüssel eintragen und einen neuen Installer verteilen.

## Neue Version veröffentlichen

```bash
# 1. Version erhöhen
npm version patch --no-git-tag-version      # z. B. 0.5.0 → 0.5.1

# 2. Testen
npm test && npm run validate

# 3. Installer bauen (Windows, Linux oder macOS)
npm run dist                                  # → dist/FreeStation-Setup.exe und dist/FreeStation-Setup.zip

# 4. Update für alle bestehenden FreeStations veröffentlichen (Admin-Login)
FS_USER=lenny FS_PASSWORD=… node tools/release.js --key pfad/zu/freestation-release-key.pem --notes "Was ist neu"

# 5. Installer zum Download anbieten: Tag pushen, GitHub baut ihn und legt ein Release an
git tag v0.5.1 && git push origin v0.5.1
```

Bestehende FreeStations prüfen **beim Start** (das Update wird während der Start-Animation installiert, dann Neustart) und alle 6 Stunden auf Updates, laden das neue App-Paket (wenige MB),
prüfen SHA-256 und Signatur und zeigen oben rechts **Jetzt neu starten**. Startet eine neue Version zweimal nicht,
kehrt FreeStation automatisch zur installierten Version zurück.

## Immer die neueste Version

Der Installer zeigt keine Versionsnummer. Nach der Installation prüft FreeStation beim ersten Start den Update-Server und
installiert sofort die neueste Version. Ein älterer Installer bringt die Leute also trotzdem auf den neuesten Stand.

## Hinweise

- **SmartScreen:** Ohne Code-Signatur-Zertifikat zeigt Windows beim ersten Start des Installers „Der Computer wurde durch
  Windows geschützt“ → „Weitere Informationen“ → „Trotzdem ausführen“. Ein Zertifikat (OV/EV) kostet Geld und entfernt die Warnung.
- **Installer-Größe:** ca. 80 MB, weil Electron (Chromium) enthalten ist. Updates danach sind nur ~0,5 MB.
- **Rechtliches** für eine öffentliche Seite in Deutschland: Impressum und Datenschutzerklärung (der Store speichert
  Download-Zahlen und Entwickler-Konten mit E-Mail). Name „FreeStation“ vorher auf Markenkonflikte prüfen.
