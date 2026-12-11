// Navigation entre écrans, connexion Discord et appels à l'API de classement.
(function () {
  const $ = (s) => document.querySelector(s);
  const STAGE_LABELS = { bureau: 'Resté aux bureaux de Dav', ville: 'Perdu dans les rues de Lille', stade: 'Arrivé à Pierre-Mauroy' };
  const PERSO_KEY = 'concours:perso';
  const LOGIN_ERRORS = {
    oauth: 'La connexion Discord a échoué. Réessaie.',
    guild: 'Ce compte Discord n’est pas membre du serveur de l’entreprise.',
    config: 'La connexion Discord n’est pas configurée sur ce serveur.',
  };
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
      me = null;
      $('#dev-login').hidden = !e.data?.devLogin;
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
      out.href = '/auth/logout'; out.textContent = 'Déconnexion';
      box.appendChild(out);
    }
    $('#login-box').hidden = !!me;
    $('#play').hidden = !me;
    $('#my-best').hidden = !me || !me.games;
    if (me && me.games) {
      $('#my-best').textContent = `Ton meilleur score : ${me.best.toLocaleString('fr-FR')} pts${me.rank ? ` (${me.rank === 1 ? '1er' : me.rank + 'e'})` : ''}`;
    }
  }

  $('#dev-login').addEventListener('click', () => {
    const name = prompt('Nom du joueur de test :', 'Testeur');
    if (name) location.href = `/auth/dev?name=${encodeURIComponent(name)}`;
  });

  const loginError = new URLSearchParams(location.search).get('error');
  if (loginError) {
    $('#login-error').textContent = LOGIN_ERRORS[loginError] || LOGIN_ERRORS.oauth;
    $('#login-error').hidden = false;
    history.replaceState(null, '', '/');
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
      b.innerHTML = '<img alt=""><strong></strong>';
      b.querySelector('img').src = window.ART.assets[id + '-run-0'].uri;
      b.querySelector('strong').textContent = look.name;
      b.addEventListener('click', () => { localStorage.setItem(PERSO_KEY, id); renderCharacters(); });
      box.appendChild(b);
    }
  }
  renderCharacters();

  // ----- Écrans -----
  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    if (id !== 'play-screen' && game) { game.destroy(true); game = null; }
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
    for (const e of entries) {
      const li = document.createElement('li');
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
    const btns = [$('#play'), $('#replay')];
    btns.forEach((b) => (b.disabled = true));
    $('#home-error').hidden = true;
    try {
      gameId = (await api('POST', '/api/games')).id;
    } catch (e) {
      btns.forEach((b) => (b.disabled = false));
      $('#home-error').textContent = e.data?.closed ? 'Le concours est terminé. Merci à tous !' : e.message;
      $('#home-error').hidden = false;
      if (e.status === 401) { me = null; renderAccount(); }
      return show('home');
    }
    btns.forEach((b) => (b.disabled = false));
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
  $('#pause-btn').addEventListener('click', (e) => { e.currentTarget.blur(); scene()?.togglePause(); });
  $('#resume').addEventListener('click', () => scene()?.togglePause());
  document.addEventListener('visibilitychange', () => {
    const s = scene();
    if (document.hidden && s && !s.over && !s.physics.world.isPaused) s.togglePause();
  });

  async function endGame(result) {
    show('end');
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
    $('#end-rank').textContent = 'Enregistrement du score…';
    $('#end-rank').className = 'muted';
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
    } catch (e) {
      $('#end-rank').textContent = e.message;
      $('#end-rank').className = 'error';
    }
  }

  show('home');
})();
