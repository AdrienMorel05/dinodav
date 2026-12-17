// Navigation entre écrans, connexion Discord et appels à l'API de classement.
(function () {
  const $ = (s) => document.querySelector(s);
  const STAGE_LABELS = { bureau: 'Resté aux bureaux de Dav', ville: 'Perdu dans les rues de Lille', stade: 'Arrêté au stade, si près du match', arrivee: 'Arrivé à Pierre-Mauroy, à temps pour le match' };
  const PERSO_KEY = 'concours:perso';
  let me = null;           // joueur connecté (ou null)
  let game = null;
  let gameId = null;
  let boardPage = 1;

  // ----- API -----
  async function api(method, url, body) {
    const res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.message || `Erreur ${res.status}`), { status: res.status, data });
    return data;
  }

  // ----- Connexion Discord -----
  const avatarImg = (url, cls = 'avatar') => {
    const img = document.createElement('img');
    img.className = cls;
    img.alt = '';
    if (url) img.src = url; else img.classList.add('empty');
    return img;
  };

  async function loadMe() {
    try {
      me = await api('GET', '/api/me');
    } catch (e) {
      // Session expirée : on recharge, le serveur renvoie vers la connexion Discord
      if (e.status === 401) return location.reload();
    }
    renderAccount();
  }

  function renderAccount() {
    const box = $('#account');
    box.innerHTML = '';
    if (me) {
      box.appendChild(avatarImg(me.avatar));
      const name = document.createElement('span');
      name.textContent = me.name;
      box.appendChild(name);
      if (me.admin) {
        const a = document.createElement('a');
        a.href = 'admin.html'; a.textContent = 'Admin';
        box.appendChild(a);
      }
      const out = document.createElement('a');
      out.href = '/auth/logout'; out.className = 'logout'; out.title = 'Déconnexion';
      out.innerHTML = '<span class="lbl">Déconnexion</span><span class="ico" aria-hidden="true">⏻</span>';
      box.appendChild(out);
    }
    $('#hello-name').textContent = me ? me.name : '';
    $('#my-best').hidden = !me || !me.games;
    if (me && me.games) {
      $('#my-best').innerHTML = '';
      const best = document.createElement('b');
      $('#my-best').append('Ton record : ', best, me.rank ? ` · ${me.rank === 1 ? '1er' : me.rank + 'e'} du classement` : '');
      if (window.Motion) window.Motion.countUp(best, me.best, ' pts'); else best.textContent = `${me.best.toLocaleString('fr-FR')} pts`;
    }
  }


  // ----- Choix du personnage -----
  const selectedCharacter = () => localStorage.getItem(PERSO_KEY) || 'nicolas';
  function renderCharacters() {
    const box = $('#characters');
    box.innerHTML = '';
    for (const [id, look] of Object.entries(window.ART.characters)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'perso' + (id === selectedCharacter() ? ' selected' : '');
      b.setAttribute('aria-pressed', String(id === selectedCharacter()));
      b.innerHTML = '<img alt=""><strong></strong><small class="perso-bonus"></small>';
      // Bonus licorne propre au personnage
      const kind = window.GAME_CONFIG.unicornBonus?.[id] || 'triple';
      b.querySelector('small').textContent = kind === 'invincible' ? '🦄 Invincible' : '🦄 Triple saut';
      b.querySelector('img').src = window.ART.assets[id + '-run-0'].uri;
      b.querySelector('img').dataset.id = id; // motion.js le fait courir quand il est sélectionné
      b.querySelector('strong').textContent = look.name;
      b.addEventListener('click', () => { localStorage.setItem(PERSO_KEY, id); renderCharacters(); });
      box.appendChild(b);
    }
  }
  renderCharacters();

  // ----- Écrans -----
  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    document.body.dataset.screen = id;
    if (id === 'home') window.Motion?.replayEntrance($('#home'));
    if (id !== 'play-screen' && game) { game.destroy(true); game = null; }
    if (id !== 'play-screen') exitLandscape();
    if (id === 'home') { loadTop5(); loadMe(); }
    if (id === 'board') loadBoard(boardPage);
  }
  document.querySelectorAll('[data-go]').forEach((el) =>
    el.addEventListener('click', (e) => { e.preventDefault(); show(el.dataset.go); }));

  // ----- Classement -----
  function renderBoard(ol, entries) {
    ol.innerHTML = '';
    if (!entries.length) {
      ol.innerHTML = '<li class="empty">Personne pour l’instant. À toi de jouer&nbsp;!</li>';
      return;
    }
    for (const [i, e] of entries.entries()) {
      const li = document.createElement('li');
      li.style.setProperty('--i', i);
      if (me && e.name === me.name && e.score === me.best) li.className = 'me';
      li.innerHTML = '<span class="rank"></span><span class="name"></span><span class="pts"></span>';
      li.querySelector('.rank').textContent = `${e.rank}.`;
      li.querySelector('.name').append(avatarImg(e.avatar, 'avatar small'), document.createTextNode(e.name));
      li.querySelector('.pts').textContent = `${e.score.toLocaleString('fr-FR')} pts`;
      ol.appendChild(li);
    }
  }
  async function loadTop5() {
    try { renderBoard($('#top5'), (await api('GET', '/api/leaderboard?page=1')).entries.slice(0, 5)); }
    catch { $('#top5').innerHTML = '<li class="empty">Classement indisponible.</li>'; }
  }
  async function loadBoard(page) {
    try {
      const d = await api('GET', `/api/leaderboard?page=${page}`);
      boardPage = d.page;
      renderBoard($('#board-list'), d.entries);
      $('#page-info').textContent = `${d.page} / ${d.pages}`;
      $('#prev').disabled = d.page <= 1;
      $('#next').disabled = d.page >= d.pages;
    } catch { $('#board-list').innerHTML = '<li class="empty">Classement indisponible.</li>'; }
  }
  $('#prev').addEventListener('click', () => loadBoard(boardPage - 1));
  $('#next').addEventListener('click', () => loadBoard(boardPage + 1));

  // ----- Partie -----
  async function startGame() {
    if (game) { game.destroy(true); game = null; }
    $('#restart-confirm').hidden = true;
    const btns = [$('#play'), $('#replay')];
    btns.forEach((b) => (b.disabled = true));
    $('#home-error').hidden = true;
    try {
      gameId = (await api('POST', '/api/games')).id;
    } catch (e) {
      btns.forEach((b) => (b.disabled = false));
      $('#home-error').textContent = e.data?.closed ? 'Le concours est terminé. Merci à tous !' : e.message;
      $('#home-error').hidden = false;
      if (e.status === 401) return location.reload();
      return show('home');
    }
    btns.forEach((b) => (b.disabled = false));
    enterLandscape();
    show('play-screen');
    $('#pause').hidden = true;
    window.GAME_CONFIG.character = selectedCharacter();
    game = await window.createGame('game');
    game.events.on('gameover', (r) => setTimeout(() => endGame(r), 900));
    game.events.on('pause', (paused) => { $('#pause').hidden = !paused; });
  }
  $('#play').addEventListener('click', startGame);
  $('#replay').addEventListener('click', startGame);

  const scene = () => game?.scene.getScene('run');

  // ----- Mobile / tablette : plein écran en paysage -----
  // Android : plein écran + verrouillage paysage. iPhone/iPad (pas de verrouillage possible) :
  // en portrait, le CSS pivote la page du jeu de 90° pour qu'elle remplisse l'écran.
  const isTouch = document.documentElement.classList.contains('mobile');
  async function enterLandscape() {
    if (!isTouch) return;
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation?.lock?.('landscape');
    } catch { /* non supporté (iOS) : la rotation CSS prend le relais */ }
  }
  function exitLandscape() {
    try { screen.orientation?.unlock?.(); } catch { /* rien */ }
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  // Toucher n'importe où sur l'écran de jeu (y compris hors du canevas) fait sauter
  const playScreen = $('#play-screen');
  const outsideCanvas = (e) => !e.target.closest('canvas, button, .overlay');
  playScreen.addEventListener('pointerdown', (e) => { if (outsideCanvas(e)) { e.preventDefault(); scene()?.pressJump(); } });
  playScreen.addEventListener('pointerup', (e) => { if (outsideCanvas(e)) scene()?.releaseJump(); });
  $('#pause-btn').addEventListener('click', (e) => { e.currentTarget.blur(); scene()?.togglePause(); });
  $('#resume').addEventListener('click', () => scene()?.togglePause());

  // ----- Rejouer (bouton ou touche R), avec confirmation pendant une partie -----
  let resumeAfterCancel = false;
  function askRestart() {
    const s = scene();
    if (!s || s.over || s.finished || !$('#restart-confirm').hidden) return;
    resumeAfterCancel = !s.physics.world.isPaused;
    if (resumeAfterCancel) s.togglePause();
    $('#pause').hidden = true;
    s.input.keyboard.enabled = false; // le jeu n'écoute plus le clavier pendant la question
    $('#restart-confirm').hidden = false;
    $('#restart-yes').focus();
  }
  function closeRestart(restart) {
    const s = scene();
    $('#restart-confirm').hidden = true;
    if (restart) return startGame();
    if (!s) return;
    s.input.keyboard.enabled = true;
    if (resumeAfterCancel) s.togglePause(); else $('#pause').hidden = false;
  }
  $('#restart-btn').addEventListener('click', (e) => { e.currentTarget.blur(); askRestart(); });
  $('#pause-restart').addEventListener('click', askRestart);
  $('#restart-yes').addEventListener('click', () => closeRestart(true));
  $('#restart-no').addEventListener('click', () => closeRestart(false));
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const active = document.querySelector('.screen.active')?.id;
    if (!$('#restart-confirm').hidden) {
      e.stopPropagation(); // le jeu (qui écoute la fenêtre) ne doit pas recevoir Échap/Entrée
      if (e.key === 'Enter' || e.key.toLowerCase() === 'o') { e.preventDefault(); closeRestart(true); }
      else if (e.key === 'Escape' || e.key.toLowerCase() === 'n') { e.preventDefault(); closeRestart(false); }
      return;
    }
    if (e.key.toLowerCase() !== 'r') return;
    if (active === 'play-screen') askRestart();
    else if (active === 'end') startGame(); // partie déjà finie : rien à perdre, pas de question
  });
  document.addEventListener('visibilitychange', () => {
    const s = scene();
    if (document.hidden && s && !s.over && !s.physics.world.isPaused) s.togglePause();
  });

  async function endGame(result) {
    show('end');
    $('#end-title').textContent = result.finished ? 'Arrivé au match ! 🏁' : 'Partie terminée';
    $('#end-score').textContent = result.score.toLocaleString('fr-FR');
    const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
    $('#end-detail').textContent = [
      STAGE_LABELS[result.stage] || '',
      `${Math.round(result.distance / 10)} m`,
      plural(result.papillons, 'papillon'),
      plural(result.licornes, 'licorne'),
      result.letters ? `lettres : ${result.letters.split('').join(' ')}` : 'aucune lettre',
    ].join(' · ');
    $('#end-dav').hidden = !result.davComplete;
    $('#champion').hidden = true;
    let saved = null;
    $('#end-board').innerHTML = '';
    $('#end-rank').textContent = 'Enregistrement du score…';
    $('#end-rank').className = 'muted';
    // Easter egg « run licorne » : le score n'est pas envoyé, la partie ne compte pas
    if (result.licorneRun) {
      $('#end-title').textContent = '🦄 Run licorne ! 🦄';
      $('#end-rank').textContent = 'Tu viens de jouer une run à 1 chance sur 4 096 ! Ce score ne compte pas au classement : '
        + 'la seule récompense, c’est le bonheur d’avoir pu la jouer ✨';
      $('#end-rank').className = 'accent';
      return loadEndBoard(null);
    }
    try {
      const d = await api('POST', `/api/games/${gameId}/finish`, {
        distance: result.distance, papillons: result.papillons,
        licornes: result.licornes, letters: result.letters, duration_ms: result.durationMs,
      });
      $('#end-score').textContent = d.score.toLocaleString('fr-FR');
      const place = `${d.rank === 1 ? '1er' : d.rank + 'e'} du classement`;
      $('#end-rank').textContent = d.newBest
        ? `Nouveau record personnel ! Tu es ${place}.`
        : `Score enregistré. Ton record : ${d.best.toLocaleString('fr-FR')} pts, ${place}.`;
      $('#end-rank').className = 'accent';
      if (d.tookFirst) celebrate();
      saved = d;
      if (me) me.best = d.best; // pour surligner sa ligne dans le classement
    } catch (e) {
      $('#end-rank').textContent = e.message;
      $('#end-rank').className = 'error';
    }
    loadEndBoard(saved);
  }

  /** Classement affiché directement sur l'écran de fin : les 10 premiers, et sa propre ligne
   *  en dessous si on est plus loin. */
  async function loadEndBoard(mine) {
    const ol = $('#end-board');
    ol.innerHTML = '';
    try {
      const d = await api('GET', '/api/leaderboard?page=1');
      renderBoard(ol, d.entries.slice(0, 10));
      if (mine && me && mine.rank > 10) {
        const gap = document.createElement('li');
        gap.className = 'gap';
        gap.textContent = '…';
        const li = document.createElement('li');
        li.className = 'me';
        li.innerHTML = '<span class="rank"></span><span class="name"></span><span class="pts"></span>';
        li.querySelector('.rank').textContent = `${mine.rank}.`;
        li.querySelector('.name').append(avatarImg(me.avatar, 'avatar small'), document.createTextNode(me.name));
        li.querySelector('.pts').textContent = `${mine.best.toLocaleString('fr-FR')} pts`;
        ol.append(gap, li);
      }
    } catch { ol.innerHTML = '<li class="empty">Classement indisponible.</li>'; }
  }

  // ----- Célébration : le joueur vient de passer 1er -----
  function celebrate() {
    $('#champion-name').textContent = me?.name || '';
    $('#champion').hidden = false;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    confetti(4500);
  }

  function confetti(duration) {
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => { canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; };
    resize();
    addEventListener('resize', resize);
    const colors = ['#B62181', '#E25D9B', '#F29BC4', '#4B2A7B', '#ffffff', '#ffd166'];
    const W = () => canvas.width, H = () => canvas.height;
    const parts = [];
    const burst = (x, y, n, spread) => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * spread;
        const v = (8 + Math.random() * 12) * dpr;
        parts.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          size: (6 + Math.random() * 8) * dpr, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
          color: colors[(Math.random() * colors.length) | 0], shape: Math.random() < 0.15 ? 'butterfly' : Math.random() < 0.5 ? 'rect' : 'circle',
          wobble: Math.random() * 6,
        });
      }
    };
    // Deux canons en bas à gauche et à droite, puis une pluie depuis le haut
    burst(W() * 0.1, H(), 120, 1.0);
    burst(W() * 0.9, H(), 120, 1.0);
    setTimeout(() => burst(W() * 0.5, H() * 0.35, 140, Math.PI * 2), 350);
    const rain = setInterval(() => { for (let i = 0; i < 8; i++) parts.push({ x: Math.random() * W(), y: -20, vx: (Math.random() - 0.5) * 2 * dpr, vy: (2 + Math.random() * 3) * dpr,
      size: (6 + Math.random() * 7) * dpr, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, color: colors[(Math.random() * colors.length) | 0],
      shape: Math.random() < 0.15 ? 'butterfly' : 'rect', wobble: Math.random() * 6 }); }, 90);
    setTimeout(() => clearInterval(rain), duration - 1500);

    const drawButterfly = (s) => {
      ctx.beginPath(); ctx.arc(-s * 0.05, 0, s * 0.5, Math.PI / 2, -Math.PI / 2, true); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.05, 0, s * 0.5, -Math.PI / 2, Math.PI / 2); ctx.fill();
    };
    const start = performance.now();
    (function frame(now) {
      ctx.clearRect(0, 0, W(), H());
      for (const p of parts) {
        p.vy += 0.32 * dpr; p.vx *= 0.99; p.vy *= 0.99;
        p.x += p.vx + Math.sin((now / 300) + p.wobble) * 0.8 * dpr; p.y += p.vy; p.rot += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
        if (p.shape === 'rect') ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        else if (p.shape === 'circle') { ctx.beginPath(); ctx.arc(0, 0, p.size / 3, 0, Math.PI * 2); ctx.fill(); }
        else drawButterfly(p.size * 1.4);
        ctx.restore();
      }
      if (now - start < duration || parts.some((p) => p.y < H() + 40)) {
        if (now - start < duration + 4000) return requestAnimationFrame(frame);
      }
      removeEventListener('resize', resize);
      canvas.remove();
    })(start);
  }

  // ----- Fin du concours : décompte sur l'accueil, puis plus de nouvelle partie -----
  let contest = null; // { end : fin en ms, offset : écart entre l'horloge du serveur et celle du PC }
  const pad = (n) => String(n).padStart(2, '0');
  function tickContest() {
    if (!contest) return;
    const left = contest.end - (Date.now() + contest.offset);
    const box = $('#countdown');
    box.hidden = false;
    if (left <= 0) {
      box.classList.add('over');
      $('#countdown-label').textContent = 'Le concours est terminé';
      $('#countdown-time').textContent = 'Merci à tous ! 🎉';
      $('#play').disabled = true;
      $('#play').textContent = 'Concours terminé';
      $('#replay').disabled = true;
      return;
    }
    const s = Math.floor(left / 1000);
    const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
    // « mardi 22 décembre à 14 h » (heure de Paris)
    const fr = (o) => new Date(contest.end).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', ...o });
    const [hh, mm] = fr({ hour: '2-digit', minute: '2-digit' }).split(':');
    const when = `${fr({ weekday: 'long', day: 'numeric', month: 'long' })} à ${Number(hh)} h${mm === '00' ? '' : ' ' + mm}`;
    $('#countdown-label').textContent = `Fin du concours ${when}, plus que`;
    $('#countdown-time').textContent = `${d ? d + ' j ' : ''}${pad(h)} h ${pad(m)} min ${pad(s % 60)} s`;
    box.classList.toggle('urgent', left < 3600 * 1000); // dernière heure
  }
  api('GET', '/api/contest')
    .then((d) => { contest = { end: Date.parse(d.endsAt), offset: d.now - Date.now() }; tickContest(); setInterval(tickContest, 1000); })
    .catch(() => {});

  show('home');
})();
