/* « Le Rush du Match » — Davidson SI Nord
 * Nicolas ou Aurore quitte les bureaux de Dav, traverse les rues de Lille
 * et court jusqu'au stade Pierre-Mauroy.
 *
 * Réglages de jeu : GAME_CONFIG ci-dessous. Nom, lot, couleurs : theme.js.
 * Visuels : art.js. Pour remplacer un visuel par une image, indique son
 * chemin dans GAME_CONFIG.images avec la même clé que dans art.js, ex. :
 *   images: { 'nicolas-run-0': 'assets/nicolas-1.png', papillon: 'assets/papillon.png' } */
window.GAME_CONFIG = {
  width: 960,
  height: 540,
  groundY: 450,
  playerX: 190,
  gravity: 2300,
  jumpVelocity: 820,
  doubleJumpVelocity: 700,
  speedStart: 320,
  speedMax: 760,
  speedGain: 9,
  lives: 3,
  character: 'nicolas',

  // Points (le serveur recalcule le score avec les mêmes valeurs : server.js)
  points: { papillon: 100, licorne: 500, lettre: 1000, davComplet: 3, parPixel: 0.1 },

  // Une licorne toutes les X à Y secondes de jeu
  unicornEvery: [22, 35],
  // Bonus licorne pendant X secondes, selon le personnage : triple saut ou invincibilité
  // (invincible : les obstacles ne font plus perdre de cœur ; les trous restent mortels)
  unicornBonusSeconds: 5,
  unicornBonus: { nicolas: 'triple', aurore: 'invincible' },
  // Easter egg : 1 partie sur N est une « run licorne » (licornes à la place des papillons).
  // Son score n'est jamais envoyé au serveur : la seule récompense, c'est de l'avoir jouée.
  licorneRunOdds: 4096,

  // Hauteur (px au-dessus du sol) des lettres D-A-V et amplitude de leur va-et-vient.
  // Plus c'est haut, plus il faut un double saut parfait.
  letterHeight: 285,
  letterSwing: 36,
  // Hauteur (px au-dessus du sol) des obstacles hauts : au-dessus d'un saut simple, dans un double saut
  // (bas de l'obstacle ; le haut du joueur monte à 218 px en saut simple)
  highFlyerHeight: [228, 248],
  // Pas d'obstacle en hauteur avant cette distance (px) : un début de partie tranquille
  highFlyersFrom: 2500,
  // Hauteur (px au-dessus du sol) des plateformes surélevées : on y monte en un saut simple
  // (pieds à 146 px en gardant la touche, ~90 px sur un tap rapide + coup de pouce), et on passe dessous en courant
  raisedPlatformHeight: 120,
  // Coup de pouce : un saut dont les pieds arrivent jusqu'à X px sous le bord d'une plateforme y monte quand même
  ledgeAssist: 34,
  // Taille d'affichage du personnage
  playerScale: 1.3,
  // Zone de collision du joueur (px dans le jeu) : le corps, de la tête aux pieds, sans les mains qui dépassent
  playerHitbox: [30, 72],
  // Zones de collision des obstacles, en part de leur dessin (1 = tout le dessin)
  hitbox: { ground: 0.9, flyer: 0.88, spinning: 0.82 },
  // Invincibilité après un choc (ms)
  invincibleMs: 1500,
  // Netteté : le jeu est dessiné X fois plus grand que 960 x 540 (2 = net sur grand écran et téléphone)
  hd: 2,
  // Décor de fond adouci : saturation (-1 = noir et blanc) et luminosité (1 = inchangée)
  // (le décor proche, juste derrière le joueur, un peu plus sombre encore)
  backgroundDim: { saturate: -0.5, brightness: 0.65, nearBrightness: 0.55 },
  // Flou du décor en px (0 = net) : l'œil reste sur le premier plan (joueur, papillons, obstacles).
  // Appliqué une seule fois aux images au chargement : aucun coût pendant la partie.
  backgroundBlur: { far: 1.5, near: 1.2 },
  // Muret entre le sol et le décor proche : hauteur (px) et couleur pour chaque lieu
  backWall: { height: 16, colors: { bureau: 0x3a3450, ville: 0x3d2f4a, stade: 0x1d1a33 } },
  // Vitesse de défilement du décor lointain et du décor proche (par rapport au sol)
  parallax: { far: 0.1, near: 0.28 },

  // Décors, dans l'ordre : durée (secondes de course), obstacles au sol, volants bas, volants hauts,
  // et zone où apparaît la lettre du décor (en part du décor : 0 = début, 1 = fin).
  // La course s'arrête à la ligne d'arrivée, à la fin du dernier décor (25 + 25 + 30 = 80 s).
  // Les distances (px) sont calculées à partir des durées et des vitesses (distanceAt plus bas).
  // ⚠ Durées ou vitesses changées : reporter les mêmes valeurs dans server.js (anti-triche).
  stages: [
    { key: 'bureau', seconds: 25, ground: ['chaise', 'carton', 'cafe'], flyers: ['nerf'], highFlyers: ['avion'], letter: 'D', letterZone: [0.3, 0.8] },
    { key: 'ville', seconds: 25, ground: ['pave', 'velo', 'cone'], flyers: ['biere', 'welsh'], highFlyers: ['biere', 'welsh'], letter: 'A', letterZone: [0.2, 0.8] },
    { key: 'stade', seconds: 30, ground: ['plot', 'ballon', 'haie'], flyers: ['ballon-air'], highFlyers: ['ballon-air'], letter: 'V', letterZone: [0.2, 0.75] },
  ],
  images: {},
};

(function () {
  const C = window.GAME_CONFIG;
  const T = window.THEME;

  /** Distance parcourue (px) après t secondes de course : la vitesse monte de speedGain par seconde
   *  jusqu'à speedMax. Même calcul dans server.js. */
  const distanceAt = (t) => {
    const tMax = (C.speedMax - C.speedStart) / C.speedGain;
    const a = Math.min(t, tMax);
    return C.speedStart * a + (C.speedGain * a * a) / 2 + C.speedMax * Math.max(0, t - tMax);
  };
  /** Inverse de distanceAt : temps de course (s) pour parcourir d px. */
  const timeAt = (d) => {
    let lo = 0, hi = 1000;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (distanceAt(m) < d) lo = m; else hi = m; }
    return hi;
  };
  // Début et fin de chaque décor (px), zone de sa lettre, et ligne d'arrivée
  let secs = 0;
  for (const st of C.stages) {
    st.from = Math.round(distanceAt(secs));
    secs += st.seconds;
    st.to = Math.round(distanceAt(secs));
    st.letterRange = st.letterZone.map((f) => Math.round(st.from + f * (st.to - st.from)));
  }
  C.raceSeconds = secs;
  C.raceDistance = C.stages[C.stages.length - 1].to;
  const STAGE_SHORT = { bureau: 'Bureaux', ville: 'Lille', stade: 'Stade' };
  const hex = (s) => parseInt(String(s).replace('#', ''), 16);
  const FONT = 'Figtree, system-ui, -apple-system, "Segoe UI", sans-serif';
  const SKIES = {
    bureau: [0x1a1640, 0x2a2452],
    ville: [hex(T.colors.dark), 0xb0406f],
    stade: [0x05040f, hex(T.colors.dark)],
  };

  /* Haute définition : le jeu raisonne toujours en 960 x 540 (positions, vitesses, collisions),
   * mais il est dessiné R fois plus grand, avec des visuels calculés R fois plus grands.
   * Un visuel « HD » est donc affiché à l'échelle S = 1/R pour garder sa taille dans le jeu. */
  const R = Math.max(1, C.hd || 1);
  const S = 1 / R;

  /** Charge tous les visuels (SVG de art.js ou images de remplacement) une seule fois,
   *  dessinés R fois plus grands (un SVG reste net à toutes les tailles). */
  let texturesPromise = null;
  window.loadGameArt = function () {
    if (texturesPromise) return texturesPromise;
    const entries = Object.entries(window.ART.assets);
    texturesPromise = Promise.all(entries.map(([key, a]) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(a.w * R);
        canvas.height = Math.round(a.h * R);
        const ctx = canvas.getContext('2d');
        // Décor flouté une fois pour toutes. Ces images se répètent à l'horizontale : on les dessine
        // aussi à gauche et à droite pour que le flou se raccorde sans couture.
        const blur = (C.backgroundBlur || {})[key.split('-')[0]] || 0;
        if (blur > 0 && /^(far|near)-/.test(key) && 'filter' in ctx) {
          ctx.filter = `blur(${blur * R}px)`;
          for (const dx of [-canvas.width, 0, canvas.width]) ctx.drawImage(img, dx, 0, canvas.width, canvas.height);
        } else {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }
        resolve([key, canvas]);
      };
      img.onerror = () => { console.warn('Visuel introuvable :', key); resolve([key, null]); };
      img.src = (C.images && C.images[key]) || a.uri;
    }))).then((list) => Object.fromEntries(list.filter(([, img]) => img)));
    return texturesPromise;
  };

  class RunnerScene extends Phaser.Scene {
    constructor() { super('run'); }

    /** Taille d'un visuel dans le jeu (ses pixels HD divisés par R). */
    texW(key) { return this.textures.get(key).getSourceImage().width * S; }
    texH(key) { return this.textures.get(key).getSourceImage().height * S; }

    create() {
      for (const [key, img] of Object.entries(this.game.registry.get('art'))) {
        if (!this.textures.exists(key)) this.textures.addImage(key, img);
      }
      // Haute définition : la caméra agrandit le monde 960 x 540 pour remplir le canevas R fois plus grand
      this.cameras.main.setZoom(R).centerOn(C.width / 2, C.height / 2);
      this.physics.world.setBounds(0, 0, C.width, C.height);
      // Textes calculés en haute définition eux aussi
      const addText = this.add.text.bind(this.add);
      this.add.text = (x, y, text, style = {}) => addText(x, y, text, { resolution: R, ...style });
      const { width: W, height: H } = C;
      this.char = C.character in window.ART.characters ? C.character : 'nicolas';

      // ----- Décors (fondu enchaîné entre les trois lieux) -----
      this.layers = {};
      for (const { key } of C.stages) {
        const sky = this.add.graphics();
        const [top, bottom] = SKIES[key];
        sky.fillGradientStyle(top, top, bottom, bottom, 1).fillRect(0, 0, W, H);
        if (key === 'bureau') {
          for (let x = 250; x < W - 120; x += 200) sky.fillStyle(0xfff6e0, 0.9).fillRect(x, 40, 90, 6).fillStyle(0xfff6e0, 0.05).fillTriangle(x - 40, 190, x + 45, 46, x + 130, 190);
        }
        if (key === 'stade') {
          for (const x of [330, W - 330]) {
            sky.fillStyle(0xfff6d5, 0.06).fillCircle(x, 70, 110);
            sky.fillStyle(0x2a2f45).fillRect(x - 3, 70, 6, 130);
            sky.fillStyle(0xfff6d5).fillRect(x - 26, 56, 52, 18);
          }
        }
        const farH = this.texH(`far-${key}`);
        const far = this.add.tileSprite(0, C.groundY - farH, W, farH, `far-${key}`).setOrigin(0, 0).setTileScale(S);
        // Décor proche posé sur un muret, et non sur le sol : il défile moins vite que le sol,
        // et des meubles « posés » sur un sol qui file à une autre vitesse brouillent la vue.
        const lift = C.backWall.height;
        const near = this.add.tileSprite(0, C.groundY - 160 - lift, W, 160, `near-${key}`).setOrigin(0, 0).setTileScale(S);
        const wall = this.add.graphics()
          .fillStyle(C.backWall.colors[key], 1).fillRect(0, C.groundY - lift, W, lift)
          .fillStyle(0xffffff, 0.12).fillRect(0, C.groundY - lift, W, 2); // arête claire du muret
        this.layers[key] = [sky, far, near, wall];
        // Décor adouci (moins de couleurs, plus sombre) pour que joueur, papillons et obstacles ressortent
        const { saturate, brightness, nearBrightness } = C.backgroundDim;
        for (const layer of [sky, far, near]) {
          if (!layer.postFX) continue; // rendu sans WebGL : décor laissé tel quel
          const cm = layer.postFX.addColorMatrix();
          cm.saturate(saturate);
          cm.brightness(layer === near ? nearBrightness : brightness, true);
        }
      }
      // Fond sombre visible dans les trous
      this.add.rectangle(0, C.groundY + 12, W, H, 0x0c0a24).setOrigin(0, 0);
      this.stageIndex = 0;
      this.showStageLayers(0, false);

      // ----- Groupes -----
      const opts = { allowGravity: false, immovable: true };
      this.platforms = this.physics.add.group(opts);
      this.obstacles = this.physics.add.group(opts);
      this.pickups = this.physics.add.group(opts);
      this.shadows = this.physics.add.group(opts);   // ombres au sol, sans collision
      this.movers = [this.platforms, this.shadows, this.obstacles, this.pickups];

      // ----- Joueur -----
      this.player = this.physics.add.sprite(C.playerX, C.groundY - 80, `${this.char}-run-0`);
      // Personnage agrandi (il paraissait minuscule face au décor). La zone de collision se donne
      // en pixels de l'image (40 x 70, x R en HD) : on convertit la taille voulue dans le jeu,
      // centrée sur le personnage, pieds au même endroit que le dessin (bas à 66 px de l'image).
      this.player.setScale(C.playerScale * S);
      const [hbW, hbH] = C.playerHitbox.map((v) => v / C.playerScale);
      this.player.body.setSize(hbW * R, hbH * R).setOffset((20 - hbW / 2) * R, (66 - hbH) * R);
      this.player.body.setGravityY(C.gravity);
      this.player.body.setMaxVelocityY(1300); // chute plafonnée : pas de traversée de plateforme sur une image lente
      this.player.setDepth(10);

      // Contact réel avec le sol ou une plateforme. On ne se fie pas à body.touching :
      // les « overlap » (papillons, obstacles) le mettent aussi à vrai, ce qui rechargeait
      // les sauts en plein vol.
      this.platformContactAt = -1e9;
      this.physics.add.collider(this.player, this.platforms, (pl, p) => {
        if (pl.body.bottom <= p.body.top + 2) this.platformContactAt = this.time.now;
      });
      this.physics.add.overlap(this.player, this.obstacles, (_, o) => this.hit(o));
      this.physics.add.overlap(this.player, this.pickups, (_, p) => this.collect(p));

      // ----- État -----
      this.speed = C.speedStart;
      this.distance = 0;
      this.elapsed = 0;
      this.counts = { papillon: 0, licorne: 0 };
      this.licorneRun = Math.random() < 1 / C.licorneRunOdds;
      this.letters = new Set();
      this.davComplete = false;
      this.lives = C.lives;
      this.invincibleUntil = 0;
      this.jumpsLeft = 2;
      this.groundReady = true;     // le saut depuis le sol est disponible
      this.bonusUntil = 0;         // fin du bonus triple saut (en secondes de jeu)
      this.trailAt = 0;
      this.jumpedAt = -1e9;
      this.lastGroundedAt = 0;
      this.jumpBufferedAt = -1;
      this.runFrameAt = 0;
      this.over = false;
      this.finished = false;       // ligne d'arrivée franchie
      this.finishGate = null;
      this.startedAt = this.time.now;
      this.nextUnicornAt = Phaser.Math.Between(...C.unicornEvery) * 0.6;
      // Position (en distance) de la lettre de chaque décor pour cette partie
      this.letterAt = Object.fromEntries(C.stages.map((s) => [s.letter, Phaser.Math.Between(...s.letterRange)]));
      this.letterSpawned = new Set();
      this.lastRaisedAt = -1e9;    // position (distance) de la dernière plateforme surélevée
      this.lastHighAt = -1e9;      // position (distance) du dernier obstacle haut

      this.edge = 0;
      this.addPlatform(0, C.groundY, W + 400, true, 'bureau');
      this.edge = W + 400;

      this.createHud();
      this.showBanner(this.licorneRun ? '🦄 Run licorne ! 🦄\n1 chance sur ' + C.licorneRunOdds.toLocaleString('fr-FR') : T.stageBanners.bureau);

      // ----- Commandes -----
      const kb = this.input.keyboard;
      ['SPACE', 'UP', 'W', 'Z'].forEach((k) => {
        const key = kb.addKey(k);
        key.on('down', () => this.pressJump());
        key.on('up', () => this.releaseJump());
      });
      kb.addKey('P').on('down', () => this.togglePause());
      kb.addKey('ESC').on('down', () => this.togglePause());
      this.input.on('pointerdown', () => this.pressJump());
      this.input.on('pointerup', () => this.releaseJump());
    }

    // ================= HUD =================
    createHud() {
      const W = C.width;
      const style = { fontFamily: FONT, fontSize: '28px', fontStyle: '800', color: '#ffffff', stroke: '#131033', strokeThickness: 5 };
      // Fonds semi-transparents : le HUD reste lisible sur le plafond blanc des bureaux
      this.add.graphics().setDepth(29).fillStyle(0x131033, 0.78)
        .fillRoundedRect(8, 8, 200, 92, 14)
        .fillRoundedRect(W - 196, 8, 188, 104, 14);
      this.scoreText = this.add.text(20, 14, '0', style).setDepth(30);
      this.add.image(34, 70, 'papillon').setScale(S).setDepth(30);
      this.papText = this.add.text(54, 56, '0', { ...style, fontSize: '22px' }).setDepth(30);
      this.add.image(122, 70, 'licorne').setScale(0.55 * S).setDepth(30);
      this.uniText = this.add.text(144, 56, '0', { ...style, fontSize: '22px' }).setDepth(30);
      // Vies : un cœur par vie, centrés dans la case de droite (au-dessus de D A V).
      // Cœur plein rose à contour blanc ; vie perdue : cœur sombre.
      const panelCx = W - 196 + 188 / 2;
      this.hearts = Array.from({ length: C.lives }, (_, i) => this.add.text(panelCx + (i - (C.lives - 1) / 2) * 44, 38, '♥', {
        fontFamily: FONT, fontSize: '38px', fontStyle: '800', color: '#ff4d8d', stroke: '#ffffff', strokeThickness: 4,
      }).setOrigin(0.5).setDepth(30));
      this.letterSlots = {};
      C.stages.forEach(({ letter }, i) => {
        this.letterSlots[letter] = this.add.image(panelCx + (i - 1) * 44, 82, `lettre-${letter}`)
          .setScale(0.62 * S).setDepth(30).setAlpha(0.5).setTint(0xa4a4c4); // lettre pas encore attrapée : grisée mais lisible
      });
      // Barre de progression : les trois lieux (25 s, 25 s, 30 s), le personnage avance jusqu'au drapeau
      const bx = 250, bw = 440, by = 22;
      this.progress = { x: bx, w: bw, y: by };
      const g = this.add.graphics().setDepth(29);
      g.fillStyle(0x131033, 0.78).fillRoundedRect(bx - 18, 8, bw + 52, 50, 14);
      g.fillStyle(0x2c2858, 1).fillRoundedRect(bx, by - 5, bw, 10, 5);
      this.progressFill = this.add.graphics().setDepth(30);
      let t = 0;
      C.stages.forEach(({ key, seconds }, i) => {
        const a = bx + (t / C.raceSeconds) * bw;
        t += seconds;
        const b = bx + (t / C.raceSeconds) * bw;
        if (i > 0) g.fillStyle(0xffffff, 0.7).fillRect(a - 1, by - 8, 2, 16);
        this.add.text((a + b) / 2, by + 20, STAGE_SHORT[key], {
          fontFamily: FONT, fontSize: '13px', fontStyle: '700', color: '#c9c4ea',
        }).setOrigin(0.5).setDepth(30);
      });
      this.add.text(bx + bw + 18, by, '🏁', { fontSize: '20px' }).setOrigin(0.5).setDepth(30);
      this.progressRunner = this.add.image(bx, by - 2, `${this.char}-run-0`).setScale(0.5 * S).setDepth(31);

      this.bonusText = this.add.text(W / 2, 112, '', {
        fontFamily: FONT, fontSize: '22px', fontStyle: '800', color: '#ffffff', stroke: T.colors.primary, strokeThickness: 6,
      }).setOrigin(0.5).setDepth(30);
      this.banner = this.add.text(W / 2, 160, '', {
        fontFamily: FONT, fontSize: '46px', fontStyle: '800', color: '#ffffff',
        stroke: T.colors.primary, strokeThickness: 10, align: 'center',
      }).setOrigin(0.5).setDepth(40).setAlpha(0);
      this.updateHud();
    }

    updateHud() {
      this.scoreText.setText(`${this.score.toLocaleString('fr-FR')} pts`);
      this.papText.setText(String(this.counts.papillon));
      this.uniText.setText(String(this.counts.licorne));
      this.hearts.forEach((h, i) => {
        const alive = i < this.lives;
        if (h.getData('alive') === alive) return;
        h.setData('alive', alive);
        if (alive) h.setColor('#ff4d8d').setStroke('#ffffff', 4).setAlpha(1);
        else h.setColor('#3a3560').setStroke('#5a5488', 3).setAlpha(0.9);
      });
      const left = Math.ceil(this.bonusUntil - this.elapsed);
      this.bonusText.setText(left > 0 && !this.finished ? (this.bonusKind === 'invincible' ? `🦄 Invincible : ${left} s` : `🦄 Triple saut : ${left} s`) : '');
      // Avancement : distance parcourue rapportée à la course, ramenée au temps (même échelle que les lieux)
      const { x, w, y } = this.progress;
      const frac = Math.min(1, this.finished ? 1 : this.elapsed / C.raceSeconds);
      this.progressFill.clear().fillStyle(hex(T.colors.primary), 1).fillRoundedRect(x, y - 5, Math.max(10, w * frac), 10, 5);
      this.progressRunner.x = x + w * frac;
    }

    showBanner(text) {
      if (!text) return;
      this.banner.setText(text).setAlpha(0).setScale(0.8);
      this.tweens.add({ targets: this.banner, alpha: 1, scale: 1, duration: 300, yoyo: true, hold: 1500 });
    }

    popText(x, y, text, color = '#ffffff', size = 26) {
      const t = this.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: '800', color, stroke: '#131033', strokeThickness: 5 })
        .setOrigin(0.5).setDepth(35);
      this.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 900, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
    }

    // ================= Décors =================
    showStageLayers(index, animate) {
      C.stages.forEach(({ key }, i) => {
        const alpha = i === index ? 1 : 0;
        for (const layer of this.layers[key]) {
          if (animate) this.tweens.add({ targets: layer, alpha, duration: 1500 });
          else layer.setAlpha(alpha);
        }
      });
    }

    get stage() { return C.stages[this.stageIndex]; }

    stageAt(worldX) {
      let s = C.stages[0];
      for (const st of C.stages) if (worldX >= st.from) s = st;
      return s;
    }

    // ================= Parcours =================
    addPlatform(x, y, width, isGround, stageKey) {
      const p = this.add.tileSprite(x, y, width, isGround ? C.height - y : 18, `ground-${stageKey}`).setOrigin(0, 0).setTileScale(S);
      this.platforms.add(p);
      p.body.setAllowGravity(false).setImmovable(true);
      p.body.checkCollision.down = false;
      // Plateforme surélevée : zone de contact plus épaisse que le dessin, pour qu'une chute rapide
      // sur une image lente ne la traverse pas
      // (26 px : le joueur, 72 px de haut, passe toujours dessous en courant)
      if (!isGround) p.body.setSize(width, 26, false);
      p.setData('raised', !isGround);
      p.body.checkCollision.left = false;
      p.body.checkCollision.right = false;
      return p;
    }

    addObject(group, key, x, y) {
      const o = group.create(x, y, key).setScale(S); // visuel HD affiché à sa taille de jeu
      o.body.setAllowGravity(false).setImmovable(true);
      return o;
    }

    /** Dans combien de secondes le point du sol placé à x (à l'écran) arrivera sous le joueur. */
    arrivalIn(x) { return timeAt(this.distance + x - C.playerX) - timeAt(this.distance); }

    /** Vitesse du jeu au moment où le point du sol placé à x (à l'écran) arrivera sous le joueur. */
    speedWhenArriving(x) { return Math.min(C.speedMax, C.speedStart + C.speedGain * timeAt(this.distance + x - C.playerX)); }

    /** Phase d'un mouvement (sinus de période 2π·msPerRad ms) pour qu'il soit à l'angle voulu
     *  au moment où l'objet arrive sur le joueur. */
    phaseAtArrival(angle, x, msPerRad) { return angle - ((this.elapsed + this.arrivalIn(x)) * 1000) / msPerRad; }

    addGroundObstacle(key, x) {
      const h = this.texH(key);
      // Le ballon roule plus vite que le sol : on le place plus loin pour qu'il arrive à sa place prévue
      if (key === 'ballon') x += 90 * this.arrivalIn(x);
      // Ombre portée : pose l'obstacle sur le sol et le détache du décor
      const shadow = this.add.ellipse(x, C.groundY + 1, this.texW(key) * 0.95, 9, 0x000000, 0.32);
      this.shadows.add(shadow);
      shadow.body.setAllowGravity(false).setImmovable(true);
      const o = this.addObject(this.obstacles, key, x, C.groundY - h / 2);
      // Zone de collision en pixels de l'image HD (o.width, o.height)
      o.body.setSize(o.width * C.hitbox.ground, o.height * C.hitbox.ground);
      if (key === 'ballon') { o.setData('roll', 90); shadow.setData('extra', 90); }
      return o;
    }

    addFlyer(key, x) {
      const f = this.addObject(this.obstacles, key, x, C.groundY - 100);
      f.body.setSize(f.width * C.hitbox.flyer, f.height * C.hitbox.flyer);
      // Arrive sur le joueur dans une position lisible : tout en haut (on passe dessous) ou tout en bas (on saute)
      const up = Math.random() < 0.5;
      f.setData('wave', this.phaseAtArrival(up ? -Math.PI / 2 : Math.PI / 2, x, 300));
      if (key === 'ballon-air') f.setData('bounce', true).setData('wave', this.phaseAtArrival(up ? Math.PI / 2 : 0, x, 380));
      if (key === 'nerf') {
        // Balles de Nerf : rapides, en ligne droite, basses (à sauter) ou hautes (piège si on saute).
        // Plus rapides que le sol : placées plus loin pour arriver à leur place prévue dans le parcours
        f.setData('wave', undefined).setData('extra', 220);
        f.x = x + 220 * this.arrivalIn(x);
        f.y = C.groundY - (Math.random() < 0.6 ? 26 : 96);
      }
      if (key === 'biere' || key === 'welsh') {
        f.setData('spin', Math.random() < 0.5 ? 1 : -1);
        // Il tourne, mais sa zone de collision ne tourne pas : un carré un peu plus petit que le dessin
        const side = ((f.width + f.height) / 2) * C.hitbox.spinning;
        f.body.setSize(side, side);
      }
      return f;
    }

    /** Obstacle en hauteur : passe au-dessus d'un saut simple, mais touche
     *  celui qui enchaîne les doubles sauts pour survoler le parcours. */
    addHighFlyer(key, x) {
      const f = this.addFlyer(key, x);
      const amp = 10;
      // Le bas de l'obstacle (balancement compris) reste au-dessus de la hauteur choisie
      const y = C.groundY - Phaser.Math.Between(...C.highFlyerHeight) - f.body.height / 2 - amp; // demi-hauteur de la zone de collision (déjà en px du jeu)
      f.y = y;
      f.setData('bounce', false).setData('baseY', y).setData('amp', amp).setData('wave', Math.random() * Math.PI * 2);
      if (key === 'avion') { f.setData('extra', 120); f.x = x + 120 * this.arrivalIn(x); } // plane plus vite que le décor : placé plus loin
      return f;
    }

    addPapillon(x, y) {
      if (this.licorneRun) {
        // Run licorne : une licorne immobile, à la taille d'un papillon, à sa place
        const u = this.addObject(this.pickups, 'licorne', x, y).setScale(S * 0.62);
        u.setData('kind', 'licorne').setData('still', true);
        return u;
      }
      const p = this.addObject(this.pickups, 'papillon', x, y);
      p.setData('kind', 'papillon').setData('phase', Math.random() * 6);
      return p;
    }

    papillonRow(x, n, y = C.groundY - 32) {
      for (let i = 0; i < n; i++) this.addPapillon(x + i * 44, y);
    }

    papillonArc(x, n, height = 95) {
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        this.addPapillon(x + i * 42, C.groundY - 55 - Math.sin(t * Math.PI) * height);
      }
    }

    spawnChunk() {
      const level = Math.min(1, (this.speed - C.speedStart) / (C.speedMax - C.speedStart));
      const between = Phaser.Math.Between; // (pas « R » : R est le facteur de netteté HD)
      const worldX = this.distance + (this.edge - C.playerX);
      const stage = this.stageAt(worldX);

      // Dernière ligne droite : sol plat, sans trou ni obstacle, jusqu'après l'arrivée
      if (C.raceDistance - worldX < 900) {
        this.addPlatform(this.edge, C.groundY, 1600, true, stage.key);
        this.edge += 1600;
        return;
      }

      // Lettre du décor : un trou large, la lettre tout en haut, qui monte et descend
      const L = stage.letter;
      if (!this.letterSpawned.has(L) && worldX >= this.letterAt[L]) {
        this.letterSpawned.add(L);
        const gapStart = this.edge + 120;
        this.addPlatform(this.edge, C.groundY, 120, true, stage.key);
        const gap = 210;
        const lt = this.addObject(this.pickups, `lettre-${L}`, gapStart + gap / 2, C.groundY - C.letterHeight);
        lt.setData('kind', 'lettre').setData('letter', L).setData('phase', Math.random() * 6);
        lt.body.setSize(40 * R, 44 * R);
        this.addFlyer(stage.flyers[0], gapStart - 60);
        this.edge = gapStart + gap;
        const w = between(500, 700);
        this.addPlatform(this.edge, C.groundY, w, true, stage.key);
        this.papillonRow(this.edge + 120, 4);
        this.edge += w;
        return;
      }

      const nearFinish = C.raceDistance - worldX < 2000;
      const gap = !nearFinish && Math.random() < 0.25 + level * 0.35 ? between(90, 130 + level * 90) : 0;
      if (gap > 0 && Math.random() < 0.6) this.papillonArc(this.edge + gap / 2 - 63, 4, 70);
      const x = this.edge + gap;
      const width = between(500, 900);
      this.addPlatform(x, C.groundY, width, true, stage.key);
      this.edge = x + width;

      // Licorne rare
      if (this.elapsed >= this.nextUnicornAt) {
        this.nextUnicornAt = this.elapsed + between(...C.unicornEvery);
        const u = this.addObject(this.pickups, 'licorne', x + width / 2, C.groundY - 170);
        u.setData('kind', 'licorne').setData('phase', Math.random() * 6);
        u.body.setSize(44 * R, 36 * R);
      }

      let cursor = x + 160;
      while (cursor < x + width - 160) {
        const r = Math.random();
        // Seuils cumulés : obstacle au sol, volant bas, volant haut, papillons au sol, sinon plateforme
        const tObstacle = 0.3 + level * 0.2;
        const tFlyer = tObstacle + 0.14 + level * 0.01;
        const tHigh = tFlyer + 0.12 + level * 0.05;
        const tRow = Math.max(tHigh + 0.1, 0.84);
        // Obstacles hauts et plateformes surélevées ne se croisent pas : depuis une plateforme,
        // un saut simple monterait jusqu'aux obstacles hauts.
        const at = this.distance + cursor;
        if (at - C.playerX > C.raceDistance - 700) break; // rien juste avant l'arrivée
        const nearRaised = at - this.lastRaisedAt < 800;
        const nearHigh = at - this.lastHighAt < 800;
        const highAllowed = !nearRaised && at >= C.highFlyersFrom;
        if (r < tObstacle) {
          this.addGroundObstacle(Phaser.Utils.Array.GetRandom(stage.ground), cursor);
          if (Math.random() < level * 0.4) this.addGroundObstacle(stage.ground[0], cursor + 48);
          this.papillonArc(cursor - 84, 5);
        } else if (r < tFlyer) {
          this.addFlyer(Phaser.Utils.Array.GetRandom(stage.flyers), cursor);
          this.papillonRow(cursor - 120, 2);
        } else if (r < tHigh && highAllowed) {
          // En hauteur : rester au sol est récompensé par une rangée de papillons
          this.addHighFlyer(Phaser.Utils.Array.GetRandom(stage.highFlyers), cursor);
          this.papillonRow(cursor - 80, 4);
          this.lastHighAt = at;
        } else if (r < tRow || nearHigh) {
          this.papillonRow(cursor, 4);
        } else {
          this.lastRaisedAt = at;
          this.addPlatform(cursor, C.groundY - C.raisedPlatformHeight, 200, false, stage.key);
          this.papillonRow(cursor + 24, 4, C.groundY - C.raisedPlatformHeight - 32);
        }
        // Écart entre deux emplacements (px), un peu plus serré à mesure que la vitesse monte
        const step = between(260, 420) - level * 60;
        // Papillons dans l'espace libre entre deux obstacles : une rangée au sol ou un petit arc
        if (step >= 400 && Math.random() < 0.75) {
          const mid = cursor + step / 2;
          if (Math.random() < 0.5) this.papillonRow(mid - 66, 3);
          else this.papillonArc(mid - 84, 5, 60);
        }
        cursor += step;
      }
    }

    // ================= Commandes =================
    pressJump() {
      if (this.over || this.physics.world.isPaused) return;
      this.jumpBufferedAt = this.time.now;
      this.tryJump();
    }

    get hasBonus() { return this.elapsed < this.bonusUntil; }
    /** Bonus licorne du personnage : 'triple' (triple saut) ou 'invincible'. */
    get bonusKind() { return (C.unicornBonus && C.unicornBonus[this.char]) || 'triple'; }
    get hasTriple() { return this.hasBonus && this.bonusKind === 'triple'; }
    get hasShield() { return this.hasBonus && this.bonusKind === 'invincible'; }
    get maxJumps() { return this.hasTriple ? 3 : 2; }

    /** Petite gerbe de papillons sous le joueur (double et triple saut pendant le bonus). */
    burst() {
      for (let i = 0; i < 7; i++) {
        const b = this.add.image(this.player.x, this.player.y + 26, 'papillon').setDepth(9).setScale(0.45 * S);
        this.tweens.add({ targets: b, x: b.x + Phaser.Math.Between(-60, 30), y: b.y + Phaser.Math.Between(10, 50),
          alpha: 0, scale: 0.15 * S, angle: Phaser.Math.Between(-90, 90), duration: 500, onComplete: () => b.destroy() });
      }
    }

    /** Vraiment au sol : contact par le bas, pas en train de monter, et pas juste après un saut
     *  (le contact reste vrai une image après l'impulsion, ce qui offrait un 3e saut). */
    isGrounded() {
      const body = this.player.body;
      return this.time.now - this.platformContactAt < 90 && body.velocity.y >= 0 && this.time.now - this.jumpedAt > 120;
    }

    tryJump() {
      const body = this.player.body;
      const now = this.time.now;
      // Saut depuis le sol : seulement si on n'a pas encore sauté depuis le dernier contact
      // (« coyote time » de 100 ms pour pouvoir sauter juste après le bord).
      const onGround = this.groundReady && (this.isGrounded() || now - this.lastGroundedAt < 100);
      if (onGround) {
        body.setVelocityY(-C.jumpVelocity);
        this.jumpsLeft -= 1;
      } else if (this.jumpsLeft > 0 && now - this.jumpedAt > 80) {
        body.setVelocityY(-C.doubleJumpVelocity);
        // Tombé d'un bord sans sauter : le saut « depuis le sol » est perdu
        this.jumpsLeft -= this.groundReady ? 2 : 1;
        this.jumpsLeft = Math.max(0, this.jumpsLeft);
        if (this.hasTriple) this.burst();
      } else {
        return;
      }
      this.groundReady = false;
      this.jumpedAt = now;
      this.jumpBufferedAt = -1;
      this.lastGroundedAt = 0;
    }

    releaseJump() {
      const body = this.player.body;
      if (body.velocity.y < -250) body.setVelocityY(body.velocity.y * 0.5);
    }

    togglePause() {
      if (this.over || this.finished) return;
      const paused = !this.physics.world.isPaused;
      if (paused) { this.physics.pause(); this.tweens.pauseAll(); } else { this.physics.resume(); this.tweens.resumeAll(); }
      this.game.events.emit('pause', paused);
    }

    // ================= Ramassage =================
    collect(p) {
      const kind = p.getData('kind');
      const letter = p.getData('letter');
      const { x, y } = p;
      p.destroy();
      if (kind === 'papillon') {
        this.counts.papillon += 1;
        this.tweens.add({ targets: this.papText, scale: 1.3, duration: 70, yoyo: true });
      } else if (kind === 'licorne') {
        this.counts.licorne += 1;
        // Run licorne : ni texte ni lueur à chaque licorne (des centaines en 80 s, effet stroboscope)
        if (this.licorneRun) this.tweens.add({ targets: this.uniText, scale: 1.3, duration: 70, yoyo: true });
        else this.popText(x, y, `+${C.points.licorne}`, T.colors.pink, 32);
        const hadBonus = this.hasBonus;
        this.bonusUntil = this.elapsed + C.unicornBonusSeconds;
        if (this.bonusKind === 'invincible') {
          if (!hadBonus) this.showBanner('Invincible !');
          if (!this.licorneRun) this.softFlash(0xffe696);
          return this.updateHud();
        }
        if (!hadBonus) {
          this.jumpsLeft = Math.min(3, this.jumpsLeft + 1); // utilisable tout de suite, même en l'air
          this.showBanner('Triple saut !');
        }
        if (!this.licorneRun) this.softFlash(0xffb4dc);
      } else if (kind === 'lettre') {
        const L = letter;
        this.letters.add(L);
        this.popText(x, y, `${L} ! +${C.points.lettre}`, '#ffd166', 36);
        this.softFlash(0xffe696);
        const slot = this.letterSlots[L];
        slot.clearTint().setAlpha(1);
        this.tweens.add({ targets: slot, scale: 1.1 * S, duration: 160, yoyo: true });
        if (this.letters.size === C.stages.length) this.celebrateDav();
      }
      this.updateHud();
    }

    /** Les trois lettres se rejoignent au centre pour former « DAV ». */
    celebrateDav() {
      this.davComplete = true;
      const cx = C.width / 2, cy = 200;
      const papi = this.add.image(cx, cy - 20, 'papillon').setDepth(44).setScale(0).setAlpha(0.9);
      this.tweens.add({ targets: papi, scale: 4.5 * S, alpha: 0.35, duration: 700, ease: 'Back.easeOut' });
      const big = C.stages.map(({ letter }, i) => {
        const slot = this.letterSlots[letter];
        const img = this.add.image(slot.x, slot.y, `lettre-${letter}`).setDepth(45).setScale(0.6 * S);
        this.tweens.add({ targets: img, x: cx + (i - 1) * 70, y: cy, scale: 1.6 * S, angle: 360, duration: 800, delay: i * 120, ease: 'Cubic.easeOut' });
        return img;
      });
      const label = this.add.text(cx, cy + 70, `DAV COMPLET !  +${C.points.davComplet}`, {
        fontFamily: FONT, fontSize: '34px', fontStyle: '800', color: '#ffffff', stroke: T.colors.primary, strokeThickness: 8,
      }).setOrigin(0.5).setDepth(45).setAlpha(0);
      this.tweens.add({ targets: label, alpha: 1, duration: 300, delay: 900 });
      this.time.delayedCall(2600, () => {
        this.tweens.add({ targets: [...big, label, papi], alpha: 0, duration: 400, onComplete: () => [...big, label, papi].forEach((o) => o.destroy()) });
      });
    }

    /** Lueur douce plein écran (remplace les flashs blancs, trop agressifs pour les yeux). */
    softFlash(color) {
      const glow = this.add.rectangle(0, 0, C.width, C.height, color, 1).setOrigin(0, 0).setDepth(28).setAlpha(0);
      this.tweens.add({ targets: glow, alpha: 0.18, duration: 120, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => glow.destroy() });
    }

    // ================= Arrivée =================
    /** Arche d'arrivée au damier, posée à x (px à l'écran). */
    addFinishGate(x) {
      const gate = this.add.container(x, C.groundY).setDepth(8);
      const g = this.add.graphics();
      const top = -250, w = 150, sq = 12;
      g.setX(-w / 2); // arche centrée sur la ligne : le joueur est dessous au moment de l'arrivée
      // Ligne au sol (damier) et poteaux
      for (let cx = 0; cx < w; cx += 8) {
        for (let cy = 0; cy < 2; cy++) g.fillStyle((cx / 8 + cy) % 2 ? 0x131033 : 0xffffff).fillRect(cx, cy * 4, 8, 4);
      }
      for (const px of [0, w]) g.fillStyle(0xe8e6f5).fillRect(px - 4, top, 8, -top).fillStyle(0x131033, 0.35).fillRect(px + 2, top, 2, -top);
      // Banderole au damier
      for (let cx = 0; cx < w; cx += sq) {
        for (let cy = 0; cy < 3; cy++) g.fillStyle((cx / sq + cy) % 2 ? 0x131033 : 0xffffff).fillRect(cx, top + cy * sq, sq, sq);
      }
      const label = this.add.text(0, top + 54, 'ARRIVÉE', {
        fontFamily: FONT, fontSize: '26px', fontStyle: '800', color: '#ffffff', stroke: T.colors.primary, strokeThickness: 7,
      }).setOrigin(0.5);
      gate.add([g, label]);
      return gate;
    }

    /** Ligne franchie : on fête l'arrivée, le joueur ralentit puis la partie se termine. */
    finish() {
      this.finished = true;
      this.finishRun = 380;        // le joueur continue de trottiner sous l'arche, le décor s'arrête
      this.invincibleUntil = Infinity;
      this.bonusUntil = 0;
      this.showBanner('Arrivé au match !');
      this.softFlash(0xffe696);
      for (let i = 0; i < 24; i++) {
        const b = this.add.image(this.player.x + Phaser.Math.Between(-40, 40), this.player.y, 'papillon').setDepth(36).setScale(0.6 * S);
        this.tweens.add({
          targets: b, x: b.x + Phaser.Math.Between(-260, 260), y: b.y - Phaser.Math.Between(120, 320),
          angle: Phaser.Math.Between(-180, 180), alpha: 0, duration: Phaser.Math.Between(900, 1500), ease: 'Cubic.easeOut', onComplete: () => b.destroy(),
        });
      }
      this.confettiRain(110);
      // Mini feu d'artifice au-dessus du stade
      [[220, 200, 0xff5c8a, 150], [760, 190, 0xffd166, 450], [480, 250, 0x7fd1ff, 800], [840, 260, 0xb48cff, 1100], [330, 270, 0x8ef0a0, 1400]]
        .forEach(([x, y, color, delay]) => this.firework(x, y, color, delay));
      this.updateHud();
      this.time.delayedCall(2600, () => this.gameOver());
    }

    /** Pluie de confettis aux couleurs Davidson, sur toute la largeur de l'écran. */
    confettiRain(count) {
      const colors = [0xb62181, 0xe25d9b, 0xf29bc4, 0x4b2a7b, 0xffffff, 0xffd166];
      for (let i = 0; i < count; i++) {
        const x = Phaser.Math.Between(0, C.width);
        const c = this.add.rectangle(x, Phaser.Math.Between(-60, -10), Phaser.Math.Between(5, 9), Phaser.Math.Between(9, 14),
          colors[i % colors.length]).setDepth(38).setAngle(Phaser.Math.Between(0, 180));
        this.tweens.add({
          targets: c, y: C.groundY + Phaser.Math.Between(-10, 40), x: x + Phaser.Math.Between(-80, 80),
          angle: c.angle + Phaser.Math.Between(-540, 540), scaleX: { from: 1, to: 0.3, yoyo: true, repeat: -1, duration: 180 },
          duration: Phaser.Math.Between(1500, 2500), delay: Phaser.Math.Between(0, 600), ease: 'Sine.easeIn',
          onComplete: () => c.destroy(),
        });
      }
    }

    /** Une fusée monte depuis la pelouse et éclate en étoile à (x, y). */
    firework(x, y, color, delay) {
      this.time.delayedCall(delay, () => {
        const rocket = this.add.circle(x, C.groundY - 10, 4, 0xfff6d5).setDepth(37);
        this.tweens.add({
          targets: rocket, y, duration: 420, ease: 'Cubic.easeOut',
          onUpdate: () => {
            const spark = this.add.circle(rocket.x, rocket.y, 2, 0xffd166, 0.8).setDepth(36);
            this.tweens.add({ targets: spark, alpha: 0, scale: 0.2, duration: 260, onComplete: () => spark.destroy() });
          },
          onComplete: () => {
            rocket.destroy();
            const flash = this.add.circle(x, y, 10, 0xffffff, 0.85).setDepth(37);
            this.tweens.add({ targets: flash, scale: 2, alpha: 0, duration: 180, onComplete: () => flash.destroy() });
            const n = 36;
            for (let i = 0; i < n; i++) {
              const a = (i / n) * Math.PI * 2, r = i % 2 ? Phaser.Math.Between(95, 130) : Phaser.Math.Between(50, 75); // deux couronnes
              const p = this.add.circle(x, y, 4.5, i % 3 ? color : 0xffffff).setDepth(37);
              // L'étoile s'ouvre en restant vive, puis s'éteint en retombant
              const d = Phaser.Math.Between(900, 1200);
              this.tweens.add({ targets: p, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r + 35, duration: d, ease: 'Cubic.easeOut' });
              this.tweens.add({ targets: p, alpha: 0, scale: 0.4, delay: d * 0.45, duration: d * 0.55, onComplete: () => p.destroy() });
            }
          },
        });
      });
    }

    hit(obstacle) {
      if (this.time.now < this.invincibleUntil || this.over) return;
      // Bonus licorne d'Aurore : invincible, l'obstacle est renversé sans perdre de cœur
      if (this.hasShield) {
        if (obstacle.getData('knocked')) return;
        obstacle.setData('knocked', true).body.enable = false;
        this.tweens.add({ targets: obstacle, y: obstacle.y - 120, angle: 540, alpha: 0, duration: 600, ease: 'Cubic.easeOut', onComplete: () => obstacle.destroy() });
        return;
      }
      obstacle.destroy();
      this.lives -= 1;
      this.cameras.main.shake(140, 0.004); // secousse légère
      this.updateHud();
      if (this.lives <= 0) return this.gameOver();
      this.invincibleUntil = this.time.now + C.invincibleMs;
      this.popText(this.player.x, this.player.y - 50, '-1 ♥', '#ff4d8d', 28);
      // Clignotement lent mais bien marqué pendant toute l'invincibilité (3 battements)
      const beat = C.invincibleMs / 6;
      this.tweens.add({ targets: this.player, alpha: 0.25, duration: beat, yoyo: true, repeat: 2, onComplete: () => this.player.setAlpha(1) });
    }

    get score() {
      const P = C.points;
      return Math.floor(this.raceDone * P.parPixel) + this.counts.papillon * P.papillon + this.counts.licorne * P.licorne
        + this.letters.size * P.lettre + (this.davComplete ? P.davComplet : 0);
    }

    /** Distance comptée pour le score : s'arrête à la ligne d'arrivée. */
    get raceDone() { return Math.min(this.distance, C.raceDistance); }

    gameOver() {
      if (this.over) return;
      this.over = true;
      this.physics.pause();
      if (!this.finished) this.player.setTint(0x888888);
      this.game.events.emit('gameover', {
        finished: this.finished,
        score: this.score,
        distance: Math.floor(this.raceDone),
        papillons: this.counts.papillon,
        licornes: this.counts.licorne,
        letters: [...this.letters].join(''),
        davComplete: this.davComplete,
        licorneRun: this.licorneRun,
        stage: this.finished ? 'arrivee' : this.stage.key,
        durationMs: Math.round(this.time.now - this.startedAt),
      });
    }

    // ================= Boucle =================
    update(time, deltaMs) {
      if (this.over || this.physics.world.isPaused) return;
      // Même durée que la physique : le décor et le sol avancent ensemble
      const dt = deltaMs / 1000;
      this.elapsed += dt;

      // Après l'arrivée, le décor s'arrête juste après la ligne (l'arche reste à l'écran)
      this.speed = this.finished ? Math.max(0, this.speed - 4000 * dt) : Math.min(C.speedMax, this.speed + C.speedGain * dt);
      this.distance += this.speed * dt;
      this.edge -= this.speed * dt;

      // Arche d'arrivée : apparaît au bord droit, puis défile avec le sol
      const toFinish = C.raceDistance - this.distance;
      if (!this.finishGate && toFinish < C.width) this.finishGate = this.addFinishGate(C.playerX + toFinish);
      if (this.finishGate) this.finishGate.x = C.playerX + toFinish;
      if (!this.finished && toFinish <= 0) this.finish();

      const next = C.stages[this.stageIndex + 1];
      if (next && this.distance >= next.from) {
        this.stageIndex += 1;
        this.showStageLayers(this.stageIndex, true);
        this.showBanner(T.stageBanners[next.key]);
      }
      while (this.edge < C.width + 300) this.spawnChunk();

      for (const { key } of C.stages) {
        const [, far, near] = this.layers[key];
        // tilePositionX se compte en pixels de l'image HD : x R pour garder la vitesse dans le jeu
        far.tilePositionX += this.speed * dt * C.parallax.far * R;
        near.tilePositionX += this.speed * dt * C.parallax.near * R;
      }

      for (const group of this.movers) {
        for (const o of group.getChildren().slice()) {
          const extra = (o.getData('roll') || 0) + (o.getData('extra') || 0);
          o.body.setVelocityX(-(this.speed + extra));
          if (o.getData('roll')) o.angle -= (this.speed + extra) * dt * 3.6;
          if (o.x + o.displayWidth < -200) o.destroy();
        }
      }
      const gt = this.elapsed * 1000; // horloge de la partie (s'arrête en pause) : phases calculées à la création
      for (const f of this.obstacles.getChildren()) {
        const wave = f.getData('wave');
        if (f.getData('spin')) f.angle += f.getData('spin') * 200 * dt;
        if (wave === undefined) continue;
        if (f.getData('bounce')) {
          f.y = C.groundY - 18 - Math.abs(Math.sin(gt / 380 + wave)) * 130;
          f.angle -= this.speed * dt * 2;
        } else {
          f.y = (f.getData('baseY') ?? C.groundY - 100) + Math.sin(gt / 300 + wave) * (f.getData('amp') ?? 34);
        }
      }
      for (const p of this.pickups.getChildren()) {
        const ph = p.getData('phase');
        const kind = p.getData('kind');
        // Papillons immobiles (le battement d'ailes compliquait la lecture du parcours)
        if (kind === 'papillon') continue;
        else if (kind === 'licorne' && !p.getData('still')) p.y = C.groundY - 170 + Math.sin(time / 260 + ph) * 55;
        else if (kind === 'lettre') {
          p.y = C.groundY - C.letterHeight + Math.sin(time / 230 + ph) * C.letterSwing;
          p.setScale((1 + Math.sin(time / 90) * 0.06) * S);
        }
      }

      // Bonus licorne : traînée colorée derrière le joueur
      if (this.hasBonus) {
        if (time - this.trailAt > 45) {
          this.trailAt = time;
          const colors = this.hasShield ? [0xffd166, 0xfff1b8, 0xffb800] : [0xff5c8a, 0xffd166, 0x7fd1ff, 0xb48cff, 0x8ef0a0];
          const dot = this.add.circle(this.player.x - 14, this.player.y + Phaser.Math.Between(-20, 20), 5,
            colors[Math.floor(time / 45) % colors.length], 0.9).setDepth(9);
          this.tweens.add({ targets: dot, x: dot.x - 90, alpha: 0, scale: 0.3, duration: 450, onComplete: () => dot.destroy() });
        }
        const ending = this.bonusUntil - this.elapsed < 2;
        const tint = this.hasShield ? 0xffeeb0 : 0xffd6ec; // doré : invincible ; rose : triple saut
        this.player.setTint(ending && Math.floor(time / 320) % 2 ? 0xffffff : tint); // fin du bonus : clignotement lent
        // Invincible : halo doré qui pulse autour du personnage
        if (this.hasShield) {
          if (!this.halo) this.halo = this.add.ellipse(0, 0, 70, 100, 0xffd166, 0.3).setDepth(9);
          this.halo.setPosition(this.player.x, this.player.y + 2).setAlpha((ending && Math.floor(time / 320) % 2 ? 0.1 : 0.3) + 0.1 * Math.sin(time / 90));
        }
      } else if (this.player.tintTopLeft !== 0xffffff && !this.over) {
        this.player.clearTint();
      }
      if (!this.hasShield && this.halo) { this.halo.destroy(); this.halo = null; }

      // Joueur : position fixe, animation de course
      const body = this.player.body;
      if (this.finished) {
        this.player.x += this.finishRun * dt;
        this.finishRun = Math.max(0, this.finishRun - 190 * dt);
      } else {
        this.player.x = C.playerX;
      }
      body.setVelocityX(0);
      // Saut identique sur tous les écrans : la physique avance par images (v += g·dt puis y += v·dt),
      // ce qui fait descendre le joueur de g·dt²/2 de trop à chaque image, d'autant plus que l'écran est lent
      // (saut simple : 139 px à 60 Hz, 143 px à 144 Hz). On corrige pour suivre la vraie trajectoire (146 px).
      if (this.platformContactAt !== this.time.now && body.velocity.y < 1300) this.player.y -= 0.5 * C.gravity * dt * dt;
      // Coup de pouce : un saut qui plafonne juste sous le bord d'une plateforme surélevée reçoit une petite
      // impulsion pour passer le bord, puis s'y pose normalement (une fois par saut)
      if (!this.ledgeBoosted && !this.isGrounded() && Math.abs(body.velocity.y) < 220) {
        for (const p of this.platforms.getChildren()) {
          if (!p.getData('raised') || body.right <= p.x || body.left >= p.x + p.width) continue;
          const below = body.bottom - p.y;
          if (below > 0 && below <= C.ledgeAssist) {
            body.setVelocityY(-Math.sqrt(2 * C.gravity * (below + 6)));
            this.ledgeBoosted = true;
            break;
          }
        }
      }
      const grounded = this.isGrounded();
      if (grounded) {
        this.ledgeBoosted = false;
        this.lastGroundedAt = time;
        this.jumpsLeft = this.maxJumps;
        this.groundReady = true;
        if (time - this.jumpBufferedAt < 120) this.tryJump();
        if (time - this.runFrameAt > 24000 / Math.max(this.speed, this.finishRun * 2 || 0)) {
          this.runFrameAt = time;
          // Au stade, ça va vite : course de sprint, buste penché et bras en arrière (après l'arrivée : course normale)
          const gait = this.stage.key === 'stade' && !this.finished ? 'dash' : 'run';
          // Foulée en 4 images (profil.js) : avant, appui, arrière, jambe qui revient
          this.runFrame = ((this.runFrame ?? -1) + 1) % 4;
          this.player.setTexture(`${this.char}-${gait}-${this.runFrame}`);
        }
      } else {
        this.player.setTexture(`${this.char}-jump`);
      }

      if (this.player.y > C.groundY + 70) {
        this.lives = 0;
        this.updateHud();
        return this.gameOver();
      }
      this.updateHud();
    }
  }

  window.createGame = async function (parent) {
    const art = await window.loadGameArt();
    if (document.fonts) await Promise.race([document.fonts.load(`800 20px Figtree`), new Promise((r) => setTimeout(r, 1500))]);
    const game = new Phaser.Game({
      // Défilement régulier : chaque image avance du temps réellement écoulé (pas d'une moyenne qui masque
      // les images sautées), et la physique avance d'autant à chaque image, quelle que soit la fréquence
      // de l'écran (60, 120, 144 Hz…). Un pas fixe faisait avancer le décor de 0 ou 2 pas selon l'image.
      fps: { smoothStep: false },
      type: Phaser.AUTO,
      parent,
      // Canevas R fois plus grand (netteté) ; la caméra garde le monde en 960 x 540
      width: C.width * R,
      height: C.height * R,
      backgroundColor: T.colors.dark,
      physics: { default: 'arcade', arcade: { debug: false, fixedStep: false } },
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.NO_CENTER }, // centrage en CSS (#game en flex)
      callbacks: { preBoot: (g) => g.registry.set('art', art) },
      scene: RunnerScene,
    });
    // Image trop longue (navigateur figé un instant) : le jeu ralentit au lieu de faire un pas géant
    // qui ferait traverser le sol au joueur
    const step = game.step;
    game.step = (time, delta) => step.call(game, time, Math.min(delta, 50));
    // Sur mobile en portrait, la page du jeu est pivotée de 90° en CSS : getBoundingClientRect
    // renverrait la taille pivotée. On mesure donc la taille « à plat » du conteneur.
    const scale = game.scale;
    scale.getParentBounds = function () {
      if (!this.parent) return false;
      const w = this.parent.clientWidth, h = this.parent.clientHeight;
      if (this.parentSize.width !== w || this.parentSize.height !== h) { this.parentSize.setSize(w, h); return true; }
      return false;
    };
    // Recalcule la taille maintenant, puis à chaque rotation de l'appareil
    const refit = () => { if (scale.parent) { scale.getParentBounds(); scale.refresh(); } };
    if (game.isBooted) refit(); else game.events.once('ready', refit);
    requestAnimationFrame(refit);
    const onRotate = () => setTimeout(refit, 150);
    addEventListener('orientationchange', onRotate);
    addEventListener('resize', onRotate);
    game.events.once('destroy', () => { removeEventListener('orientationchange', onRotate); removeEventListener('resize', onRotate); });
    return game;
  };
})();
