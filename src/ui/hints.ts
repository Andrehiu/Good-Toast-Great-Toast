import './hints.css';
import { nextHint, type Tip } from '../game/hints';
import { persistTips, seenTips } from './persist';
import { where } from './stage';
import { $, popupOpen, ui } from './state';

const coach = document.createElement('div');
coach.id = 'coach';
coach.setAttribute('role', 'status');
let active: Tip | undefined;
let last = '';
let layout = '';

/** Follow the same CSS-pixel bounds as touch input, even while the camera slides. */
export function syncHints(): void {
  if (!ui.day || ui.day.over || popupOpen() || innerHeight > innerWidth) {
    if (!coach.hidden) coach.hidden = true;
    return;
  }
  const tool = ui.tool;
  $('hint').classList.toggle('picked', !!tool);
  if (tool) {
    const name = tool.kind === 'knife' ? 'knife' : tool.name;
    const action = tool.kind === 'knife' ? 'Swipe across a toast' : tool.kind === 'top' ? 'Rub up and down on the toast' : tool.name === 'avocado' ? 'Tap the toast five times' : 'Rub a toast';
    const hint = $('hint');
    const message = name[0]!.toUpperCase() + name.slice(1) + ' picked · ' + action + ' · tap it again to put it down';
    if (hint.textContent !== message) hint.textContent = message;
  }
  const day = ui.day;
  const next = day.customer?.state === 'talking' ? nextHint(day, false, seenTips) : nextHint(day, true, seenTips);
  if (active && active !== next?.id) {
    seenTips.add(active);
    persistTips();
    active = undefined;
  }
  if (!next) {
    if (!coach.hidden) coach.hidden = true;
    return;
  }
  const selected = ui.tool && (ui.tool.kind === 'knife' ? 'knife' : 'tub:' + ui.tool.name);
  if (next.id === 'prep' && selected === next.target) {
    coach.hidden = true;
    return;
  }
  const usingTool = selected === next.target;
  const target = usingTool ? 'plate' + ui.day.slots.findIndex(Boolean) : next.target;
  const box = target === 'huh'
    ? document.querySelector('[data-reply="huh"]')?.getBoundingClientRect()
    : where(target === 'dial1' ? 'dial0' : target === 'lever1' ? 'lever0' : target);
  if (!box) {
    if (!coach.hidden) coach.hidden = true;
    return;
  }
  const cx = box.x + box.width / 2;
  const outside = cx < 0 || cx > innerWidth;
  const action = next.id === 'send' ? 'Drag the *plate* to the customer'
    : next.id === 'bin' ? 'Drag burnt *food* to the trash can'
    : next.id === 'bread' ? 'Tap or drag *bread* into a toaster'
    : !usingTool ? next.text : next.id === 'knife'
    ? 'Swipe across the *toast* ' + next.text.split(' ').pop()
    : next.id === 'spread' ? (selected === 'tub:avocado' ? 'Tap the *toast* to smash avocado' : 'Rub every corner of the *toast*') : 'Grate over the *toast*';
  const noun = action.split('*')[1];
  const text = outside ? (cx < 0 ? '← Swipe right for ' : 'Swipe left for ') + '*' + noun + '*' : action;
  const signature = [next.id, text, cx, box.y, box.height, innerWidth, innerHeight].join(':');
  if (!coach.hidden && layout === signature) return;
  layout = signature;
  if (!coach.isConnected) $('app').append(coach);
  if (coach.hidden) coach.hidden = false;
  if (text !== last) {
    const [prefix, key, suffix] = text.split('*');
    const noun = document.createElement('b');
    noun.textContent = key!;
    coach.replaceChildren(prefix!, noun, suffix!);

    last = text;
  }
  coach.dataset.step = next.id;
  if (!outside) active = next.id;
  const width = coach.offsetWidth;
  const height = coach.offsetHeight;
  // Below the target when it fits, so the bubble never covers the shelf labels above the lower row.
  const above = box.y + box.height + 12 + height > innerHeight - 6;
  const edge = 6;
  const left = Math.max(edge, Math.min(innerWidth - width - 6, cx - width / 2));
  coach.classList.toggle('above', above);
  coach.classList.toggle('offscreen', outside);
  coach.style.setProperty('--tail', Math.max(8, Math.min(width - 20, cx - left - 6)) + 'px');
  coach.style.left = left + 'px';
  const top = above ? box.y - height - 12 : Math.max(innerHeight * .38, box.y + box.height + 12);
  // Sit clear of the toaster dial words: pull the bubble up when it would cover them.
  let y = Math.min(innerHeight - height - 6, top);
  if (!above) for (const n of [0, 1, 2]) {
    const w = where('label:toaster0:' + n);
    if (w && w.x < left + width && w.x + w.width > left && w.y < y + height + 4 && w.y + w.height > y) y = Math.min(y, w.y - height - 4);
  }
  coach.style.top = Math.max(box.y + box.height + 6, y) + 'px';
}
