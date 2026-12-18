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
  steel: '#6b5a55',
  steelDark: '#4a3c38',
  panDark: '#3b3330',
  tear: '#9fd8f0',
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
const shine = (cx, cy, rx, ry, o = 0.45, rot = -20) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" transform="rotate(${rot} ${cx} ${cy})"/>`;
const ground = (cx, cy, rx, ry = rx * 0.16) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${P.shadow}" opacity=".22"/>`;
const line = (d, w, color = P.ink) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// ---- customers ----
// 200x200. Head centre (100,108) r 66; shoulders fill the bottom, which the counter hides in game.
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

const cheeks = (y = 128, dx = 40) =>
  `<ellipse cx="${100 - dx}" cy="${y}" rx="12" ry="7" fill="${P.blush}" opacity=".75"/><ellipse cx="${100 + dx}" cy="${y}" rx="12" ry="7" fill="${P.blush}" opacity=".75"/>`;

function customer(kind, mood) {
  const { fur, deep } = ANIMALS[kind];
  const g = defs(radial('f', fur, deep, 0.4, 0.32, 0.8), radial('b', fur, deep, 0.5, 0.1, 0.9));
  const shoulders = `<path d="M24 200C24 166 56 150 100 150S176 166 176 200Z" fill="url(#b)"/>`;
  const head = `<circle cx="100" cy="108" r="66" fill="url(#f)"/>`;
  const hl = shine(74, 70, 22, 12, 0.4);
  let back = '';
  let front = '';
  let eyes = [[78, 106], [122, 106]];
  let fopts = {};
  switch (kind) {
    case 'bunny':
      back = `<ellipse cx="72" cy="40" rx="17" ry="42" fill="url(#f)" transform="rotate(-8 72 40)"/><ellipse cx="128" cy="40" rx="17" ry="42" fill="url(#f)" transform="rotate(8 128 40)"/><ellipse cx="72" cy="44" rx="8" ry="28" fill="${P.earPink}" transform="rotate(-8 72 44)"/><ellipse cx="128" cy="44" rx="8" ry="28" fill="${P.earPink}" transform="rotate(8 128 44)"/>`;
      front = `<ellipse cx="100" cy="120" rx="6" ry="4.5" fill="#ff9fb0"/>` + cheeks();
      break;
    case 'cat':
      back = `<path d="M44 78 50 26 90 54Z" fill="url(#f)" stroke="${fur}" stroke-width="10" stroke-linejoin="round"/><path d="M156 78 150 26 110 54Z" fill="url(#f)" stroke="${fur}" stroke-width="10" stroke-linejoin="round"/><path d="M56 62 58 40 76 54Z" fill="${P.earPink}" stroke="${P.earPink}" stroke-width="4" stroke-linejoin="round"/><path d="M144 62 142 40 124 54Z" fill="${P.earPink}" stroke="${P.earPink}" stroke-width="4" stroke-linejoin="round"/>`;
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
        `<path d="M36 118Q60 112 100 140Q140 112 164 118Q160 172 100 174Q40 172 36 118Z" fill="${P.cream}"/>` +
        `<ellipse cx="100" cy="122" rx="7" ry="5" fill="${P.ink}"/>` +
        `<path d="M50 168Q100 186 150 168L148 186Q100 200 52 186Z" fill="#7fc8b4"/>` +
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
      fopts = { r: 10, mouthY: 142 };
      break;
    case 'panda':
      back = `<circle cx="50" cy="56" r="23" fill="${PANDA_BLACK}"/><circle cx="150" cy="56" r="23" fill="${PANDA_BLACK}"/>`;
      front =
        `<ellipse cx="76" cy="108" rx="17" ry="21" fill="${PANDA_BLACK}" transform="rotate(25 76 108)"/><ellipse cx="124" cy="108" rx="17" ry="21" fill="${PANDA_BLACK}" transform="rotate(-25 124 108)"/>` +
        `<ellipse cx="100" cy="124" rx="8" ry="5.5" fill="${PANDA_BLACK}"/>` +
        // critic's beret and bow tie
        `<path d="M58 52Q64 24 104 26Q146 28 146 50Q120 40 58 52Z" fill="${P.coralDark}"/><circle cx="104" cy="24" r="6" fill="${P.coralDark}"/>` +
        `<path d="M100 164l-22-11v22zM100 164l22-11v22z" fill="${P.coralDark}" stroke="${P.coralDark}" stroke-width="4" stroke-linejoin="round"/><circle cx="100" cy="164" r="6" fill="${P.coralDeep}"/>` +
        cheeks(132, 48);
      eyes = [[78, 108], [122, 108]];
      fopts = { eyeColor: '#fff', r: 7, mouthY: 136 };
      break;
  }
  const body = back + shoulders + head + hl + front + face(eyes, mood, fopts);
  add(`customer-${kind}-${mood}`, '0 0 200 200', g + body);
}

for (const kind of Object.keys(ANIMALS)) for (const mood of ['happy', 'ok', 'sad']) customer(kind, mood);

// ---- bread ----
// 100x100. Crown wider than the body, like a sandwich loaf slice. Code tints currentColor by doneness.
const BREAD = 'M14 98Q6 98 6 90V54C-1 46 0 22 16 12C28 4 42 4 50 10C58 4 72 4 84 12C100 22 101 46 94 54V90Q94 98 86 98Z';
add('bread-shape', '0 0 100 100', `<path d="${BREAD}" fill="currentColor"/>`);
add(
  'bread-crust',
  '0 0 100 100',
  defs(`<clipPath id="c"><path d="${BREAD}"/></clipPath>`) +
    `<g clip-path="url(#c)"><path d="${BREAD}" fill="none" stroke="#7a3f17" stroke-opacity=".38" stroke-width="12"/>` +
    `<path d="M0 86H100V100H0Z" fill="#7a3f17" opacity=".1"/></g>` +
    shine(28, 24, 12, 6, 0.35),
);

// Small toast faces, 40x24, ink with a cream halo so they read on burnt bread too.
function toastFace(mood) {
  const halo = (s) => s.replace(/stroke="[^"]+"/g, 'stroke="#fff6e8"').replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${+w + 2.6}"`).replace(/fill="#4a2f22"/g, 'fill="#fff6e8"');
  let s = '';
  if (mood === 'happy') s += line('M7 11q4-5 8 0M25 11q4-5 8 0', 2.6);
  else s += `<circle cx="11" cy="10" r="2.8" fill="${P.ink}" stroke="${P.ink}" stroke-width=".1"/><circle cx="29" cy="10" r="2.8" fill="${P.ink}" stroke="${P.ink}" stroke-width=".1"/>`;
  if (mood === 'happy') s += `<path d="M15 15q5 7 10 0z" fill="${P.ink}" stroke="${P.ink}" stroke-width="2" stroke-linejoin="round"/>`;
  else if (mood === 'ok') s += line('M16 17q4 2 8 0', 2.4);
  else s += line('M15 19q5-5 10 0', 2.4);
  const cheek = `<ellipse cx="5" cy="16" rx="3.4" ry="2" fill="${P.blush}" opacity=".8"/><ellipse cx="35" cy="16" rx="3.4" ry="2" fill="${P.blush}" opacity=".8"/>`;
  add(`face-${mood}`, '0 0 40 24', halo(s) + cheek + s);
}
for (const m of ['happy', 'ok', 'sad']) toastFace(m);

// ---- toaster ----
// Body 160x120. The dial sits on the cream disc at (52,74), r 18. The lever runs in the groove at x 140, y 34 to 84.
add(
  'toaster-body',
  '0 0 160 120',
  defs(radial('t', '#ffc0ad', P.coralDeep, 0.35, 0.25, 0.95)) +
    ground(78, 112, 64) +
    `<rect x="30" y="104" width="16" height="10" rx="5" fill="${P.coralDark}"/><rect x="110" y="104" width="16" height="10" rx="5" fill="${P.coralDark}"/>` +
    `<rect x="8" y="14" width="140" height="94" rx="34" fill="url(#t)"/>` +
    `<rect x="28" y="12" width="42" height="12" rx="6" fill="${P.coralDark}"/><rect x="86" y="12" width="42" height="12" rx="6" fill="${P.coralDark}"/>` +
    `<rect x="32" y="14" width="34" height="5" rx="2.5" fill="#8f4434"/><rect x="90" y="14" width="34" height="5" rx="2.5" fill="#8f4434"/>` +
    `<rect x="136" y="30" width="8" height="58" rx="4" fill="${P.coralDark}" opacity=".55"/>` +
    `<circle cx="52" cy="74" r="22" fill="${P.cream}"/><circle cx="52" cy="74" r="22" fill="none" stroke="${P.coralDark}" stroke-opacity=".25" stroke-width="3"/>` +
    `<circle cx="92" cy="66" r="5" fill="${P.cream}" opacity=".8"/><circle cx="108" cy="66" r="5" fill="${P.cream}" opacity=".55"/><circle cx="124" cy="66" r="5" fill="${P.cream}" opacity=".3"/>` +
    shine(40, 34, 20, 8, 0.45),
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
function egg(state) {
  const look = {
    frying: { white: '#f4f1ea', op: 0.62, edge: 'none', ew: 0, yolk: '#ffd64a', deep: '#f2b51c' },
    ready: { white: '#fffdf7', op: 1, edge: 'none', ew: 0, yolk: P.yolk, deep: '#f29e1c' },
    crispy: { white: '#fffaf0', op: 1, edge: '#c98a4a', ew: 7, yolk: '#ffbe32', deep: '#e8901c' },
    burnt: { white: '#d9cfc0', op: 1, edge: '#4a3022', ew: 9, yolk: '#d8962e', deep: '#9a5e1c' },
  }[state];
  let s = defs(radial('y', '#fff1a8', look.deep, 0.35, 0.3, 0.9), `<clipPath id="w"><path d="${EGG_WHITE}"/></clipPath>`);
  s += `<path d="${EGG_WHITE}" fill="${look.white}" fill-opacity="${look.op}"/>`;
  if (look.ew) s += `<path d="${EGG_WHITE}" fill="none" stroke="${look.edge}" stroke-width="${look.ew * 2}" clip-path="url(#w)" stroke-dasharray="${state === 'crispy' ? '9 3' : 'none'}"/>`;
  if (state === 'frying') s += `<circle cx="28" cy="40" r="4" fill="#fff" opacity=".8"/><circle cx="70" cy="70" r="3" fill="#fff" opacity=".8"/><circle cx="34" cy="68" r="2.5" fill="#fff" opacity=".8"/>`;
  if (state === 'burnt') s += `<circle cx="30" cy="66" r="5" fill="#4a3022" opacity=".5"/><circle cx="74" cy="34" r="4" fill="#4a3022" opacity=".5"/>`;
  s += `<circle cx="52" cy="47" r="18" fill="url(#y)"/>`;
  if (state !== 'burnt') s += shine(46, 41, 6, 3.5, 0.75);
  add(`egg-${state}`, '0 0 100 100', s);
}
for (const s of ['frying', 'ready', 'crispy', 'burnt']) egg(s);

// Carton, 120x100: lid folded back, six eggs in two rows.
{
  let s = defs(linear('c', '#dcecf6', '#a9c7da'), radial('e', '#ffffff', '#f2e6d4', 0.38, 0.28, 0.85));
  s += ground(60, 94, 54);
  s += `<path d="M14 30Q14 14 30 14H90Q106 14 106 30Z" fill="#bcd6e6"/>`;
  const eggAt = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="16" fill="url(#e)"/>` + shine(x - 4, y - 6, 4, 2.5, 0.8);
  for (const x of [32, 60, 88]) s += eggAt(x, 38);
  s += `<rect x="8" y="40" width="104" height="50" rx="14" fill="url(#c)"/>`;
  for (const x of [32, 60, 88]) s += eggAt(x, 52);
  s += `<path d="M8 62H112" stroke="#93b5ca" stroke-width="3" opacity=".6"/>`;
  s += `<path d="M18 70q14 14 28 0q14 14 28 0q14 14 28 0" fill="none" stroke="#93b5ca" stroke-width="3" opacity=".6"/>`;
  add('carton', '0 0 120 100', s);
}

// Stove, 200x120: two burners at (55,52) and (145,52), r 38. Pans go on them.
{
  let s = defs(linear('s', '#82706a', P.steel));
  s += ground(100, 114, 94);
  s += `<rect x="4" y="6" width="192" height="104" rx="22" fill="url(#s)"/>`;
  s += `<rect x="4" y="92" width="192" height="18" rx="9" fill="${P.steelDark}"/>`;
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
    `<rect x="70" y="76" width="30" height="12" rx="6" fill="#c98f63" transform="rotate(40 70 76)"/>` +
    `<circle cx="50" cy="48" r="44" fill="#5a4b46"/><circle cx="50" cy="48" r="36" fill="url(#p)"/>` +
    shine(36, 30, 14, 5, 0.12),
);

// ---- counter items ----
// Bread bin, 120x110: roll-top lid, a slice peeking out.
{
  let s = defs(linear('b', '#fff8ee', '#ecd5b6'), linear('l', '#f2c79c', '#dba477'));
  s += ground(60, 104, 56);
  s += `<path d="${BREAD}" transform="translate(34 6) scale(.52)" fill="#f8e8c4" stroke="#d9a668" stroke-width="7"/>`;
  s += `<rect x="6" y="36" width="108" height="66" rx="16" fill="url(#b)"/>`;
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
  s += `<path d="M10 30H90L84 84Q83 92 74 92H26Q17 92 16 84Z" fill="url(#t)"/>`;
  s += `<ellipse cx="50" cy="30" rx="42" ry="13" fill="${deep}"/><ellipse cx="50" cy="31" rx="36" ry="10" fill="url(#s)"/>`;
  s += line('M34 31q10-8 18 0t16-2', 3, spreadDeep);
  s += `<circle cx="50" cy="62" r="16" fill="${P.cream}"/>` + icon;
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
    `<circle cx="34" cy="54" r="6" fill="#e9ad2e"/><circle cx="62" cy="50" r="4" fill="#e9ad2e"/><circle cx="76" cy="60" r="5" fill="#e9ad2e"/><circle cx="50" cy="64" r="3" fill="#e9ad2e"/>`,
);

// Butter knife, 100x100, lying diagonally.
add(
  'knife',
  '0 0 100 100',
  defs(linear('k', '#ffffff', '#c9d6dc'), linear('h', '#ffb19c', P.coralDeep)) +
    ground(50, 92, 38, 4) +
    `<g transform="rotate(-38 50 50)"><path d="M6 44H58V58H14Q6 58 6 52Z" fill="url(#k)" stroke="#b7c6cd" stroke-width="2" stroke-linejoin="round"/>` +
    `<rect x="56" y="41" width="40" height="20" rx="10" fill="url(#h)"/><circle cx="66" cy="51" r="2.5" fill="${P.cream}"/><circle cx="86" cy="51" r="2.5" fill="${P.cream}"/>` +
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
  s += `<rect y="220" width="844" height="16" rx="8" fill="#d8f2e8"/>`;
  s += `<g stroke="#7fc0ab" stroke-width="3" opacity=".45">` + Array.from({ length: 11 }, (_, i) => `<path d="M${40 + i * 80} 256V390"/>`).join('') + `</g>`;
  s += `<rect y="236" width="844" height="8" fill="#7fc0ab" opacity=".35"/>`;
  return s + '</g>';
}
// Counter screen, 844x390 at phone size; scales with xMidYMax slice. Counter top edge at y 226 (58%).
{
  let s = defs(
    linear('w', '#ffe8da', '#ffd0bd'),
    linear('bar', P.mint, P.mintDeep),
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
sprites.set('scene-counter-bar', { viewBox: '0 0 844 170', body: defs(linear('bar', P.mint, P.mintDeep)) + counterBar(220), aspect: 'xMidYMax slice' });

// Kitchen wall, 400x390 tile: repeat across x. Counter top edge at y 144 (37%), matching the kitchen layout.
{
  let s = defs(linear('w', '#fbe2d2', '#f7d3bf'), linear('t', '#fbf1e6', '#f6e6d4'));
  s += `<rect width="400" height="144" fill="url(#w)"/>`;
  s += `<g fill="#fff" opacity=".45">`;
  for (let y = 12; y < 132; y += 40) for (let x = (y / 40) % 2 ? 0 : 20; x < 400; x += 40) s += `<rect x="${x + 3}" y="${y}" width="34" height="34" rx="8"/>`;
  s += `</g>`;
  s += `<rect y="138" width="400" height="12" fill="#c98f63"/><rect y="138" width="400" height="4" fill="#e0ad80"/>`;
  s += `<rect y="150" width="400" height="240" fill="url(#t)"/>`;
  s += `<g stroke="#ecd6bf" stroke-width="2">` + [210, 280, 350].map((y) => `<path d="M0 ${y}H400"/>`).join('') + `</g>`;
  sprites.set('kitchen-wall', { viewBox: '0 0 400 390', body: s, aspect: 'none' });
}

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
    `<circle cx="38" cy="40" r="1.8" fill="${P.ink}"/><circle cx="48" cy="40" r="1.8" fill="${P.ink}"/>` +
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

// ---- write ----
// Prefix ids per sprite so sprites inlined into one page never clash.
function finish(name, { viewBox, body, aspect }) {
  const scoped = body.replace(/id="(\w+)"/g, `id="${name}-$1"`).replace(/url\(#(\w+)\)/g, `url(#${name}-$1)`);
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
