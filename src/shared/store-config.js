'use strict';
// Öffentliche Verbindung zum FreeStation-Store (Supabase-Projekt "playloop").
// Der anon-Schlüssel ist absichtlich öffentlich: Lesen geht nur für freigegebene Spiele (Row Level Security).
module.exports = {
  url: 'https://fpuwmdlqhrsqmjzewywe.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZwdXdtZGxxaHJzcW1qemV3eXdlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyOTE1MzAsImV4cCI6MjEwODg2NzUzMH0.enfskiGG245LLOpR0qfOZRsfobrWYEHYgco6-X-eDh8',
  bucket: 'freestation',
  // Kostenlose Auslieferung ohne Datenverkehr-Grenze: Katalog, Spiele, Bilder und Updates liegen als Dateien im Projekt (Ordner cdn/) und kommen von jsDelivr, ersatzweise direkt von GitHub.
  // Ist beides nicht erreichbar, lädt FreeStation vom Store-Server (Supabase) wie bisher.
  cdn: ['https://cdn.jsdelivr.net/gh/LennardOwnTest123006/FreeStation@ccr-76544a70-lxpjaj/cdn', 'https://raw.githubusercontent.com/LennardOwnTest123006/FreeStation/ccr-76544a70-lxpjaj/cdn'],
  // Nur Updates mit dieser Signatur werden installiert. Der private Schlüssel liegt NICHT im Projekt.
  releasePublicKey: '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAeM1rFrli7pmTb+HEl+ozqaMl0leUbsMsTHsFur5Jjv4=\n-----END PUBLIC KEY-----\n',
};
