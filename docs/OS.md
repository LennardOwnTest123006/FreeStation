# FreeStation as a console ("OS mode")

FreeStation is an app, not an operating system. It cannot be installed on a PlayStation or Xbox.
But you can make a Windows or Linux PC start straight into FreeStation, so it feels like a console.

## Windows: simple (every edition)

1. FreeStation → Settings → FreeStation → **Start with Windows (console mode)**.
   FreeStation then starts in fullscreen after you sign in.
2. Sign in without typing a password: Windows Settings → Accounts → Sign-in options (PIN or Windows Hello).
3. Optional: turn off notifications while playing (Windows Settings → System → Notifications → Do not disturb).

## Windows: real console mode (Pro, Enterprise, Education)

Replace the Windows desktop with FreeStation for one user account. This is called **Shell Launcher**
(Windows 10/11 Enterprise/Education) or **Assigned access / kiosk** (Pro).

1. Create a local user, for example `Gamer`.
2. Install FreeStation while signed in as that user.
3. PowerShell as administrator (Shell Launcher v2, Enterprise/Education):
   ```powershell
   Enable-WindowsOptionalFeature -Online -FeatureName Client-EmbeddedShellLauncher
   ```
   Then set the shell for the `Gamer` account to
   `C:\Users\Gamer\AppData\Local\Programs\FreeStation\FreeStation.exe --console`
   (Microsoft documentation: "Shell Launcher" / "Configure a kiosk").
4. Sign out and sign in as `Gamer`: FreeStation is now the whole screen.

Leave console mode: **Ctrl + Q** quits FreeStation. **Ctrl + Alt + Del** always works (sign out, task manager).
Undo: remove the custom shell for the user, or delete the user.

## Linux (kiosk)

FreeStation runs on Linux with `npm start` (or an AppImage you build yourself with `npx electron-builder --linux AppImage`).

Start it as the only app in a Wayland kiosk compositor:

```bash
# cage: one app in fullscreen
cage -- /opt/FreeStation/freestation --console
# or gamescope (Steam Deck style)
gamescope -f -- /opt/FreeStation/freestation --console
```

Set this as the session for an autologin user in your display manager (e.g. GDM/SDDM autologin + a custom `.desktop` session).

## Tips for a TV setup

- Settings → TV: TV mode (bigger text), border against overscan, HDMI picture mode, wireless display (Miracast / Windows + K).
- Settings → Network: Wi-Fi and pairing controllers over Bluetooth.
- A controller is all you need: text fields open the on-screen keyboard.
