; FreeStation Windows-Installer (NSIS, Modern UI 2)
; Wird von tools/build-installer.js mit makensis gebaut. Installiert pro Benutzer, ohne Admin-Rechte.
Unicode true
!ifndef VERSION
  !define VERSION "0.0.0"
!endif
!ifndef SRC
  !define SRC "..\dist\win-unpacked"
!endif
!ifndef OUT
  !define OUT "..\dist\FreeStation-Setup.exe"
!endif
!define APP "FreeStation"
!define UNINST_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\FreeStation"

!include "MUI2.nsh"
!include "FileFunc.nsh"

Name "${APP}"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\FreeStation"
InstallDirRegKey HKCU "Software\FreeStation" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 64
; Keine Versionsnummer im Setup anzeigen: FreeStation holt sich nach der Installation selbst die neueste Version.
BrandingText "FreeStation by Lennard Pahl · CC BY-NC 4.0"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEFINISHPAGE_BITMAP "installer-welcome.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "installer-welcome.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "installer-header.bmp"
!define MUI_HEADERIMAGE_UNBITMAP "installer-header.bmp"
!define MUI_LANGDLL_ALLLANGUAGES
!define MUI_LANGDLL_REGISTRY_ROOT "HKCU"
!define MUI_LANGDLL_REGISTRY_KEY "Software\FreeStation"
!define MUI_LANGDLL_REGISTRY_VALUENAME "InstallerLanguage"
!define MUI_FINISHPAGE_RUN "$INSTDIR\FreeStation.exe"

!insertmacro MUI_PAGE_WELCOME
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE DirLeave
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

; Sprache des Installers: automatisch nach Windows, Auswahl beim Start.
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "German"
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "Italian"
!insertmacro MUI_LANGUAGE "Portuguese"
!insertmacro MUI_LANGUAGE "PortugueseBR"
!insertmacro MUI_LANGUAGE "Dutch"
!insertmacro MUI_LANGUAGE "Polish"
!insertmacro MUI_LANGUAGE "Turkish"
!insertmacro MUI_LANGUAGE "Russian"
!insertmacro MUI_LANGUAGE "Ukrainian"
!insertmacro MUI_LANGUAGE "Czech"
!insertmacro MUI_LANGUAGE "Swedish"
!insertmacro MUI_LANGUAGE "Danish"
!insertmacro MUI_LANGUAGE "Norwegian"
!insertmacro MUI_LANGUAGE "Finnish"
!insertmacro MUI_LANGUAGE "Greek"
!insertmacro MUI_LANGUAGE "Hungarian"
!insertmacro MUI_LANGUAGE "Romanian"
!insertmacro MUI_LANGUAGE "Bulgarian"
!insertmacro MUI_LANGUAGE "Croatian"
!insertmacro MUI_LANGUAGE "Slovak"
!insertmacro MUI_LANGUAGE "Slovenian"
!insertmacro MUI_LANGUAGE "Serbian"
!insertmacro MUI_LANGUAGE "Lithuanian"
!insertmacro MUI_LANGUAGE "Latvian"
!insertmacro MUI_LANGUAGE "Estonian"
!insertmacro MUI_LANGUAGE "Catalan"
!insertmacro MUI_LANGUAGE "Arabic"
!insertmacro MUI_LANGUAGE "Hebrew"
!insertmacro MUI_LANGUAGE "Farsi"
!insertmacro MUI_LANGUAGE "Hindi"
!insertmacro MUI_LANGUAGE "Thai"
!insertmacro MUI_LANGUAGE "Vietnamese"
!insertmacro MUI_LANGUAGE "Indonesian"
!insertmacro MUI_LANGUAGE "Malay"
!insertmacro MUI_LANGUAGE "SimpChinese"
!insertmacro MUI_LANGUAGE "TradChinese"
!insertmacro MUI_LANGUAGE "Japanese"
!insertmacro MUI_LANGUAGE "Korean"
!insertmacro MUI_LANGUAGE "Swahili"
!insertmacro MUI_RESERVEFILE_LANGDLL

Function .onInit
  !insertmacro MUI_LANGDLL_DISPLAY
FunctionEnd

; Immer in einen eigenen Ordner "FreeStation" installieren (schützt beim Deinstallieren andere Dateien).
Function DirLeave
  ${GetFileName} "$INSTDIR" $0
  StrCmp $0 "FreeStation" +2
    StrCpy $INSTDIR "$INSTDIR\FreeStation"
FunctionEnd

; Läuft FreeStation noch? Statt Prozesse hart zu beenden (taskkill, das Virenscanner oft als verdächtig melden)
; prüfen wir, ob die Datei gesperrt ist, und bitten freundlich ums Schließen.
!macro WaitForClose UN
Function ${UN}WaitForClose
  IfFileExists "$INSTDIR\FreeStation.exe" 0 done
  retry:
    ClearErrors
    FileOpen $0 "$INSTDIR\FreeStation.exe" a
    IfErrors 0 free
    MessageBox MB_RETRYCANCEL|MB_ICONINFORMATION "FreeStation is still running. Please close it, then click Retry." IDRETRY retry
    Abort
  free:
    FileClose $0
  done:
FunctionEnd
!macroend
!insertmacro WaitForClose ""
!insertmacro WaitForClose "un."

Section "FreeStation" SecMain
  SectionIn RO
  Call WaitForClose
  SetOutPath "$INSTDIR"
  File /r "${SRC}\*.*"
  File "/oname=$INSTDIR\FreeStation.ico" "icon.ico"
  WriteUninstaller "$INSTDIR\Uninstall FreeStation.exe"
  CreateShortcut "$DESKTOP\FreeStation.lnk" "$INSTDIR\FreeStation.exe" "" "$INSTDIR\FreeStation.ico" 0
  CreateShortcut "$SMPROGRAMS\FreeStation.lnk" "$INSTDIR\FreeStation.exe" "" "$INSTDIR\FreeStation.ico" 0
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
  WriteRegStr HKCU "Software\FreeStation" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayName" "FreeStation"
  WriteRegStr HKCU "${UNINST_KEY}" "Publisher" "Lennard Pahl (FreeStation)"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayIcon" "$INSTDIR\FreeStation.ico"
  WriteRegStr HKCU "${UNINST_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINST_KEY}" "UninstallString" '"$INSTDIR\Uninstall FreeStation.exe"'
  WriteRegStr HKCU "${UNINST_KEY}" "QuietUninstallString" '"$INSTDIR\Uninstall FreeStation.exe" /S'
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${UNINST_KEY}" "EstimatedSize" "$0"
SectionEnd

Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
FunctionEnd

Section "Uninstall"
  Call un.WaitForClose
  Delete "$DESKTOP\FreeStation.lnk"
  Delete "$SMPROGRAMS\FreeStation.lnk"
  ; Nur löschen, wenn das wirklich der FreeStation-Ordner ist.
  IfFileExists "$INSTDIR\FreeStation.exe" 0 +2
    RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNINST_KEY}"
  DeleteRegKey HKCU "Software\FreeStation"
  ; Einstellungen und Spielstände in %APPDATA%\FreeStation bleiben erhalten.
SectionEnd
