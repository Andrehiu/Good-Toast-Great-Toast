// Sprite names map to image URLs. The art kit (src/art/index.ts) supplies them when it exists; until then each name
// gets a simple placeholder drawn here, so screens never change when the real art arrives.
import type { Animal, Mood, RegularId } from '../game/types';

export type SpriteName = string;

const art: Record<string, string> = (() => {
  const mods = import.meta.glob('../art/index.ts', { eager: true }) as Record<string, Record<string, unknown>>;
  for (const mod of Object.values(mods)) {
    for (const value of Object.values(mod)) {
      if (value && typeof value === 'object' && Object.values(value).every((v) => typeof v === 'string')) return value as Record<string, string>;
    }
  }
  return {};
})();

export const hasArt = (name: SpriteName): boolean => name in art;

const svg = (body: string, view = '0 0 100 100'): string => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${body}</svg>`)}`;

const COLORS: Record<Animal | RegularId, string> = { bunny: '#fbf7ff', cat: '#ffd9b8', bear: '#d9b38c', frog: '#bfe6a8', fox: '#f6a04d', owl: '#c9a98a', panda: '#ffffff' };

function animalBody(k: Animal | RegularId, m: Mood): string {
  const col = COLORS[k];
  const ears: Record<Animal | RegularId, string> = {
    bunny: `<ellipse cx="38" cy="22" rx="8" ry="20" fill="${col}"/><ellipse cx="62" cy="22" rx="8" ry="20" fill="${col}"/><ellipse cx="38" cy="24" rx="3.5" ry="13" fill="#ffc6d0"/><ellipse cx="62" cy="24" rx="3.5" ry="13" fill="#ffc6d0"/>`,
    cat: `<path d="M24 40 30 14 46 32ZM76 40 70 14 54 32Z" fill="${col}"/>`,
    bear: `<circle cx="28" cy="34" r="11" fill="${col}"/><circle cx="72" cy="34" r="11" fill="${col}"/>`,
    frog: `<circle cx="34" cy="36" r="12" fill="${col}"/><circle cx="66" cy="36" r="12" fill="${col}"/>`,
    fox: `<path d="M22 44 26 10 48 30ZM78 44 74 10 52 30Z" fill="${col}"/><path d="M28 36 29 18 40 30ZM72 36 71 18 60 30Z" fill="#fff4e8"/>`,
    owl: `<path d="M24 42 22 18 42 32ZM76 42 78 18 58 32Z" fill="${col}"/>`,
    panda: `<circle cx="28" cy="34" r="11" fill="#2f2622"/><circle cx="72" cy="34" r="11" fill="#2f2622"/>`,
  };
  const extra = k === 'panda' ? '<ellipse cx="38" cy="56" rx="9" ry="11" fill="#2f2622"/><ellipse cx="62" cy="56" rx="9" ry="11" fill="#2f2622"/>'
    : k === 'owl' ? '<path d="M45 64 50 72 55 64Z" fill="#f2b33d"/>' : k === 'fox' ? '<ellipse cx="50" cy="74" rx="16" ry="11" fill="#fff4e8"/>' : '';
  const eye = k === 'panda' ? '#fff' : '#4a2f22';
  const mouth = m === 'happy' ? 'M44 66q6 7 12 0' : m === 'ok' ? 'M44 67h12' : 'M44 70q6-6 12 0';
  return `${ears[k]}<circle cx="50" cy="60" r="34" fill="${col}"/>${extra}<circle cx="39" cy="56" r="4" fill="${eye}"/><circle cx="61" cy="56" r="4" fill="${eye}"/><ellipse cx="31" cy="66" rx="6" ry="3.5" fill="#ffb3b3" opacity=".7"/><ellipse cx="69" cy="66" rx="6" ry="3.5" fill="#ffb3b3" opacity=".7"/><path d="${mouth}" stroke="#4a2f22" stroke-width="3" fill="none" stroke-linecap="round"/>`;
}

const EGG_EDGE: Record<string, string> = { frying: 'none', ready: 'none', crispy: '#c98a4a', burnt: '#4a3022' };
const eggBody = (stage: string): string =>
  `<path d="M50 8c22 0 40 14 40 36s-12 44-40 44S8 70 10 46 28 8 50 8z" fill="rgba(255,253,245,${stage === 'frying' ? 0.55 : 1})" stroke="${EGG_EDGE[stage] ?? 'none'}" stroke-width="7"/><circle cx="52" cy="46" r="17" fill="${stage === 'burnt' ? '#d8962e' : '#ffc93c'}"/>`;

function placeholder(name: SpriteName): string {
  const c = /^customer-(\w+)-(happy|ok|sad)$/.exec(name);
  if (c) return svg(animalBody(c[1] as Animal, c[2] as Mood));
  const e = /^egg-(\w+)$/.exec(name);
  if (e) return svg(eggBody(e[1]!));
  if (name === 'toaster-body') return svg('<rect x="2" y="2" width="96" height="96" rx="30" fill="#ff9a82"/><rect x="2" y="80" width="96" height="18" rx="9" fill="#d86e57"/>', '0 0 100 100');
  if (name === 'plate') return svg('<ellipse cx="50" cy="50" rx="49" ry="49" fill="#eef3f1"/><ellipse cx="50" cy="48" rx="40" ry="40" fill="#fff"/>');
  if (name === 'scene-counter') return svg('<rect width="100" height="100" fill="#ffeadb"/>');
  return svg('<rect x="10" y="10" width="80" height="80" rx="14" fill="#e8cdb8"/>');
}

const cache = new Map<SpriteName, string>();
export function sprite(name: SpriteName): string {
  const hit = art[name];
  if (hit) return hit;
  let url = cache.get(name);
  if (!url) {
    url = placeholder(name);
    cache.set(name, url);
  }
  return url;
}

export const customerSprite = (a: Animal | RegularId, m: Mood): SpriteName => `customer-${a}-${m}`;
export const eggSprite = (stage: 'runny' | 'ready' | 'crispy' | 'burnt'): SpriteName => `egg-${stage === 'runny' ? 'frying' : stage}`;
