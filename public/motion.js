// Motion design de l'accueil : fond animé (papillons, traînées de vitesse),
// personnage sélectionné qui court sur place, compteurs qui défilent.
// Tout est coupé si le système demande moins d'animations.
(function () {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a, b) => a + Math.random() * (b - a);

  // ----- Fond : papillons qui volent + traînées de vitesse -----
  function buildBackground() {
    const bg = document.createElement('div');
    bg.className = 'home-bg';
    bg.setAttribute('aria-hidden', 'true');
    const papillon = window.ART?.assets.papillon?.uri;
    for (let i = 0; i < 14; i++) {
      const p = document.createElement('img');
      p.className = 'bg-papillon';
      p.alt = '';
      if (papillon) p.src = papillon;
      const size = rand(18, 42);
      p.style.cssText = `--top:${rand(4, 92)}%;--size:${size}px;--dur:${rand(14, 30)}s;--delay:${-rand(0, 30)}s;--drift:${rand(-60, 60)}px;--op:${rand(0.25, 0.6)}`;
      bg.appendChild(p);
    }
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('span');
      s.className = 'bg-streak';
      s.style.cssText = `--top:${rand(0, 100)}%;--w:${rand(80, 260)}px;--dur:${rand(1.6, 4)}s;--delay:${-rand(0, 4)}s;--op:${rand(0.08, 0.25)}`;
      bg.appendChild(s);
    }
    document.body.prepend(bg);
  }

  // ----- Personnage sélectionné (ou survolé) qui court sur place -----
  let frame = 0;
  function animateRunners() {
    frame = (frame + 1) % 4; // foulée en 4 images
    document.querySelectorAll('.perso img[data-id]').forEach((img) => {
      const card = img.closest('.perso');
      const running = !reduced.matches && (card.classList.contains('selected') || card.matches(':hover'));
      const key = `${img.dataset.id}-run-${running ? frame : 0}`;
      const uri = window.ART.assets[key]?.uri;
      if (uri && img.src !== uri) img.src = uri;
    });
  }

  // ----- Compteur qui défile jusqu'à sa valeur -----
  function countUp(el, target, suffix = '') {
    if (reduced.matches) { el.textContent = target.toLocaleString('fr-FR') + suffix; return; }
    const start = performance.now(), dur = 1100;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased).toLocaleString('fr-FR') + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Rejoue les animations d'entrée d'un écran (au retour sur l'accueil)
  function replayEntrance(el) {
    el.classList.remove('enter');
    void el.offsetWidth;
    el.classList.add('enter');
  }

  buildBackground();
  setInterval(animateRunners, 100);
  window.Motion = { countUp, replayEntrance };
})();
