// GÃ©nÃ¨re le logo Dav Rush (style titre de jeu arcade), en SVG autonomes avec la police Figtree 800 embarquÃ©e.
// Usage : node tools/logo.js  ->  public/assets/brand/
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '../public/assets/brand');
const font = fs.readFileSync(path.join(__dirname, '../public/assets/fonts/figtree-800.woff2')).toString('base64');
const C = { primary: '#B62181', dark: '#131033', pink: '#F29BC4', rose: '#E25D9B', violet: '#4B2A7B' };

const defs = `<style>@font-face{font-family:'DavRushLogo';font-weight:800;src:url(data:font/woff2;base64,${font}) format('woff2');}
text{font-family:'DavRushLogo','Figtree',system-ui,sans-serif;font-weight:800;}</style>
<linearGradient id="g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${C.violet}"/><stop offset=".5" stop-color="${C.primary}"/><stop offset="1" stop-color="${C.pink}"/></linearGradient>
<linearGradient id="gh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.primary}"/><stop offset="1" stop-color="${C.pink}"/></linearGradient>
<mask id="bm" maskContentUnits="userSpaceOnUse"><rect x="-5" y="-5" width="115" height="110" fill="#fff"/><circle cx="5" cy="72" r="19" fill="#000"/><circle cx="100" cy="72" r="19" fill="#000"/></mask>`;

// Papillon Davidson (105 x 100)
const butterfly = (t) => `<g transform="${t}" fill="url(#g)"><g mask="url(#bm)"><path d="M0,0 A50,50 0 0 1 0,100 Z"/><path d="M105,0 A50,50 0 0 0 105,100 Z"/></g></g>`;

// Texte avec relief arcade : copies dÃ©calÃ©es en violet sous le texte
const extruded = (attrs, label, depth = 9, step = 0.5) => {
  let s = '';
  for (let d = depth; d > 0; d -= step) s += `<text ${attrs} fill="${C.violet}" transform="translate(${d} ${d})">${label}</text>`;
  return s;
};

const speedLines = (x, y) => `<g fill="${C.rose}">
  <rect x="${x}" y="${y}" width="44" height="8" rx="4"/>
  <rect x="${x + 12}" y="${y + 20}" width="30" height="8" rx="4" opacity=".7"/>
  <rect x="${x}" y="${y + 40}" width="20" height="8" rx="4" opacity=".45"/></g>`;

// Logo empilÃ© (DAV / RUSH), pour fond sombre ; rushColor sert aussi pour la version claire
const stacked = (rushColor, tagColor, withTag = true) => `
  <g transform="skewX(-10) translate(40 0)">
    ${extruded('x="150" y="112" text-anchor="middle" font-size="104"', 'DAV')}
    ${extruded('x="150" y="208" text-anchor="middle" font-size="96"', 'RUSH')}
    <text x="150" y="112" text-anchor="middle" font-size="104" fill="url(#gh)" stroke="#fff" stroke-width="3" paint-order="stroke">DAV</text>
    <text x="150" y="208" text-anchor="middle" font-size="96" fill="${rushColor}">RUSH</text>
  </g>
  ${speedLines(0, 146)}
  ${butterfly('translate(280 16) rotate(18) scale(.4)')}
  ${withTag ? `<text x="165" y="244" text-anchor="middle" font-size="15" fill="${tagColor}" letter-spacing="5">DU BUREAU AU STADE</text>` : ''}`;

// Logo horizontal (une ligne), pour en-tÃªtes
const horizontal = (rushColor) => `
  ${speedLines(0, 22)}
  <g transform="skewX(-10) translate(66 0)">
    ${extruded('x="0" y="64" font-size="66"', 'DAV RUSH', 6, 0.5)}
    <text x="0" y="64" font-size="66" fill="url(#gh)">DAV</text>
    <text x="154" y="64" font-size="66" fill="${rushColor}">RUSH</text>
  </g>
  ${butterfly('translate(396 2) rotate(18) scale(.26)')}`;

const files = {
  'logo-dav-rush.svg': [330, 256, stacked('#fff', C.pink)],
  'logo-dav-rush-clair.svg': [330, 256, stacked(C.dark, C.primary)],
  'logo-dav-rush-horizontal.svg': [440, 84, horizontal('#fff')],
  'logo-dav-rush-horizontal-clair.svg': [440, 84, horizontal(C.dark)],
  'icone-dav-rush.svg': [512, 512, `<rect width="512" height="512" rx="112" fill="${C.dark}"/>
    <g transform="translate(36 104) scale(1.32)">${stacked('#fff', C.pink, false)}</g>`],
};
for (const [name, [w, h, body]] of Object.entries(files)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Dav Rush"><defs>${defs}</defs>${body}</svg>\n`;
  fs.writeFileSync(path.join(OUT, name), svg);
  console.log(name);
}
