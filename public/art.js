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
  // Dessinés d'après leurs photos, dans le style des personnages de DrawVidson.
  const LOOKS = {
    nicolas: {
      name: 'Nicolas',
      skin: '#f1c7a8', hair: '#8c857c', hairStyle: 'court', beard: '#a39a90',
      outfit: 'blazer', jacket: '#1f2440', shirt: '#ffffff', pants: '#22253a', shoes: '#0d0d10',
    },
    aurore: {
      name: 'Aurore',
      skin: '#f4d2bd', hair: '#2e1d16', hairStyle: 'carre',
      outfit: 'blouse', top: '#f2ece1', pants: '#4f5240', shoes: '#f7f7f5',
      shortSleeves: true, wideLegs: true, lanyard: true, earrings: true, lips: '#c25a6a',
      // Grande, mince et élancée : jambes plus longues, buste et bras plus fins
      legExtra: 9, slim: 0.84,
    },
  };

  const POSES = {
    'run-0': { legL: -30, legR: 26, armL: 32, armR: -34 },
    'run-1': { legL: 26, legR: -30, armL: -34, armR: 32 },
    jump: { legL: -42, legR: 18, armL: -150, armR: -120 },
    // Course de sprint (au stade, quand ça va vite) : buste penché en avant, bras tendus en arrière
    // (armsBehind : les deux bras passent derrière le buste ; shift : tout le dessin décalé vers l'arrière pour que la tête penchée reste dans le cadre)
    'dash-0': { legL: -31, legR: 26, armL: 66, armR: 76, lean: 21, shift: -2, armsBehind: true },
    'dash-1': { legL: 26, legR: -31, armL: 66, armR: 76, lean: 21, shift: -2, armsBehind: true },
  };

  function hair(l) {
    if (l.hairStyle === 'carre') {
      // Carré long brun foncé, raie sur le côté, jusqu'aux épaules
      return {
        back: `<path d="M-14.8,-84 C-15.5,-98 15.5,-98 14.8,-84 L16,-63 Q9,-58.5 5,-64.5 L5,-71 L-5,-71 L-5,-64.5 Q-9,-58.5 -16,-63 Z" fill="${l.hair}"/>`,
        front: `<path d="M-12.9,-79 C-14.5,-93 -6,-97.5 1,-97 C9,-96.5 14.5,-92 12.9,-79 C12,-86 8,-91 3,-91.5 C-2,-90.5 -9,-86 -12.9,-79 Z" fill="${l.hair}"/>
          <path d="M-12.9,-82 Q-14.2,-71 -11.5,-66 L-9.2,-66.5 Q-11.4,-73 -10.8,-82 Z" fill="${l.hair}"/>
          <path d="M12.9,-82 Q14.2,-71 11.5,-66 L9.2,-66.5 Q11.4,-73 10.8,-82 Z" fill="${l.hair}"/>
          <path d="M-4,-95 q6,-1.6 12,1.5" stroke="#fff" stroke-opacity=".16" stroke-width="1" fill="none"/>`,
      };
    }
    // Coupe courte poivre et sel, front légèrement dégagé
    return {
      back: '',
      front: `<path d="M-12.6,-79.5 C-13.8,-90 -8,-96 0,-96 C8,-96 13.8,-90 12.6,-79.5 L11.2,-79.5 C11.2,-85 9.6,-88.6 6.6,-89.6 Q3.2,-88.4 0,-88.8 Q-3.2,-88.4 -6.6,-89.6 C-9.6,-88.6 -11.2,-85 -11.2,-79.5 Z" fill="${l.hair}"/>
        <path d="M-7,-93.2 q7,-2.6 14,0" stroke="#fff" stroke-opacity=".2" stroke-width="1" fill="none"/>
        <path d="M-9,-90.6 l1.2,-1.6 M-4,-92.2 l.8,-1.6 M3,-92.4 l-.6,-1.6 M8,-91 l-1,-1.6" stroke="#b8b1a8" stroke-width=".7" opacity=".7"/>`,
    };
  }

  function character(l, pose) {
    const p = POSES[pose];
    const dy = l.legExtra || 0;          // jambes plus longues : le haut du corps monte d'autant
    const sx = l.slim || 1;              // buste plus fin
    const lw = (l.wideLegs ? 10 : 7.6) * (l.slim ? 0.86 : 1);
    const legX = 4.8 * sx;
    const leg = (x, a) => `<g transform="rotate(${a} ${x} ${-40 - dy})"><rect x="${x - lw / 2}" y="${-43 - dy}" width="${lw}" height="${40 + dy}" rx="${l.wideLegs ? 3.5 : 2.5}" fill="${l.pants}"/>
      <ellipse cx="${x + 1.5}" cy="-1.8" rx="5.8" ry="2.6" fill="${l.shoes}" stroke="${l.shoes === '#f7f7f5' ? '#c9c9c4' : 'none'}" stroke-width=".6"/></g>`;
    const sleeve = l.outfit === 'blazer' ? l.jacket : l.top;
    const arm = (x, a) => `<g transform="rotate(${a} ${x} -63)">${l.shortSleeves
      ? `<line x1="${x}" y1="-55" x2="${x}" y2="-41" stroke="${l.skin}" stroke-width="${l.slim ? 4.4 : 5.4}" stroke-linecap="round"/>
         <line x1="${x}" y1="-63" x2="${x}" y2="-54" stroke="${sleeve}" stroke-width="${l.slim ? 6.4 : 7.4}" stroke-linecap="round"/>`
      : `<line x1="${x}" y1="-63" x2="${x}" y2="-42" stroke="${sleeve}" stroke-width="6.5" stroke-linecap="round"/>`}
      <circle cx="${x}" cy="${l.slim ? -38 : -38.5}" r="${l.slim ? 2.6 : 3}" fill="${l.skin}"/></g>`;
    const torso = l.outfit === 'blazer'
      ? `<rect x="-12.5" y="-70" width="25" height="30" rx="7" fill="${l.shirt}"/>
         <path d="M-12.5,-63 q0,-7 7,-7 h1.5 l5,14 v16 h-13.5z" fill="${l.jacket}"/>
         <path d="M12.5,-63 q0,-7 -7,-7 h-1.5 l-5,14 v16 h13.5z" fill="${l.jacket}"/>
         <path d="M-5.5,-70 l5.5,14 M5.5,-70 l-5.5,14" stroke="#3a3f5c" stroke-width="1.1" fill="none"/>
         <path d="M-4,-70 l4,5 l4,-5 l-1.5,-1.5 l-2.5,3 l-2.5,-3z" fill="#fff" stroke="#d9dde3" stroke-width=".6"/>
         <circle cx="0" cy="-51" r=".9" fill="#4a4a55"/>`
      : `<rect x="-12.5" y="-70" width="25" height="29" rx="8" fill="${l.top}"/>
         <path d="M-5.5,-70 l5.5,9 l5.5,-9z" fill="${l.skin}"/>
         <path d="M-5.5,-70 Q-1,-58 9,-45" stroke="#d8cfbf" stroke-width="1" fill="none"/>
         ${l.lanyard ? `<path d="M-5,-70 L-0.5,-52 M5,-70 L0.5,-52" stroke="${ROSE}" stroke-width="1.5"/>
           <path d="M-3.4,-67 l.8,1 M3.4,-67 l-.8,1" stroke="#fff" stroke-width=".8"/>
           <rect x="-3" y="-52" width="6" height="7.5" rx="1" fill="#fff" stroke="#bbb" stroke-width=".5"/>
           <rect x="-2" y="-50.5" width="4" height="1.4" fill="${P}"/>` : ''}`;
    const h = hair(l);
    const face = `
      <circle cx="-4.2" cy="-81.5" r="1.5" fill="#1b1b1b"/><circle cx="4.2" cy="-81.5" r="1.5" fill="#1b1b1b"/>
      <path d="M-6.2,-85.6 q2,-1 4,-.4 M6.2,-85.6 q-2,-1 -4,-.4" stroke="${l.hairStyle === 'carre' ? l.hair : '#7d746b'}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
      ${l.beard ? `<g fill="${l.beard}">
          <path d="M-11.9,-79 q.6,6.6 4.8,9.2 q7.1,3.4 14.2,0 q4.2,-2.6 4.8,-9.2 q-1.6,3 -4.4,4.2 q-5.8,-1.4 -15,0 q-2.8,-1.2 -4.4,-4.2z" opacity=".8"/>
          <path d="M-4.6,-77.4 q4.6,-1.8 9.2,0 q-4.6,.6 -9.2,0z" opacity=".95"/></g>` : ''}
      <path d="M-3.5,-75.3 q3.5,2.6 7,0" stroke="${l.lips || '#7a3b2a'}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      ${l.earrings ? `<circle cx="-12.4" cy="-75" r="1.1" fill="#d8b25a"/><circle cx="12.4" cy="-75" r="1.1" fill="#d8b25a"/>` : ''}
      ${l.hairStyle === 'carre' ? `<circle cx="-7.2" cy="-77.8" r="2" fill="${ROSE}" opacity=".3"/><circle cx="7.2" cy="-77.8" r="2" fill="${ROSE}" opacity=".3"/>` : ''}`;
    const ax = 11 * sx;
    // Haut du corps : remonté pour les jambes longues, et penché en avant (pivot aux hanches) si la pose le demande
    const upper = `rotate(${p.lean || 0} 0 ${-42 - dy}) translate(0 ${-dy})`;
    const body = `
      <g transform="${upper}">${h.back}</g>
      ${leg(-legX, p.legL)}
      <g transform="${upper}">${arm(-ax, p.armL)}${p.armsBehind ? arm(ax, p.armR) : ''}</g>
      ${leg(legX, p.legR)}
      <g transform="${upper}">
      <rect x="${-11 * sx}" y="-46" width="${22 * sx}" height="8" rx="2.5" fill="${l.pants}"/>
      <g transform="scale(${sx} 1)">${torso}</g>
      ${p.armsBehind ? '' : arm(ax, p.armR)}
      <rect x="-3.5" y="-74" width="7" height="6" fill="${l.skin}"/>
      ${l.hairStyle === 'carre' ? '' : `<ellipse cx="-12.4" cy="-81" rx="2.4" ry="3.4" fill="${l.skin}"/><ellipse cx="12.4" cy="-81" rx="2.4" ry="3.4" fill="${l.skin}"/>`}
      <circle cx="0" cy="-82" r="12.5" fill="${l.skin}"/>
      ${h.front}
      ${face}
      </g>`;
    return svg(40, 70, '-34 -112 68 119', p.shift ? `<g transform="translate(${p.shift} 0)">${body}</g>` : body);
  }

  /* ================= Objets à ramasser ================= */
  // Papillon à ramasser, façon autocollant pour rester lisible quand ça défile vite :
  // liseré blanc, contour sombre, aplats nets (pas de halo flou). Ailes tracées en un seul chemin
  // (demi-disque échancré) pour que le contour suive aussi les échancrures.
  const WINGS = 'M0,0 A50,50 0 0 1 0,100 L0,90.33 A19,19 0 1 0 0,53.67 Z M105,0 A50,50 0 0 0 105,100 L105,90.33 A19,19 0 1 1 105,53.67 Z';
  const papillon = svg(36, 35, '-12 -12 129 124', `
    <path d="${WINGS}" fill="#fff" stroke="#fff" stroke-width="20" stroke-linejoin="round"/>
    <path d="${WINGS}" fill="${NIGHT}" stroke="${NIGHT}" stroke-width="9" stroke-linejoin="round"/>
    <path d="${WINGS}" fill="url(#pg)"/>
    <path d="M14,14 A36,36 0 0 1 30,40" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/>
    <path d="M91,14 A36,36 0 0 0 75,40" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/>`,
    `<linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PINK}"/><stop offset=".55" stop-color="${P}"/><stop offset="1" stop-color="${VIOLET}"/></linearGradient>`);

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
    chaise: svg(42, 48, '0 0 42 48', `<rect x="12" y="-2" width="18" height="6" rx="3" fill="#1d1d22"/><rect x="8" y="4" width="26" height="22" rx="6" fill="#1d1d22"/>
      <path d="M11,9 h20 M11,14 h20 M11,19 h20" stroke="#3a3a42" stroke-width="2"/>
      <rect x="4" y="24" width="34" height="7" rx="3" fill="#24242a"/><rect x="19" y="31" width="4" height="9" fill="#8a8aa0"/>
      <path d="M7,44 H35" stroke="#8a8aa0" stroke-width="3"/><circle cx="7" cy="45" r="3" fill="#111"/><circle cx="21" cy="45" r="3" fill="#111"/><circle cx="35" cy="45" r="3" fill="#111"/>`),
    carton: svg(44, 38, '0 0 44 38', `<rect width="44" height="38" rx="2" fill="#c08a55"/><rect width="44" height="7" fill="#a06f3f"/>
      <rect x="19" width="6" height="38" fill="#e3d2ad"/><text x="10" y="30" font-family="Arial" font-weight="700" font-size="8" fill="#6d4a24">DAV</text>`),
    cafe: svg(38, 52, '0 0 38 52', `<rect x="1" y="0" width="36" height="52" rx="5" fill="#2c2c34"/><rect x="5" y="5" width="28" height="12" rx="2" fill="#7fd1ff" opacity=".75"/>
      <rect x="9" y="22" width="20" height="18" rx="2" fill="#16161b"/><path d="M14,30 h10 v8 q-5,3 -10,0z" fill="#fff"/><circle cx="31" cy="11" r="1.6" fill="#ff5c8a"/>
      <rect x="1" y="46" width="36" height="6" fill="#1b1b20"/>`),
    // Fléchette Nerf : mousse bleue, embout orange tourné vers le joueur (elle arrive de la droite)
    nerf: svg(48, 16, '0 0 48 16', `<path d="M48,2 h-6 v12 h6" fill="none" stroke="#fff" stroke-width="1.4" opacity=".35"/>
      <rect x="9" y="1.5" width="38" height="13" rx="2" fill="#2f5fd0"/><rect x="9" y="1.5" width="38" height="4" rx="1.5" fill="#5b86ea"/>
      <rect x="9" y="11" width="38" height="3.5" rx="1.5" fill="#1f449e"/>
      <g fill="#1f449e" opacity=".55"><circle cx="16" cy="8" r=".9"/><circle cx="22" cy="10" r=".9"/><circle cx="27" cy="6.5" r=".9"/><circle cx="33" cy="9.5" r=".9"/><circle cx="39" cy="7" r=".9"/><circle cx="43" cy="10.5" r=".9"/><circle cx="19" cy="5.5" r=".9"/><circle cx="36" cy="12" r=".9"/></g>
      <ellipse cx="46.5" cy="8" rx="1.6" ry="5" fill="#173a85"/>
      <path d="M11,1 h-5 q-6,0 -6,7 q0,7 6,7 h5z" fill="#ff7a1a"/><path d="M10,1.6 h-4 q-4.6,0 -5.2,4 h9.2z" fill="#ffa65c"/>`),
    // Avion en papier (obstacle haut des bureaux), pointe vers le joueur
    avion: svg(48, 24, '0 0 48 24', `<path d="M2,12 L46,2.5 L30,21.5 Z" fill="#ffffff" stroke="#2b2f45" stroke-width="2" stroke-linejoin="round"/>
      <path d="M2,12 L46,2.5 L26,15 Z" fill="#dfe4f3"/><path d="M26,15 L30,21.5 L33,14 Z" fill="#aab3cf"/>
      <path d="M2,12 L26,15 L46,2.5" stroke="#2b2f45" stroke-width="1.4" fill="none" stroke-linejoin="round"/>
      <path d="M33,7 l9,-2" stroke="#ff5c8a" stroke-width="1.6"/>`),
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

  // --- Bureaux de Dav (d'après les photos) : tuiles de 960 px ---
  // Plan du fond : accueil (mur blanc, lettres DAVIDSON en mosaïque, papillon en mousse,
  // plafond bois + ampoules), salle de réunion jaune vitrée, Davidson Bar (mur bleu canard,
  // poutre bois et plantes), open space (mur vert sauge, fenêtre à croisillons bois).
  const farBureau = (() => {
    const W = 960, H = 450;
    let s = '';
    // Plafond en dalles blanches
    s += `<rect width="${W}" height="120" fill="#eef0f1"/>`;
    for (let x = 0; x <= W; x += 64) s += `<path d="M${x},0 V120" stroke="#d6d9dc" stroke-width="2"/>`;
    for (let y = 0; y <= 120; y += 40) s += `<path d="M0,${y} H${W}" stroke="#d6d9dc" stroke-width="2"/>`;
    for (const x of [96, 480, 610, 900]) s += `<circle cx="${x}" cy="60" r="12" fill="#fffbe8" opacity=".6"/><circle cx="${x}" cy="60" r="6" fill="#fff"/>`;
    s += `<rect x="740" y="44" width="90" height="28" fill="#dfe2e5" stroke="#c7cbcf"/><path d="M748,52 h74 M748,58 h74 M748,64 h74" stroke="#b9bdc2" stroke-width="2"/>`;
    s += `<rect y="118" width="${W}" height="4" fill="#d0d3d6"/>`;

    // 1. Accueil : mur blanc
    s += `<rect x="0" y="122" width="330" height="318" fill="#f6f5f2"/>`;
    s += `<text x="34" y="252" font-family="Figtree, 'Arial Black', Arial, sans-serif" font-weight="800" font-size="44" letter-spacing="3"
      fill="url(#mosaic)" stroke="#3a3a3a" stroke-width=".8">DAVIDSON</text>`;
    s += `<g transform="translate(118 272) scale(.56)">
      <g mask="url(#mm)" fill="#5e8b37" stroke="#c8a46a" stroke-width="6"><path d="M0,0 A50,50 0 0 1 0,100 Z"/><path d="M105,0 A50,50 0 0 0 105,100 Z"/></g>
      <g mask="url(#mm)" fill="#7fae4a" opacity=".55">${[[10, 20], [25, 45], [12, 70], [80, 25], [92, 50], [70, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6"/>`).join('')}</g></g>`;
    // Plafond en lattes de bois + ampoules à filament
    s += `<path d="M176,96 L322,96 L346,150 L200,150 Z" fill="#e39a4b"/>`;
    for (let y = 102; y < 150; y += 8) s += `<path d="M${176 + (y - 96) * 0.44},${y} H${322 + (y - 96) * 0.44}" stroke="#c97d33" stroke-width="2"/>`;
    for (const [x, len] of [[222, 58], [252, 84], [282, 66], [312, 92]]) {
      s += `<path d="M${x},150 V${150 + len}" stroke="#2b2b2b" stroke-width="1.5"/><rect x="${x - 3}" y="${148 + len}" width="6" height="5" fill="#2b2b2b"/>
        <circle cx="${x}" cy="${160 + len}" r="13" fill="#ffd27a" opacity=".3"/><ellipse cx="${x}" cy="${159 + len}" rx="4.5" ry="7" fill="#ffb43a"/>`;
    }

    // 2. Salle de réunion jaune derrière une cloison vitrée
    s += `<rect x="330" y="122" width="16" height="318" fill="#c9ccd1"/>`;
    s += `<rect x="346" y="122" width="254" height="318" fill="#f2b632"/><rect x="346" y="380" width="254" height="60" fill="#d9c9a8"/>`;
    s += `<ellipse cx="470" cy="352" rx="70" ry="10" fill="#fafafa"/><rect x="466" y="352" width="8" height="58" fill="#e6e6e6"/>`;
    for (const [x, c] of [[400, '#7a2d4f'], [440, '#2c5d8a'], [505, '#7a2d4f'], [545, '#2c5d8a']]) {
      s += `<path d="M${x},330 h22 v28 h-22z" fill="${c}"/><path d="M${x + 2},358 v40 M${x + 20},358 v40" stroke="#8a6a4a" stroke-width="3"/>`;
    }
    s += `<rect x="346" y="122" width="254" height="318" fill="#fff" opacity=".22"/>`;
    s += `<path d="M420,122 V440 M520,122 V440" stroke="#b9bec5" stroke-width="5"/><rect x="346" y="290" width="254" height="14" fill="#fff" opacity=".55"/>`;
    s += `<path d="M360,140 l40,120 M540,150 l30,90" stroke="#fff" stroke-width="5" opacity=".35"/>`;

    // 3. Davidson Bar : mur bleu canard, poutre bois, plantes suspendues
    s += `<rect x="600" y="122" width="16" height="318" fill="#c9ccd1"/><rect x="616" y="122" width="214" height="318" fill="#1a9aa6"/>`;
    s += `<rect x="660" y="250" width="70" height="5" fill="#c9965a"/><rect x="666" y="232" width="10" height="18" fill="#d6213a"/><rect x="682" y="238" width="16" height="12" fill="#f2efe8"/><rect x="706" y="228" width="8" height="22" fill="#6b4a2b"/>`;
    s += `<rect x="616" y="150" width="214" height="30" fill="#c9965a"/>`;
    s += `<rect x="702" y="128" width="46" height="56" rx="2" fill="#171717"/>
      <g transform="translate(715 134) scale(.19)"><g mask="url(#mm)" fill="#d6213a"><path d="M0,0 A50,50 0 0 1 0,100 Z"/><path d="M105,0 A50,50 0 0 0 105,100 Z"/></g></g>
      <text x="725" y="170" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="7.5" fill="#fff">DAVIDSON</text>
      <text x="725" y="179" text-anchor="middle" font-family="Arial, sans-serif" font-size="6" fill="#fff">BAR</text>`;
    const r = rnd(5);
    for (let x = 618; x < 828; x += 9) {
      const len = 20 + r() * 50;
      for (let y = 182; y < 182 + len; y += 8) s += `<ellipse cx="${x + r() * 6 - 3}" cy="${y}" rx="${4 + r() * 3}" ry="3.5" fill="${['#4f8f2f', '#6aa83a', '#3c7a26', '#8cc54a'][Math.floor(r() * 4)]}"/>`;
    }
    for (let y = 180; y < 420; y += 7) s += `<ellipse cx="${812 + Math.sin(y / 15) * 5}" cy="${y}" rx="6" ry="4" fill="${y % 14 ? '#4f8f2f' : '#6aa83a'}"/>`;

    // 4. Open space : mur vert sauge, fenêtre intérieure à croisillons bois, planning au tableau blanc
    s += `<rect x="830" y="122" width="130" height="318" fill="#a8c2bd"/>`;
    s += `<rect x="842" y="200" width="108" height="118" fill="#cfdcd9"/><rect x="848" y="206" width="96" height="106" fill="#f3f3f0"/>`;
    s += `<rect x="858" y="220" width="76" height="54" fill="#fff" stroke="#9a9a9a"/>`;
    for (let x = 866; x < 934; x += 10) s += `<path d="M${x},220 V274" stroke="#444" stroke-width=".8"/>`;
    for (let y = 228; y < 274; y += 8) s += `<path d="M858,${y} H934" stroke="#444" stroke-width=".8"/>`;
    for (const [x, y, c] of [[870, 232, '#ff5c8a'], [890, 244, '#3aa0ff'], [910, 256, '#ffd166'], [880, 262, '#3aa0ff']]) s += `<rect x="${x}" y="${y}" width="6" height="4" fill="${c}"/>`;
    s += `<path d="M848,206 L944,312 M944,206 L848,312" stroke="#c98b4b" stroke-width="5"/><rect x="848" y="206" width="96" height="106" fill="none" stroke="#c98b4b" stroke-width="6"/>`;

    // Plinthe
    s += `<rect y="432" width="${W}" height="8" fill="#ffffff"/><rect y="440" width="${W}" height="10" fill="#e8dcc6"/>`;

    const mosaic = `<pattern id="mosaic" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="4" height="4" fill="#d6213a"/><rect x="4" width="4" height="4" fill="#3aa0ff"/>
        <rect y="4" width="4" height="4" fill="#ffd166"/><rect x="4" y="4" width="4" height="4" fill="#2a9d8f"/></pattern>
      <mask id="mm"><rect x="-5" y="-5" width="115" height="110" fill="#fff"/><circle cx="5" cy="72" r="19" fill="#000"/><circle cx="100" cy="72" r="19" fill="#000"/></mask>`;
    return svg(W, H, `0 0 ${W} ${H}`, s, mosaic);
  })();

  // Premier plan : bureaux bois à pieds en X, fauteuils noirs, poufs roses, canapé à motifs,
  // arbre en fleurs, comptoir du bar et tabourets, plante en pot blanc.
  const nearBureau = (() => {
    let s = '';
    // Bureau bois à pieds en X blancs + écran + fauteuil noir
    s += `<rect x="20" y="96" width="190" height="8" rx="1" fill="#dcb57e"/>`;
    for (const x of [34, 154]) s += `<path d="M${x},104 L${x + 42},160 M${x + 42},104 L${x},160" stroke="#f2f2f0" stroke-width="5"/>`;
    s += `<rect x="60" y="58" width="54" height="34" rx="2" fill="#18181c"/><rect x="63" y="61" width="48" height="27" fill="#5f87c9" opacity=".6"/><rect x="83" y="92" width="10" height="5" fill="#18181c"/>`;
    s += `<rect x="130" y="86" width="34" height="10" rx="1" fill="#2b2b30"/><rect x="150" y="88" width="10" height="8" fill="#e8e8e8"/>`;
    const chair = (x) => `<rect x="${x}" y="54" width="22" height="10" rx="4" fill="#1d1d22"/><rect x="${x - 2}" y="66" width="26" height="40" rx="6" fill="#1d1d22"/>
      <path d="M${x + 2},72 h18 M${x + 2},80 h18 M${x + 2},88 h18 M${x + 2},96 h18" stroke="#3a3a42" stroke-width="2"/>
      <rect x="${x - 4}" y="106" width="34" height="9" rx="3" fill="#24242a"/><rect x="${x + 9}" y="115" width="5" height="30" fill="#6d6d75"/>
      <path d="M${x - 6},156 H${x + 30}" stroke="#6d6d75" stroke-width="4"/>
      <circle cx="${x - 6}" cy="158" r="2.5" fill="#111"/><circle cx="${x + 12}" cy="158" r="2.5" fill="#111"/><circle cx="${x + 30}" cy="158" r="2.5" fill="#111"/>`;
    s += chair(222);

    // Coin accueil : fauteuil rose, pouf rose, table d'appoint et orchidée, canapé à motifs
    s += `<rect x="290" y="92" width="10" height="50" rx="4" fill="#2b2b2b"/><rect x="294" y="96" width="40" height="34" rx="10" fill="#e8aab6"/><rect x="292" y="126" width="46" height="18" rx="6" fill="#df9fac"/>
      <path d="M298,144 v16 M332,144 v16" stroke="#2b2b2b" stroke-width="3"/>`;
    s += `<path d="M352,126 h34 l-6,34 h-22z" fill="none" stroke="#1d1d1d" stroke-width="2"/><ellipse cx="369" cy="126" rx="18" ry="4" fill="#1d1d1d"/>
      <path d="M362,124 q-2,-10 4,-14 h8 q6,4 4,14z" fill="#8a8f7a"/><path d="M369,110 q-4,-20 6,-34" stroke="#5c8a3a" stroke-width="1.5" fill="none"/>
      ${[[372, 80], [380, 76], [366, 88], [378, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#e9a8c8"/>`).join('')}`;
    s += `<rect x="398" y="112" width="40" height="34" rx="14" fill="#e8aab6"/><rect x="398" y="112" width="40" height="8" rx="4" fill="#f0bcc6"/>`;
    s += `<path d="M450,100 q0,-8 10,-8 h70 q10,0 10,8 v42 h-90z" fill="url(#pied)"/><rect x="446" y="118" width="98" height="26" rx="6" fill="url(#pied)"/>
      <path d="M456,144 v14 M534,144 v14" stroke="#c9965a" stroke-width="4"/>`;

    // Arbre en fleurs dans un bac blanc
    s += `<path d="M600,160 v-38 h52 v38z" fill="#fff"/><rect x="598" y="118" width="56" height="6" fill="#f1f1f1"/>
      <path d="M626,120 q-4,-40 6,-70 M628,80 q14,-16 26,-20 M626,92 q-18,-14 -30,-14" stroke="#a46a3c" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    const r = rnd(11);
    for (let i = 0; i < 90; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 52;
      s += `<circle cx="${626 + Math.cos(a) * d * 1.1}" cy="${52 + Math.sin(a) * d * 0.75}" r="${2.5 + r() * 2.5}" fill="${['#fbf6e6', '#ffffff', '#f3e9c8', '#9bc56a'][Math.floor(r() * 4)]}"/>`;
    }

    // Comptoir du Davidson Bar + tabourets
    s += `<rect x="690" y="86" width="180" height="9" rx="1" fill="#d9ae74"/><rect x="696" y="95" width="168" height="65" fill="#6e2347"/><rect x="860" y="95" width="10" height="65" fill="#c9965a"/>`;
    for (const x of [712, 752, 792, 832]) s += `<path d="M${x},116 q14,-6 28,0 l-2,6 h-24z" fill="#f2efe8"/><path d="M${x + 4},122 l-4,38 M${x + 24},122 l4,38 M${x + 2},142 h26" stroke="#c9965a" stroke-width="3"/>`;

    // Plante en grand pot blanc
    s += `<path d="M904,160 l-4,-46 h40 l-4,46z" fill="#fff" stroke="#e6e6e6"/>`;
    for (const [dx, dy] of [[-22, -40], [-12, -56], [0, -62], [12, -54], [22, -38], [-28, -20], [28, -18]]) s += `<path d="M920,114 q${dx / 2},${dy / 2 - 8} ${dx},${dy}" stroke="#3f8f3a" stroke-width="5" fill="none" stroke-linecap="round"/>`;

    const defs = `<pattern id="pied" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#2a2a30"/><path d="M0,4 l4,-4 l4,4 l-4,4z" fill="#f2f2f2"/></pattern>`;
    return svg(960, 160, '0 0 960 160', s, defs);
  })();
  const groundBureau = svg(64, 120, '0 0 64 120', `<rect width="64" height="120" fill="#e0c497"/><rect width="64" height="5" fill="#b8955f"/>
    ${[0, 1, 2, 3, 4].map((i) => `<path d="M0,${5 + i * 23} h64" stroke="#caa877" stroke-width="1.5"/><path d="M${(i * 37) % 64},${5 + i * 23} v23" stroke="#caa877" stroke-width="1.5"/>
      <path d="M4,${14 + i * 23} q16,-3 30,0 t28,1" stroke="#d3b483" stroke-width="1" fill="none"/>`).join('')}`);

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
    'far-bureau': [960, 450, farBureau], 'near-bureau': [960, 160, nearBureau], 'ground-bureau': [64, 120, groundBureau],
    'far-ville': [480, 260, farVille], 'near-ville': [480, 160, nearVille], 'ground-ville': [64, 120, groundVille],
    'far-stade': [480, 260, farStade], 'near-stade': [480, 160, nearStade], 'ground-stade': [64, 120, groundStade],
  };
  const sizes = { chaise: [42, 48], carton: [44, 38], cafe: [38, 52], nerf: [48, 16], avion: [48, 24], pave: [46, 30], velo: [58, 38], cone: [34, 40],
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
