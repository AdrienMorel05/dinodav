// Serveur du jeu-concours : fichiers statiques + API de parties et de classement.
// Aucune dépendance : `node server.js` suffit (Node 18+).
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const CONFIG = {
  port: Number(process.env.PORT) || 3000,
  // Clé pour la page d'administration (tirage au sort). À changer !
  adminKey: process.env.ADMIN_KEY || 'change-moi',
  // Date de fin du concours (ISO). Après cette date, les parties sont refusées.
  endsAt: process.env.ENDS_AT || '2099-12-31T23:59:59',
  // Anti-triche : points maximum possibles par seconde de jeu réelle.
  maxPointsPerSecond: 160,
  // Une partie non terminée expire au bout de ce délai.
  gameTtlMs: 30 * 60 * 1000,
  pageSize: 20,
};

const PUBLIC_DIR = path.join(__dirname, 'public');
const DB_FILE = path.join(__dirname, 'data', 'db.json');

// ---------- Stockage (fichier JSON) ----------
function loadDb() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return { games: {}, players: {} };
  }
}
let db = loadDb();
let saveTimer = null;
function saveDb() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    fs.writeFileSync(DB_FILE + '.tmp', JSON.stringify(db, null, 2));
    fs.renameSync(DB_FILE + '.tmp', DB_FILE);
  }, 200);
}

// ---------- Utilitaires ----------
const isClosed = () => Date.now() > new Date(CONFIG.endsAt).getTime();

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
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

const normEmail = (e) => String(e || '').trim().toLowerCase();
const cleanPseudo = (p) => String(p || '').replace(/[<>]/g, '').trim().slice(0, 20);

function leaderboard() {
  return Object.values(db.players)
    .sort((a, b) => b.best - a.best || a.bestAt - b.bestAt)
    .map((p, i) => ({ rank: i + 1, pseudo: p.pseudo, score: p.best, games: p.games }));
}

function purgeOldGames() {
  const now = Date.now();
  for (const [id, g] of Object.entries(db.games)) {
    if (!g.finishedAt && now - g.startedAt > CONFIG.gameTtlMs) delete db.games[id];
  }
}

// ---------- API ----------
async function api(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean); // ['api', ...]

  // POST /api/games : démarre une partie
  if (req.method === 'POST' && url.pathname === '/api/games') {
    if (isClosed()) return send(res, 403, { closed: true, message: 'Le concours est terminé.' });
    purgeOldGames();
    const id = crypto.randomUUID();
    db.games[id] = { startedAt: Date.now() };
    saveDb();
    return send(res, 201, { id });
  }

  // POST /api/games/:id/finish  { score }
  if (req.method === 'POST' && parts[1] === 'games' && parts[3] === 'finish') {
    const game = db.games[parts[2]];
    if (!game) return send(res, 404, { message: 'Partie inconnue.' });
    if (game.finishedAt) return send(res, 409, { message: 'Partie déjà terminée.' });
    const body = await readJson(req);
    const score = Math.floor(Number(body.score));
    const elapsed = (Date.now() - game.startedAt) / 1000;
    if (!Number.isFinite(score) || score < 0) return send(res, 422, { message: 'Score invalide.' });
    if (score > elapsed * CONFIG.maxPointsPerSecond + 50) {
      return send(res, 422, { message: 'Score refusé.' });
    }
    game.finishedAt = Date.now();
    game.score = score;
    saveDb();
    const better = leaderboard().filter((p) => p.score > score).length;
    return send(res, 200, { score, rank: better + 1 });
  }

  // POST /api/games/:id/register  { pseudo, email }
  if (req.method === 'POST' && parts[1] === 'games' && parts[3] === 'register') {
    const game = db.games[parts[2]];
    if (!game || !game.finishedAt) return send(res, 404, { message: 'Partie inconnue.' });
    if (game.registered) return send(res, 409, { message: 'Score déjà enregistré.' });
    const body = await readJson(req);
    const email = normEmail(body.email);
    const pseudo = cleanPseudo(body.pseudo);
    if (!pseudo) return send(res, 422, { message: 'Choisis un pseudo.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 422, { message: 'E-mail invalide.' });
    const taken = Object.entries(db.players).find(([e, p]) => e !== email && p.pseudo.toLowerCase() === pseudo.toLowerCase());
    if (taken) return send(res, 422, { message: 'Ce pseudo est déjà pris.' });

    const p = db.players[email] || { email, pseudo, best: 0, bestAt: 0, games: 0 };
    p.pseudo = pseudo;
    p.games += 1;
    if (game.score > p.best) { p.best = game.score; p.bestAt = Date.now(); }
    db.players[email] = p;
    game.registered = email;
    saveDb();
    const rank = leaderboard().find((x) => x.pseudo === pseudo).rank;
    return send(res, 200, { best: p.best, rank });
  }

  // GET /api/leaderboard?page=1
  if (req.method === 'GET' && url.pathname === '/api/leaderboard') {
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const all = leaderboard();
    const start = (page - 1) * CONFIG.pageSize;
    return send(res, 200, {
      page,
      pages: Math.max(1, Math.ceil(all.length / CONFIG.pageSize)),
      total: all.length,
      closed: isClosed(),
      entries: all.slice(start, start + CONFIG.pageSize),
    });
  }

  // ----- Administration (clé requise) -----
  if (parts[1] === 'admin') {
    if (url.searchParams.get('key') !== CONFIG.adminKey) return send(res, 401, { message: 'Clé invalide.' });

    // GET /api/admin/participants
    if (req.method === 'GET' && parts[2] === 'participants') {
      return send(res, 200, { participants: Object.values(db.players).sort((a, b) => b.best - a.best) });
    }

    // POST /api/admin/tirage  { winners: 2, minScore: 0, top: 0 }
    if (req.method === 'POST' && parts[2] === 'tirage') {
      const body = await readJson(req);
      let pool = Object.values(db.players).sort((a, b) => b.best - a.best);
      if (body.minScore) pool = pool.filter((p) => p.best >= Number(body.minScore));
      if (body.top) pool = pool.slice(0, Number(body.top));
      const n = Math.min(Math.max(1, Number(body.winners) || 1), pool.length);
      // Mélange de Fisher-Yates avec un générateur cryptographique.
      for (let i = pool.length - 1; i > 0; i--) {
        const j = crypto.randomInt(i + 1);
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const draw = { at: new Date().toISOString(), poolSize: pool.length, rules: body, winners: pool.slice(0, n) };
      db.draws = [...(db.draws || []), draw];
      saveDb();
      return send(res, 200, draw);
    }
  }

  return send(res, 404, { message: 'Introuvable.' });
}

// ---------- Fichiers statiques ----------
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.json': 'application/json',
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
  if (url.pathname.startsWith('/api/')) {
    api(req, res, url).catch((e) => { console.error(e); send(res, 500, { message: 'Erreur serveur.' }); });
  } else {
    serveStatic(res, url.pathname);
  }
}).listen(CONFIG.port, () => {
  console.log(`Jeu-concours : http://localhost:${CONFIG.port}  (admin : /admin.html)`);
});
