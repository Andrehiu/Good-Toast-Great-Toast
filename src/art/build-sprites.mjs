// Writes every sprite in src/art/sprites/ from shared shapes and the palette below.
// Run: node src/art/build-sprites.mjs. Edit here, not the .svg files.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'sprites');

// Keep in step with tokens.css.
const P = {
  ink: '#4a2f22',
  cream: '#fffaf2',
  creamDeep: '#f3e2cf',
  blush: '#ffb3b3',
  earPink: '#ffc6d0',
  shadow: '#b0705a',
  coral: '#ff9e85',
  coralDeep: '#e8735c',
  coralDark: '#c46a55',
  mint: '#b8e6d6',
  mintDeep: '#8fd1bd',
  sky: '#cfeef5',
  butter: '#fff0a0',
  jam: '#ff6f8f',
  avocado: '#9fd36b',
  cheese: '#ffd25e',
  yolk: '#ffc93c',
  gold: '#ffc93c',
  goldDeep: '#e0913a',
  steel: '#8e7c75',
  steelDark: '#6e5e58',
  panDark: '#3b3330',
  tear: '#9fd8f0',
  wood: '#e8b688',
  woodDeep: '#cf9466',
  woodDark: '#a86e45',
  woodEdge: '#f3cfa6',
  crumb: '#f8e8c4',
  crust: '#c98a4a',
  brown: '#d08a3a',
  char: '#3a2416',
};

const sprites = new Map();
const add = (name, viewBox, body) => sprites.set(name, { viewBox, body });

// ---- shared clay helpers ----
// Clay look: soft radial light from the top left, a white highlight, a contact shadow below.
const radial = (id, light, dark, cx = 0.38, cy = 0.3, r = 0.85) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`;
const linear = (id, top, bottom) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
const defs = (...g) => `<defs>${g.join('')}</defs>`;
// Highlights run at half strength (owner pick 2B): soft matte clay, not gloss.
const SHINE = 0.5;
const shine = (cx, cy, rx, ry, o = 0.45, rot = -20) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${+(o * SHINE).toFixed(3)}" transform="rotate(${rot} ${cx} ${cy})"/>`;
// Seeded random so regenerating gives identical files.
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const blur = (id, sd) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;
const ground = (cx, cy, rx, ry = rx * 0.16) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${P.shadow}" opacity=".22"/>`;
const line = (d, w, color = P.ink) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// ---- customers ----
// 200x200. Shared face anchors around (100,108); shoulders fill the bottom, which the counter hides in game.
const ANIMALS = {
  bunny: { fur: '#fbf7ff', deep: '#ddd3ee' },
  cat: { fur: '#ffd9b8', deep: '#f0ad7e' },
  bear: { fur: '#d9b38c', deep: '#b58a61' },
  frog: { fur: '#bfe6a8', deep: '#8fcb78' },
  fox: { fur: '#f6a04d', deep: '#dc7a2c' },
  owl: { fur: '#c9a98a', deep: '#a5835f' },
  panda: { fur: '#ffffff', deep: '#e2dbe4' },
};
const PANDA_BLACK = '#3a2f2b';

function face(eyes, mood, opts = {}) {
  const { eyeColor = P.ink, r = 8, mouthY = 132, brows = true } = opts;
  let s = '';
  for (const [x, y] of eyes) {
    if (mood === 'happy') {
      s += line(`M${x - r} ${y + 2}q${r} ${-r * 1.7} ${r * 2} 0`, r * 0.75, eyeColor);
    } else {
      s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${eyeColor}"/>`;
      s += `<circle cx="${x - r * 0.35}" cy="${y - r * 0.38}" r="${r * 0.34}" fill="${eyeColor === P.ink ? '#fff' : P.ink}"/>`;
    }
  }
  if (mood === 'sad' && brows) {
    const [[lx, ly], [rx, ry]] = eyes;
    s += line(`M${lx - 9} ${ly - r - 5}L${lx + 8} ${ly - r - 11}`, 4.5);
    s += line(`M${rx + 9} ${ry - r - 5}L${rx - 8} ${ry - r - 11}`, 4.5);
    s += `<path d="M${lx + 3} ${ly + r + 3}q5 8 0 11q-5-3 0-11z" fill="${P.tear}"/>`;
  }
  const m = mouthY;
  if (mood === 'happy') {
    s += `<path d="M87 ${m - 3}q13 20 26 0z" fill="${P.ink}" stroke="${P.ink}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<path d="M93 ${m + 5}q7-5 14 0q-7 5-14 0z" fill="#ff8f9c"/>`;
  } else if (mood === 'ok') {
    s += line(`M91 ${m}q9 4 18 0`, 5);
  } else {
    s += line(`M89 ${m + 5}q11-10 22 0`, 5);
  }
  return s;
}

const flower = (x, y) =>
  `<g transform="translate(${x} ${y})">` +
  [0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-7" rx="5" ry="7" fill="#ffb3c4" transform="rotate(${a})"/>`).join('') +
  `<circle r="4.5" fill="${P.yolk}"/></g>`;
const cheeks = (y = 128, dx = 40) =>
  `<ellipse cx="${100 - dx}" cy="${y}" rx="12" ry="7" fill="${P.blush}" opacity=".75"/><ellipse cx="${100 + dx}" cy="${y}" rx="12" ry="7" fill="${P.blush}" opacity=".75"/>`;

function customer(kind, mood) {
  const { fur, deep } = ANIMALS[kind];
  const g = defs(radial('f', fur, deep, 0.4, 0.32, 0.8), radial('b', fur, deep, 0.5, 0.1, 0.9));
  const shoulders = `<path d="M24 200C24 166 56 150 100 150S176 166 176 200Z" fill="url(#b)"/>`;
  const head = `<circle cx="100" cy="108" r="66" fill="url(#f)"/>`;
  const hl = shine(74, 70, 22, 12, 0.4);
  const stripes = kind === 'cat'
    ? `<path fill="${deep}" d="M80 46Q89 82 91 43Q85 44 80 46M94 43Q100 96 106 43Q100 42 94 43M109 43Q111 82 120 46Q115 44 109 43"/>`
    : '';
  let back = '';
  let front = '';
  let eyes = [[78, 106], [122, 106]];
  let fopts = {};
  let over = '';
  switch (kind) {
    case 'bunny':
      back = `<ellipse cx="72" cy="40" rx="17" ry="42" fill="url(#f)" transform="rotate(-8 72 40)"/><ellipse cx="128" cy="40" rx="17" ry="42" fill="url(#f)" transform="rotate(8 128 40)"/><ellipse cx="72" cy="44" rx="8" ry="28" fill="${P.earPink}" transform="rotate(-8 72 44)"/><ellipse cx="128" cy="44" rx="8" ry="28" fill="${P.earPink}" transform="rotate(8 128 44)"/>`;
      front = `<ellipse cx="100" cy="120" rx="6" ry="4.5" fill="#ff9fb0"/>` + cheeks();
      break;
    case 'cat':
      back = `<path d="M44 78 44 21 90 54Z" fill="url(#f)" stroke="${fur}" stroke-width="10" stroke-linejoin="round"/><path d="M156 78 156 21 110 54Z" fill="url(#f)" stroke="${fur}" stroke-width="10" stroke-linejoin="round"/><path d="M56 62 58 40 76 54Z" fill="${P.earPink}" stroke="${P.earPink}" stroke-width="4" stroke-linejoin="round"/><path d="M144 62 142 40 124 54Z" fill="${P.earPink}" stroke="${P.earPink}" stroke-width="4" stroke-linejoin="round"/>`;
      front =
        `<path d="M95 117h10l-5 6z" fill="#ff8f9c" stroke="#ff8f9c" stroke-width="3" stroke-linejoin="round"/>` +
        line('M42 118l-18-3M42 126l-18 3M158 118l18-3M158 126l18 3', 2.5, deep) +
        cheeks();
      break;
    case 'bear':
      back = `<circle cx="52" cy="56" r="22" fill="url(#f)"/><circle cx="148" cy="56" r="22" fill="url(#f)"/><circle cx="52" cy="58" r="11" fill="${deep}"/><circle cx="148" cy="58" r="11" fill="${deep}"/>`;
      front = `<ellipse cx="100" cy="128" rx="25" ry="19" fill="#f3dcc0"/><ellipse cx="100" cy="118" rx="8" ry="5.5" fill="${P.ink}"/>` + cheeks(124, 44);
      fopts = { mouthY: 134 };
      break;
    case 'frog':
      eyes = [[70, 60], [130, 60]];
      back = `<circle cx="70" cy="62" r="26" fill="url(#f)"/><circle cx="130" cy="62" r="26" fill="url(#f)"/>`;
      front =
        `<circle cx="70" cy="60" r="15" fill="#fff"/><circle cx="130" cy="60" r="15" fill="#fff"/>` +
        `<circle cx="91" cy="104" r="2.5" fill="${deep}"/><circle cx="109" cy="104" r="2.5" fill="${deep}"/>` +
        cheeks(118, 46);
      fopts = { r: 8.5, mouthY: 124 };
      break;
    case 'fox':
      back = `<path d="M40 84 44 22 90 56Z" fill="url(#f)" stroke="${fur}" stroke-width="8" stroke-linejoin="round"/><path d="M160 84 156 22 110 56Z" fill="url(#f)" stroke="${fur}" stroke-width="8" stroke-linejoin="round"/><path d="M54 66 56 38 76 56Z" fill="${P.cream}" stroke="${P.cream}" stroke-width="4" stroke-linejoin="round"/><path d="M146 66 144 38 124 56Z" fill="${P.cream}" stroke="${P.cream}" stroke-width="4" stroke-linejoin="round"/>`;
      front =
        `<path d="M36 124Q60 105 100 130Q140 105 164 124A66 66 0 0 1 36 124Z" fill="${P.cream}"/>` +
        `<ellipse cx="100" cy="122" rx="7" ry="5" fill="${P.ink}"/>` +
        // a flower tucked by the ear: high enough to show above the counter
        flower(64, 54) +
        cheeks(126, 44);
      fopts = { mouthY: 136 };
      break;
    case 'owl':
      back = `<path d="M50 66 40 26 80 48Z" fill="url(#f)" stroke="${fur}" stroke-width="8" stroke-linejoin="round"/><path d="M150 66 160 26 120 48Z" fill="url(#f)" stroke="${fur}" stroke-width="8" stroke-linejoin="round"/>`;
      eyes = [[74, 100], [126, 100]];
      front =
        `<circle cx="74" cy="100" r="23" fill="${P.cream}"/><circle cx="126" cy="100" r="23" fill="${P.cream}"/>` +
        `<path d="M92 116h16l-8 13z" fill="#f2b33d" stroke="#f2b33d" stroke-width="5" stroke-linejoin="round"/>` +
        cheeks(132, 50);
      // round reading glasses: the owl orders for friends and reads the menu out
      over = `<g fill="none" stroke="#8a5a3c" stroke-width="3.5"><circle cx="74" cy="100" r="26"/><circle cx="126" cy="100" r="26"/><path d="M98 96q2-4 4 0"/></g>`;
      fopts = { r: 10, mouthY: 142 };
      break;
    case 'panda':
      back = `<circle cx="50" cy="56" r="23" fill="${PANDA_BLACK}"/><circle cx="150" cy="56" r="23" fill="${PANDA_BLACK}"/>`;
      front =
        `<ellipse cx="76" cy="108" rx="17" ry="21" fill="${PANDA_BLACK}" transform="rotate(25 76 108)"/><ellipse cx="124" cy="108" rx="17" ry="21" fill="${PANDA_BLACK}" transform="rotate(-25 124 108)"/>` +
        `<ellipse cx="100" cy="124" rx="8" ry="5.5" fill="${PANDA_BLACK}"/>` +
        // the critic's beret
        `<path d="M51 48L72 29L116 23L150 36L144 49L94 46L59 56Z" fill="${P.coralDark}"/><circle cx="104" cy="24" r="6" fill="${P.coralDark}"/>` +
        cheeks(132, 48);
      eyes = [[78, 108], [122, 108]];
      // and a monocle, with its chain
      over = `<circle cx="122" cy="108" r="14" fill="#fff" fill-opacity=".18" stroke="${P.goldDeep}" stroke-width="3"/><path d="M135 114q8 14 4 30" fill="none" stroke="${P.goldDeep}" stroke-width="1.6"/>`;
      fopts = { eyeColor: '#fff', r: 7, mouthY: 136 };
      break;
  }
  const body = back + shoulders + head + stripes + hl + front + face(eyes, mood, fopts) + over;
  add(`customer-${kind}-${mood}`, '0 0 200 200', g + body);
}

for (const kind of Object.keys(ANIMALS)) for (const mood of ['happy', 'ok', 'sad']) customer(kind, mood);

// ---- toast stack ----
// Every toast layer shares one viewBox, TOAST_VB, so code stacks them with inset:0 and they line up.
// The slice spans 0..100; the margin leaves room for melted cheese to drip over the edge.
// One camera: everything is seen from above, lit from the top left, like the slice itself.
// Topping outlines are offsets of the slice outline (with a seeded wobble), so they follow its shoulders and dip.
const TOAST_VB = '-10 -10 120 120';
const BREAD = 'M14 98Q6 98 6 90V54C-1 46 0 22 16 12C28 4 42 4 50 10C58 4 72 4 84 12C100 22 101 46 94 54V90Q94 98 86 98Z';
// The crumb surface inside the crust: the slice scaled to 84% about its centre.
const INNER = `<path d="${BREAD}" transform="translate(8 8.5) scale(.84)"/>`;
const innerClip = `<clipPath id="in">${INNER}</clipPath>`;
const sliceClip = `<clipPath id="sl"><path d="${BREAD}"/></clipPath>`;
const inner = (attrs) => INNER.replace('<path ', `<path ${attrs} `);
const f1 = (n) => +n.toFixed(1);

// Points along an absolute path made of M, L, H, V, Q, C and Z.
function samplePath(d) {
  const tok = d.match(/[MLHVQCZ]|-?\d*\.?\d+/g);
  const pts = [];
  let i = 0, x = 0, y = 0, sx = 0, sy = 0, cmd = '';
  const n = () => +tok[i++];
  const seg = (f) => { for (let k = 1; k <= 24; k++) pts.push(f(k / 24)); };
  while (i < tok.length) {
    if (/[A-Z]/.test(tok[i])) cmd = tok[i++];
    const ax = x, ay = y;
    if (cmd === 'M') { x = sx = n(); y = sy = n(); pts.push([x, y]); cmd = 'L'; }
    else if (cmd === 'L') { const bx = n(), by = n(); seg((t) => [ax + (bx - ax) * t, ay + (by - ay) * t]); x = bx; y = by; }
    else if (cmd === 'H') { const bx = n(); seg((t) => [ax + (bx - ax) * t, ay]); x = bx; }
    else if (cmd === 'V') { const by = n(); seg((t) => [ax, ay + (by - ay) * t]); y = by; }
    else if (cmd === 'Q') {
      const cx = n(), cy = n(), bx = n(), by = n();
      seg((t) => { const u = 1 - t; return [u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]; });
      x = bx; y = by;
    } else if (cmd === 'C') {
      const c1x = n(), c1y = n(), c2x = n(), c2y = n(), bx = n(), by = n();
      seg((t) => { const u = 1 - t; return [u ** 3 * ax + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t ** 3 * bx, u ** 3 * ay + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t ** 3 * by]; });
      x = bx; y = by;
    } else if (cmd === 'Z') { seg((t) => [ax + (sx - ax) * t, ay + (sy - ay) * t]); x = sx; y = sy; cmd = ''; }
    else i++;
  }
  return pts.slice(0, -1);
}
// Evenly spaced points by arc length, so offsets and wobble don't bunch up at corners.
function resample(pts, count) {
  const len = [0];
  for (let k = 1; k <= pts.length; k++) len.push(len[k - 1] + Math.hypot(...[0, 1].map((j) => pts[k % pts.length][j] - pts[k - 1][j])));
  const total = len[pts.length], out = [];
  let k = 0;
  for (let s = 0; s < count; s++) {
    const want = (s / count) * total;
    while (len[k + 1] < want) k++;
    const a = pts[k], b = pts[(k + 1) % pts.length], t = (want - len[k]) / (len[k + 1] - len[k] || 1);
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}
const SLICE_PTS = resample(samplePath(BREAD), 144);
// Move each slice point along its outward normal by dist(x, y, t).
function offsetSlice(dist) {
  const p = SLICE_PTS, cnt = p.length;
  const cx = p.reduce((s, q) => s + q[0], 0) / cnt, cy = p.reduce((s, q) => s + q[1], 0) / cnt;
  return p.map(([x, y], k) => {
    const [ax, ay] = p[(k + cnt - 1) % cnt], [bx, by] = p[(k + 1) % cnt];
    let nx = by - ay, ny = -(bx - ax);
    const l = Math.hypot(nx, ny) || 1;
    nx /= l; ny /= l;
    if (nx * (x - cx) + ny * (y - cy) < 0) { nx = -nx; ny = -ny; }
    const d = dist(x, y, k / cnt);
    return [x + nx * d, y + ny * d];
  });
}
// Closed Catmull-Rom curve through every 4th point, written as cubic Beziers.
function smooth(pts) {
  const p = pts.filter((_, k) => k % 4 === 0), cnt = p.length;
  let d = `M${f1(p[0][0])} ${f1(p[0][1])}`;
  for (let k = 0; k < cnt; k++) {
    const p0 = p[(k + cnt - 1) % cnt], p1 = p[k], p2 = p[(k + 1) % cnt], p3 = p[(k + 2) % cnt];
    d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d + 'Z';
}
// A periodic seeded wobble around the outline, in slice units.
function wobble(amp, s) {
  seed = s;
  const waves = [2, 3, 5, 7].map((f) => ({ f, a: amp * (0.4 + rand() * 0.6) / Math.sqrt(f / 2), p: rand() * Math.PI * 2 }));
  return (t) => waves.reduce((sum, w) => sum + w.a * Math.sin(2 * Math.PI * w.f * t + w.p), 0);
}
const bump = (x, y, cx, cy, amp, w) => amp * Math.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (w * w)));
// A soft contact shadow: the shape itself, darkened, blurred, nudged away from the light.
const contact = (d, o = 0.3, dx = 1.2, dy = 2.2) => `${d.startsWith('#') ? `<use href="${d}"` : `<path d="${d}"`} fill="#6b3a1a" opacity="${o}" filter="url(#cs)" transform="translate(${dx} ${dy})"/>`;
const contactBlur = blur('cs', 1.4);

add('bread-shape', TOAST_VB, `<path d="${BREAD}" fill="currentColor"/>`);
add('bread-inner', TOAST_VB, inner('fill="currentColor"'));
// Under everything: the slice's thickness (the camera looks down at a slight tilt) and its shadow on the plate.
add(
  'bread-side',
  TOAST_VB,
  defs(blur('b', 2.6)) +
    `<path d="${BREAD}" fill="#6b3a1a" opacity=".3" filter="url(#b)" transform="translate(2 6)"/>` +
    `<path d="${BREAD}" fill="#b0743c" transform="translate(0 3.2)"/>`,
);
add(
  'bread-slice',
  TOAST_VB,
  defs(linear('c', '#dba066', P.crust), radial('m', '#fff8e6', '#f1dcae', 0.4, 0.35, 0.8)) +
    `<path d="${BREAD}" fill="url(#c)"/>` +
    inner('fill="url(#m)"'),
);
// Browning starts at the crust and moves in: a soft brown band hugging the inner edge, and the crust darkening.
add(
  'bread-brown-edge',
  TOAST_VB,
  defs(innerClip, sliceClip, blur('b', 6)) +
    `<g clip-path="url(#sl)"><path d="${BREAD}" fill="none" stroke="#8a4a1e" stroke-opacity=".55" stroke-width="18"/></g>` +
    `<g clip-path="url(#in)">${inner(`fill="none" stroke="${P.brown}" stroke-width="26" filter="url(#b)"`)}</g>`,
);
add('bread-brown-fill', TOAST_VB, defs(radial('f', '#dc9a4c', '#b8702c', 0.42, 0.38, 0.75)) + `<path d="${BREAD}" fill="url(#f)"/>`);
add(
  'bread-char',
  TOAST_VB,
  defs(sliceClip, radial('k', '#4a2e1c', '#1e120b', 0.45, 0.4, 0.75), blur('b', 4)) +
    `<path d="${BREAD}" fill="url(#k)"/>` +
    `<g clip-path="url(#sl)" opacity=".55" filter="url(#b)"><circle cx="30" cy="40" r="10" fill="#5c3a22"/><circle cx="66" cy="66" r="12" fill="#5c3a22"/></g>`,
);
// Crumb pores, tinted brown and cream so they show at every doneness.
const pores = (s, count, color, op) => {
  seed = s;
  let out = '';
  for (let k = 0; k < count; k++) {
    const x = f1(14 + rand() * 72), y = f1(16 + rand() * 76), rx = f1(1 + rand() * 2.2), ry = f1(0.7 + rand() * 1.3), r = Math.round(rand() * 180);
    out += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x} ${y})"/>`;
  }
  return `<g fill="${color}" opacity="${op}">${out}</g>`;
};
{
  seed = 12;
  let specks = '';
  for (let k = 0; k < 26; k++) specks += `<circle cx="${f1(14 + rand() * 72)}" cy="${f1(16 + rand() * 76)}" r="${f1(0.6 + rand() * 0.9)}"/>`;
  add('bread-crumb', TOAST_VB, defs(innerClip) + `<g clip-path="url(#in)">${pores(11, 46, '#7a4a22', 0.2)}<g fill="#fff8e8" opacity=".55">${specks}</g></g>`);
}
// The crumb seen where the toast is cut. A copy sits under each half, nudged so a sliver shows at the cut.
// Opaque toasted crumb with pores, and the crust as a darker lip round the edge, so a cut face ends in crust.
add(
  'bread-cutface',
  TOAST_VB,
  defs(radial('m', '#f6e2b8', '#e2c288', 0.5, 0.5, 0.7), sliceClip) +
    `<path d="${BREAD}" fill="url(#m)"/>` +
    pores(13, 40, '#a8743c', 0.3) +
    `<g clip-path="url(#sl)"><path d="${BREAD}" fill="none" stroke="#a8642c" stroke-width="11"/></g>`,
);
// Crust rim: its own light and shade, and a soft shade (not a line) where crust meets crumb.
add(
  'bread-crust',
  TOAST_VB,
  defs(`<linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#5a2e10" stop-opacity=".3"/></linearGradient>`, sliceClip, innerClip, blur('b', 1.2)) +
    `<g clip-path="url(#sl)"><path d="${BREAD}" fill="none" stroke="url(#r)" stroke-width="15"/></g>` +
    `<g clip-path="url(#in)">${inner('fill="none" stroke="#7a3f17" stroke-opacity=".18" stroke-width="3" filter="url(#b)"')}</g>`,
);
// The same grade for Pixi, as a plain translucent overlay (no blend mode): a faint light on the near side,
// warm shade toward the far edge. Clipped to the slice.
add(
  'bread-grade-mul',
  TOAST_VB,
  defs(`<radialGradient id="g" cx=".25" cy=".2" r="1.05"><stop offset="0" stop-color="#fff8e6" stop-opacity=".14"/><stop offset=".35" stop-color="#fff8e6" stop-opacity="0"/><stop offset=".75" stop-color="#8a4a1e" stop-opacity=".06"/><stop offset="1" stop-color="#6b3a1a" stop-opacity=".2"/></radialGradient>`) +
    `<path d="${BREAD}" fill="url(#g)"/>`,
);
// One warm grade over the whole assembled dish, so every layer sits in the same light (CSS blends it soft-light).
add(
  'bread-grade',
  TOAST_VB,
  defs(`<radialGradient id="g" cx=".25" cy=".2" r="1"><stop offset="0" stop-color="#fff6dc" stop-opacity=".55"/><stop offset=".45" stop-color="#fff6dc" stop-opacity="0"/><stop offset=".8" stop-color="#8a4a1e" stop-opacity=".22"/><stop offset="1" stop-color="#6b3a1a" stop-opacity=".4"/></radialGradient>`) +
    `<path d="${BREAD}" fill="url(#g)"/>`,
);

// Spreads: full-surface textures, clipped to the crumb. Code reveals them where the knife has rubbed,
// with a soft brush, so their edges fade into the bread instead of ending in a line.
function spread(kind, body) {
  add(`spread-${kind}`, TOAST_VB, defs(innerClip, blur('b', 1.5), blur('s', 3)) + `<g clip-path="url(#in)">${body}</g>`);
}
// Butter soaks in: the crumb goes golden and glossy; a few half-melted bits and pools, no flat sheet.
{
  seed = 21;
  let pools = '', bits = '';
  for (let k = 0; k < 8; k++) pools += `<ellipse cx="${f1(20 + rand() * 60)}" cy="${f1(22 + rand() * 62)}" rx="${f1(5 + rand() * 7)}" ry="${f1(3 + rand() * 4)}"/>`;
  for (let k = 0; k < 5; k++) {
    const x = f1(26 + rand() * 48), y = f1(30 + rand() * 50), r = f1(1.6 + rand() * 1.6);
    bits += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f1(r * 0.7)}" fill="#fff6c8"/><ellipse cx="${f1(x - 0.5)}" cy="${f1(y - 0.5)}" rx="${f1(r * 0.4)}" ry="${f1(r * 0.25)}" fill="#fff"/>`;
  }
  spread(
    'butter',
    inner('fill="#eed848" fill-opacity=".5" filter="url(#s)"') +
      `<g fill="#fff688" opacity=".46" filter="url(#s)">${pools}</g>` +
      `<g fill="none" stroke="#fff" stroke-linecap="round" opacity=".65" filter="url(#b)"><path d="M20 30q10-7 22-4" stroke-width="3"/><path d="M28 46q8-4 15-2" stroke-width="2"/><path d="M54 60q9-5 18-2" stroke-width="2.4"/></g>` +
      `<path d="M23 30q8-5 16-4M55 60q7-4 14-3M32 75q7 2 11 0" fill="none" stroke="#fffde2" opacity=".7" stroke-width="2" stroke-linecap="round"/>` +
      bits,
  );
}
// Jam pools thicker and darker toward the middle, thins out at the edges; seeds and a wet highlight.
{
  seed = 31;
  let seeds = '';
  for (let k = 0; k < 22; k++) {
    const x = f1(18 + rand() * 64), y = f1(20 + rand() * 68);
    seeds += `<ellipse cx="${x}" cy="${y}" rx="1.2" ry=".75" fill="${k % 3 ? '#ffd98a' : '#7a1430'}" opacity=".85" transform="rotate(${Math.round(rand() * 180)} ${x} ${y})"/>`;
  }
  spread(
    'jam',
    defs(`<radialGradient id="j" cx=".52" cy=".55" r=".55"><stop offset="0" stop-color="#c2183f" stop-opacity=".97"/><stop offset=".6" stop-color="#e0325a" stop-opacity=".85"/><stop offset="1" stop-color="#f06a86" stop-opacity=".5"/></radialGradient>`) +
      inner('fill="url(#j)"') +
      `<g fill="#9e1236" opacity=".3" filter="url(#s)"><ellipse cx="54" cy="58" rx="18" ry="14"/></g>` +
      seeds +
      `<g fill="none" stroke="#fff" stroke-linecap="round" opacity=".55" filter="url(#b)"><path d="M24 30q10-6 20-3" stroke-width="3"/><path d="M30 44q6-3 12-1" stroke-width="2"/></g>`,
  );
}
// Avocado: a mash with chunks sunk into it; each chunk lit from the top left, its foot buried in mash.
{
  seed = 41;
  let chunks = '';
  const tones = ['#b6e08a', '#9ccd68', '#c9ea9c', '#8cc65a'];
  for (let k = 0; k < 22; k++) {
    const x = 16 + rand() * 68, y = 18 + rand() * 72, r = 3 + rand() * 4, rot = Math.round(rand() * 180);
    // shadow, chunk, highlight, then mash covering its foot; the shadow and light stay fixed to the top-left light
    chunks +=
      `<g transform="translate(${f1(x)} ${f1(y)})"><ellipse cx=".9" cy="1.4" rx="${f1(r)}" ry="${f1(r * 0.72)}" fill="#4f8a2e" opacity=".35"/>` +
      `<ellipse rx="${f1(r)}" ry="${f1(r * 0.72)}" fill="${tones[k % 4]}" transform="rotate(${rot})"/>` +
      `<ellipse cx="${f1(-r * 0.3)}" cy="${f1(-r * 0.3)}" rx="${f1(r * 0.4)}" ry="${f1(r * 0.22)}" fill="#fff" opacity=".35"/>` +
      `<ellipse cx=".3" cy="${f1(r * 0.55)}" rx="${f1(r * 1.05)}" ry="${f1(r * 0.35)}" fill="#94c862"/></g>`;
  }
  let pepper = '';
  for (let k = 0; k < 14; k++) pepper += `<circle cx="${f1(18 + rand() * 64)}" cy="${f1(20 + rand() * 68)}" r=".8"/>`;
  spread('avocado', inner('fill="#94c862" fill-opacity=".95"') + `<g fill="#6fa844" opacity=".3" filter="url(#s)"><ellipse cx="40" cy="50" rx="16" ry="10"/><ellipse cx="66" cy="72" rx="12" ry="8"/></g>` + chunks + `<g fill="#3a2e22" opacity=".65">${pepper}</g>`);
}

// Cheese. The fresh slice is a square laid on; melted, its outline follows the slice, sits just inside the crust,
// and only drips over the crust where it overhangs. Three seeded variants so two plates aren't clones.
const VARIANTS = { a: 51, b: 52, c: 53 };
add(
  'cheese-slice',
  TOAST_VB,
  defs(linear('c', '#ffe48f', '#f7c548'), contactBlur) +
    `<g transform="rotate(-4 50 56)">${contact('M17 20H83Q88 20 88 25V87Q88 92 83 92H17Q12 92 12 87V25Q12 20 17 20Z')}` +
    `<rect x="12" y="20" width="76" height="72" rx="5" fill="url(#c)"/>` +
    `<g fill="#eab43a"><circle cx="24" cy="62" r="4"/><circle cx="70" cy="30" r="3"/><circle cx="46" cy="84" r="5"/><circle cx="80" cy="68" r="2.5"/></g>` +
    shine(32, 28, 14, 3, 0.9, 0) +
    `</g>`,
);
function cheeseOutline(s) {
  const w = wobble(1.6, s);
  seed = s + 100;
  const drips = Array.from({ length: 3 + Math.floor(rand() * 2) }, () => {
    const side = rand();
    // drips hang off the lower sides and the bottom edge
    const at = side < 0.6 ? [12 + rand() * 76, 98] : side < 0.8 ? [6, 62 + rand() * 28] : [94, 62 + rand() * 28];
    return { at, amp: 6 + rand() * 6, w: 3.5 + rand() * 2.5 };
  });
  const sag = { at: [rand() < 0.5 ? 10 : 90, 80], amp: 3, w: 16 };
  return smooth(offsetSlice((x, y, t) => -3.5 + w(t) + [...drips, sag].reduce((sum, b) => sum + bump(x, y, b.at[0], b.at[1], b.amp, b.w), 0)));
}
const YOLK = [52, 50];
function cheese(name, s, yolkHole) {
  const hole = yolkHole ? `M${YOLK[0] + 13} ${YOLK[1]}a13 13 0 1 0 -26 0a13 13 0 1 0 26 0Z` : '';
  const d = cheeseOutline(s) + hole;
  seed = s + 200;
  // fixed, staggered spots (never a level pair near the top, which reads as eyes), jittered per variant
  const dimples = [[24, 62, 5], [70, 30, 3.5], [46, 84, 6], [80, 68, 3]].map(([x, y, r]) => `<ellipse cx="${f1(x + rand() * 4 - 2)}" cy="${f1(y + rand() * 4 - 2)}" rx="${r}" ry="${f1(r * 0.6)}"/>`).join('');
  let body =
    defs(`<path id="o" d="${d}" fill-rule="evenodd" clip-rule="evenodd"/>`, radial('c', '#fff1b8', '#f6c95a', 0.42, 0.38, 0.8), contactBlur, blur('e', 2.2), `<clipPath id="k"><use href="#o"/></clipPath>`) +
    contact('#o') +
    `<use href="#o" fill="url(#c)"/>` +
    // thinner, slightly deeper colour toward the melted edge; a colour change, not a line
    `<g clip-path="url(#k)"><use href="#o" fill="none" stroke="#e39a26" stroke-opacity=".45" stroke-width="5" filter="url(#e)"/>` +
    `<g fill="#eca832" opacity=".45" filter="url(#e)">${dimples}</g>`;
  if (yolkHole) {
    // cheese bulges up around the yolk: a lit rim on the top-left side, shade on the far side
    body +=
      `<circle cx="${YOLK[0]}" cy="${YOLK[1]}" r="17" fill="none" stroke="#fff4c0" stroke-opacity=".7" stroke-width="5" filter="url(#e)" transform="translate(-1.5 -1.5)"/>` +
      `<circle cx="${YOLK[0]}" cy="${YOLK[1]}" r="19" fill="none" stroke="#c98624" stroke-opacity=".4" stroke-width="4" filter="url(#e)" transform="translate(1.5 2)"/>`;
  }
  body += `</g>`;
  // the cheese's edge shades the yolk inside the hole
  if (yolkHole) body += `<circle cx="${YOLK[0] + 1}" cy="${YOLK[1] + 1.5}" r="13" fill="none" stroke="#6b3a1a" stroke-opacity=".25" stroke-width="2.4" filter="url(#e)"/>`;
  body += shine(30, 30, 13, 3.5, 0.9, -12);
  add(name, TOAST_VB, body);
}
for (const [v, s] of Object.entries(VARIANTS)) {
  cheese(`cheese-melted-${v}`, s, false);
  cheese(`cheese-on-egg-${v}`, s, true);
}

// ---- toaster ----
// Body 160x120. The dial sits on the cream disc at (52,74), r 18. The lever runs in the groove at x 140, y 34 to 84.
add(
  'toaster-body',
  '0 0 160 120',
  defs(radial('t', '#ffc0ad', P.coralDeep, 0.35, 0.25, 0.95)) +
    ground(78, 112, 64) +
    `<rect x="30" y="104" width="16" height="10" rx="5" fill="${P.coralDark}"/><rect x="110" y="104" width="16" height="10" rx="5" fill="${P.coralDark}"/>` +
    `<path d="M8 30L19 9H137L148 30V102L142 108H14L8 102Z" fill="url(#t)" stroke="#b75340" stroke-width="2"/><path d="M9 30L20 10H136L147 30Z" fill="#ffcfaf"/><path d="M10 30H146" stroke="#fff4dc" stroke-width="3"/><path d="M10 97H146V102L142 107H14L10 102Z" fill="#ae5145"/><path d="M15 35V92" stroke="#fff" stroke-width="3" opacity=".35"/>` +
    `<rect x="28" y="12" width="42" height="12" rx="3" fill="${P.coralDark}"/><rect x="86" y="12" width="42" height="12" rx="3" fill="${P.coralDark}"/>` +
    `<rect x="32" y="14" width="34" height="5" rx="2.5" fill="#8f4434"/><rect x="90" y="14" width="34" height="5" rx="2.5" fill="#8f4434"/>` +
    `<rect x="136" y="30" width="8" height="58" rx="4" fill="${P.coralDark}" opacity=".55"/>` +
    `<circle cx="52" cy="74" r="22" fill="${P.cream}"/><circle cx="52" cy="74" r="22" fill="none" stroke="${P.coralDark}" stroke-opacity=".25" stroke-width="3"/>` +
    `<circle cx="92" cy="66" r="5" fill="${P.cream}" opacity=".8"/><circle cx="108" cy="66" r="5" fill="${P.cream}" opacity=".55"/><circle cx="124" cy="66" r="5" fill="${P.cream}" opacity=".3"/>` +
    line('M88 80H125M88 85H125M88 90H125', 2, P.coralDark),
);
// 40x40 knob, rotate about its centre.
add(
  'toaster-dial',
  '0 0 40 40',
  defs(radial('d', '#ffffff', '#f0d8c4', 0.4, 0.35, 0.8)) +
    `<circle cx="20" cy="21" r="17" fill="${P.coralDark}" opacity=".3"/><circle cx="20" cy="19" r="17" fill="url(#d)"/>` +
    `<rect x="17.5" y="4" width="5" height="15" rx="2.5" fill="${P.coralDark}"/>`,
);
// 32x24 handle; its centre sits on the groove.
add(
  'toaster-lever',
  '0 0 32 24',
  defs(radial('l', '#ffffff', '#ecd6c2', 0.4, 0.3, 0.9)) +
    `<rect x="2" y="5" width="28" height="17" rx="8.5" fill="${P.coralDark}" opacity=".35"/><rect x="2" y="2" width="28" height="17" rx="8.5" fill="url(#l)"/>` +
    shine(10, 7, 5, 2, 0.8, 0),
);

// ---- eggs ----
const EGG_WHITE = 'M50 8C74 6 92 22 90 44C93 66 78 90 52 90C26 93 8 76 10 52C6 28 26 9 50 8Z';
const EGG_LOOK = {
  frying: { white: '#fff8ec', op: 0.8, edge: 'none', ew: 0, yolk: '#ffe07a', deep: '#f2b51c' },
  ready: { white: '#fffdf7', op: 1, edge: 'none', ew: 0, yolk: '#ffcb45', deep: '#ec8612' },
  crispy: { white: '#fffaf0', op: 1, edge: '#c98a4a', ew: 7, yolk: '#ffc23a', deep: '#e47f12' },
  burnt: { white: '#d9cfc0', op: 1, edge: '#4a3022', ew: 9, yolk: '#d8962e', deep: '#9a5e1c' },
};
function eggArt(state, white, cx, cy) {
  const look = EGG_LOOK[state];
  let s = defs(radial('y', look.yolk, look.deep, 0.35, 0.3, 0.9), `<clipPath id="w"><path d="${white}"/></clipPath>`);
  s += `<path d="${white}" fill="${look.white}" fill-opacity="${look.op}"/>`;
  if (look.ew) s += `<path d="${white}" fill="none" stroke="${look.edge}" stroke-width="${look.ew * 2}" clip-path="url(#w)" stroke-dasharray="${state === 'crispy' ? '9 3' : 'none'}"/>`;
  // raw white: translucent warm white with a wet sheen, not grey
  if (state === 'frying') s += shine(36, 30, 16, 6, 1.2) + `<circle cx="28" cy="40" r="4" fill="#fff" opacity=".8"/><circle cx="70" cy="70" r="3" fill="#fff" opacity=".8"/><circle cx="34" cy="68" r="2.5" fill="#fff" opacity=".8"/>`;
  if (state === 'burnt') s += `<circle cx="30" cy="66" r="5" fill="#4a3022" opacity=".5"/><circle cx="74" cy="34" r="4" fill="#4a3022" opacity=".5"/>`;
  s += `<circle cx="${cx}" cy="${cy + 2}" r="18" fill="${P.shadow}" opacity=".15"/><circle cx="${cx}" cy="${cy}" r="18" fill="url(#y)"/>`;
  if (state !== 'burnt') s += shine(cx - 6, cy - 6, 6, 3.5, 0.9);
  return s;
}
const egg = (state) => add(`egg-${state}`, '0 0 100 100', eggArt(state, EGG_WHITE, 52, 47));
// On toast the white spreads toward the crust: an inset of the slice with a wobble. Two variants.
// The yolk sits at YOLK in every variant, so cheese-on-egg's hole lines up.
function toastEgg(state, v, s) {
  const look = EGG_LOOK[state];
  const w = wobble(3, s);
  const d = smooth(offsetSlice((x, y, t) => -10.5 + w(t)));
  let b = defs(`<path id="o" d="${d}"/>`, radial('y', look.yolk, look.deep, 0.35, 0.3, 0.9), radial('w', '#ffffff', state === 'burnt' ? look.white : '#e6d8bf', 0.42, 0.38, 0.62), contactBlur, blur('e', 1.6), `<clipPath id="k"><use href="#o"/></clipPath>`);
  b += contact('#o', 0.26);
  b += `<use href="#o" fill="url(#w)"/>`;
  b += `<g clip-path="url(#k)">`;
  // the white is thicker in the middle and thins to a translucent, slightly golden edge
  b += `<use href="#o" fill="none" stroke="#c9a670" stroke-opacity=".35" stroke-width="5" filter="url(#e)"/>`;
  if (look.ew) b += `<use href="#o" fill="none" stroke="${look.edge}" stroke-width="${look.ew * 1.6}" stroke-opacity=".9" filter="url(#e)"${state === 'crispy' ? ' stroke-dasharray="7 3"' : ''}/>`;
  if (state === 'burnt') b += `<circle cx="30" cy="68" r="6" fill="#4a3022" opacity=".45" filter="url(#e)"/><circle cx="74" cy="32" r="5" fill="#4a3022" opacity=".45" filter="url(#e)"/>`;
  // the yolk's shadow on the white
  b += `<circle cx="${YOLK[0] + 1.2}" cy="${YOLK[1] + 2}" r="17.5" fill="#8a6a3a" opacity=".22" filter="url(#e)"/></g>`;
  b += `<circle cx="${YOLK[0]}" cy="${YOLK[1]}" r="17" fill="url(#y)"/>`;
  if (state !== 'burnt') b += shine(YOLK[0] - 6, YOLK[1] - 6, 6, 3.5, 0.9);
  add(`topping-egg-${state}-${v}`, TOAST_VB, b);
}
for (const st of ['ready', 'crispy', 'burnt']) for (const [v, s] of [['a', 61], ['b', 62]]) toastEgg(st, v, s);
// A whole egg to crack, and a half shell (use two, one mirrored).
add('egg-whole', '0 0 60 70', defs(radial('e', '#ffffff', '#ecd9bf', 0.38, 0.28, 0.85)) + `<ellipse cx="30" cy="38" rx="25" ry="30" fill="url(#e)"/>` + shine(21, 24, 7, 4, 0.9));
add('egg-shell', '0 0 60 40', defs(linear('e', '#fff8ee', '#ead6bb')) + `<path d="M5 8 12 14 19 6 26 14 33 6 40 14 47 6 55 10C57 26 46 38 30 38C14 38 3 26 5 8Z" fill="url(#e)"/><path d="M8 12 12 16 19 9 26 16 33 9 40 16 47 9 52 12" fill="none" stroke="#f0d2a8" stroke-width="1.5"/>`);
for (const s of ['frying', 'ready', 'crispy', 'burnt']) egg(s);

// Carton, 120x100: lid folded back, six eggs in two rows.
{
  let s = defs(linear('c', '#dcecf6', '#a9c7da'), radial('e', '#ffffff', '#f2e6d4', 0.38, 0.28, 0.85));
  s += ground(60, 94, 54);
  s += `<path d="M14 30Q14 14 30 14H90Q106 14 106 30Z" fill="#bcd6e6"/>`;
  const eggAt = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="16" fill="url(#e)"/>` + shine(x - 4, y - 6, 4, 2.5, 0.8);
  for (const x of [32, 60, 88]) s += eggAt(x, 38);
  s += `<rect x="8" y="40" width="104" height="50" rx="5" fill="url(#c)"/>`;
  for (const x of [32, 60, 88]) s += eggAt(x, 52);
  s += `<path d="M8 62H112" stroke="#93b5ca" stroke-width="3" opacity=".6"/>`;
  s += `<path d="M18 70q14 14 28 0q14 14 28 0q14 14 28 0" fill="none" stroke="#93b5ca" stroke-width="3" opacity=".6"/>`;
  add('carton', '0 0 120 100', s);
}

// Stove, 200x120: two burners at (55,52) and (145,52), r 38. Pans go on them.
{
  let s = defs(linear('s', '#a8968e', P.steel));
  s += ground(100, 114, 94);
  s += `<rect x="4" y="6" width="192" height="104" rx="6" fill="url(#s)"/>`;
  s += `<rect x="4" y="92" width="192" height="18" rx="4" fill="${P.steelDark}"/>`;
  for (const x of [55, 145]) {
    s += `<circle cx="${x}" cy="52" r="38" fill="${P.steelDark}"/><circle cx="${x}" cy="52" r="26" fill="none" stroke="#ff8a5c" stroke-width="3" opacity=".55"/><circle cx="${x}" cy="52" r="14" fill="none" stroke="#ff8a5c" stroke-width="3" opacity=".55"/>`;
  }
  for (const x of [80, 120]) s += `<circle cx="${x}" cy="101" r="6" fill="${P.cream}"/><rect x="${x - 1.5}" y="96" width="3" height="6" rx="1.5" fill="${P.steelDark}"/>`;
  s += shine(30, 16, 18, 4, 0.18, 0);
  add('stove', '0 0 200 120', s);
}

// Pan, 100x100: bowl centre (50,48), inner r 34. An egg sprite at 72% fits inside.
add(
  'pan',
  '0 0 100 100',
  defs(radial('p', '#4e4440', '#2a2320', 0.4, 0.35, 0.8)) +
    `<rect x="70" y="76" width="30" height="12" rx="3" fill="#c98f63" transform="rotate(40 70 76)"/>` +
    `<circle cx="50" cy="48" r="44" fill="#75645e"/><circle cx="50" cy="48" r="36" fill="url(#p)"/>` +
    shine(36, 30, 14, 5, 0.12),
);

// ---- counter items ----
// Bread bin, 120x110: roll-top lid, a slice peeking out.
{
  let s = defs(linear('b', '#fff8ee', '#ecd5b6'), linear('l', '#f2c79c', '#dba477'));
  s += ground(60, 104, 56);
  s += `<path d="${BREAD}" transform="translate(34 6) scale(.52)" fill="#f8e8c4" stroke="#d9a668" stroke-width="7"/>`;
  s += `<rect x="6" y="36" width="108" height="66" rx="5" fill="url(#b)"/>`;
  s += `<path d="M6 54Q6 26 34 26H86Q114 26 114 54Z" fill="url(#l)"/>`;
  s += `<rect x="48" y="44" width="24" height="7" rx="3.5" fill="#c98f63"/>`;
  s += `<path d="${BREAD}" transform="translate(48 66) scale(.24)" fill="#ecba6e"/>`;
  s += shine(28, 36, 14, 4, 0.5, 0);
  add('bin-bread', '0 0 120 110', s);
}

// Spread tubs, 100x100: open pot showing the spread, an icon on the front.
function tub(kind, body, deep, spread, spreadDeep, icon) {
  let s = defs(linear('t', body, deep), radial('s', '#ffffff', spread, 0.4, 0.3, 0.9));
  s += ground(50, 94, 42);
  s += `<path d="M9 30H91L84 89L80 92H20L16 89Z" fill="url(#t)"/>`;
  s += `<path d="M7 36L14 17H86L93 36V43H7Z" fill="${deep}"/><path d="M13 36L18 21H82L87 36Z" fill="url(#s)"/><path d="M8 37H92" stroke="#fffaf2" stroke-width="3"/>`;
  s += line('M34 31q10-8 18 0t16-2', 3, spreadDeep);
  s += `<path d="M30 47H70V79H30Z" fill="${P.cream}"/>` + icon;
  s += shine(22, 50, 4, 14, 0.4, 8);
  add(`tub-${kind}`, '0 0 100 100', s);
}
tub('butter', '#fff6cc', '#f0d77a', P.butter, '#f2d65c', `<rect x="40" y="55" width="20" height="14" rx="3" fill="${P.butter}" stroke="#e8c84a" stroke-width="2"/>`);
tub('jam', '#ffc2cf', '#f08aa2', P.jam, '#d94f6a', `<path d="M50 74C40 68 40 58 44 56Q50 54 50 58Q50 54 56 56C60 58 60 68 50 74Z" fill="${P.jam}"/><path d="M45 54l5-5 5 5" fill="none" stroke="#5fb06a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
tub('avocado', '#d9f0c2', '#a8d68a', P.avocado, '#79b24a', `<path d="M50 50C58 50 60 60 60 64C60 72 56 76 50 76C44 76 40 72 40 64C40 60 42 50 50 50Z" fill="${P.avocado}" stroke="#5f9a3a" stroke-width="2"/><circle cx="50" cy="66" r="5" fill="#a0673a"/>`);

// Cheese wedge, 100x80.
add(
  'cheese',
  '0 0 100 80',
  defs(linear('c', '#ffe48f', '#f5c443')) +
    ground(52, 74, 44) +
    `<path d="M8 40 78 14Q92 12 92 26V62Q92 70 84 70H16Q8 70 8 62Z" fill="url(#c)" stroke="#f5c443" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M8 40 78 14Q92 12 92 26V34Q60 40 8 40Z" fill="#fff0b8"/>` +
    `<circle cx="30" cy="60" r="6" fill="#e9ad2e"/><circle cx="66" cy="44" r="3.5" fill="#e9ad2e"/><circle cx="78" cy="62" r="4.5" fill="#e9ad2e"/><circle cx="50" cy="66" r="2.5" fill="#e9ad2e"/>`,
);

// Butter knife, 100x100, lying diagonally.
add(
  'knife',
  '0 0 100 100',
  defs(linear('k', '#ffffff', '#c9d6dc'), linear('h', '#ffb19c', P.coralDeep)) +
    ground(50, 92, 38, 4) +
    `<g transform="rotate(-38 50 50)"><path d="M6 44H58V58H14Q6 58 6 52Z" fill="url(#k)" stroke="#b7c6cd" stroke-width="2" stroke-linejoin="round"/>` +
    `<rect x="56" y="41" width="40" height="20" rx="4" fill="url(#h)"/><circle cx="66" cy="51" r="2.5" fill="${P.cream}"/><circle cx="86" cy="51" r="2.5" fill="${P.cream}"/>` +
    shine(30, 47, 18, 1.6, 0.9, 0) +
    `</g>`,
);

// Plate, 150x104: the toast sits on the inner well, centre (75,48).
add(
  'plate',
  '0 0 150 104',
  defs(radial('p', '#ffffff', '#e6efec', 0.5, 0.4, 0.7)) +
    `<ellipse cx="75" cy="56" rx="72" ry="46" fill="${P.shadow}" opacity=".18"/>` +
    `<ellipse cx="75" cy="50" rx="72" ry="46" fill="url(#p)"/>` +
    `<ellipse cx="75" cy="50" rx="52" ry="32" fill="none" stroke="#dfe9e5" stroke-width="3"/>` +
    shine(40, 22, 16, 4, 0.8, -12),
);

// ---- scenes ----
// The counter bar, top edge at y 220. scene-counter includes it; scene-counter-bar is the same bar alone,
// to draw in front of the customer so they stand behind the counter.
function counterBar(dy) {
  let s = `<g transform="translate(0 ${-dy})">`;
  s += `<rect y="226" width="844" height="164" fill="url(#bar)"/>`;
  s += `<rect y="220" width="844" height="16" rx="8" fill="${P.woodEdge}"/>`;
  s += `<g stroke="${P.woodDark}" stroke-width="3" opacity=".3">` + Array.from({ length: 11 }, (_, i) => `<path d="M${40 + i * 80} 252V390"/>`).join('') + `</g>`;
  s += `<g fill="none" stroke="${P.woodDark}" stroke-width="2" stroke-linecap="round" opacity=".1">` + Array.from({ length: 10 }, (_, i) => `<path d="M${64 + i * 80} ${270 + (i % 3) * 30}q8 14 0 28t0 28"/>`).join('') + `</g>`;
  s += `<rect y="236" width="844" height="8" fill="${P.woodDark}" opacity=".25"/>`;
  return s + '</g>';
}
// Counter screen, 844x390 at phone size; scales with xMidYMax slice. Counter top edge at y 226 (58%).
{
  let s = defs(
    linear('w', '#ffe8da', '#ffd0bd'),
    linear('bar', P.wood, P.woodDeep),
    linear('sk', '#cfeef5', '#eaf8f2'),
    `<pattern id="d" width="44" height="44" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="3" fill="#fff" opacity=".35"/><circle cx="33" cy="33" r="3" fill="#ffb8a0" opacity=".28"/></pattern>`,
  );
  s += `<rect width="844" height="390" fill="url(#w)"/><rect width="844" height="226" fill="url(#d)"/>`;
  // window with hills and a cloud
  s += `<rect x="380" y="62" width="400" height="148" rx="22" fill="${P.cream}"/>`;
  s += `<rect x="394" y="76" width="372" height="120" rx="12" fill="url(#sk)"/>`;
  s += `<path d="M394 160Q470 128 560 150T766 142V184Q766 196 754 196H406Q394 196 394 184Z" fill="#bfe2b5"/>`;
  s += `<path d="M394 176Q500 156 620 172T766 166V184Q766 196 754 196H406Q394 196 394 184Z" fill="#a8d6a0"/>`;
  s += `<g fill="#fff" opacity=".9"><circle cx="470" cy="104" r="14"/><circle cx="490" cy="98" r="18"/><circle cx="512" cy="106" r="12"/><rect x="458" y="104" width="64" height="14" rx="7"/></g>`;
  s += `<circle cx="700" cy="104" r="16" fill="#ffe08a"/>`;
  s += `<rect x="574" y="76" width="12" height="120" fill="${P.cream}"/>`;
  s += `<rect x="370" y="204" width="420" height="12" rx="6" fill="#f3dccb"/>`;
  // a potted sprout on the sill
  s += `<path d="M730 204l-4-22h28l-4 22z" fill="${P.coral}"/><path d="M740 182c-2-12-12-16-18-12 4 8 10 10 18 12zM740 182c2-14 12-18 18-14-4 9-10 12-18 14z" fill="#8fd18a"/>`;
  // hanging lamp
  s += `<path d="M260 0v40" stroke="${P.coralDark}" stroke-width="3"/><path d="M232 62Q232 38 260 38T288 62Z" fill="${P.coral}"/><circle cx="260" cy="64" r="7" fill="#fff4c2"/>`;
  s += counterBar(0);
  sprites.set('scene-counter', { viewBox: '0 0 844 390', body: s, aspect: 'xMidYMax slice' });
}

// Counter bar alone, 844x170: the slice of scene-counter from y 220 down. Place it over the customer, bottom-aligned.
sprites.set('scene-counter-bar', { viewBox: '0 0 844 170', body: defs(linear('bar', P.wood, P.woodDeep)) + counterBar(220), aspect: 'xMidYMax slice' });

// Kitchen wall, 400x390 tile: repeat across x. Counter top edge at y 144 (37%), matching the kitchen layout.
{
  let s = defs(linear('w', '#fbe2d2', '#f7d3bf'), linear('t', P.woodEdge, P.wood));
  s += `<rect width="400" height="144" fill="url(#w)"/>`;
  s += `<g fill="#fff" opacity=".45">`;
  for (let y = 12; y < 132; y += 40) for (let x = (y / 40) % 2 ? 0 : 20; x < 400; x += 40) s += `<rect x="${x + 3}" y="${y}" width="34" height="34" rx="8"/>`;
  s += `</g>`;
  s += `<rect y="138" width="400" height="12" fill="#c98f63"/><rect y="138" width="400" height="4" fill="#e0ad80"/>`;
  s += `<rect y="150" width="400" height="240" fill="url(#t)"/>`;
  s += `<g stroke="${P.woodDeep}" stroke-width="2" opacity=".55">` + [214, 284, 354].map((y) => `<path d="M0 ${y}H400"/>`).join('') + `</g>`;
  s += `<g fill="none" stroke="${P.woodDark}" stroke-width="1.6" stroke-linecap="round" opacity=".16">` + [[40, 180], [230, 250], [120, 320], [310, 186], [350, 330]].map(([x, y]) => `<path d="M${x} ${y}q22-6 44 0t44 0"/>`).join('') + `</g>`;
  sprites.set('kitchen-wall', { viewBox: '0 0 400 390', body: s, aspect: 'none' });
}

// ---- cooking effects ----
// Toaster glow over toaster-body (same 160x120 box): warm light rising from the slots while it toasts.
add('toaster-glow', '0 0 160 120', defs(blur('g', 4)) + `<g filter="url(#g)" fill="#ffb347"><rect x="28" y="8" width="42" height="14" rx="7"/><rect x="86" y="8" width="42" height="14" rx="7"/></g><g fill="#ffe08a"><rect x="32" y="13" width="34" height="5" rx="2.5"/><rect x="90" y="13" width="34" height="5" rx="2.5"/></g>`);
// Three steam wisps, 40x80; motion.css floats and fades them.
add('steam', '0 0 40 80', `<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"><path d="M10 74q-6-10 0-20t0-20"/><path d="M22 78q-6-12 0-24t0-26t0-20" opacity=".8"/><path d="M33 72q-5-9 0-18t0-18"/></g>`);
// One toast crumb, 10x10.
add('crumb', '0 0 10 10', `<path d="M2 5 4 2 8 3 9 6 6 9 3 8Z" fill="${P.crust}"/><path d="M4 4 6 4 6 6Z" fill="#f1d7a6"/>`);

// ---- ui bits ----
// Order ticket, 60x90: code writes the order on it.
add(
  'ticket',
  '0 0 60 90',
  `<path d="M4 4H56V82L50 76 44 82 38 76 32 82 26 76 20 82 14 76 8 82 4 78Z" fill="${P.shadow}" opacity=".2" transform="translate(1 3)"/>` +
    `<path d="M4 4H56V82L50 76 44 82 38 76 32 82 26 76 20 82 14 76 8 82 4 78Z" fill="${P.cream}"/>` +
    `<rect x="4" y="4" width="52" height="10" fill="${P.coral}"/>` +
    `<g stroke="${P.creamDeep}" stroke-width="3" stroke-linecap="round"><path d="M12 28H48M12 40H48M12 52H38"/></g>`,
);

// Recipe book, 80x100.
add(
  'book',
  '0 0 80 100',
  defs(linear('b', P.coral, P.coralDeep)) +
    ground(42, 96, 36) +
    `<rect x="12" y="10" width="62" height="82" rx="8" fill="${P.cream}" stroke="${P.creamDeep}" stroke-width="2"/>` +
    `<rect x="6" y="6" width="62" height="82" rx="10" fill="url(#b)"/>` +
    `<rect x="6" y="6" width="12" height="82" rx="6" fill="${P.coralDark}" opacity=".45"/>` +
    `<path d="${BREAD}" transform="translate(26 26) scale(.32)" fill="#ecba6e" stroke="${P.cream}" stroke-width="8"/>` +
    `<rect x="38" y="37" width="10" height="7" rx="1.5" fill="${P.butter}" transform="rotate(-8 43 40)"/>` +
    `<path d="M54 6V30L58 26 62 30V6Z" fill="${P.mintDeep}"/>` +
    `<rect x="24" y="68" width="32" height="5" rx="2.5" fill="${P.cream}" opacity=".7"/>`,
);

// Star, 40x40, rounded points.
add(
  'star',
  '0 0 40 40',
  defs(radial('s', '#fff1a8', P.goldDeep, 0.4, 0.3, 0.9)) +
    `<path d="M20 4 24.7 14.2 35.6 15.3 27.4 22.6 29.7 33.4 20 27.8 10.3 33.4 12.6 22.6 4.4 15.3 15.3 14.2Z" fill="url(#s)" stroke="url(#s)" stroke-width="5" stroke-linejoin="round"/>` +
    shine(15, 14, 4, 2.2, 0.7, -30),
);

// Hands-on ingredients. The empty board is state 0, each cut adds one coin.
{
  const shelf = '0 0 100 100';
  const strokes = (d, colour, width, opacity = 1) =>
    `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/>`;
  add('honey-jar', shelf,
    defs(linear('glass', '#fffdf5', P.sky), radial('nectar', '#ffdf4b', '#ee8519')) +
    '<rect x="10" y="30" width="66" height="64" rx="17" fill="url(#glass)" stroke="#91bfc1" stroke-width="3"/>' +
    '<rect x="15" y="42" width="56" height="47" rx="12" fill="url(#nectar)"/>' +
    '<rect x="12" y="23" width="61" height="11" rx="5" fill="#d6f1ee" stroke="#91bfc1" stroke-width="3"/>' +
    '<path d="M29 66l7-12h14l7 12-7 12H36Z" fill="#fff3be"/>' +
    strokes('M23 51v17', '#fff', 5, .7) +
    '<g transform="rotate(35 70 32)">' + strokes('M70 4v37', P.woodDark, 8) +
    strokes('M70 4v30', P.woodEdge, 4) + strokes('M70 38v15', '#ba641b', 22) +
    strokes('M57 36h26M56 45h28M60 54h20', '#ffbe37', 6) + '</g>');
  const ribbon = 'M24 36Q91 8 70 29L27 57Q14 69 42 60L73 49Q90 44 72 59L35 80';
  add('spread-honey', TOAST_VB,
    strokes(ribbon, '#d87804', 13, .25) + strokes(ribbon, '#ffed00', 10, .6) +
    strokes('M24 32Q42 24 54 22M32 49l24-16M45 55l24-9M44 69l16-9', '#fffdc9', 3, .88));
  add('honey-drip', '0 0 24 36',
    defs(radial('drop', '#fff257', '#ef8c17')) +
    '<path d="M9 3Q12-2 15 3C15 14 22 17 22 24a10 10 0 0 1-20 0C2 17 9 14 9 3" fill="url(#drop)"/>' +
    shine(8, 22, 2, 5, 1, 22));

  const coin = '<g id="coin"><circle r="13" fill="#fff1b0" stroke="#d5984c" stroke-width="2"/>' +
    '<path d="M0 0v-6M0 0l5 3M0 0l-5 3" stroke="#dcb272" stroke-width="3"/></g>';
  const coins = points => defs(coin) + points.map(([x, y]) => `<use href="#coin" x="${x}" y="${y}"/>`).join('');
  const cuts = [[79, 73], [51, 73], [23, 73], [23, 45], [51, 45], [79, 45]];
  for (let n = 0; n <= 6; n++) {
    const fruit = 'M16 23Q37 59 81 29';
    const cut = [0, 20, 32, 43, 56, 68][n];
    const banana = n === 6 ? '' :
      defs(`<clipPath id="part"><rect x="${cut}" width="100" height="100"/></clipPath>`) +
      '<g clip-path="url(#part)">' +
      strokes('M78 33l7-14', P.woodDark, 7) + strokes(fruit, '#d99829', 22) +
      strokes(fruit, '#ffdb44', 18) + strokes('M17 20Q36 51 78 29', '#fff5ab', 5) + '</g>' +
      (n ? `<ellipse cx="${cut}" cy="${[0, 28, 37, 41, 41, 37][n]}" rx="5" ry="10" fill="#ffefb2" stroke="#d69940" stroke-width="2"/>` : '');
    add(`banana-board-${n}`, shelf,
      '<rect x="3" y="6" width="94" height="88" rx="13" fill="#efbe8a" stroke="#ad7048" stroke-width="4"/>' +
      strokes('M16 15h41M69 15h10', P.woodEdge, 4) + banana + coins(cuts.slice(0, n)));
  }
  add('spread-banana', TOAST_VB, coins([[27, 39], [44, 32], [62, 32], [76, 46], [64, 63], [45, 72]]));

  add('cheese-grater', shelf,
    defs(linear('tin', '#fffaf4', '#afc3ce')) +
    '<rect x="34" y="7" width="32" height="24" rx="9" stroke="#db7456" stroke-width="9" fill="none"/>' +
    '<path d="M23 23H72L90 88H11Z" fill="#8194a5" stroke="#62778c" stroke-width="3"/>' +
    '<path d="M23 23H58L67 88H11Z" fill="url(#tin)"/>' +
    strokes('M32 35h1M46 35h1M26 48h1M39 48h1M52 48h1M32 61h1M46 61h1M25 74h1M39 74h1M53 74h1', '#596878', 8) +
    strokes('M10 89h80', '#dc7658', 10));
  const shreds = [
    'M28 30l14 6M50 29l-6 14M58 37l12-7M32 43l-4 13M40 51l16-4M62 43l7 11M40 59l-6 9M48 65l10-8M63 63l9 8M44 73l12-2',
    'M19 47l17-10M68 48l9-13M25 62l8 14M45 22l-5 25M55 75l23-17',
    'M20 38l6 14M49 20l22 4M22 71l8-10M79 54l-2 18M39 82l24-6M20 59l1 16M76 37l4 14',
  ];
  const curls = [
    'M20 42l8 3M66 76l-8 5M46 23l8-2M75 40l-6-6',
    'M18 55l12 4M37 79l7 5M70 28l9 4M60 69l4 8M32 25l-6 9',
    'M25 71l-5-8M78 49l-11 4M53 88l10-5M18 30l4 8M35 33l4-9M73 68l8-9',
  ];
  let pile = '';
  for (const [i, density] of ['light', 'half', 'full'].entries()) {
    pile += strokes(shreds[i], '#c98a2c', i ? 6 : 7, i ? .025 : .25) +
      strokes(shreds[i], i ? '#f7e353' : '#f6f160', 6, i ? .09 : 1) +
      strokes(shreds[i], '#fbe08a', 3, i ? .1 : .12) +
      strokes(curls[i], '#c98a2c', 6, .7) + strokes(curls[i], '#f6c453', 5) +
      '<g transform="translate(-.5 -1)">' + strokes(curls[i], '#fbe08a', 2) + '</g>';
    add('spread-cheese-' + density, TOAST_VB, pile);
  }

  const flesh = '<path d="M0-29C-11-29-19-3-19 9a19 19 0 0 0 38 0C19-3 11-29 0-29Z" fill="url(#f)" stroke="#528544" stroke-width="4"/>';
  const green = defs(radial('f', '#f0f492', P.avocado, .5, .64, .55));
  add('avocado-half', shelf, green + defs(radial('pit', '#ce8551', '#783d2e')) +
    '<g transform="translate(48 50) rotate(20) scale(1.55)">' + flesh +
    '<circle cy="8" r="13" fill="url(#pit)"/>' + shine(-5, 2, 5, 3, .8) + '</g>');
  const half = flesh + '<ellipse cy="8" rx="11" ry="12" fill="#9fbf52"/>';
  add('spread-avocado-halves', TOAST_VB, green +
    '<g transform="translate(35 45) rotate(-18)">' + half + '</g>' +
    '<g transform="translate(67 57) rotate(22)">' + half + '</g>');
  add('spread-avocado-chunky', TOAST_VB,
    defs(radial('m', '#daef92', '#79b84c')) +
    '<g fill="url(#m)" stroke="#629b41" stroke-width="2">' +
    [[30, 38], [53, 32], [70, 44], [29, 62], [49, 54], [64, 69], [44, 76]].map(([x, y], i) =>
      `<path transform="translate(${x} ${y}) rotate(${i * 53})" d="M-12-5Q-6-16 9-10Q17-4 10 11Q-13 16-12-5"/>`).join('') +
    '</g>');
}

// ---- write ----
// Prefix ids per sprite so sprites inlined into one page never clash.
function finish(name, { viewBox, body, aspect }) {
  const scoped = body.replace(/id="(\w+)"/g, `id="${name}-$1"`).replace(/url\(#(\w+)\)/g, `url(#${name}-$1)`).replace(/href="#(\w+)"/g, `href="#${name}-$1"`);
  const par = aspect ? ` preserveAspectRatio="${aspect}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${par}>${scoped}</svg>\n`;
}

mkdirSync(OUT, { recursive: true });
let total = 0;
for (const [name, sprite] of sprites) {
  const svg = finish(name, sprite);
  total += Buffer.byteLength(svg);
  writeFileSync(join(OUT, `${name}.svg`), svg);
}
console.log(`${sprites.size} sprites, ${(total / 1024).toFixed(1)} KB`);

