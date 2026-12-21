// Each visitor shares the café's ink, blush and bead eyes.
const faces: Record<string, [string, string, string]> = {
  bee: ['#ffcb48',
    '<path d="M22 22 15 7m27 15 7-15" stroke="#613828" stroke-width="3"/><circle cx="15" cy="7" r="4"/><circle cx="49" cy="7" r="4"/><ellipse cx="32" cy="46" rx="31" ry="13" fill="#cff7ff"/>',
    '<path d="M19 16q13-7 26 0l-5 11-4-12-4 13-5-13-4 12Z"/>'],
  duck: ['#ffda54','<path fill="#ffc041" d="M26 20Q15 1 35 11L45 5 37 22Z"/>',
    '<ellipse cx="32" cy="44" rx="12" ry="5" fill="#f18730"/>'],
  crab: ['#ff785c',
    '<path fill="#ed5141" d="M16 46Q-5 35 5 14L9 24 16 16Q23 31 11 34ZM48 46Q69 35 59 14L55 24 48 16Q41 31 53 34Z"/>',
    '<path d="M21 28v-9m22 9v-9" stroke="#a63d31" stroke-width="5"/><circle cx="21" cy="17" r="8" fill="#fff6dc"/><circle cx="43" cy="17" r="8" fill="#fff6dc"/>'],
  frog: ['#8ccc77','',
    '<g fill="#8ccc77"><circle cx="19" cy="19" r="12"/><circle cx="45" cy="19" r="12"/></g><path fill="#d9f1a4" d="M12 40Q32 30 52 40Q32 64 12 40"/>'],
  squirrel: ['#cf7941',
    '<path fill="#a34e2f" d="M12 31Q3-3 17 9L28 21M52 31Q61-3 47 9L36 21"/><circle cx="51" cy="44" r="13" fill="#ac552c"/>',
    '<path fill="#ffe5b8" d="M10 40Q23 28 32 40Q41 28 54 40Q39 63 10 40"/><rect x="29" y="45" width="6" height="6" fill="white"/><ellipse cx="32" cy="39" rx="4" ry="3"/>'],
  dragon: ['#41b399',
    '<path fill="#ffbd3e" d="M21 26Q4 21 7 3L23 18 32 4 40 18 57 3Q60 21 43 26Z"/><path fill="#ef6551" d="M19 20 1 15 9 29 1 34 22 40M45 20 63 15 55 29 63 34 42 40"/>',
    '<ellipse cx="32" cy="43" rx="15" ry="9" fill="#b5e8b7"/><path stroke="#265f55" stroke-width="3" d="M26 39v3m12-3v3"/>'],
  penguin: ['#39435c','',
    '<path fill="#fff9e9" d="M32 29C9 3 3 52 32 52S55 3 32 29"/><path fill="#ffac33" d="M24 39 32 36 40 39 32 46Z"/><path fill="#d94739" d="M11 46Q32 55 53 46L55 54 40 56 48 63H36L32 57 10 54Z"/>'],
};

export function portrait(id: string): string | undefined {
  const face = faces[id];
  if (!face) return;
  const [coat, back, front] = face;
  const y = id === 'crab' ? 17 : id === 'frog' ? 19 : 33;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="#502d28">
    ${back}<path fill="${coat}" d="M11 62Q15 41 32 41T53 62Z"/>
    <rect x="9" y="14" width="46" height="39" rx="19" fill="${coat}" stroke="#66362d" stroke-width="1.5"/>
    ${front}
    ${[21,43].map(x => `<ellipse cx="${x}" cy="${y}" rx="3.2" ry="4.3"/><circle cx="${x-1}" cy="${y-1}" r="1.2" fill="white"/>`).join('')}
    <path d="M28 43q4 5 8 0" fill="none" stroke="#502d28" stroke-width="2" stroke-linecap="round"/>
    <g fill="#f07c72"><ellipse cx="16" cy="40" rx="4" ry="2"/><ellipse cx="48" cy="40" rx="4" ry="2"/></g>
  </svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
