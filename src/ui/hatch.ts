// Fixed serving positions. A customer keeps their spot even when the model promotes the queue.
import { moodOf, patience } from '../game/day';
import { plainLine } from '../game/orders';
import type { Customer, Day } from '../game/types';
import { customerSprite } from './sprites';
import { $, ui } from './state';

const seats: Array<Customer | null> = [null, null];
const keys = ['', ''];
let current: Day | null = null;
export const hatchCustomer = (seat: number): Customer | null => seats[seat] ?? null;

export function highlightCustomer(name?: string): void {
  for (let i = 0; i < 2; i++) $('seat' + i).classList.toggle('drop-ready', name === 'cust' + i);
}

export function renderCounter(): void {
  const day = ui.day;
  if (!day) return;
  if (current !== day) {
    current = day;
    seats.fill(null);
    keys.fill('');
    highlightCustomer();
  }
  const customers = day.customers;
  for (let i = 0; i < 2; i++) if (!customers.some(c => c === seats[i])) seats[i] = null;
  for (const c of customers) {
    const free = seats.indexOf(null);
    if (free !== -1 && !seats.includes(c)) seats[free] = c;
  }
  for (let i = 0; i < 2; i++) {
    const c = seats[i];
    const seat = $('seat' + i);
    seat.toggleAttribute('data-front', !!c && c === day.customer);
    const portrait = seat.querySelector('img')!;
    const say = seat.querySelector<HTMLElement>('.hatch-line')!;
    const actions = seat.querySelector<HTMLElement>('.hatch-actions')!;
    const meter = seat.querySelector('progress')!;
    const f = c ? patience(day, c) : 1;
    const mood = c?.state === 'leaving' ? c.reaction ?? 'ok' : moodOf(f);
    const line = !c ? 'Waiting for a customer'
      : c.state === 'waiting' && c.askedHuh ? plainLine(c.items.filter(it => !it.done)) : c.line;
    const key = [c?.animal, c?.state, mood, c?.askedHuh, line].join('|');
    const fraction = Math.round(f * 100) / 100;
    if (meter.value !== fraction) meter.value = fraction;
    if (keys[i] === key) continue;
    keys[i] = key;
    seat.dataset.state = c?.state ?? 'empty';
    portrait.hidden = !c;
    if (c) portrait.src = customerSprite(c.animal, mood);
    say.textContent = line;
    say.hidden = !c;
    meter.hidden = !c;
    actions.replaceChildren();
    if (c?.state === 'talking') {
      for (const [reply, label] of [['ok', 'Coming right up!'], ['huh', 'Huh?']] as const) {
        if (reply === 'huh' && c.askedHuh) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.reply = reply;
        button.dataset.seat = String(i);
        button.textContent = label;
        actions.append(button);
      }
    }
    if (c && line.length > 78 && c.state !== 'leaving') {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'hatch-more';
      more.dataset.orderSeat = String(i);
      more.setAttribute('aria-label', 'Read full order');
      more.textContent = '…';
      actions.append(more);
    }
  }
}
