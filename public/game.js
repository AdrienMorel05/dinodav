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
  // Bonus licorne : triple saut pendant X secondes
  unicornBonusSeconds: 10,

  // Hauteur (px au-dessus du sol) des lettres D-A-V et amplitude de leur va-et-vient.
  // Plus c'est haut, plus il faut un double saut parfait.
  letterHeight: 285,
  letterSwing: 36,

  // Décors : distance de départ (px), obstacles au sol et volants,
  // et zone (px) où apparaît la lettre du décor.
  stages: [
    { key: 'bureau', from: 0, ground: ['chaise', 'carton', 'cafe'], flyers: ['nerf'], letter: 'D', letterZone: [2600, 6000] },
    { key: 'ville', from: 7000, ground: ['pave', 'velo', 'cone'], flyers: ['biere', 'welsh'], letter: 'A', letterZone: [9500, 16000] },
    { key: 'stade', from: 18000, ground: ['plot', 'ballon', 'haie'], flyers: ['ballon-air'], letter: 'V', letterZone: [20500, 27000] },
  ],
  images: {},
};

(function () {
  const C = window.GAME_CONFIG;
  const T = window.THEME;
  const hex = (s) => parseInt(String(s).replace('#', ''), 16);
  const FONT = 'Figtree, system-ui, -apple-system, "Segoe UI", sans-serif';
  const SKIES = {
    bureau: [0x1a1640, 0x2a2452],
    ville: [hex(T.colors.dark), 0xb0406f],
    stade: [0x05040f, hex(T.colors.dark)],
  };

  /** Charge tous les visuels (SVG de art.js ou images de remplacement) une seule fois. */
  let texturesPromise = null;
  window.loadGameArt = function () {
    if (texturesPromise) return texturesPromise;
    const entries = Object.entries(window.ART.assets);
    texturesPromise = Promise.all(entries.map(([key, a]) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve([key, img]);
      img.onerror = () => { console.warn('Visuel introuvable :', key); resolve([key, null]); };
      img.src = (C.images && C.images[key]) || a.uri;
      if (!C.images?.[key]) { img.width = a.w; img.height = a.h; }
    }))).then((list) => Object.fromEntries(list.filter(([, img]) => img)));
    return texturesPromise;
  };

  class RunnerScene extends Phaser.Scene {
    constructor() { super('run'); }

    create() {
      for (const [key, img] of Object.entries(this.game.registry.get('art'))) {
        if (!this.textures.exists(key)) this.textures.addImage(key, img);
      }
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
        const farH = this.textures.get(`far-${key}`).getSourceImage().height;
        const far = this.add.tileSprite(0, C.groundY - farH, W, farH, `far-${key}`).setOrigin(0, 0);
        const near = this.add.tileSprite(0, C.groundY - 160, W, 160, `near-${key}`).setOrigin(0, 0);
        this.layers[key] = [sky, far, near];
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
      this.movers = [this.platforms, this.obstacles, this.pickups];

      // ----- Joueur -----
      this.player = this.physics.add.sprite(C.playerX, C.groundY - 80, `${this.char}-run-0`);
      this.player.body.setSize(20, 58).setOffset(10, 8);
      this.player.body.setGravityY(C.gravity);
      this.player.setDepth(10);

      this.physics.add.collider(this.player, this.platforms);
      this.physics.add.overlap(this.player, this.obstacles, (_, o) => this.hit(o));
      this.physics.add.overlap(this.player, this.pickups, (_, p) => this.collect(p));

      // ----- État -----
      this.speed = C.speedStart;
      this.distance = 0;
      this.elapsed = 0;
      this.counts = { papillon: 0, licorne: 0 };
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
      this.startedAt = this.time.now;
      this.nextUnicornAt = Phaser.Math.Between(...C.unicornEvery) * 0.6;
      // Position (en distance) de la lettre de chaque décor pour cette partie
      this.letterAt = Object.fromEntries(C.stages.map((s) => [s.letter, Phaser.Math.Between(...s.letterZone)]));
      this.letterSpawned = new Set();

      this.edge = 0;
      this.addPlatform(0, C.groundY, W + 400, true, 'bureau');
      this.edge = W + 400;

      this.createHud();
      this.showBanner(T.stageBanners.bureau);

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
      this.add.graphics().setDepth(29).fillStyle(0x131033, 0.55)
        .fillRoundedRect(8, 8, 200, 92, 14)
        .fillRoundedRect(W - 196, 8, 188, 104, 14);
      this.scoreText = this.add.text(20, 14, '0', style).setDepth(30);
      this.add.image(34, 70, 'papillon').setDepth(30);
      this.papText = this.add.text(54, 56, '0', { ...style, fontSize: '22px' }).setDepth(30);
      this.add.image(122, 70, 'licorne').setScale(0.55).setDepth(30);
      this.uniText = this.add.text(144, 56, '0', { ...style, fontSize: '22px' }).setDepth(30);
      this.livesText = this.add.text(W - 20, 14, '', { ...style, color: '#ff4d8d' }).setOrigin(1, 0).setDepth(30);
      this.letterSlots = {};
      C.stages.forEach(({ letter }, i) => {
        this.letterSlots[letter] = this.add.image(W - 150 + i * 42, 82, `lettre-${letter}`)
          .setScale(0.62).setDepth(30).setAlpha(0.25).setTint(0x777788);
      });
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
      this.livesText.setText('♥'.repeat(Math.max(0, this.lives)));
      const left = Math.ceil(this.bonusUntil - this.elapsed);
      this.bonusText.setText(left > 0 ? `🦄 Triple saut : ${left} s` : '');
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
      const p = this.add.tileSprite(x, y, width, isGround ? C.height - y : 26, `ground-${stageKey}`).setOrigin(0, 0);
      this.platforms.add(p);
      p.body.setAllowGravity(false).setImmovable(true);
      p.body.checkCollision.down = false;
      p.body.checkCollision.left = false;
      p.body.checkCollision.right = false;
      return p;
    }

    addObject(group, key, x, y) {
      const o = group.create(x, y, key);
      o.body.setAllowGravity(false).setImmovable(true);
      return o;
    }

    addGroundObstacle(key, x) {
      const h = this.textures.get(key).getSourceImage().height;
      const o = this.addObject(this.obstacles, key, x, C.groundY - h / 2);
      o.body.setSize(o.width * 0.78, h * 0.85);
      if (key === 'ballon') o.setData('roll', 90);
      return o;
    }

    addFlyer(key, x) {
      const f = this.addObject(this.obstacles, key, x, C.groundY - 100);
      f.body.setSize(f.width * 0.75, f.height * 0.75);
      f.setData('wave', Math.random() * Math.PI * 2);
      if (key === 'ballon-air') f.setData('bounce', true);
      if (key === 'nerf') {
        // Balles de Nerf : rapides, en ligne droite, basses (à sauter) ou hautes (piège si on saute)
        f.setData('wave', undefined).setData('extra', 220);
        f.y = C.groundY - (Math.random() < 0.6 ? 26 : 96);
      }
      if (key === 'biere' || key === 'welsh') f.setData('spin', Math.random() < 0.5 ? 1 : -1);
      return f;
    }

    addPapillon(x, y) {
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
      const R = Phaser.Math.Between;
      const worldX = this.distance + (this.edge - C.playerX);
      const stage = this.stageAt(worldX);

      // Lettre du décor : un trou large, la lettre tout en haut, qui monte et descend
      const L = stage.letter;
      if (!this.letterSpawned.has(L) && worldX >= this.letterAt[L]) {
        this.letterSpawned.add(L);
        const gapStart = this.edge + 120;
        this.addPlatform(this.edge, C.groundY, 120, true, stage.key);
        const gap = 210;
        const lt = this.addObject(this.pickups, `lettre-${L}`, gapStart + gap / 2, C.groundY - C.letterHeight);
        lt.setData('kind', 'lettre').setData('letter', L).setData('phase', Math.random() * 6);
        lt.body.setSize(40, 44);
        this.addFlyer(stage.flyers[0], gapStart - 60);
        this.edge = gapStart + gap;
        const w = R(500, 700);
        this.addPlatform(this.edge, C.groundY, w, true, stage.key);
        this.papillonRow(this.edge + 120, 4);
        this.edge += w;
        return;
      }

      const gap = Math.random() < 0.25 + level * 0.35 ? R(90, 130 + level * 90) : 0;
      if (gap > 0 && Math.random() < 0.6) this.papillonArc(this.edge + gap / 2 - 63, 4, 70);
      const x = this.edge + gap;
      const width = R(500, 900);
      this.addPlatform(x, C.groundY, width, true, stage.key);
      this.edge = x + width;

      // Licorne rare
      if (this.elapsed >= this.nextUnicornAt) {
        this.nextUnicornAt = this.elapsed + R(...C.unicornEvery);
        const u = this.addObject(this.pickups, 'licorne', x + width / 2, C.groundY - 170);
        u.setData('kind', 'licorne').setData('phase', Math.random() * 6);
        u.body.setSize(44, 36);
      }

      let cursor = x + 160;
      while (cursor < x + width - 160) {
        const r = Math.random();
        if (r < 0.33 + level * 0.2) {
          this.addGroundObstacle(Phaser.Utils.Array.GetRandom(stage.ground), cursor);
          if (Math.random() < level * 0.4) this.addGroundObstacle(stage.ground[0], cursor + 48);
          this.papillonArc(cursor - 84, 5);
        } else if (r < 0.5 + level * 0.15) {
          this.addFlyer(Phaser.Utils.Array.GetRandom(stage.flyers), cursor);
          this.papillonRow(cursor - 120, 2);
        } else if (r < 0.78) {
          this.papillonRow(cursor, 4);
        } else {
          this.addPlatform(cursor, C.groundY - 140, 200, false, stage.key);
          this.papillonRow(cursor + 24, 4, C.groundY - 172);
        }
        cursor += R(260, 420) - level * 60;
      }
    }

    // ================= Commandes =================
    pressJump() {
      if (this.over || this.physics.world.isPaused) return;
      this.jumpBufferedAt = this.time.now;
      this.tryJump();
    }

    get hasBonus() { return this.elapsed < this.bonusUntil; }
    get maxJumps() { return this.hasBonus ? 3 : 2; }

    /** Petite gerbe de papillons sous le joueur (double et triple saut pendant le bonus). */
    burst() {
      for (let i = 0; i < 7; i++) {
        const b = this.add.image(this.player.x, this.player.y + 26, 'papillon').setDepth(9).setScale(0.45);
        this.tweens.add({ targets: b, x: b.x + Phaser.Math.Between(-60, 30), y: b.y + Phaser.Math.Between(10, 50),
          alpha: 0, scale: 0.15, angle: Phaser.Math.Between(-90, 90), duration: 500, onComplete: () => b.destroy() });
      }
    }

    /** Vraiment au sol : contact par le bas, pas en train de monter, et pas juste après un saut
     *  (le contact reste vrai une image après l'impulsion, ce qui offrait un 3e saut). */
    isGrounded() {
      const body = this.player.body;
      return (body.blocked.down || body.touching.down) && body.velocity.y >= 0 && this.time.now - this.jumpedAt > 120;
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
        if (this.hasBonus) this.burst();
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
      if (this.over) return;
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
        this.popText(x, y, `+${C.points.licorne}`, T.colors.pink, 32);
        const hadBonus = this.hasBonus;
        this.bonusUntil = this.elapsed + C.unicornBonusSeconds;
        if (!hadBonus) {
          this.jumpsLeft = Math.min(3, this.jumpsLeft + 1); // utilisable tout de suite, même en l'air
          this.showBanner('Triple saut !');
        }
        this.cameras.main.flash(150, 255, 180, 220);
      } else if (kind === 'lettre') {
        const L = letter;
        this.letters.add(L);
        this.popText(x, y, `${L} ! +${C.points.lettre}`, '#ffd166', 36);
        this.cameras.main.flash(200, 255, 230, 150);
        const slot = this.letterSlots[L];
        slot.clearTint().setAlpha(1);
        this.tweens.add({ targets: slot, scale: 1.1, duration: 160, yoyo: true });
        if (this.letters.size === C.stages.length) this.celebrateDav();
      }
      this.updateHud();
    }

    /** Les trois lettres se rejoignent au centre pour former « DAV ». */
    celebrateDav() {
      this.davComplete = true;
      const cx = C.width / 2, cy = 200;
      const papi = this.add.image(cx, cy - 20, 'papillon').setDepth(44).setScale(0).setAlpha(0.9);
      this.tweens.add({ targets: papi, scale: 4.5, alpha: 0.35, duration: 700, ease: 'Back.easeOut' });
      const big = C.stages.map(({ letter }, i) => {
        const slot = this.letterSlots[letter];
        const img = this.add.image(slot.x, slot.y, `lettre-${letter}`).setDepth(45).setScale(0.6);
        this.tweens.add({ targets: img, x: cx + (i - 1) * 70, y: cy, scale: 1.6, angle: 360, duration: 800, delay: i * 120, ease: 'Cubic.easeOut' });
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

    hit(obstacle) {
      if (this.time.now < this.invincibleUntil || this.over) return;
      obstacle.destroy();
      this.lives -= 1;
      this.cameras.main.shake(150, 0.01);
      this.updateHud();
      if (this.lives <= 0) return this.gameOver();
      this.invincibleUntil = this.time.now + 1500;
      this.tweens.add({ targets: this.player, alpha: 0.3, duration: 120, yoyo: true, repeat: 5, onComplete: () => this.player.setAlpha(1) });
    }

    get score() {
      const P = C.points;
      return Math.floor(this.distance * P.parPixel) + this.counts.papillon * P.papillon + this.counts.licorne * P.licorne
        + this.letters.size * P.lettre + (this.davComplete ? P.davComplet : 0);
    }

    gameOver() {
      this.over = true;
      this.physics.pause();
      this.player.setTint(0x888888);
      this.game.events.emit('gameover', {
        score: this.score,
        distance: Math.floor(this.distance),
        papillons: this.counts.papillon,
        licornes: this.counts.licorne,
        letters: [...this.letters].join(''),
        davComplete: this.davComplete,
        stage: this.stage.key,
        durationMs: Math.round(this.time.now - this.startedAt),
      });
    }

    // ================= Boucle =================
    update(time, deltaMs) {
      if (this.over || this.physics.world.isPaused) return;
      const dt = Math.min(deltaMs, 50) / 1000;
      this.elapsed += dt;

      this.speed = Math.min(C.speedMax, this.speed + C.speedGain * dt);
      this.distance += this.speed * dt;
      this.edge -= this.speed * dt;

      const next = C.stages[this.stageIndex + 1];
      if (next && this.distance >= next.from) {
        this.stageIndex += 1;
        this.showStageLayers(this.stageIndex, true);
        this.showBanner(T.stageBanners[next.key]);
      }
      while (this.edge < C.width + 300) this.spawnChunk();

      for (const { key } of C.stages) {
        const [, far, near] = this.layers[key];
        far.tilePositionX += this.speed * dt * 0.15;
        near.tilePositionX += this.speed * dt * 0.4;
      }

      for (const group of this.movers) {
        for (const o of group.getChildren().slice()) {
          const extra = (o.getData('roll') || 0) + (o.getData('extra') || 0);
          o.body.setVelocityX(-(this.speed + extra));
          if (o.getData('roll')) o.angle -= (this.speed + extra) * dt * 3.6;
          if (o.x + o.displayWidth < -200) o.destroy();
        }
      }
      for (const f of this.obstacles.getChildren()) {
        const wave = f.getData('wave');
        if (f.getData('spin')) f.angle += f.getData('spin') * 200 * dt;
        if (wave === undefined) continue;
        if (f.getData('bounce')) {
          f.y = C.groundY - 18 - Math.abs(Math.sin(time / 380 + wave)) * 130;
          f.angle -= this.speed * dt * 2;
        } else {
          f.y = C.groundY - 100 + Math.sin(time / 300 + wave) * 34;
        }
      }
      for (const p of this.pickups.getChildren()) {
        const ph = p.getData('phase');
        const kind = p.getData('kind');
        if (kind === 'papillon') p.scaleX = 0.35 + 0.65 * Math.abs(Math.cos(time / 110 + ph));
        else if (kind === 'licorne') p.y = C.groundY - 170 + Math.sin(time / 260 + ph) * 55;
        else if (kind === 'lettre') {
          p.y = C.groundY - C.letterHeight + Math.sin(time / 230 + ph) * C.letterSwing;
          p.setScale(1 + Math.sin(time / 90) * 0.06);
        }
      }

      // Bonus licorne : traînée colorée derrière le joueur
      if (this.hasBonus) {
        if (time - this.trailAt > 45) {
          this.trailAt = time;
          const colors = [0xff5c8a, 0xffd166, 0x7fd1ff, 0xb48cff, 0x8ef0a0];
          const dot = this.add.circle(this.player.x - 14, this.player.y + Phaser.Math.Between(-20, 20), 5,
            colors[Math.floor(time / 45) % colors.length], 0.9).setDepth(9);
          this.tweens.add({ targets: dot, x: dot.x - 90, alpha: 0, scale: 0.3, duration: 450, onComplete: () => dot.destroy() });
        }
        const ending = this.bonusUntil - this.elapsed < 2;
        this.player.setTint(ending && Math.floor(time / 150) % 2 ? 0xffffff : 0xffd6ec);
      } else if (this.player.tintTopLeft !== 0xffffff && !this.over) {
        this.player.clearTint();
      }

      // Joueur : position fixe, animation de course
      const body = this.player.body;
      this.player.x = C.playerX;
      body.setVelocityX(0);
      const grounded = this.isGrounded();
      if (grounded) {
        this.lastGroundedAt = time;
        this.jumpsLeft = this.maxJumps;
        this.groundReady = true;
        if (time - this.jumpBufferedAt < 120) this.tryJump();
        if (time - this.runFrameAt > 36000 / this.speed) {
          this.runFrameAt = time;
          this.player.setTexture(this.player.texture.key.endsWith('run-0') ? `${this.char}-run-1` : `${this.char}-run-0`);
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
      type: Phaser.AUTO,
      parent,
      width: C.width,
      height: C.height,
      backgroundColor: T.colors.dark,
      physics: { default: 'arcade', arcade: { debug: false } },
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.NO_CENTER }, // centrage en CSS (#game en flex)
      callbacks: { preBoot: (g) => g.registry.set('art', art) },
      scene: RunnerScene,
    });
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
