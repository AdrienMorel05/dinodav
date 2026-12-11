// Navigation entre écrans + appels à l'API de classement.
(function () {
  const $ = (s) => document.querySelector(s);
  const ME_KEY = 'concours:me';
  const STAGE_LABELS = { bureau: 'Resté aux bureaux de Dav', ville: 'Perdu dans les rues de Lille', stade: 'Arrivé à Pierre-Mauroy' };
  const PERSO_KEY = 'concours:perso';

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
      b.innerHTML = '<img alt=""><strong></strong><span></span>';
      b.querySelector('img').src = window.ART.assets[id + '-run-0'].uri;
      b.querySelector('strong').textContent = look.name;
      b.querySelector('span').textContent = look.role;
      b.addEventListener('click', () => { localStorage.setItem(PERSO_KEY, id); renderCharacters(); });
      box.appendChild(b);
    }
  }
  renderCharacters();
  let game = null;
  let gameId = null;
  let boardPage = 1;

  // ----- API -----
  async function api(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.message || `Erreur ${res.status}`), { status: res.status, data });
    return data;
  }

  // ----- Écrans -----
  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    if (id !== 'play-screen' && game) { game.destroy(true); game = null; }
    if (id === 'home') loadTop5();
    if (id === 'board') loadBoard(boardPage);
  }
  document.querySelectorAll('[data-go]').forEach((el) =>
    el.addEventListener('click', (e) => { e.preventDefault(); show(el.dataset.go); }));

  // ----- Classement -----
  const me = () => { try { return JSON.parse(localStorage.getItem(ME_KEY)) || {}; } catch { return {}; } };
  function renderBoard(ol, entries) {
    ol.innerHTML = '';
    if (!entries.length) {
      ol.innerHTML = '<li class="empty">Personne pour l’instant. À toi de jouer&nbsp;!</li>';
      return;
    }
    for (const e of entries) {
      const li = document.createElement('li');
      if (e.pseudo === me().pseudo) li.className = 'me';
      li.innerHTML = '<span class="rank"></span><span class="name"></span><span class="pts"></span>';
      li.querySelector('.rank').textContent = `${e.rank}.`;
      li.querySelector('.name').textContent = e.pseudo;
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
      if (e.data?.closed) {
        $('#home-error').textContent = 'Le concours est terminé. Merci à tous !';
        $('#home-error').hidden = false;
        return show('home');
      }
      gameId = null; // hors ligne : on joue quand même, sans enregistrement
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
    $('#end-rank').textContent = '';
    $('#registered').hidden = true;
    $('#register-error').hidden = true;
    const form = $('#register');
    form.hidden = !gameId;
    const saved = me();
    form.pseudo.value = saved.pseudo || '';
    form.email.value = saved.email || '';

    if (!gameId) {
      $('#end-rank').textContent = 'Hors ligne : score non enregistré.';
      return;
    }
    try {
      const d = await api('POST', `/api/games/${gameId}/finish`, {
        score: result.score, distance: result.distance, papillons: result.papillons,
        licornes: result.licornes, letters: result.letters, duration_ms: result.durationMs,
      });
      $('#end-score').textContent = d.score.toLocaleString('fr-FR');
      $('#end-rank').textContent = `Ce score te placerait ${d.rank === 1 ? '1er' : d.rank + 'e'} du classement.`;
    } catch (e) {
      form.hidden = true;
      $('#end-rank').textContent = e.message;
    }
  }

  $('#register').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const btn = form.querySelector('button');
    const body = { pseudo: form.pseudo.value.trim(), email: form.email.value.trim() };
    btn.disabled = true;
    $('#register-error').hidden = true;
    try {
      const d = await api('POST', `/api/games/${gameId}/register`, body);
      localStorage.setItem(ME_KEY, JSON.stringify(body));
      form.hidden = true;
      $('#registered').textContent = `Score enregistré ! Ton meilleur score : ${d.best.toLocaleString('fr-FR')} pts (${d.rank}${d.rank === 1 ? 'er' : 'e'}).`;
      $('#registered').hidden = false;
    } catch (err) {
      $('#register-error').textContent = err.message;
      $('#register-error').hidden = false;
    } finally {
      btn.disabled = false;
    }
  });

  show('home');
})();
