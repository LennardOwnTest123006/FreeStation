'use strict';
// Version 1.1: PC-Spiele automatisch finden, Benachrichtigungen, Anfragen. Nur Englisch und Deutsch; andere Sprachen nutzen automatisch Englisch.
module.exports = {
  en: {
    pickProgram: 'Choose from programs', pickProgramNone: 'No more programs found in the Start menu.', cancel: 'Cancel',
    pcFoundFirst: '{n} PC games found automatically', pcFoundNew: 'New PC games found',
    notifications: 'Notifications', noNotifications: 'No notifications yet.', markAllRead: 'Mark all read', news: 'News', refresh: 'Refresh',
    requests: 'Requests', requestsInfoAdmin: 'Requests to publish a game or media in the store. Check and approve or reject them here.', requestsInfoUser: 'Send a game or media to the store. Lenny (admin) checks it, you get a notification with the result.',
    submitGame: 'Submit game or media', openRequests: 'Open requests', myRequests: 'My requests', noRequests: 'No requests.', approve: 'Approve', reject: 'Reject', reason: 'Reason (optional)',
    stPending: 'Waiting', stApproved: 'Approved', stRejected: 'Rejected', requestSent: 'Request sent to Lenny (admin)', requestFailed: 'Not sent', needLogin: 'Sign in to send or review requests.',
    newRequest: 'New request', requestApproved: 'Request approved', requestRejected: 'Request rejected', tooBig: 'Too big (max 25 MB)', approving: 'Checking and publishing...', published: 'Published in the store', reasonLabel: 'Reason', openInStore: 'View in the store',
    backup: 'Backup', backupInfo: 'Saves, achievements and stats are kept on this PC and backed up automatically every day (last 7). Export a file to a cloud folder or USB stick to move to another PC. No server storage needed.',
    backupExport: 'Export backup', backupImport: 'Import backup', backupFolder: 'Open backup folder', backupDone: 'Backup saved', backupRestored: '{n} games restored', backupInvalid: 'Not a valid backup file',
    localProfile: 'Local profile (this PC)', localProfileInfo: 'Everything runs on this PC: saves, achievements and your best scores. An online account is optional and only needed for the world leaderboard and cloud backup.', saveName: 'Save name', thisPc: 'This PC', onlineOptional: 'Online account (optional)',
    worldTop: 'World top', lbShare: 'Share my best scores (anonymous)', lbShareInfo: 'No account needed. At most every 12 hours the app sends your best scores with your profile name and a random device ID. The server keeps only the top 100 per game.', adminSignIn: 'Admin sign-in',
    requestsViaGithub: 'Suggest a game or media for the store: open a request on GitHub. No account needed. Lenny (admin) checks it and adds it to the store.',
    deleteAccount: 'Delete account', deleteAccountInfo: 'Removes everything on the server. Local saves stay.', deleteAccountDone: 'Account and cloud data deleted',
  },
  de: {
    pickProgram: 'Aus Programmen wählen', pickProgramNone: 'Keine weiteren Programme im Startmenü gefunden.', cancel: 'Abbrechen',
    pcFoundFirst: '{n} PC-Spiele automatisch gefunden', pcFoundNew: 'Neue PC-Spiele gefunden',
    notifications: 'Benachrichtigungen', noNotifications: 'Noch keine Benachrichtigungen.', markAllRead: 'Alle gelesen', news: 'Neuigkeiten', refresh: 'Aktualisieren',
    requests: 'Anfragen', requestsInfoAdmin: 'Anfragen zur Veröffentlichung von Spielen und Medien im Store. Hier prüfen, freigeben oder ablehnen.', requestsInfoUser: 'Sende ein Spiel oder Medium an den Store. Lenny (Admin) prüft es, du bekommst das Ergebnis als Benachrichtigung.',
    submitGame: 'Spiel oder Medium einreichen', openRequests: 'Offene Anfragen', myRequests: 'Meine Anfragen', noRequests: 'Keine Anfragen.', approve: 'Freigeben', reject: 'Ablehnen', reason: 'Grund (optional)',
    stPending: 'Wartet', stApproved: 'Freigegeben', stRejected: 'Abgelehnt', requestSent: 'Anfrage an Lenny (Admin) gesendet', requestFailed: 'Nicht gesendet', needLogin: 'Melde dich an, um Anfragen zu senden oder zu prüfen.',
    newRequest: 'Neue Anfrage', requestApproved: 'Anfrage freigegeben', requestRejected: 'Anfrage abgelehnt', tooBig: 'Zu groß (max. 25 MB)', approving: 'Wird geprüft und veröffentlicht...', published: 'Im Store veröffentlicht', reasonLabel: 'Grund', openInStore: 'Im Store ansehen',
    backup: 'Sicherung', backupInfo: 'Spielstände, Erfolge und Statistik bleiben auf diesem PC und werden täglich automatisch gesichert (die letzten 7). Exportiere eine Datei in einen Cloud-Ordner oder auf einen USB-Stick, um auf einen anderen PC umzuziehen. Es wird kein Server-Speicher gebraucht.',
    backupExport: 'Sicherung exportieren', backupImport: 'Sicherung importieren', backupFolder: 'Sicherungsordner öffnen', backupDone: 'Sicherung gespeichert', backupRestored: '{n} Spiele wiederhergestellt', backupInvalid: 'Keine gültige Sicherungsdatei',
    localProfile: 'Lokales Profil (dieser PC)', localProfileInfo: 'Alles läuft auf diesem PC: Spielstände, Erfolge und deine besten Punkte. Ein Online-Konto ist freiwillig und nur für die Weltrangliste und die Cloud-Sicherung nötig.', saveName: 'Namen speichern', thisPc: 'Dieser PC', onlineOptional: 'Online-Konto (freiwillig)',
    worldTop: 'Weltrangliste', lbShare: 'Meine besten Punkte teilen (anonym)', lbShareInfo: 'Kein Konto nötig. Höchstens alle 12 Stunden sendet die App deine besten Punkte mit deinem Profilnamen und einer zufälligen Geräte-Kennung. Der Server behält nur die besten 100 je Spiel.', adminSignIn: 'Admin-Anmeldung',
    requestsViaGithub: 'Ein Spiel oder Medium für den Store vorschlagen: öffne eine Anfrage auf GitHub. Kein Konto nötig. Lenny (Admin) prüft es und nimmt es in den Store auf.',
    deleteAccount: 'Konto löschen', deleteAccountInfo: 'Löscht alles auf dem Server. Lokale Spielstände bleiben.', deleteAccountDone: 'Konto und Cloud-Daten gelöscht',
  },
};
