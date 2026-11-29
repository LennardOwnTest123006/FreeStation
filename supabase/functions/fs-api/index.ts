// FreeStation Server-API (Supabase Edge Function "fs-api").
// Konten ohne E-Mail, Cloud-Spielstände, Ranglisten, Online-Status, Uploads für Entwickler und Admins.
// Läuft mit der Service-Rolle; die Tabellen selbst sind von außen gesperrt (RLS ohne Policies).
import { createClient } from 'jsr:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const BUCKET = 'freestation';
const enc = new TextEncoder();
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const fromHex = (s: string) => new Uint8Array(s.match(/../g)!.map((h) => parseInt(h, 16)));
const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const randomHex = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)));
async function pbkdf2(pw: string, saltHex: string) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations: 210000 }, k, 256));
}
function safeEqual(a: string, b: string) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

class ApiError extends Error { constructor(public code: string, public status = 400) { super(code); } }
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const USER_RE = /^[a-z0-9_]{3,20}$/;
const GAME_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const VER_RE = /^\d+\.\d+\.\d+$/;
const SHA_RE = /^[0-9a-f]{64}$/;

async function limited(key: string, max: number, minutes: number) {
  const since = new Date(Date.now() - minutes * 60000).toISOString();
  const { count } = await db.from('fs_rate').select('id', { count: 'exact', head: true }).eq('key', key).gte('at', since);
  await db.from('fs_rate').insert({ key });
  if (Math.random() < 0.02) await db.from('fs_rate').delete().lt('at', new Date(Date.now() - 86400000).toISOString());
  if ((count ?? 0) >= max) throw new ApiError('too_many_attempts', 429);
}

// Wiederherstellungscode: 16 Zeichen (ohne verwechselbare Zeichen wie 0/O, 1/I), angezeigt als XXXX-XXXX-XXXX-XXXX.
// Gespeichert wird nur ein Hash. Jeder Code gilt genau einmal; nach Benutzung gibt es sofort einen neuen.
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newRecoveryCode() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  const raw = [...b].map((x) => CODE_ABC[x % 32]).join('');
  return raw.match(/.{4}/g)!.join('-');
}
const normCode = (c: unknown) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const codeHash = (accountId: string, code: string) => sha256('fs-recovery:' + accountId + ':' + normCode(code));
async function rotateRecovery(accountId: string) {
  const code = newRecoveryCode();
  await db.from('fs_accounts').update({ recovery_hash: await codeHash(accountId, code), recovery_created_at: new Date().toISOString() }).eq('id', accountId);
  return code;
}

async function newSession(accountId: string) {
  const token = randomHex(32);
  await db.from('fs_sessions').insert({ token_hash: await sha256(token), account_id: accountId });
  await db.from('fs_accounts').update({ last_login: new Date().toISOString() }).eq('id', accountId);
  return token;
}
type Account = { id: string; username: string; display_name: string; is_admin: boolean; created_at: string };
async function auth(token: unknown): Promise<Account> {
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) throw new ApiError('not_logged_in', 401);
  const { data } = await db.from('fs_sessions').select('expires_at, fs_accounts(id, username, display_name, is_admin, created_at)').eq('token_hash', await sha256(token)).maybeSingle();
  if (!data || new Date(data.expires_at) < new Date() || !data.fs_accounts) throw new ApiError('not_logged_in', 401);
  return data.fs_accounts as unknown as Account;
}
async function admin(token: unknown) { const a = await auth(token); if (!a.is_admin) throw new ApiError('not_admin', 403); return a; }
const pub = (a: Account) => ({ id: a.id, username: a.username, displayName: a.display_name, isAdmin: a.is_admin, createdAt: a.created_at });
const safePath = (p: unknown, re: RegExp) => { if (typeof p !== 'string' || p.includes('..') || p.length > 200 || !re.test(p)) throw new ApiError('bad_path'); return p; };

async function handle(p: Record<string, unknown>, ip: string) {
  switch (p.action) {
    /* ---------- Konten ---------- */
    case 'register': {
      const username = String(p.username || '').trim().toLowerCase(), display = String(p.displayName || '').trim(), pw = String(p.password || '');
      if (!USER_RE.test(username)) throw new ApiError('bad_username');
      if (display.length < 1 || display.length > 32) throw new ApiError('bad_display_name');
      if (pw.length < 8 || pw.length > 128) throw new ApiError('bad_password');
      await limited('register:' + ip, 10, 60);
      const { data: exists } = await db.from('fs_accounts').select('id').eq('username', username).maybeSingle();
      if (exists) throw new ApiError('username_taken', 409);
      const salt = randomHex(16);
      const { data: acc, error } = await db.from('fs_accounts').insert({ username, display_name: display, pw_salt: salt, pw_hash: await pbkdf2(pw, salt) }).select('id, username, display_name, is_admin, created_at').single();
      if (error) throw new ApiError(error.code === '23505' ? 'username_taken' : 'server_error', 409);
      return { token: await newSession(acc.id), account: pub(acc as Account), recoveryCode: await rotateRecovery(acc.id) };
    }
    case 'login': {
      const username = String(p.username || '').trim().toLowerCase(), pw = String(p.password || '');
      await limited('login:' + ip, 30, 15); await limited('login-user:' + username, 10, 15);
      const { data: acc } = await db.from('fs_accounts').select('*').eq('username', username).maybeSingle();
      const ok = acc ? safeEqual(await pbkdf2(pw, acc.pw_salt), acc.pw_hash) : (await pbkdf2(pw, '00'.repeat(16)), false);
      if (!acc || !ok) throw new ApiError('wrong_login', 401);
      return { token: await newSession(acc.id), account: pub(acc) };
    }
    case 'reset_password': {
      // Passwort vergessen: Benutzername + Wiederherstellungscode + neues Passwort.
      const username = String(p.username || '').trim().toLowerCase(), code = normCode(p.code), np = String(p.newPassword || '');
      await limited('reset:' + ip, 10, 60); await limited('reset-user:' + username, 5, 60);
      if (code.length < 12 || code.length > 18) throw new ApiError('wrong_code', 401);
      if (np.length < 8 || np.length > 128) throw new ApiError('bad_password');
      const { data: acc } = await db.from('fs_accounts').select('*').eq('username', username).maybeSingle();
      if (!acc || !acc.recovery_hash || !safeEqual(await codeHash(acc.id, code), acc.recovery_hash)) throw new ApiError('wrong_code', 401);
      const salt = randomHex(16);
      await db.from('fs_accounts').update({ pw_salt: salt, pw_hash: await pbkdf2(np, salt), recovery_hash: null }).eq('id', acc.id);
      await db.from('fs_sessions').delete().eq('account_id', acc.id); // alle alten Anmeldungen beenden
      return { token: await newSession(acc.id), account: pub(acc), recoveryCode: await rotateRecovery(acc.id) };
    }
    case 'recovery_new': {
      // Neuen Code anlegen (alter wird ungültig). Braucht das Passwort.
      const a = await auth(p.token);
      const { data: acc } = await db.from('fs_accounts').select('pw_hash, pw_salt').eq('id', a.id).single();
      if (!safeEqual(await pbkdf2(String(p.password || ''), acc!.pw_salt), acc!.pw_hash)) throw new ApiError('wrong_login', 401);
      return { recoveryCode: await rotateRecovery(a.id) };
    }
    case 'recovery_status': {
      const a = await auth(p.token);
      const { data } = await db.from('fs_accounts').select('recovery_hash, recovery_created_at').eq('id', a.id).single();
      return { hasCode: !!data?.recovery_hash, createdAt: data?.recovery_created_at || null };
    }
    case 'logout': { if (typeof p.token === 'string') await db.from('fs_sessions').delete().eq('token_hash', await sha256(p.token)); return {}; }
    case 'me': return { account: pub(await auth(p.token)) };
    case 'account_update': {
      const a = await auth(p.token); const patch: Record<string, string> = {};
      if (p.displayName !== undefined) { const d = String(p.displayName).trim(); if (d.length < 1 || d.length > 32) throw new ApiError('bad_display_name'); patch.display_name = d; }
      if (p.newPassword !== undefined) {
        const { data: acc } = await db.from('fs_accounts').select('pw_hash, pw_salt').eq('id', a.id).single();
        if (!safeEqual(await pbkdf2(String(p.password || ''), acc!.pw_salt), acc!.pw_hash)) throw new ApiError('wrong_login', 401);
        const np = String(p.newPassword); if (np.length < 8 || np.length > 128) throw new ApiError('bad_password');
        patch.pw_salt = randomHex(16); patch.pw_hash = await pbkdf2(np, patch.pw_salt);
      }
      const { data } = await db.from('fs_accounts').update(patch).eq('id', a.id).select('id, username, display_name, is_admin, created_at').single();
      return { account: pub(data as Account) };
    }
    case 'account_delete': {
      const a = await auth(p.token);
      const { data: acc } = await db.from('fs_accounts').select('pw_hash, pw_salt').eq('id', a.id).single();
      if (!safeEqual(await pbkdf2(String(p.password || ''), acc!.pw_salt), acc!.pw_hash)) throw new ApiError('wrong_login', 401);
      await db.from('fs_accounts').delete().eq('id', a.id); return {};
    }

    /* ---------- Cloud-Spielstände ---------- */
    case 'saves_get': {
      const a = await auth(p.token);
      const { data } = await db.from('fs_cloud_saves').select('game_id, data, achievements, stats, updated_at').eq('account_id', a.id);
      return { saves: data || [] };
    }
    case 'saves_put': {
      const a = await auth(p.token);
      const list = Array.isArray(p.saves) ? p.saves.slice(0, 100) : [];
      const ids = list.map((s: Record<string, unknown>) => String(s.game_id)).filter((id: string) => GAME_RE.test(id));
      const { data: existing } = await db.from('fs_cloud_saves').select('*').eq('account_id', a.id).in('game_id', ids.length ? ids : ['-']);
      const byId = new Map((existing || []).map((r) => [r.game_id, r]));
      const rows = [];
      for (const s of list as Record<string, unknown>[]) {
        const id = String(s.game_id); if (!GAME_RE.test(id)) continue;
        const data = s.data && typeof s.data === 'object' ? s.data : {}, stats = s.stats && typeof s.stats === 'object' ? s.stats : {};
        if (JSON.stringify(data).length > 60000 || JSON.stringify(stats).length > 2000) throw new ApiError('save_too_big');
        const ach = Array.isArray(s.achievements) ? s.achievements.filter((x) => typeof x === 'string' && x.length <= 32).slice(0, 50) : [];
        const at = new Date(String(s.updated_at || '')).getTime() || Date.now();
        const old = byId.get(id);
        const newer = !old || at >= new Date(old.updated_at).getTime();
        rows.push({ account_id: a.id, game_id: id, data: newer ? data : old.data, stats: newer ? stats : old.stats,
          achievements: [...new Set([...(old ? old.achievements : []), ...ach])], updated_at: new Date(newer ? at : new Date(old.updated_at).getTime()).toISOString() });
      }
      if (rows.length) { const { error } = await db.from('fs_cloud_saves').upsert(rows); if (error) throw new ApiError('server_error', 500); }
      return { saved: rows.length };
    }

    /* ---------- Bibliothek im Konto: welche Store-Spiele installiert sind ---------- */
    case 'library_get': {
      const a = await auth(p.token);
      const { data } = await db.from('fs_accounts').select('installed_games').eq('id', a.id).single();
      return { games: Array.isArray(data?.installed_games) ? data!.installed_games : [] };
    }
    case 'library_put': {
      const a = await auth(p.token);
      const list = Array.isArray(p.games) ? [...new Set(p.games.map(String).filter((id: string) => GAME_RE.test(id)))].slice(0, 200) : [];
      await db.from('fs_accounts').update({ installed_games: list }).eq('id', a.id);
      return { saved: list.length };
    }

    /* ---------- Online: Ranglisten und wer gerade spielt ---------- */
    case 'score_submit': {
      const a = await auth(p.token); const game = String(p.game_id || ''), score = Number(p.score);
      if (!GAME_RE.test(game) || !Number.isFinite(score) || score < 0 || score > 1e12) throw new ApiError('bad_score');
      await limited('score:' + a.id, 120, 10);
      const { data: g } = await db.from('fs_games').select('leaderboard_order').eq('id', game).maybeSingle();
      if (!g) throw new ApiError('unknown_game', 404);
      const { data: old } = await db.from('fs_scores').select('score').eq('account_id', a.id).eq('game_id', game).maybeSingle();
      const better = !old || (g.leaderboard_order === 'asc' ? score < old.score : score > old.score);
      if (better) await db.from('fs_scores').upsert({ account_id: a.id, game_id: game, score: Math.round(score), updated_at: new Date().toISOString() });
      return { best: better ? Math.round(score) : old!.score };
    }
    case 'scores_top': {
      const game = String(p.game_id || ''); if (!GAME_RE.test(game)) throw new ApiError('unknown_game');
      const { data: g } = await db.from('fs_games').select('leaderboard_order').eq('id', game).maybeSingle();
      const asc = g?.leaderboard_order === 'asc';
      const { data } = await db.from('fs_scores').select('score, account_id, fs_accounts(display_name)').eq('game_id', game).order('score', { ascending: asc }).order('updated_at').limit(10);
      let me = null;
      if (typeof p.token === 'string') {
        try {
          const a = await auth(p.token);
          const { data: mine } = await db.from('fs_scores').select('score').eq('account_id', a.id).eq('game_id', game).maybeSingle();
          if (mine) { const q = db.from('fs_scores').select('account_id', { count: 'exact', head: true }).eq('game_id', game); const { count } = await (asc ? q.lt('score', mine.score) : q.gt('score', mine.score)); me = { score: mine.score, rank: (count ?? 0) + 1 }; }
        } catch (_) { /* nicht angemeldet */ }
      }
      return { order: asc ? 'asc' : 'desc', top: (data || []).map((r, i) => ({ rank: i + 1, score: r.score, name: (r.fs_accounts as unknown as { display_name: string })?.display_name || '?' })), me };
    }
    case 'presence': {
      const a = await auth(p.token); const game = typeof p.game_id === 'string' && GAME_RE.test(p.game_id) ? p.game_id : null;
      await db.from('fs_presence').upsert({ account_id: a.id, game_id: game, last_seen: new Date().toISOString() });
      const since = new Date(Date.now() - 150000).toISOString();
      const { data, count } = await db.from('fs_presence').select('game_id, last_seen, fs_accounts(display_name)', { count: 'exact' }).gte('last_seen', since).order('last_seen', { ascending: false }).limit(12);
      return { online: count ?? 0, people: (data || []).map((r) => ({ name: (r.fs_accounts as unknown as { display_name: string })?.display_name || '?', game: r.game_id })) };
    }
    case 'offline': { const a = await auth(p.token); await db.from('fs_presence').delete().eq('account_id', a.id); return {}; }

    /* ---------- Entwickler: Spiele einreichen ---------- */
    case 'dev_sign_upload': {
      const a = await auth(p.token); const game = String(p.game_id || ''), ver = String(p.version || '');
      if (!GAME_RE.test(game) || !VER_RE.test(ver)) throw new ApiError('bad_game');
      await limited('upload:' + a.id, 20, 60);
      const path = `submissions/${a.id}/${game}-${ver}-${Date.now()}.fsgame`;
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path);
      if (error) throw new ApiError('server_error', 500);
      return { path, signedUrl: data.signedUrl };
    }
    case 'submit': {
      const a = await auth(p.token); const s = p as Record<string, unknown>;
      const game = String(s.game_id || ''), ver = String(s.version || ''), path = String(s.package_path || '');
      if (!GAME_RE.test(game) || !VER_RE.test(ver) || !SHA_RE.test(String(s.package_sha256 || '')) || !path.startsWith(`submissions/${a.id}/`) || path.includes('..')) throw new ApiError('bad_submission');
      const size = Number(s.package_size); if (!(size > 0 && size <= 26214400)) throw new ApiError('bad_submission'); // höchstens 25 MB: der Store-Speicher bleibt klein
      await limited('submit:' + a.id, 10, 60);
      if (!a.is_admin) { const { count } = await db.from('fs_submissions').select('id', { count: 'exact', head: true }).eq('account_id', a.id).eq('status', 'pending'); if ((count ?? 0) >= 5) throw new ApiError('too_many_pending', 429); }
      if (JSON.stringify(s.manifest || {}).length > 50000) throw new ApiError('bad_submission');
      const { data, error } = await db.from('fs_submissions').insert({ account_id: a.id, game_id: game, version: ver, manifest: s.manifest || {}, package_path: path, package_sha256: s.package_sha256, package_size: size }).select('id').single();
      if (error) throw new ApiError('server_error', 500);
      return { id: data.id };
    }
    case 'submissions_list': {
      const a = await auth(p.token);
      let q = db.from('fs_submissions').select('id, game_id, version, status, review_note, created_at, package_path, package_sha256, package_size, manifest').order('created_at', { ascending: false }).limit(50);
      q = a.is_admin ? (p.all ? q : q.eq('status', 'pending')) : q.eq('account_id', a.id);
      const { data } = await q; return { submissions: data || [] };
    }

    /* ---------- Admin ---------- */
    case 'admin_sign_upload': {
      await admin(p.token); const path = safePath(p.path, /^(games|releases)\/[a-z0-9][a-z0-9.\-/]*$/);
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path, { upsert: true });
      if (error) throw new ApiError('server_error', 500);
      return { path, signedUrl: data.signedUrl };
    }
    case 'admin_download_url': {
      await admin(p.token); const path = safePath(p.path, /^submissions\/[0-9a-f-]{36}\/[a-z0-9.\-]+\.fsgame$/);
      const { data, error } = await db.storage.from(BUCKET).createSignedUrl(path, 300);
      if (error) throw new ApiError('server_error', 500);
      return { signedUrl: data.signedUrl };
    }
    case 'admin_upsert_game': {
      await admin(p.token); const r = p.game as Record<string, unknown>;
      if (!r || !GAME_RE.test(String(r.id)) || !VER_RE.test(String(r.version)) || !SHA_RE.test(String(r.package_sha256))) throw new ApiError('bad_game');
      const allowed = ['id', 'title', 'description', 'author', 'version', 'license', 'age_rating', 'graphics', 'tags', 'languages', 'achievements', 'package_path', 'package_sha256', 'package_size', 'icon_path', 'banner_path', 'logo_path', 'status', 'leaderboard_order', 'platforms', 'controls', 'source_url', 'category'];
      const row: Record<string, unknown> = { updated_at: new Date().toISOString() }; for (const k of allowed) if (r[k] !== undefined) row[k] = r[k];
      const { error } = await db.from('fs_games').upsert(row); if (error) throw new ApiError('db: ' + error.message, 400);
      return {};
    }
    case 'admin_set_submission': {
      await admin(p.token); const st = String(p.status);
      if (!['approved', 'rejected', 'pending'].includes(st)) throw new ApiError('bad_status');
      const { data: sub } = await db.from('fs_submissions').update({ status: st, review_note: p.note ? String(p.note).slice(0, 500) : null }).eq('id', String(p.id)).select('package_path').maybeSingle();
      // Entschieden (freigegeben oder abgelehnt): das eingereichte Paket wird nicht mehr gebraucht und aus dem Speicher gelöscht. Bei Freigabe liegt die Kopie unter games/.
      if (sub && st !== 'pending' && typeof sub.package_path === 'string' && sub.package_path.startsWith('submissions/')) await db.storage.from(BUCKET).remove([sub.package_path]);
      return {};
    }
    case 'admin_remove_files': {
      // Aufräumen: alle Dateien unter einem Ordner (games/<id>/ oder submissions/…) aus dem Speicher löschen.
      await admin(p.token); const prefix = safePath(p.prefix, /^(games|submissions|releases)\/[a-z0-9][a-z0-9.\-/]*$/).replace(/\/+$/, '');
      const paths: string[] = [];
      const walk = async (dir: string, depth: number) => {
        const { data } = await db.storage.from(BUCKET).list(dir, { limit: 200 });
        for (const e of data || []) { if (e.id) paths.push(dir + '/' + e.name); else if (depth > 0) await walk(dir + '/' + e.name, depth - 1); }
      };
      await walk(prefix, 3);
      if (paths.length) await db.storage.from(BUCKET).remove(paths);
      return { removed: paths.length };
    }
    case 'admin_add_release': {
      await admin(p.token); const r = p.release as Record<string, unknown>;
      if (!r || !VER_RE.test(String(r.version)) || !SHA_RE.test(String(r.sha256)) || !String(r.asar_path || '').startsWith('releases/')) throw new ApiError('bad_release');
      const { error } = await db.from('fs_releases').upsert({ version: r.version, asar_path: r.asar_path, sha256: r.sha256, size: r.size, signature: r.signature, notes: r.notes || {}, published: r.published !== false });
      if (error) throw new ApiError('db: ' + error.message, 400);
      return {};
    }
    default: throw new ApiError('unknown_action', 404);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
  let p: Record<string, unknown>;
  try { p = await req.json(); } catch (_) { return json({ ok: false, error: 'bad_json' }, 400); }
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  try { return json(Object.assign({ ok: true }, await handle(p, ip))); }
  catch (e) {
    if (e instanceof ApiError) return json({ ok: false, error: e.code }, e.status);
    console.error(e); return json({ ok: false, error: 'server_error' }, 500);
  }
});
