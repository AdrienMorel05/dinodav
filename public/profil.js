// Personnages de profil (regard vers la droite). À charger juste après art.js : remplace les dessins de Nicolas et Aurore.
// Même cadre que art.js : 40 x 70, viewBox -34 -112 68 119, pieds à y = 0.
(function () {
  // Angles en degrés depuis la verticale, positifs vers l'avant. Jambe : [cuisse, flexion du genou] ; bras : [bras, flexion du coude]
  const A = { front: [34, 14], back: [-20, 42], stance: [-3, 8], swing: [24, 88] };
  const D = { front: [47, 34], back: [-19, 38], stance: [-4, 16], swing: [46, 100] };
  const run = { lean: 9, shift: 2 };
  const dash = { lean: 33, shift: -1, armN: [-48, 0], armF: [-60, 0] }; // bras tendus en arrière
  const POSES = {
    'run-0': { ...run, near: A.front, far: A.back, armN: [-42, 75], armF: [30, 80] },
    'run-1': { ...run, near: A.stance, far: A.swing, armN: [-12, 75], armF: [4, 75] },
    'run-2': { ...run, near: A.back, far: A.front, armN: [30, 80], armF: [-42, 75] },
    'run-3': { ...run, near: A.swing, far: A.stance, armN: [4, 75], armF: [-12, 75] },
    'dash-0': { ...dash, near: D.front, far: D.back },
    'dash-1': { ...dash, near: D.stance, far: D.swing },
    'dash-2': { ...dash, near: D.back, far: D.front },
    'dash-3': { ...dash, near: D.swing, far: D.stance },
    jump: { lean: 8, shift: 2, near: [58, 78], far: [-12, 48], armN: [125, 15], armF: [-55, 30] },
  };
  const polar = ([x, y], len, deg) => [x + len * Math.sin(deg * Math.PI / 180), y + len * Math.cos(deg * Math.PI / 180)];
  const dark = (hex, k) => '#' + hex.slice(1).match(/../g).map((c) => Math.round(parseInt(c, 16) * k).toString(16).padStart(2, '0')).join('');
  const line = (pts, color, w) => `<polyline points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  function draw(l, p) {
    const woman = l.hairStyle === 'carre';
    const dy = l.legExtra || 0, half = (38 + dy) / 2, hip = [0, -41 - dy];
    const joints = ([thigh, knee]) => { const k = polar(hip, half, thigh); return { k, a: polar(k, half, thigh - knee), shin: thigh - knee }; };
    const leg = (pose, k) => {
      const j = joints(pose), shoe = dark(l.shoes, k);
      return `<g transform="translate(${j.a}) rotate(${-j.shin})"><path d="M-3.4,-2 h6 q5.6,1.6 6,5 h-12z" fill="${shoe}" stroke="${shoe}" stroke-width="1" stroke-linejoin="round"/></g>
        ${line([hip, j.k, polar(j.k, half - 1.5, j.shin)], dark(l.pants, k), woman ? 8.2 : 7.6)}`;
    };
    const sleeve = l.jacket || l.top, w = l.slim ? 5.4 : 6.6;
    const arm = ([a, flex], k) => {
      const s = [-0.5, -64], e = polar(s, 12, a), h = polar(e, 12, a + flex);
      return (l.shortSleeves
        ? line([s, e, h], dark(l.skin, k), w - 1.4) + line([s, polar(s, 9, a)], dark(sleeve, k), w + 1)
        : line([s, e, polar(e, 10, a + flex)], dark(sleeve, k), w))
        + `<circle cx="${h[0]}" cy="${h[1]}" r="${l.slim ? 2.7 : 3.1}" fill="${dark(l.skin, k)}"/>`;
    };
    const torso = woman
      ? `<path d="M-5.6,-39 C-7.4,-50 -7.6,-60 -5.4,-67 Q-3,-71 1.5,-70.5 Q6,-69 7.2,-60 Q7.6,-50 5.6,-39 Z" fill="${l.top}"/>
         <path d="M1,-70.5 q4,.6 4.6,5 q-3.4,-.6 -4.6,-5z" fill="${l.skin}"/>
         <path d="M1.5,-70 Q5.5,-62 6.6,-53" stroke="#E25D9B" stroke-width="1.5" fill="none"/>
         <rect x="4.6" y="-53" width="4.4" height="7" rx="1" fill="#fff" stroke="#bbb" stroke-width=".5"/><rect x="5.5" y="-51.4" width="2.6" height="1.4" fill="#B62181"/>`
      : `<path d="M-7.4,-38 C-9,-50 -9,-61 -6.6,-67 Q-4,-71 2,-70.5 Q7.4,-69 8.6,-60 Q9,-50 7.2,-38 Z" fill="${l.jacket}"/>
         <path d="M1.5,-70.6 Q7,-69.6 8.4,-61.5 L8.6,-54 Q3.6,-61 1.5,-70.6z" fill="${l.shirt}"/>
         <path d="M1.2,-70.6 Q3.4,-60 8.6,-53.4" stroke="#4a5075" stroke-width="1.3" fill="none"/>`;
    const pelvis = `<rect x="${woman ? -5.8 : -7.2}" y="-44" width="${woman ? 11.6 : 14.2}" height="7.5" rx="3" fill="${l.pants}"/>`;
    // Tête de profil : nez et menton vers l'avant, un seul œil, une oreille
    const skull = `<path d="M-11.5,-83 C-11.5,-98 11,-98 11.2,-85 L14.3,-80.4 Q14.6,-78.8 11.6,-78.6 L11.3,-75 Q10.6,-69.8 4,-69.6 Q-11.5,-69.6 -11.5,-83z" fill="${l.skin}"/>`;
    const eye = `<ellipse cx="7" cy="-82" rx="1.4" ry="1.8" fill="#1b1b1b"/><path d="M4.6,-86 q2.6,-1.4 5,0" stroke="${woman ? l.hair : '#7d746b'}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      <path d="M7.4,-74.6 q2,.8 3.8,-.4" stroke="${l.lips || '#7a3b2a'}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
    const head = woman
      ? `<path d="M2,-96 C-15,-98 -15.5,-83 -15,-76 Q-16,-69 -19,-65.5 Q-10,-62 -4,-67 L0,-80z" fill="${l.hair}"/>${skull}
         <path d="M11.4,-86.5 C10.5,-99 -13.8,-100.5 -13.8,-81 Q-13.6,-70 -15,-66 Q-7,-64.5 -3.6,-69.5 Q-1.4,-74 -2,-80 Q4,-84 5.4,-91 Q8,-89 11.4,-86.5z" fill="${l.hair}"/>
         <path d="M-8,-92.5 q5,-4 11,-2.6" stroke="#fff" stroke-opacity=".2" stroke-width="1.1" fill="none"/>
         <circle cx="5.4" cy="-77.6" r="2" fill="#E25D9B" opacity=".3"/><circle cx="-1" cy="-74.5" r="1.1" fill="#d8b25a"/>${eye}`
      : `${skull}
         <path d="M-3.6,-79 L-.6,-79 Q1,-75.6 6,-77 Q9,-78.4 11.6,-77.6 L11.3,-75 Q10.8,-68.8 4,-68.8 Q-3.6,-69 -5,-74z" fill="${l.beard}"/>
         <path d="M10.6,-88.6 C9.4,-98.4 -13,-99.5 -12.6,-81 Q-12.2,-76 -9.6,-73.6 L-6,-76 L-5.4,-82 L-1.6,-82.6 L-.4,-87.4 Q5,-90.6 10.6,-88.6z" fill="${l.hair}"/>
         <path d="M-7,-93 q6,-3.4 12,-.8" stroke="#fff" stroke-opacity=".25" stroke-width="1.1" fill="none"/>
         <ellipse cx="-3.4" cy="-79.6" rx="2.3" ry="3.2" fill="${dark(l.skin, 0.93)}"/>${eye}`;
    const up = `rotate(${p.lean} 0 ${-41 - dy}) translate(0 ${-dy})`;
    const neck = `<path d="M-4,-66 L-3.5,-74 h7 L4.5,-67z" fill="${dark(l.skin, 0.92)}"/>`;
    // Le pied le plus bas touche toujours le sol ; la tête se redresse pour regarder devant
    const ground = -3.4 - Math.max(joints(p.near).a[1], joints(p.far).a[1]);
    const body = `<g transform="translate(${p.shift} ${ground.toFixed(1)})">
      <g transform="${up}">${arm(p.armF, 0.78)}</g>${leg(p.far, 0.72)}${leg(p.near, 1)}
      <g transform="${up}">${pelvis}${neck}${torso}<g transform="rotate(${-p.lean * 0.7} 0 -70)">${head}</g>${arm(p.armN, 1)}</g></g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="70" viewBox="-34 -112 68 119">${body}</svg>`;
  }

  for (const [id, look] of Object.entries(window.ART.characters)) {
    for (const [pose, p] of Object.entries(POSES)) {
      window.ART.assets[`${id}-${pose}`] = { w: 40, h: 70, uri: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(draw(look, p)) };
    }
  }
})();
