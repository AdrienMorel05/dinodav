/* « Le Rush du Match » : un salarié quitte le bureau, traverse la ville
 * et court jusqu'au stade en ramassant des billets.
 *
 * Réglages de jeu : GAME_CONFIG ci-dessous.
 * Nom, lot, couleurs : theme.js.
 * Visuels : tout est dessiné par le code. Pour utiliser une image à la place,
 * indique son chemin dans GAME_CONFIG.images avec la même clé, par ex.
 *   images: { 'p-run-0': 'assets/joueur-1.png', 'billet': 'assets/billet.png' }
 * Clés disponibles : p-run-0, p-run-1, p-jump, billet,
 *   chaise, carton, imprimante, avion, cone, poubelle, pigeon,
 *   plot, ballon, haie, ballon-air, ground-<décor>, far-<décor>, near-<décor>
 *   (décor = bureau, ville ou stade). */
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
  ticketPoints: 10,
  pointsPerPixel: 0.1,
  // Distance (en pixels) à laquelle commence chaque décor
  stages: [
    { key: 'bureau', from: 0, ground: ['chaise', 'carton', 'imprimante'], flyer: 'avion' },
    { key: 'ville', from: 7000, ground: ['cone', 'poubelle'], flyer: 'pigeon' },
    { key: 'stade', from: 18000, ground: ['plot', 'ballon', 'haie'], flyer: 'ballon-air' },
  ],
  images: {},
};

(function () {
  const C = window.GAME_CONFIG;
  const T = window.THEME;
  const hex = (s) => parseInt(String(s).replace('#', ''), 16);
  const PRIMARY = hex(T.colors.primary);
  const SECONDARY = hex(T.colors.secondary);

  const SKIES = {
    bureau: [0x2a3350, 0x1c2238],
    ville: [0x2d3a7a, 0xe9765b],
    stade: [0x050817, 0x16213e],
  };

  // ---------- Dessins (formes simples, remplaçables par des images) ----------
  const DRAW = {
    // Joueur : 3 poses (course A, course B, saut)
    player(g, pose) {
      const skin = 0xf1c27d, hair = 0x3b2a1a, pants = 0x2b2b3a, shoe = 0x111111;
      const limbs = {
        a: { arms: [[15, 21, 8, 31], [25, 21, 32, 28]], legs: [[16, 36, 9, 48], [23, 36, 29, 48]] },
        b: { arms: [[15, 21, 10, 28], [25, 21, 30, 31]], legs: [[16, 36, 19, 49], [23, 36, 18, 49]] },
        jump: { arms: [[15, 21, 7, 14], [25, 21, 33, 14]], legs: [[16, 36, 11, 43], [23, 36, 31, 41]] },
      }[pose];
      g.lineStyle(6, pants);
      for (const [x1, y1, x2, y2] of limbs.legs) {
        g.lineBetween(x1, y1, x2, y2);
        g.fillStyle(shoe).fillRoundedRect(x2 - 3, y2 - 2, 9, 4, 2);
      }
      g.fillStyle(PRIMARY).fillRoundedRect(11, 17, 18, 21, 4);
      g.fillStyle(0xffffff).fillTriangle(15, 17, 20, 22, 25, 17);
      g.fillStyle(SECONDARY).fillRect(19, 21, 3, 11);
      g.lineStyle(5, PRIMARY);
      for (const [x1, y1, x2, y2] of limbs.arms) g.lineBetween(x1, y1, x2, y2);
      g.fillStyle(skin);
      for (const [, , x2, y2] of limbs.arms) g.fillCircle(x2, y2, 3);
      g.fillCircle(20, 9, 8);
      g.fillStyle(hair).fillRect(12, 1, 16, 5).fillRect(12, 1, 4, 9);
      g.fillStyle(0x222222).fillCircle(24, 9, 1.5);
    },
    billet(g) {
      g.fillStyle(SECONDARY).fillRoundedRect(0, 0, 30, 18, 3);
      g.fillStyle(0x000000, 0.25).fillCircle(0, 9, 4).fillCircle(30, 9, 4);
      g.fillStyle(0x000000, 0.35);
      for (let y = 2; y < 17; y += 4) g.fillRect(21, y, 2, 2);
      g.fillRect(5, 5, 12, 2).fillRect(5, 10, 9, 2);
    },

    // ----- Bureau -----
    chaise(g) {
      g.fillStyle(0x222630).fillRoundedRect(8, 0, 26, 24, 5);
      g.fillStyle(0x30343f).fillRect(4, 24, 34, 7);
      g.fillStyle(0x777b86).fillRect(19, 31, 4, 9);
      g.lineStyle(3, 0x777b86).lineBetween(7, 44, 35, 44);
      g.fillStyle(0x111111).fillCircle(7, 45, 3).fillCircle(21, 45, 3).fillCircle(35, 45, 3);
    },
    carton(g) {
      g.fillStyle(0xb98552).fillRect(0, 0, 44, 38);
      g.fillStyle(0x9a6b3d).fillRect(0, 0, 44, 6);
      g.fillStyle(0xd9c7a0).fillRect(19, 0, 6, 38);
      g.lineStyle(2, 0x7a5430).strokeRect(1, 1, 42, 36);
    },
    imprimante(g) {
      g.fillStyle(0xdcdde2).fillRoundedRect(0, 8, 48, 28, 4);
      g.fillStyle(0xffffff).fillRect(10, 0, 28, 10);
      g.fillStyle(0x3a3d46).fillRect(8, 20, 32, 4);
      g.fillStyle(0x4cd964).fillCircle(41, 14, 2);
    },
    avion(g) {
      g.fillStyle(0xffffff).fillTriangle(0, 11, 44, 0, 44, 22);
      g.fillStyle(0xcfd6e4).fillTriangle(0, 11, 44, 11, 30, 22);
    },
    'far-bureau'(g) {
      for (const x of [40, 280]) {
        g.fillStyle(0x3a4466).fillRect(x, 40, 170, 150);
        g.fillStyle(0x23345a).fillRect(x + 8, 48, 154, 134);
        g.fillStyle(0x4b6a9a);
        for (let i = 0; i < 6; i++) {
          const h = 30 + ((i * 37) % 70);
          g.fillRect(x + 10 + i * 25, 182 - h, 20, h);
        }
        g.fillStyle(0x3a4466).fillRect(x + 82, 48, 6, 134).fillRect(x + 8, 110, 154, 5);
      }
    },
    'near-bureau'(g) {
      for (const x of [30, 270]) {
        g.fillStyle(0x6b4f3a).fillRect(x, 100, 150, 10).fillRect(x + 8, 110, 8, 50).fillRect(x + 134, 110, 8, 50);
        g.fillStyle(0x15171f).fillRect(x + 40, 62, 56, 36);
        g.fillStyle(0x6fa8ff, 0.6).fillRect(x + 44, 66, 48, 28);
        g.fillStyle(0x15171f).fillRect(x + 64, 98, 8, 4);
        g.fillStyle(0x8a5a3c).fillRect(x + 112, 82, 18, 18);
        g.fillStyle(0x3f9b4f).fillCircle(x + 121, 72, 13);
      }
    },
    'ground-bureau'(g) {
      g.fillStyle(0x4a4f5e).fillRect(0, 0, 64, 120);
      g.fillStyle(0x80869a).fillRect(0, 0, 64, 12);
      g.fillStyle(0x000000, 0.12).fillRect(8, 30, 6, 6).fillRect(40, 60, 6, 6).fillRect(20, 90, 6, 6);
    },

    // ----- Ville -----
    cone(g) {
      g.fillStyle(0xff7a1a).fillTriangle(17, 0, 2, 36, 32, 36);
      g.fillStyle(0xffffff).fillRect(11, 12, 12, 5).fillRect(7, 24, 20, 5);
      g.fillStyle(0xd85f0a).fillRect(0, 35, 34, 5);
    },
    poubelle(g) {
      g.fillStyle(0x2e7d4f).fillRoundedRect(2, 6, 32, 40, 3);
      g.fillStyle(0x225f3b).fillRect(0, 2, 36, 7);
      g.fillStyle(0x000000, 0.2).fillRect(9, 14, 3, 26).fillRect(17, 14, 3, 26).fillRect(25, 14, 3, 26);
    },
    pigeon(g) {
      g.fillStyle(0x8a8f9c).fillEllipse(22, 15, 32, 18);
      g.fillStyle(0x6b707c).fillTriangle(14, 10, 28, 0, 32, 12);
      g.fillStyle(0x8a8f9c).fillCircle(6, 10, 6);
      g.fillStyle(0xffb347).fillTriangle(0, 10, 3, 8, 3, 12);
      g.fillStyle(0x111111).fillCircle(5, 9, 1.5);
    },
    'far-ville'(g) {
      const hs = [150, 210, 120, 180, 240, 140, 190, 160];
      hs.forEach((h, i) => {
        const x = i * 60, w = 54;
        g.fillStyle(0x2a2f55).fillRect(x, 260 - h, w, h);
        g.fillStyle(0xffd27a, 0.8);
        for (let y = 270 - h; y < 250; y += 18) {
          for (let wx = x + 7; wx < x + w - 8; wx += 14) if ((wx + y + i) % 3) g.fillRect(wx, y, 7, 9);
        }
      });
    },
    'near-ville'(g) {
      for (const x of [60, 300]) {
        g.fillStyle(0x1d2140).fillRect(x, 30, 5, 130).fillRect(x, 30, 26, 5);
        g.fillStyle(0xffe9a8).fillCircle(x + 26, 38, 5);
      }
      for (const x of [170, 420]) {
        g.fillStyle(0x3b2a20).fillRect(x - 4, 100, 8, 60);
        g.fillStyle(0x23482f).fillCircle(x, 85, 28).fillCircle(x - 18, 100, 18).fillCircle(x + 18, 100, 18);
      }
    },
    'ground-ville'(g) {
      g.fillStyle(0x34343b).fillRect(0, 0, 64, 120);
      g.fillStyle(0xa3a3ab).fillRect(0, 0, 64, 14);
      g.fillStyle(0x7d7d85).fillRect(31, 0, 2, 14);
      g.fillStyle(0xffffff, 0.7).fillRect(8, 56, 30, 5);
    },

    // ----- Stade -----
    plot(g) {
      g.fillStyle(SECONDARY).fillEllipse(15, 26, 30, 8);
      g.fillStyle(SECONDARY).fillTriangle(15, 4, 6, 26, 24, 26);
      g.fillStyle(0x000000, 0.2).fillTriangle(15, 4, 15, 26, 24, 26);
    },
    ballon(g) {
      g.fillStyle(0xffffff).fillCircle(16, 16, 16);
      g.fillStyle(0x111111).fillCircle(16, 16, 5);
      for (let a = 0; a < 5; a++) {
        const r = (a / 5) * Math.PI * 2;
        g.fillCircle(16 + Math.cos(r) * 12, 16 + Math.sin(r) * 12, 3.5);
      }
    },
    'ballon-air'(g) { DRAW.ballon(g); },
    haie(g) {
      g.fillStyle(0xffffff).fillRect(2, 4, 4, 30).fillRect(40, 4, 4, 30);
      g.fillStyle(PRIMARY).fillRect(0, 2, 46, 8);
      g.fillStyle(SECONDARY).fillRect(10, 2, 8, 8).fillRect(28, 2, 8, 8);
    },
    'far-stade'(g) {
      g.fillStyle(0x262b40).fillRect(0, 60, 480, 200);
      g.fillStyle(0x1b1f30).fillRect(0, 50, 480, 14);
      const crowd = [PRIMARY, SECONDARY, 0xffffff, 0x8890a8];
      for (let y = 75; y < 250; y += 12) {
        for (let x = 4 + (y % 24 ? 6 : 0); x < 480; x += 12) {
          g.fillStyle(crowd[(x * 7 + y * 3) % 4], 0.85).fillCircle(x, y, 3.5);
        }
      }
    },
    'near-stade'(g) {
      g.fillStyle(0x000000).fillRect(0, 115, 480, 45);
      g.fillStyle(PRIMARY, 0.45).fillRect(0, 115, 480, 45);
      g.fillStyle(SECONDARY);
      for (let x = 10; x < 480; x += 120) g.fillRect(x, 128, 80, 8).fillRect(x, 142, 50, 6);
      g.fillStyle(0x000000, 0.3);
      for (let x = 0; x < 480; x += 120) g.fillRect(x, 115, 3, 45);
    },
    'ground-stade'(g) {
      g.fillStyle(0x2f8f3a).fillRect(0, 0, 32, 120);
      g.fillStyle(0x287d33).fillRect(32, 0, 32, 120);
      g.fillStyle(0x47b052).fillRect(0, 0, 64, 10);
      g.fillStyle(0xffffff, 0.85).fillRect(0, 10, 64, 3);
    },
  };

  const SIZES = {
    'p-run-0': [40, 52], 'p-run-1': [40, 52], 'p-jump': [40, 52], billet: [30, 18],
    chaise: [42, 48], carton: [44, 38], imprimante: [48, 36], avion: [44, 22],
    cone: [34, 40], poubelle: [36, 46], pigeon: [38, 26],
    plot: [30, 30], ballon: [32, 32], 'ballon-air': [32, 32], haie: [46, 34],
    'far-bureau': [480, 260], 'near-bureau': [480, 160], 'ground-bureau': [64, 120],
    'far-ville': [480, 260], 'near-ville': [480, 160], 'ground-ville': [64, 120],
    'far-stade': [480, 260], 'near-stade': [480, 160], 'ground-stade': [64, 120],
  };

  class RunnerScene extends Phaser.Scene {
    constructor() { super('run'); }

    preload() {
      for (const [key, file] of Object.entries(C.images || {})) if (file) this.load.image(key, file);
    }

    create() {
      this.makeTextures();
      const { width: W, height: H } = C;

      // Décors : un calque par décor, fondu enchaîné au changement
      this.layers = {};
      for (const { key } of C.stages) {
        const sky = this.add.graphics();
        const [top, bottom] = SKIES[key];
        sky.fillGradientStyle(top, top, bottom, bottom, 1).fillRect(0, 0, W, H);
        if (key === 'stade') {
          for (const x of [120, W - 120]) {
            sky.fillStyle(0xfff6d5, 0.08).fillCircle(x, 70, 90);
            sky.fillStyle(0x2a2f45).fillRect(x - 3, 70, 6, 170);
            sky.fillStyle(0xfff6d5).fillRect(x - 22, 58, 44, 16);
          }
        }
        const far = this.add.tileSprite(0, C.groundY - 260, W, 260, `far-${key}`).setOrigin(0, 0);
        const near = this.add.tileSprite(0, C.groundY - 160, W, 160, `near-${key}`).setOrigin(0, 0);
        this.layers[key] = [sky, far, near];
      }
      this.stageIndex = 0;
      this.showStageLayers(0, false);

      const opts = { allowGravity: false, immovable: true };
      this.platforms = this.physics.add.group(opts);
      this.obstacles = this.physics.add.group(opts);
      this.tickets = this.physics.add.group(opts);
      this.movers = [this.platforms, this.obstacles, this.tickets];

      this.player = this.physics.add.sprite(C.playerX, C.groundY - 60, 'p-run-0');
      this.player.body.setSize(22, 48).setOffset(9, 4);
      this.player.body.setGravityY(C.gravity);
      this.player.setDepth(10);

      this.physics.add.collider(this.player, this.platforms);
      this.physics.add.overlap(this.player, this.obstacles, (_, o) => this.hit(o));
      this.physics.add.overlap(this.player, this.tickets, (_, t) => this.collect(t));

      this.speed = C.speedStart;
      this.distance = 0;
      this.ticketCount = 0;
      this.lives = C.lives;
      this.invincibleUntil = 0;
      this.jumpsLeft = 2;
      this.lastGroundedAt = 0;
      this.jumpBufferedAt = -1;
      this.runFrameAt = 0;
      this.over = false;
      this.startedAt = this.time.now;

      this.edge = 0;
      this.addPlatform(0, C.groundY, W + 400, true);
      this.edge = W + 400;

      // HUD
      const font = 'system-ui, -apple-system, "Segoe UI", sans-serif';
      const style = { fontFamily: font, fontSize: '28px', fontStyle: 'bold', color: '#ffffff', stroke: '#000000', strokeThickness: 4 };
      this.scoreText = this.add.text(20, 16, '0', style).setDepth(20);
      this.add.image(32, 70, 'billet').setDepth(20);
      this.ticketText = this.add.text(54, 56, '0', { ...style, fontSize: '22px' }).setDepth(20);
      this.livesText = this.add.text(W - 20, 16, '', { ...style, color: '#ff4d6d' }).setOrigin(1, 0).setDepth(20);
      this.banner = this.add.text(W / 2, 150, '', {
        fontFamily: font, fontSize: '44px', fontStyle: 'bold', color: T.colors.secondary,
        stroke: '#000000', strokeThickness: 8, align: 'center',
      }).setOrigin(0.5).setDepth(20).setAlpha(0);
      this.updateHud();
      this.showBanner(T.stageBanners.bureau);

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

    makeTextures() {
      const g = this.make.graphics({ add: false });
      const make = (key, draw) => {
        if (this.textures.exists(key)) return; // une image fournie a priorité
        const [w, h] = SIZES[key];
        g.clear(); draw(g); g.generateTexture(key, w, h);
      };
      make('p-run-0', (g) => DRAW.player(g, 'a'));
      make('p-run-1', (g) => DRAW.player(g, 'b'));
      make('p-jump', (g) => DRAW.player(g, 'jump'));
      for (const key of Object.keys(SIZES)) if (DRAW[key]) make(key, DRAW[key]);
      g.destroy();
    }

    // ----- Décors -----
    showStageLayers(index, animate) {
      C.stages.forEach(({ key }, i) => {
        const alpha = i === index ? 1 : 0;
        for (const layer of this.layers[key]) {
          if (animate) this.tweens.add({ targets: layer, alpha, duration: 1500 });
          else layer.setAlpha(alpha);
        }
      });
    }

    showBanner(text) {
      if (!text) return;
      this.banner.setText(text).setAlpha(0).setScale(0.8);
      this.tweens.add({ targets: this.banner, alpha: 1, scale: 1, duration: 300, yoyo: true, hold: 1600 });
    }

    get stage() { return C.stages[this.stageIndex]; }

    // ----- Parcours -----
    addPlatform(x, y, width, isGround) {
      const p = this.add.tileSprite(x, y, width, isGround ? C.height - y : 26, `ground-${this.stage.key}`).setOrigin(0, 0);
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
      const h = SIZES[key][1];
      const o = this.addObject(this.obstacles, key, x, C.groundY - h / 2);
      o.body.setSize(o.width * 0.8, h * 0.85);
      if (key === 'ballon') o.setData('roll', 90);
      return o;
    }

    spawnChunk() {
      const level = Math.min(1, (this.speed - C.speedStart) / (C.speedMax - C.speedStart));
      const R = Phaser.Math.Between;
      const { ground, flyer } = this.stage;
      const gap = Math.random() < 0.25 + level * 0.35 ? R(90, 130 + level * 90) : 0;
      const x = this.edge + gap;
      const width = R(500, 900);
      this.addPlatform(x, C.groundY, width, true);
      this.edge = x + width;

      let cursor = x + 160;
      while (cursor < x + width - 160) {
        const r = Math.random();
        if (r < 0.35 + level * 0.2) {
          this.addGroundObstacle(Phaser.Utils.Array.GetRandom(ground), cursor);
          if (Math.random() < level * 0.5) this.addGroundObstacle(ground[0], cursor + 46);
          this.ticketArc(cursor - 40, 5);
        } else if (r < 0.5 + level * 0.15) {
          const f = this.addObject(this.obstacles, flyer, cursor, C.groundY - 75);
          f.body.setSize(f.width * 0.8, f.height * 0.8);
          f.setData('wave', Math.random() * Math.PI * 2);
          f.setData('bounce', flyer === 'ballon-air');
        } else if (r < 0.7) {
          for (let i = 0; i < 4; i++) this.addObject(this.tickets, 'billet', cursor + i * 40, C.groundY - 30);
        } else if (r < 0.8) {
          this.addPlatform(cursor, C.groundY - 140, 200, false);
          for (let i = 0; i < 4; i++) this.addObject(this.tickets, 'billet', cursor + 30 + i * 45, C.groundY - 172);
        }
        cursor += R(260, 420) - level * 60;
      }
    }

    ticketArc(x, n) {
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        this.addObject(this.tickets, 'billet', x + i * 30, C.groundY - 60 - Math.sin(t * Math.PI) * 90);
      }
    }

    // ----- Commandes -----
    pressJump() {
      if (this.over || this.physics.world.isPaused) return;
      this.jumpBufferedAt = this.time.now;
      this.tryJump();
    }

    tryJump() {
      const body = this.player.body;
      const grounded = body.blocked.down || body.touching.down;
      if (grounded || this.time.now - this.lastGroundedAt < 100) {
        body.setVelocityY(-C.jumpVelocity);
        this.jumpsLeft = 1;
      } else if (this.jumpsLeft > 0) {
        body.setVelocityY(-C.doubleJumpVelocity);
        this.jumpsLeft = 0;
      } else {
        return;
      }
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

    // ----- Événements -----
    collect(ticket) {
      ticket.destroy();
      this.ticketCount += 1;
      this.tweens.add({ targets: this.ticketText, scale: 1.3, duration: 80, yoyo: true });
    }

    hit(obstacle) {
      if (this.time.now < this.invincibleUntil || this.over) return;
      obstacle.destroy();
      this.lives -= 1;
      this.cameras.main.shake(150, 0.01);
      this.updateHud();
      if (this.lives <= 0) return this.gameOver();
      this.invincibleUntil = this.time.now + 1500;
      this.tweens.add({ targets: this.player, alpha: 0.3, duration: 120, yoyo: true, repeat: 5,
        onComplete: () => this.player.setAlpha(1) });
    }

    get score() {
      return Math.floor(this.distance * C.pointsPerPixel) + this.ticketCount * C.ticketPoints;
    }

    updateHud() {
      this.scoreText.setText(`${this.score.toLocaleString('fr-FR')} pts`);
      this.ticketText.setText(String(this.ticketCount));
      this.livesText.setText('♥'.repeat(Math.max(0, this.lives)));
    }

    gameOver() {
      this.over = true;
      this.physics.pause();
      this.player.setTint(0x888888);
      this.game.events.emit('gameover', {
        score: this.score,
        distance: Math.floor(this.distance),
        tickets: this.ticketCount,
        stage: this.stage.key,
        durationMs: Math.round(this.time.now - this.startedAt),
      });
    }

    update(time, deltaMs) {
      if (this.over || this.physics.world.isPaused) return;
      const dt = Math.min(deltaMs, 50) / 1000;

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
          o.body.setVelocityX(-(this.speed + (o.getData('roll') || 0)));
          if (o.getData('roll')) o.angle -= (this.speed + o.getData('roll')) * dt * 3.6;
          if (o.x + o.displayWidth < -200) o.destroy();
        }
      }
      for (const f of this.obstacles.getChildren()) {
        const wave = f.getData('wave');
        if (wave === undefined) continue;
        if (f.getData('bounce')) {
          f.y = C.groundY - 18 - Math.abs(Math.sin(time / 380 + wave)) * 120;
          f.angle -= this.speed * dt * 2;
        } else {
          f.body.setVelocityY(Math.cos(time / 250 + wave) * 90);
        }
      }

      // Joueur : position fixe, animation de course
      const body = this.player.body;
      this.player.x = C.playerX;
      body.setVelocityX(0);
      const grounded = body.blocked.down || body.touching.down;
      if (grounded) {
        this.lastGroundedAt = time;
        this.jumpsLeft = 2;
        if (time - this.jumpBufferedAt < 120) this.tryJump();
        // Cadence de course liée à la vitesse (≈110 ms au départ, ≈50 ms à fond)
        if (time - this.runFrameAt > 36000 / this.speed) {
          this.runFrameAt = time;
          this.player.setTexture(this.player.texture.key === 'p-run-0' ? 'p-run-1' : 'p-run-0');
        }
      } else {
        this.player.setTexture('p-jump');
      }

      if (this.player.y > C.groundY + 60) {
        this.lives = 0;
        this.updateHud();
        return this.gameOver();
      }
      this.updateHud();
    }
  }

  window.createGame = function (parent) {
    return new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      width: C.width,
      height: C.height,
      backgroundColor: T.colors.dark,
      physics: { default: 'arcade', arcade: { debug: false } },
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: RunnerScene,
    });
  };
})();
