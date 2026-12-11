/* Tous les visuels du jeu, en SVG (style DrawVidson).
 * Chaque entrée : clé de texture -> { w, h, svg }.
 * Pour remplacer un visuel par une image : GAME_CONFIG.images dans game.js. */
(function () {
  const T = window.THEME;
  const P = T.colors.primary, PINK = T.colors.pink, VIOLET = T.colors.violet, ROSE = T.colors.secondary, NIGHT = T.colors.dark;

  const svg = (w, h, viewBox, body, defs = '') =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${viewBox}">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;
  const logoGradient = (id) =>
    `<linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${VIOLET}"/><stop offset=".5" stop-color="${P}"/><stop offset="1" stop-color="${PINK}"/></linearGradient>`;

  // Papillon Davidson (deux ailes en demi-disque, échancrées en bas)
  const butterflyShape = (gid, mid) =>
    `<g mask="url(#${mid})" fill="url(#${gid})"><path d="M0,0 A50,50 0 0 1 0,100 Z"/><path d="M105,0 A50,50 0 0 0 105,100 Z"/></g>`;
  const butterflyDefs = (gid, mid) => logoGradient(gid) +
    `<mask id="${mid}"><rect x="-5" y="-5" width="115" height="110" fill="#fff"/><circle cx="5" cy="72" r="19" fill="#000"/><circle cx="100" cy="72" r="19" fill="#000"/></mask>`;

  /* ================= Personnages ================= */
  // Apparences PROVISOIRES : à affiner avec les photos de Nicolas et Aurore.
  const LOOKS = {
    nicolas: {
      name: 'Nicolas', role: 'Le directeur',
      skin: '#f1c7a8', hair: '#6b5a4c', hairStyle: 'court', beard: null,
      outfit: 'blazer', jacket: NIGHT, pants: '#232238', shoes: '#0d0d10', accent: P,
    },
    aurore: {
      name: 'Aurore', role: 'La RH',
      skin: '#f3cfb3', hair: '#5a3420', hairStyle: 'long',
      outfit: 'blouse', top: P, pants: '#2c3e66', shoes: '#1b1b21', accent: '#ffffff',
    },
  };

  const POSES = {
    'run-0': { legL: -30, legR: 26, armL: 32, armR: -34 },
    'run-1': { legL: 26, legR: -30, armL: -34, armR: 32 },
    jump: { legL: -42, legR: 18, armL: -150, armR: -120 },
  };

  function hair(l) {
    if (l.hairStyle === 'long') {
      return {
        back: `<path d="M-14,-84 a14,14 0 0 1 28,0 v22 q-3,3 -7,1 v-18 h-14 v18 q-4,2 -7,-1z" fill="${l.hair}"/>`,
        front: `<path d="M-12.8,-81 C-14,-92 -7,-97 0,-97 C8,-97 14,-91 12.8,-81 C9,-88 3,-89 -2,-87 C-6,-86 -10,-84 -12.8,-81Z" fill="${l.hair}"/>`,
      };
    }
    return {
      back: '',
      front: `<path d="M-12.6,-79.5 C-13.8,-90 -8,-96 0,-96 C8,-96 13.8,-90 12.6,-79.5 L11.2,-79.5 C11.2,-85 9.6,-88.6 6.6,-89.6 Q3.2,-88.4 0,-88.8 Q-3.2,-88.4 -6.6,-89.6 C-9.6,-88.6 -11.2,-85 -11.2,-79.5 Z" fill="${l.hair}"/>`,
    };
  }

  function character(l, pose) {
    const p = POSES[pose];
    const leg = (x, a) => `<g transform="rotate(${a} ${x} -40)"><rect x="${x - 3.8}" y="-42" width="7.6" height="40" rx="2.5" fill="${l.pants}"/><ellipse cx="${x + 1.5}" cy="-1.8" rx="5.6" ry="2.5" fill="${l.shoes}"/></g>`;
    const sleeve = l.outfit === 'blazer' ? l.jacket : l.top;
    const arm = (x, a) => `<g transform="rotate(${a} ${x} -63)"><line x1="${x}" y1="-63" x2="${x}" y2="-42" stroke="${sleeve}" stroke-width="6.5" stroke-linecap="round"/><circle cx="${x}" cy="-38.5" r="3" fill="${l.skin}"/></g>`;
    const torso = l.outfit === 'blazer'
      ? `<rect x="-12.5" y="-70" width="25" height="30" rx="7" fill="#f7f8fa"/>
         <path d="M-12.5,-63 q0,-7 7,-7 h1.5 l5,14 v16 h-13.5z" fill="${l.jacket}"/>
         <path d="M12.5,-63 q0,-7 -7,-7 h-1.5 l-5,14 v16 h13.5z" fill="${l.jacket}"/>
         <path d="M-4,-70 l4,5 l4,-5 l-1.5,-1.5 l-2.5,3 l-2.5,-3z" fill="#fff"/>
         <path d="M6,-60 h4 l-1,3 h-2z" fill="${l.accent}"/>`
      : `<rect x="-12.5" y="-70" width="25" height="28" rx="8" fill="${l.top}"/>
         <path d="M-5,-70 l5,7 l5,-7z" fill="${l.skin}"/>
         <rect x="-12.5" y="-46" width="25" height="4" rx="2" fill="#000" opacity=".15"/>`;
    const h = hair(l);
    const body = `
      ${h.back}
      ${leg(-4.8, p.legL)}${arm(-11, p.armL)}
      ${leg(4.8, p.legR)}
      <rect x="-10.5" y="-46" width="21" height="8" rx="2.5" fill="${l.pants}"/>
      ${torso}
      ${arm(11, p.armR)}
      <rect x="-3.5" y="-74" width="7" height="6" fill="${l.skin}"/>
      <ellipse cx="-12.4" cy="-81" rx="2.4" ry="3.4" fill="${l.skin}"/><ellipse cx="12.4" cy="-81" rx="2.4" ry="3.4" fill="${l.skin}"/>
      <circle cx="0" cy="-82" r="12.5" fill="${l.skin}"/>
      ${h.front}
      <circle cx="-4.2" cy="-81" r="1.5" fill="#1b1b1b"/><circle cx="4.2" cy="-81" r="1.5" fill="#1b1b1b"/>
      <path d="M-3.5,-75.5 q3.5,2.5 7,0" stroke="#7a3b2a" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      ${l.hairStyle === 'long' ? `<circle cx="-7" cy="-77.5" r="2" fill="${ROSE}" opacity=".35"/><circle cx="7" cy="-77.5" r="2" fill="${ROSE}" opacity=".35"/>` : ''}`;
    return svg(40, 70, '-34 -112 68 119', body);
  }

  /* ================= Objets à ramasser ================= */
  const papillon = svg(34, 33, '-12 -12 129 124', `<ellipse cx="52" cy="50" rx="62" ry="60" fill="url(#glow)"/>${butterflyShape('g', 'm')}`,
    butterflyDefs('g', 'm') + '<radialGradient id="glow"><stop offset=".45" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>');

  const licorne = svg(58, 48, '0 0 120 100', `
    <path d="M22,48 q-18,-4 -20,14 q6,-6 12,-2 q-10,8 -4,18 q4,-12 16,-14z" fill="${VIOLET}"/>
    <rect x="34" y="62" width="8" height="26" rx="4" fill="#f7b6d6"/><rect x="48" y="64" width="8" height="24" rx="4" fill="#f4a3cb"/>
    <rect x="66" y="64" width="8" height="24" rx="4" fill="#f7b6d6"/><rect x="78" y="62" width="8" height="26" rx="4" fill="#f4a3cb"/>
    <ellipse cx="58" cy="56" rx="34" ry="19" fill="#f9c3de"/>
    <path d="M78,48 q4,-20 12,-28 l14,10 q-6,14 -16,24z" fill="#f9c3de"/>
    <ellipse cx="98" cy="30" rx="15" ry="11" fill="#f9c3de" transform="rotate(25 98 30)"/>
    <path d="M94,18 l10,-20 l1,23z" fill="#ffd166" stroke="#e0a800" stroke-width="1"/>
    <path d="M86,14 q-8,10 -6,22 q-6,8 -6,18 q-6,-14 2,-26 q2,-12 10,-14z" fill="${P}"/>
    <path d="M90,16 q-4,10 -2,18" stroke="${ROSE}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="101" cy="28" r="2.2" fill="#1b1b1b"/><circle cx="106" cy="35" r="1.3" fill="#e27aa8"/>
    <path d="M40,46 q10,-14 24,-6 q-12,0 -16,10z" fill="#fff" opacity=".7"/>`);

  const letter = (ch) => svg(56, 60, '0 0 56 60', `
    <circle cx="28" cy="30" r="27" fill="url(#halo)"/>
    <text x="28" y="47" text-anchor="middle" font-family="Figtree, 'Arial Black', Arial, sans-serif" font-weight="900" font-size="48"
      fill="url(#lg)" stroke="#fff" stroke-width="4" paint-order="stroke">${ch}</text>`,
    `${logoGradient('lg')}<radialGradient id="halo"><stop offset="0" stop-color="#fff6c2" stop-opacity=".95"/><stop offset=".6" stop-color="#ffd166" stop-opacity=".35"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>`);

  /* ================= Obstacles ================= */
  const OBST = {
    // Bureaux
    chaise: svg(42, 48, '0 0 42 48', `<rect x="8" y="0" width="26" height="24" rx="6" fill="#2a2840"/><rect x="11" y="3" width="20" height="17" rx="4" fill="${P}" opacity=".55"/>
      <rect x="4" y="24" width="34" height="7" rx="3" fill="#35334f"/><rect x="19" y="31" width="4" height="9" fill="#8a8aa0"/>
      <path d="M7,44 H35" stroke="#8a8aa0" stroke-width="3"/><circle cx="7" cy="45" r="3" fill="#111"/><circle cx="21" cy="45" r="3" fill="#111"/><circle cx="35" cy="45" r="3" fill="#111"/>`),
    carton: svg(44, 38, '0 0 44 38', `<rect width="44" height="38" rx="2" fill="#c08a55"/><rect width="44" height="7" fill="#a06f3f"/>
      <rect x="19" width="6" height="38" fill="#e3d2ad"/><text x="10" y="30" font-family="Arial" font-weight="700" font-size="8" fill="#6d4a24">DAV</text>`),
    cafe: svg(38, 52, '0 0 38 52', `<rect x="1" y="0" width="36" height="52" rx="5" fill="#2c2c34"/><rect x="5" y="5" width="28" height="12" rx="2" fill="#7fd1ff" opacity=".75"/>
      <rect x="9" y="22" width="20" height="18" rx="2" fill="#16161b"/><path d="M14,30 h10 v8 q-5,3 -10,0z" fill="#fff"/><circle cx="31" cy="11" r="1.6" fill="#ff5c8a"/>
      <rect x="1" y="46" width="36" height="6" fill="#1b1b20"/>`),
    nerf: svg(22, 22, '0 0 22 22', `<circle cx="11" cy="11" r="10.5" fill="#ffb000"/><circle cx="11" cy="11" r="10.5" fill="none" stroke="#e08a00" stroke-width="1"/>
      <circle cx="7" cy="7" r="1.8" fill="#e08a00"/><circle cx="14" cy="6" r="1.8" fill="#e08a00"/><circle cx="11" cy="12" r="1.8" fill="#e08a00"/><circle cx="6" cy="14" r="1.8" fill="#e08a00"/><circle cx="16" cy="14" r="1.8" fill="#e08a00"/><circle cx="10" cy="18" r="1.8" fill="#e08a00"/>
      <circle cx="6" cy="5" r="2.5" fill="#fff" opacity=".5"/>`),
    // Rues de Lille
    pave: svg(46, 30, '0 0 46 30', `<g stroke="#2d2d33" stroke-width="1.2"><rect x="2" y="16" width="14" height="13" rx="2" fill="#8d8a92"/><rect x="16" y="16" width="14" height="13" rx="2" fill="#7c7982"/><rect x="30" y="16" width="14" height="13" rx="2" fill="#8d8a92"/>
      <rect x="9" y="4" width="14" height="13" rx="2" fill="#9a97a0" transform="rotate(-12 16 10)"/><rect x="24" y="2" width="14" height="13" rx="2" fill="#86838c" transform="rotate(10 31 8)"/></g>`),
    velo: svg(58, 38, '0 0 58 38', `<circle cx="12" cy="26" r="10" fill="none" stroke="#222" stroke-width="3"/><circle cx="46" cy="26" r="10" fill="none" stroke="#222" stroke-width="3"/>
      <path d="M12,26 L24,10 H40 L46,26 M24,10 L30,26 L40,10 M20,6 h10 M40,10 l2,-6 h6" stroke="#d6213a" stroke-width="3.2" fill="none" stroke-linejoin="round"/>
      <rect x="40" y="2" width="14" height="7" rx="2" fill="#d6213a"/><circle cx="30" cy="26" r="2.5" fill="#222"/>`),
    cone: svg(34, 40, '0 0 34 40', `<path d="M17,0 L3,35 H31 Z" fill="#ff7a1a"/><path d="M12,12 h10 l2,5 h-14z M8,24 h18 l2,5 h-22z" fill="#fff"/><rect y="35" width="34" height="5" rx="1" fill="#d85f0a"/>`),
    biere: svg(30, 38, '0 0 30 38', `<path d="M22,12 h4 q4,0 4,4 v8 q0,4 -4,4 h-4" fill="none" stroke="#e9e3c9" stroke-width="3"/>
      <rect x="2" y="8" width="21" height="29" rx="3" fill="#f4b41a"/><rect x="2" y="8" width="21" height="29" rx="3" fill="none" stroke="#e9e3c9" stroke-width="2"/>
      <path d="M6,14 v18 M12,14 v18 M18,14 v18" stroke="#fff" stroke-width="1.4" opacity=".45"/>
      <path d="M1,10 q0,-7 6,-7 q2,-3 6,-2 q4,-2 7,2 q5,0 5,6 q-1,3 -3,2 h-19 q-2,1 -2,-1z" fill="#fffaf0"/>`),
    welsh: svg(42, 30, '0 0 42 30', `<path d="M2,12 h38 l-4,16 h-30z" fill="#e9e4dc"/><path d="M2,12 h38 l-1,4 h-36z" fill="#cfc8bd"/>
      <path d="M4,12 q2,-10 10,-9 q4,-4 10,-1 q8,-3 12,3 q4,2 2,7z" fill="#f2a81d"/><path d="M8,9 q3,-3 6,0 M20,6 q3,-2 6,1" stroke="#c46a00" stroke-width="1.6" fill="none"/>
      <path d="M10,12 q2,6 5,1 M26,12 q1,7 4,0" fill="#f2a81d"/><circle cx="31" cy="6" r="2.2" fill="#d98a3a"/>`),
    // Stade Pierre-Mauroy
    plot: svg(30, 30, '0 0 30 30', `<ellipse cx="15" cy="26" rx="15" ry="4" fill="${ROSE}"/><path d="M15,3 L6,26 H24 Z" fill="${ROSE}"/><path d="M15,3 L15,26 H24 Z" fill="#000" opacity=".18"/>`),
    ballon: null, // défini plus bas
    haie: svg(46, 34, '0 0 46 34', `<rect x="2" y="4" width="4" height="30" fill="#fff"/><rect x="40" y="4" width="4" height="30" fill="#fff"/>
      <rect y="2" width="46" height="8" rx="1" fill="${P}"/><rect x="10" y="2" width="8" height="8" fill="#fff"/><rect x="28" y="2" width="8" height="8" fill="#fff"/>`),
  };
  const ball = svg(32, 32, '0 0 32 32', `<circle cx="16" cy="16" r="15.5" fill="#fff" stroke="#ccc"/><path d="M16,10 l5.7,4.1 -2.2,6.7 h-7 l-2.2,-6.7z" fill="#111"/>
    <path d="M16,1 v4 M30,12 l-4,1 M25,28 l-2,-3 M7,28 l2,-3 M2,12 l4,1" stroke="#111" stroke-width="2.4"/>`);
  OBST.ballon = ball;
  OBST['ballon-air'] = ball;

  /* ================= Décors (tuiles de 480 px) ================= */
  const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // --- Bureaux de Dav (provisoire, à ajuster avec les photos) ---
  const farBureau = (() => {
    let s = '';
    for (const x of [20, 270]) {
      s += `<rect x="${x}" y="30" width="190" height="170" rx="4" fill="#332e63"/><rect x="${x + 8}" y="38" width="174" height="154" fill="#1b1a44"/>`;
      const r = rnd(x + 7);
      for (let i = 0; i < 8; i++) {
        const bh = 30 + r() * 80;
        s += `<rect x="${x + 10 + i * 21}" y="${192 - bh}" width="18" height="${bh}" fill="#2c2b5e"/>`;
        for (let wy = 196 - bh; wy < 186; wy += 10) if (r() > 0.5) s += `<rect x="${x + 14 + i * 21}" y="${wy}" width="4" height="4" fill="#ffd98a" opacity=".7"/>`;
      }
      s += `<rect x="${x + 93}" y="38" width="5" height="154" fill="#332e63"/>`;
    }
    s += `<g transform="translate(224 70) scale(.34)">${butterflyShape('bg', 'bm')}</g>`;
    s += `<text x="240" y="125" text-anchor="middle" font-family="Figtree, Arial, sans-serif" font-weight="800" font-size="13" fill="#fff" opacity=".9">davidson</text>`;
    return svg(480, 260, '0 0 480 260', `<rect width="480" height="260" fill="#241f4a"/>${s}<rect y="250" width="480" height="10" fill="#1a1638"/>`, butterflyDefs('bg', 'bm'));
  })();
  const nearBureau = svg(480, 160, '0 0 480 160', [30, 270].map((x) => `
      <rect x="${x}" y="100" width="150" height="9" rx="2" fill="#e8e6f0"/><rect x="${x + 8}" y="109" width="6" height="51" fill="#9a98ad"/><rect x="${x + 136}" y="109" width="6" height="51" fill="#9a98ad"/>
      <rect x="${x + 20}" y="62" width="52" height="34" rx="3" fill="#15142a"/><rect x="${x + 24}" y="66" width="44" height="26" fill="${P}" opacity=".55"/><rect x="${x + 42}" y="96" width="8" height="5" fill="#15142a"/>
      <rect x="${x + 80}" y="70" width="40" height="26" rx="3" fill="#15142a"/><rect x="${x + 83}" y="73" width="34" height="20" fill="#7fd1ff" opacity=".45"/>
      <rect x="${x + 128}" y="84" width="16" height="16" rx="2" fill="#b45f3c"/><circle cx="${x + 136}" cy="74" r="12" fill="#3f9b4f"/><circle cx="${x + 128}" cy="80" r="8" fill="#4caf5e"/>`).join(''));
  const groundBureau = svg(64, 120, '0 0 64 120', `<rect width="64" height="120" fill="#3a3466"/><rect width="64" height="10" fill="#c9c6dc"/><rect y="10" width="64" height="3" fill="${P}"/>
    <path d="M0,40 h64 M0,72 h64 M0,104 h64" stroke="#000" stroke-opacity=".12" stroke-width="2"/>`);

  // --- Rues de Lille : pignons flamands, beffroi ---
  const facade = (x, w, h, color, r) => {
    const top = 160 - h, steps = 4, sw = w / (steps * 2);
    let gable = `M${x},${top + 30}`;
    for (let i = 0; i < steps; i++) gable += ` v${-6} h${sw}`;
    gable += ` v-6 h${w - steps * 2 * sw}`;
    for (let i = 0; i < steps; i++) gable += ` v6 h${sw}`;
    gable += ` v6 V160 H${x} Z`;
    let win = '';
    for (let wy = top + 40; wy < 140; wy += 26) for (let wx = x + 8; wx < x + w - 14; wx += 18) {
      win += `<rect x="${wx}" y="${wy}" width="10" height="16" rx="5" fill="${r() > 0.35 ? '#ffd98a' : '#3a2f4f'}"/>`;
    }
    return `<path d="${gable}" fill="${color}"/><path d="M${x},${top + 36} h${w}" stroke="#f1e3c8" stroke-width="3" opacity=".7"/>${win}`;
  };
  const farVille = (() => {
    const r = rnd(42);
    let s = '';
    // Beffroi
    s += `<rect x="330" y="40" width="34" height="220" fill="#3a2a55"/><rect x="326" y="70" width="42" height="10" fill="#3a2a55"/>
      <path d="M326,40 h42 l-6,-14 h-30z" fill="#3a2a55"/><path d="M335,26 h24 l-12,-24z" fill="#3a2a55"/><circle cx="347" cy="58" r="7" fill="#ffd98a" opacity=".8"/>`;
    // Vieille Bourse (silhouette)
    s += `<rect x="40" y="130" width="160" height="130" fill="#33264d"/>`;
    for (let x = 44; x < 196; x += 19) s += `<path d="M${x},130 v-14 h4 v-6 h7 v6 h4 v14z" fill="#33264d"/>`;
    for (let x = 52; x < 190; x += 19) s += `<rect x="${x}" y="150" width="8" height="12" rx="4" fill="#ffd98a" opacity="${0.4 + r() * 0.5}"/>`;
    s += `<g transform="translate(0 100)">${facade(210, 70, 150, '#30244a', r)}${facade(400, 80, 150, '#30244a', r)}</g>`;
    return svg(480, 260, '0 0 480 260', s.replace(/fill="#ffd98a"/g, 'fill="#e8b86a"'));
  })();
  const nearVille = (() => {
    const r = rnd(7);
    const colors = ['#a4483a', '#b85c3e', '#8f3f36', '#c06b46'];
    let s = '';
    let x = 0, i = 0;
    while (x < 480) {
      const w = [70, 80, 64, 90][i % 4], h = [120, 140, 110, 130][i % 4];
      s += facade(x, w, h, colors[i % 4], r);
      x += w; i++;
    }
    s += `<rect x="130" y="70" width="4" height="90" fill="#1d1c3f"/><path d="M122,70 h20 l-4,-10 h-12z" fill="#1d1c3f"/><circle cx="132" cy="70" r="5" fill="#fff2b3"/>`;
    s += `<rect x="370" y="70" width="4" height="90" fill="#1d1c3f"/><path d="M362,70 h20 l-4,-10 h-12z" fill="#1d1c3f"/><circle cx="372" cy="70" r="5" fill="#fff2b3"/>`;
    return svg(480, 160, '0 0 480 160', s);
  })();
  const groundVille = svg(64, 120, '0 0 64 120', `<rect width="64" height="120" fill="#4a4752"/><rect width="64" height="12" fill="#a8a3ad"/><rect y="12" width="64" height="3" fill="#6f6a76"/>
    <g fill="#5b5864" stroke="#3a3842" stroke-width="1.5">${[0, 1, 2, 3].map((row) => [0, 1, 2, 3].map((c) => `<rect x="${c * 16 + (row % 2) * 8 - 8}" y="${18 + row * 14}" width="15" height="12" rx="2"/>`).join('')).join('')}</g>`);

  // --- Stade Pierre-Mauroy : toit, tribunes, anneau lumineux ---
  const farStade = (() => {
    const r = rnd(99);
    const crowd = ['#ffffff', '#d6213a', '#3a3a6a', '#c7c7d6', '#8f1d2c'];
    let s = `<rect width="480" height="260" fill="#1e1d36"/>`;
    s += `<rect y="0" width="480" height="36" fill="#2e2d48"/><rect y="36" width="480" height="6" fill="#c9c9dd"/>`;
    for (let x = 6; x < 480; x += 16) s += `<circle cx="${x}" cy="18" r="3.5" fill="#fffbe6"/>`;
    s += `<rect y="42" width="480" height="8" fill="${P}" opacity=".85"/>`;
    for (let y = 60; y < 246; y += 11) {
      if (y > 150 && y < 162) { s += `<rect y="${y - 4}" width="480" height="8" fill="#e8e8f2" opacity=".85"/>`; continue; }
      for (let x = (y % 22) / 2; x < 480; x += 11) s += `<circle cx="${x}" cy="${y}" r="3.6" fill="${crowd[Math.floor(r() * crowd.length)]}" opacity=".9"/>`;
    }
    return svg(480, 260, '0 0 480 260', s);
  })();
  const nearStade = svg(480, 160, '0 0 480 160', `
    <rect y="112" width="480" height="48" fill="#0f0e22"/>
    ${[0, 240].map((x) => `<rect x="${x + 4}" y="116" width="232" height="40" rx="3" fill="${P}"/>
      <g transform="translate(${x + 16} 124) scale(.24)">${butterflyShape('nb' + x, 'nm' + x).replace(/url\(#nb\d+\)/, '#ffffff')}</g>
      <text x="${x + 50}" y="144" font-family="Figtree, Arial, sans-serif" font-weight="800" font-size="20" fill="#fff">davidson</text>
      <text x="${x + 148}" y="144" font-family="Figtree, Arial, sans-serif" font-weight="600" font-size="13" fill="#fff" opacity=".85">SI Nord</text>`).join('')}`,
    `<mask id="nm0"><rect x="-5" y="-5" width="115" height="110" fill="#fff"/><circle cx="5" cy="72" r="19" fill="#000"/><circle cx="100" cy="72" r="19" fill="#000"/></mask>
     <mask id="nm240"><rect x="-5" y="-5" width="115" height="110" fill="#fff"/><circle cx="5" cy="72" r="19" fill="#000"/><circle cx="100" cy="72" r="19" fill="#000"/></mask>`);
  const groundStade = svg(64, 120, '0 0 64 120', `<rect width="32" height="120" fill="#2f8f3a"/><rect x="32" width="32" height="120" fill="#287d33"/>
    <rect width="64" height="10" fill="#47b052"/><rect y="10" width="64" height="3" fill="#fff" opacity=".85"/>`);

  /* ================= Export ================= */
  const assets = {
    papillon: [34, 33, papillon],
    licorne: [58, 48, licorne],
    'lettre-D': [56, 60, letter('D')],
    'lettre-A': [56, 60, letter('A')],
    'lettre-V': [56, 60, letter('V')],
    'far-bureau': [480, 260, farBureau], 'near-bureau': [480, 160, nearBureau], 'ground-bureau': [64, 120, groundBureau],
    'far-ville': [480, 260, farVille], 'near-ville': [480, 160, nearVille], 'ground-ville': [64, 120, groundVille],
    'far-stade': [480, 260, farStade], 'near-stade': [480, 160, nearStade], 'ground-stade': [64, 120, groundStade],
  };
  const sizes = { chaise: [42, 48], carton: [44, 38], cafe: [38, 52], nerf: [22, 22], pave: [46, 30], velo: [58, 38], cone: [34, 40],
    biere: [30, 38], welsh: [42, 30], plot: [30, 30], ballon: [32, 32], 'ballon-air': [32, 32], haie: [46, 34] };
  for (const [k, s] of Object.entries(OBST)) assets[k] = [sizes[k][0], sizes[k][1], s];
  for (const [id, look] of Object.entries(LOOKS)) {
    for (const pose of Object.keys(POSES)) assets[`${id}-${pose}`] = [40, 70, character(look, pose)];
  }

  const toUri = (s) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace(/\s+/g, ' '));
  window.ART = {
    characters: LOOKS,
    assets: Object.fromEntries(Object.entries(assets).map(([k, [w, h, s]]) => [k, { w, h, uri: toUri(s) }])),
  };
})();
