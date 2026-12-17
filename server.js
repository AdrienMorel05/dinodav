// Dav Rush : fichiers statiques + connexion Discord + API de parties et de classement.
// Aucune dépendance : `node server.js` suffit (Node 18+).
//
// Connexion Discord calquée sur davinterne (branche main, apps/api/src/auth) :
// OAuth2 « authorization code », scope `identify`, cookie `state` anti-CSRF,
// session signée (HMAC-SHA256) dans un cookie httpOnly, admins via ADMIN_DISCORD_IDS.
// Différence voulue : PAS de liste blanche, tout compte Discord peut jouer.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const env = process.env;
const PROD = env.NODE_ENV === 'production';

const CONFIG = {
  port: Number(env.PORT) || 3000,
  dataDir: env.DATA_DIR || path.join(__dirname, 'data'),
  // Nom de la saison, gardé pour mémoire. Il ne remet plus le classement à zéro : un redéploiement
  // conserve toujours les scores.
  season: env.SEASON || 'concours-final-2',

  // Corrections du classement, appliquées une seule fois au démarrage (retenues dans db.corrections).
  // « who » = pseudo ou nom Discord exact (majuscules et accents ignorés) ; ignorée si aucun ou plusieurs joueurs correspondent.
  //   hide : retire le joueur du classement ; best : remet son meilleur score à cette valeur.
  corrections: [
    { id: 'retirer-davmom-admin', who: 'Davmom-admin', hide: true },
    { id: 'benoit-12', who: 'Benoit Cornu', best: 12 },
    { id: 'maxence-55204', who: 'Maxence Lafrenoy', best: 55204 },
  ],

  // Session
  jwtSecret: env.JWT_SECRET || '',
  jwtExpiresMinutes: Number(env.JWT_EXPIRES_MINUTES) || 720,
  cookieSecure: env.COOKIE_SECURE === 'true',

  // Discord OAuth2
  discordClientId: env.DISCORD_CLIENT_ID || '',
  discordClientSecret: env.DISCORD_CLIENT_SECRET || '',
  discordCallbackUrl: env.DISCORD_CALLBACK_URL || 'http://localhost:3000/auth/discord/callback',
  // Optionnel : n'accepter que les membres de ce serveur Discord (ID du serveur de l'entreprise).
  // Vide = tout compte Discord peut jouer.
  discordGuildId: env.DISCORD_GUILD_ID || '',
  // IDs Discord (séparés par des virgules) qui ont accès à la page d'administration.
  adminIds: String(env.ADMIN_DISCORD_IDS || '').split(',').map((s) => s.trim()).filter(Boolean),

  // Connexion de test SANS Discord, pour développer en local. Jamais en production.
  devLogin: env.DEV_LOGIN === 'true' && !PROD,

  // Concours
  // Fin du concours (heure de Paris) : plus aucune partie ne démarre après. Une partie commencée avant
  // peut encore être enregistrée pendant finishGraceMs (une course dure 80 s).
  endsAt: env.ENDS_AT || '2026-12-22T14:00:00+01:00',
  finishGraceMs: 3 * 60 * 1000,
  // Barème (identique à GAME_CONFIG.points dans public/game.js)
  points: { papillon: 100, licorne: 500, lettre: 1000, davComplet: 3, parPixel: 0.1 },
  // Anti-triche : limites physiques du jeu (identiques à GAME_CONFIG dans public/game.js)
  speedStart: 320,
  speedGain: 9,
  speedMax: 760,
  raceSeconds: 25 + 25 + 30, // durée des trois décors : la course s'arrête à la ligne d'arrivée
  papillonSpacing: 40,
  unicornMinGap: 20,
  // Papillons ramassables au plus sur une course complète (≈ 540 mesurés sur un parcours parfait)
  maxPapillons: 650,
  gameTtlMs: 30 * 60 * 1000,
  pageSize: 20,
};

if (!CONFIG.jwtSecret) {
  if (PROD) throw new Error('JWT_SECRET est obligatoire en production.');
  CONFIG.jwtSecret = crypto.randomBytes(32).toString('hex');
  console.warn('JWT_SECRET absent : clé aléatoire (les sessions sautent à chaque redémarrage).');
}
if (PROD && (!CONFIG.discordClientId || !CONFIG.discordClientSecret)) {
  throw new Error('DISCORD_CLIENT_ID et DISCORD_CLIENT_SECRET sont obligatoires en production.');
}

const PUBLIC_DIR = path.join(__dirname, 'public');
const DB_FILE = path.join(CONFIG.dataDir, 'db.json');
const AUTH_COOKIE = 'davrush_token';
const STATE_COOKIE = 'davrush_oauth_state';
const NEXT_COOKIE = 'davrush_next';
// Pages réservées aux joueurs connectés : sans session, on part directement sur Discord (comme davinterne)
const PROTECTED_PAGES = { '/': '/', '/index.html': '/', '/admin.html': '/admin.html' };
const safeNext = (p) => (Object.values(PROTECTED_PAGES).includes(p) ? p : '/');

// ---------- Stockage (fichier JSON, sur un volume persistant en production) ----------
function loadDb() {
  const empty = { season: CONFIG.season, games: {}, players: {} };
  let d;
  try {
    d = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return empty; // pas encore de classement
  }
  // Le classement n'est jamais remis à zéro ici, même si le nom de saison a changé
  return { ...empty, ...d, season: d.season || CONFIG.season };
}
let db = loadDb();

/** Applique une seule fois les corrections de CONFIG.corrections (copie de sauvegarde avant la première). */
function applyCorrections() {
  db.corrections = db.corrections || {};
  const todo = CONFIG.corrections.filter((c) => !db.corrections[c.id]);
  if (!todo.length) return;
  let backedUp = false;
  for (const c of todo) {
    const norm = (n) => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
    const who = norm(c.who);
    const found = Object.values(db.players).filter((p) => [p.name, p.username].some((n) => norm(n) === who));
    if (found.length !== 1) {
      console.log(`Correction « ${c.id} » ignorée : ${found.length} joueur(s) nommé(s) « ${c.who} ».`);
      continue;
    }
    if (!backedUp && fs.existsSync(DB_FILE)) {
      fs.copyFileSync(DB_FILE, path.join(CONFIG.dataDir, `db-avant-corrections-${new Date().toISOString().replace(/[:.]/g, '-')}.json`));
      backedUp = true;
    }
    const p = found[0];
    const before = { best: p.best, hidden: !!p.hidden };
    if (c.hide) p.hidden = true;
    if (c.best !== undefined) {
      p.best = c.best;
      // Date de la partie qui avait fait ce score (départage des ex aequo), sinon on garde l'ancienne
      const g = Object.values(db.games).find((x) => x.player === p.discordId && x.score === c.best && x.finishedAt);
      if (g) p.bestAt = g.finishedAt;
    }
    db.corrections[c.id] = { at: new Date().toISOString(), player: p.discordId, before };
    console.log(`Correction « ${c.id} » appliquée à ${p.name} (${p.username}).`);
  }
  saveDb();
}
let saveTimer = null;
function saveDb() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    fs.writeFileSync(DB_FILE + '.tmp', JSON.stringify(db, null, 2));
    fs.renameSync(DB_FILE + '.tmp', DB_FILE);
  }, 200);
}
applyCorrections();

// ---------- Utilitaires HTTP ----------
const endsAtMs = () => new Date(CONFIG.endsAt).getTime();
const isClosed = () => Date.now() > endsAtMs();

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function redirect(res, location, cookies = []) {
  res.writeHead(302, { Location: location, 'Set-Cookie': cookies, 'Cache-Control': 'no-store' });
  res.end();
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => {
      data += c;
      if (data.length > 10_000) reject(new Error('too large'));
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch { resolve({}); }
    });
  });
}

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function cookie(name, value, maxAgeSec) {
  return [
    `${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax',
    `Max-Age=${maxAgeSec}`, CONFIG.cookieSecure ? 'Secure' : '',
  ].filter(Boolean).join('; ');
}

// ---------- Session signée (format JWT HS256) ----------
const b64url = (buf) => Buffer.from(buf).toString('base64url');
function signToken(payload) {
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + CONFIG.jwtExpiresMinutes * 60 }));
  const sig = crypto.createHmac('sha256', CONFIG.jwtSecret).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}
function verifyToken(token) {
  const [head, body, sig] = String(token || '').split('.');
  if (!head || !body || !sig) return null;
  const expected = crypto.createHmac('sha256', CONFIG.jwtSecret).update(`${head}.${body}`).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return payload.exp > Date.now() / 1000 ? payload : null;
  } catch {
    return null;
  }
}
function currentUser(req) {
  const payload = verifyToken(parseCookies(req)[AUTH_COOKIE]);
  if (!payload) return null;
  const player = db.players[payload.sub];
  return player ? { ...player, admin: CONFIG.adminIds.includes(player.discordId) } : null;
}

/** Crée ou met à jour le joueur à partir de son profil Discord, puis ouvre la session. */
function loginPlayer(req, res, discordUser, nextPage) {
  const id = String(discordUser.id);
  const avatar = discordUser.avatar && !String(discordUser.avatar).startsWith('http')
    ? `https://cdn.discordapp.com/avatars/${id}/${discordUser.avatar}.png?size=64`
    : discordUser.avatar || null;
  const p = db.players[id] || { discordId: id, best: 0, bestAt: 0, games: 0, createdAt: new Date().toISOString() };
  p.username = discordUser.username;
  p.name = String(discordUser.global_name || discordUser.username).slice(0, 32);
  p.avatar = avatar;
  db.players[id] = p;
  saveDb();
  const token = signToken({ sub: id });
  const next = safeNext(nextPage || parseCookies(req)[NEXT_COOKIE]);
  redirect(res, next, [cookie(AUTH_COOKIE, token, CONFIG.jwtExpiresMinutes * 60), cookie(STATE_COOKIE, '', 0), cookie(NEXT_COOKIE, '', 0)]);
}

// ---------- Discord OAuth2 ----------
/** Adresse d'autorisation Discord + cookies anti-CSRF. `prompt=none` : pas de nouvel écran
 *  d'autorisation pour qui a déjà accepté une fois. */
function discordAuthorizeUrl(url) {
  const next = safeNext(url.searchParams.get('next'));
  const state = crypto.randomBytes(16).toString('hex');
  const params = new URLSearchParams({
    client_id: CONFIG.discordClientId,
    redirect_uri: CONFIG.discordCallbackUrl,
    response_type: 'code',
    scope: CONFIG.discordGuildId ? 'identify guilds' : 'identify',
    state,
    prompt: 'none',
  });
  return { location: `https://discord.com/oauth2/authorize?${params}`, cookies: [cookie(STATE_COOKIE, state, 600), cookie(NEXT_COOKIE, next, 600)] };
}

async function discordAuthorize(req, res, url) {
  if (!CONFIG.discordClientId) return redirect(res, '/login.html?error=config');
  const { location, cookies } = discordAuthorizeUrl(url);
  redirect(res, location, cookies);
}

/** Pour le bouton de la page de connexion sur téléphone : le lien pointe directement vers
 *  discord.com, ce qui permet au téléphone d'ouvrir l'appli Discord quand on le touche
 *  (une redirection automatique, elle, reste dans le navigateur). */
async function discordAuthorizeLink(req, res, url) {
  if (!CONFIG.discordClientId) return send(res, 404, { message: 'Discord non configuré.' });
  const { location, cookies } = discordAuthorizeUrl(url);
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Set-Cookie': cookies });
  res.end(JSON.stringify({ url: location }));
}

async function discordCallback(req, res, url) {
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const expected = parseCookies(req)[STATE_COOKIE];
  if (!code || !state || !expected || state !== expected) return redirect(res, '/login.html?error=oauth', [cookie(STATE_COOKIE, '', 0)]);

  const tokenRes = await fetch('https://discord.com/api/v10/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: CONFIG.discordClientId,
      client_secret: CONFIG.discordClientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: CONFIG.discordCallbackUrl,
    }),
  });
  if (!tokenRes.ok) {
    console.warn(`Échec de l'échange de code Discord : ${tokenRes.status}`);
    return redirect(res, '/login.html?error=oauth', [cookie(STATE_COOKIE, '', 0)]);
  }
  const { access_token: accessToken } = await tokenRes.json();
  const auth = { headers: { Authorization: `Bearer ${accessToken}` } };

  const userRes = await fetch('https://discord.com/api/v10/users/@me', auth);
  if (!userRes.ok) return redirect(res, '/login.html?error=oauth', [cookie(STATE_COOKIE, '', 0)]);
  const discordUser = await userRes.json();

  if (CONFIG.discordGuildId) {
    const guildsRes = await fetch('https://discord.com/api/v10/users/@me/guilds', auth);
    const guilds = guildsRes.ok ? await guildsRes.json() : [];
    if (!guilds.some((g) => g.id === CONFIG.discordGuildId)) {
      console.warn(`Connexion refusée (hors serveur Discord) pour ${discordUser.id}`);
      return redirect(res, '/login.html?error=guild', [cookie(STATE_COOKIE, '', 0)]);
    }
  }
  loginPlayer(req, res, discordUser);
}

// ---------- Score ----------
/** Longueur de la course (px) : même calcul que distanceAt dans public/game.js. */
const RACE_DISTANCE = (() => {
  const { speedStart: v0, speedGain: g, speedMax: vMax, raceSeconds: t } = CONFIG;
  const a = Math.min(t, (vMax - v0) / g);
  return Math.round(v0 * a + (g * a * a) / 2 + vMax * Math.max(0, t - a));
})();

/** Recalcule le score à partir des objets ramassés et vérifie qu'ils sont plausibles. */
function computeScore(body, elapsedSec) {
  const int = (v) => Math.floor(Number(v));
  const distance = int(body.distance), papillons = int(body.papillons), licornes = int(body.licornes);
  const letters = String(body.letters || '').toUpperCase();
  if (![distance, papillons, licornes].every((n) => Number.isFinite(n) && n >= 0)) return { error: 'Partie invalide.' };
  if (!/^(?!.*(.).*\1)[DAV]{0,3}$/.test(letters)) return { error: 'Partie invalide.' };
  const refused = { error: 'Score refusé.' };
  if (distance > elapsedSec * CONFIG.speedMax * 1.05 + 500) return refused;
  if (distance > RACE_DISTANCE + 50) return refused; // personne ne va plus loin que la ligne d'arrivée
  if (papillons > distance / CONFIG.papillonSpacing + 10 || papillons > CONFIG.maxPapillons) return refused;
  // Les licornes apparaissent selon le temps de JEU (80 s au plus) : faire durer la partie côté
  // serveur (pause, onglet laissé ouvert) ne doit pas permettre d'en déclarer davantage.
  if (licornes > Math.min(elapsedSec, CONFIG.raceSeconds) / CONFIG.unicornMinGap + 1) return refused;
  const P = CONFIG.points;
  const davComplet = letters.length === 3;
  const score = Math.floor(distance * P.parPixel) + papillons * P.papillon + licornes * P.licorne
    + letters.length * P.lettre + (davComplet ? P.davComplet : 0);
  return { score, detail: { distance, papillons, licornes, letters, davComplet } };
}

function leaderboard() {
  return Object.values(db.players)
    .filter((p) => p.games > 0 && !p.hidden)
    .sort((a, b) => b.best - a.best || a.bestAt - b.bestAt)
    // Classement : nom et photo Discord + score, rien d'autre
    .map((p, i) => ({ rank: i + 1, id: p.discordId, name: p.name, avatar: p.avatar, score: p.best }));
}

function purgeOldGames() {
  const now = Date.now();
  for (const [id, g] of Object.entries(db.games)) {
    if (!g.finishedAt && now - g.startedAt > CONFIG.gameTtlMs) delete db.games[id];
  }
}

const publicPlayer = (p) => ({ id: p.discordId, name: p.name, username: p.username, avatar: p.avatar, best: p.best, games: p.games, admin: p.admin });

// ---------- API ----------
async function api(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean); // ['api', ...]
  const user = currentUser(req);

  // GET /api/me : joueur connecté
  if (req.method === 'GET' && url.pathname === '/api/me') {
    if (!user) return send(res, 401, { message: 'Non connecté.', devLogin: CONFIG.devLogin });
    const rank = leaderboard().find((e) => e.id === user.discordId)?.rank || null;
    return send(res, 200, { ...publicPlayer(user), rank });
  }

  // GET /api/leaderboard?page=1 (public)
  if (req.method === 'GET' && url.pathname === '/api/leaderboard') {
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const all = leaderboard();
    const start = (page - 1) * CONFIG.pageSize;
    return send(res, 200, {
      page,
      pages: Math.max(1, Math.ceil(all.length / CONFIG.pageSize)),
      total: all.length,
      closed: isClosed(),
      entries: all.slice(start, start + CONFIG.pageSize).map(({ id, ...e }) => e),
    });
  }

  // GET /api/contest : fin du concours, pour le décompte de l'accueil (avec l'heure du serveur,
  // pour ne pas dépendre de l'horloge du PC du joueur)
  if (req.method === 'GET' && url.pathname === '/api/contest') {
    return send(res, 200, { endsAt: new Date(endsAtMs()).toISOString(), now: Date.now(), closed: isClosed() });
  }

  // Tout le reste exige d'être connecté avec Discord
  if (!user) return send(res, 401, { message: 'Connecte-toi avec Discord pour jouer.' });

  // POST /api/games : démarre une partie
  if (req.method === 'POST' && url.pathname === '/api/games') {
    if (isClosed()) return send(res, 403, { closed: true, message: 'Le concours est terminé.' });
    purgeOldGames();
    const id = crypto.randomUUID();
    db.games[id] = { startedAt: Date.now(), player: user.discordId };
    saveDb();
    return send(res, 201, { id });
  }

  // POST /api/games/:id/finish  { distance, papillons, licornes, letters } : le score est enregistré directement
  if (req.method === 'POST' && parts[1] === 'games' && parts[3] === 'finish') {
    const game = db.games[parts[2]];
    if (!game || game.player !== user.discordId) return send(res, 404, { message: 'Partie inconnue.' });
    if (game.finishedAt) return send(res, 409, { message: 'Partie déjà terminée.' });
    if (Date.now() > endsAtMs() + CONFIG.finishGraceMs) return send(res, 403, { closed: true, message: 'Le concours est terminé.' });
    const body = await readJson(req);
    const result = computeScore(body, (Date.now() - game.startedAt) / 1000);
    if (result.error) return send(res, 422, { message: result.error });
    const { score } = result;
    Object.assign(game, { detail: result.detail, finishedAt: Date.now(), score });

    const p = db.players[user.discordId];
    const rankBefore = leaderboard().find((e) => e.id === user.discordId)?.rank || null;
    p.games += 1;
    const newBest = score > p.best;
    if (newBest) { p.best = score; p.bestAt = Date.now(); }
    saveDb();
    const rank = leaderboard().find((e) => e.id === user.discordId).rank;
    // tookFirst : le joueur vient de prendre la 1re place (il ne l'avait pas avant cette partie)
    const tookFirst = newBest && rank === 1 && rankBefore !== 1;
    return send(res, 200, { score, best: p.best, newBest, rank, tookFirst });
  }

  // ----- Administration (gagnant et classement complet) : réservée aux IDs de ADMIN_DISCORD_IDS -----
  if (parts[1] === 'admin') {
    if (!user.admin) return send(res, 403, { message: 'Réservé aux administrateurs.' });

    if (req.method === 'GET' && parts[2] === 'participants') {
      return send(res, 200, { participants: leaderboard().map(({ id, ...e }) => e) });
    }

  }

  return send(res, 404, { message: 'Introuvable.' });
}

// ---------- Connexion ----------
async function auth(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/auth/discord') return discordAuthorize(req, res, url);
  if (req.method === 'GET' && url.pathname === '/auth/discord/link') return discordAuthorizeLink(req, res, url);
  if (req.method === 'GET' && url.pathname === '/auth/discord/callback') return discordCallback(req, res, url);
  // Après déconnexion, page de connexion (sinon Discord reconnecterait aussitôt)
  if (url.pathname === '/auth/logout') return redirect(res, '/login.html?out=1', [cookie(AUTH_COOKIE, '', 0)]);
  // Connexion de test (DEV_LOGIN=true, hors production) : /auth/dev?name=Test
  if (req.method === 'GET' && url.pathname === '/auth/dev' && CONFIG.devLogin) {
    const name = (url.searchParams.get('name') || 'Testeur').slice(0, 32);
    const devUser = { id: url.searchParams.get('id') || `dev-${name.toLowerCase()}`, username: name, global_name: name, avatar: null };
    return loginPlayer(req, res, devUser, url.searchParams.get('next'));
  }
  return send(res, 404, { message: 'Introuvable.' });
}

// ---------- Fichiers statiques ----------
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.json': 'application/json',
};
function serveStatic(res, pathname) {
  const file = path.normalize(path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname));
  if (!file.startsWith(PUBLIC_DIR)) return send(res, 403, {});
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Introuvable'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let handler;
  if (url.pathname === '/healthz') return send(res, 200, { ok: true });
  if (url.pathname.startsWith('/api/')) handler = api(req, res, url);
  else if (url.pathname.startsWith('/auth/')) handler = auth(req, res, url);
  else if (PROTECTED_PAGES[url.pathname] && !currentUser(req)) {
    // Pas connecté : page de connexion. Avec `auto=1`, elle part aussitôt sur Discord sur PC,
    // et affiche un bouton sur téléphone / tablette (qui peut ouvrir l'appli Discord).
    // Sans Discord configuré (en local), elle propose la connexion de test.
    const next = encodeURIComponent(PROTECTED_PAGES[url.pathname]);
    return redirect(res, CONFIG.discordClientId ? `/login.html?next=${next}&auto=1` : `/login.html?next=${next}`);
  } else return serveStatic(res, url.pathname);
  handler.catch((e) => { console.error(e); if (!res.headersSent) send(res, 500, { message: 'Erreur serveur.' }); });
}).listen(CONFIG.port, () => {
  console.log(`Dav Rush : http://localhost:${CONFIG.port}  (admin : /admin.html)`);
  if (CONFIG.devLogin) console.log('Connexion de test active : http://localhost:' + CONFIG.port + '/auth/dev?name=Testeur');
});
