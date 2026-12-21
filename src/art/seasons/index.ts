import type { SeasonDef } from '../../features/seasons/numbers';
import { portrait } from './portraits';
import './seasons.css';

const tints: Record<string, string> = {
  pink: '#ffbad0', yellow: '#ffe384', sky: '#9ce6ee', grey: '#c6d7ed',
  orange: '#ffba76', red: '#ff9a87', white: '#f4fcff', gold: '#ffd35a',
};
const decor: Record<string, string> = {
  blossoms: '<path fill="#ff7198" d="M16 9C7-6 0 13 10 14-6 19 10 31 14 21 16 37 30 25 22 19 38 19 30 2 21 11 26-3 12-1 16 9"/><circle cx="16" cy="16" r="5" fill="#ffda57"/>',
  picnic: '<path fill="#ad542c" d="M2 12H30L26 28H6Z"/><path stroke="#ad542c" stroke-width="3" fill="none" d="M8 14Q16-8 24 14"/><path fill="#ed5744" d="M2 12H30V18H2Z"/><path stroke="white" stroke-width="4" d="M8 12V18M16 12V18M24 12V18"/>',
  shells: '<path fill="#ff907e" d="M12 29Q-5 10 6 11Q7 3 12 7Q16-2 21 7Q27 3 27 11Q37 11 20 29Z"/><path stroke="#ffebba" stroke-width="2" d="M16 25V7M13 24 8 12M19 24 24 12"/>',
  umbrellas: '<path stroke="#305373" stroke-width="3" fill="none" d="M16 3V24Q14 33 9 25"/><path fill="#476ab4" d="M1 17A15 13 0 0 1 31 17Q22 12 16 17Q9 12 1 17"/><path fill="#8ae6fd" d="M10 15Q16-6 22 15Z"/>',
  pumpkins: '<path stroke="#427342" stroke-width="4" d="M17 12 13 2"/><rect x="1" y="8" width="30" height="20" rx="10" fill="#d75d26"/><ellipse cx="16" cy="18" rx="7" ry="11" fill="#ff9927"/>',
  lanterns: '<path stroke="#8b362d" stroke-width="4" d="M10 4H22M16 23V31"/><rect x="5" y="6" width="22" height="19" rx="8" fill="#cd333a"/><path stroke="#ffdf67" stroke-width="3" d="M6 11H26M6 20H26"/>',
  snowflakes: '<path stroke="#478ec0" stroke-width="3" d="M16 1V31M3 8 29 24M3 24 29 8M11 4 16 9 21 4M11 28 16 23 21 28"/><circle cx="16" cy="16" r="4" fill="#a1e6ff"/>',
  confetti: '<path fill="#cd413d" d="M16 3 19 12 29 13 22 19 24 29 16 23 7 29 10 19 2 13 12 12Z"/><path stroke="#197973" stroke-width="3" d="M4 3 7 8M28 4 24 8M2 22 5 24"/>',
};

function toast(recipe: string): string {
  const color: Record<string,string> = { jam: '#c52c56', avoegg: '#68a23b', butter: '#fff6ac', cheesy: '#ffa31e', eggcheese: '#ffa31e' };
  return `<path fill="#eaa150" stroke="#87432c" stroke-width="2" d="M5 12Q0 2 16 2T27 12V28H5Z"/>
    <rect x="8" y="8" width="16" height="16" rx="4" fill="${color[recipe] ?? '#ffda90'}"/>
    ${['sunny','avoegg','eggcheese'].includes(recipe) ? '<ellipse cx="16" cy="15" rx="9" ry="7" fill="white"/><circle cx="16" cy="15" r="4" fill="#ffae19"/>' : ''}`;
}

function icon(body: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'+body+'</svg>')}")`;
}

export function drawSeason(s: SeasonDef): void {
  const hud = document.querySelector<HTMLElement>('#hud .sp')!;
  const ticket = document.createElement('span');
  ticket.dataset.seasons = s.id;
  ticket.dataset.decor = s.decorKey;
  ticket.dataset.tint = s.ticketTint;
  ticket.textContent = s.name;
  ticket.style.setProperty('--paper', tints[s.ticketTint] ?? '#fff0cd');
  const motif = icon(decor[s.decorKey] ?? '');
  ticket.style.setProperty('--motif', motif);
  ticket.style.setProperty('--special', s.specialRecipeId ? icon(toast(s.specialRecipeId)) : motif);
  hud.replaceChildren(ticket);
  const hatch = document.getElementById('hatch')!;
  hatch.classList.add('seasonal');
  hatch.style.setProperty('--garland', motif);
  const order = document.getElementById('ticket')!;
  order.classList.add('seasonal');
  order.style.setProperty('--stamp', motif);
}

export function showVisitor(id?: string): void {
  const image = id && portrait(id);
  const seat = document.getElementById('seat0')!;
  seat.classList.toggle('season-guest', !!image);
  if (image) seat.style.setProperty('--guest', image);
  else seat.style.removeProperty('--guest');
}
