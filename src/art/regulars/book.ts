import { customerSprite, type Animal } from '../index';
import { recipe } from '../../game/content';
import { CAST, MAX_HEARTS, type Book } from '../../features/regulars/book';
import './book.css';

const friends: Record<string, [string, string, string]> = {
  fox: ['Fox', 'Always in a hurry.', 'I took the long way home just to pass your café.'],
  owl: ['Owl', 'Orders for the whole table.', 'My friends saved you a seat tonight.'],
  panda: ['Panda critic', 'Takes notes between bites.', 'My review today is just a drawing of a heart.'],
  bunny: ['Pip the bunny', 'Collects the crispiest corners.', 'I planted mint for your windowsill.'],
  cat: ['Miso the cat', 'Finds the sunniest seat.', 'Even on rainy days, this place feels warm.'],
  bear: ['Maple the bear', 'Hums while waiting.', 'I wrote a little tune for the toaster bell.'],
  frog: ['Fern the frog', 'Counts the bubbles in tea.', 'I told the whole pond about your toast!'],
  mouse: ['Crumb', 'Packs a tiny picnic.', 'I shared my picnic with a friend.'],
  hedgehog: ['Bramble', 'Loves a quiet corner.', 'I left you a pressed leaf.'],
  otter: ['Pebble', 'Keeps a lucky stone.', 'This stone looks just like toast.'],
  duck: ['Sunny', 'Always wears rain boots.', 'I splashed all the way here.'],
  deer: ['Clover', 'Brings wildflowers.', 'I picked these on the forest trail.'],
};
const reserved = ['mouse', 'hedgehog', 'otter', 'duck', 'deer'];

function portrait(id: string, seen: boolean): HTMLElement {
  const index = reserved.indexOf(id);
  if (index >= 0) {
    const shape = document.createElement('i');
    shape.style.backgroundPosition = ((index + 3) * 100 / 7) + '% center';
    return shape;
  }
  const image = document.createElement('img');
  image.alt = '';
  image.src = customerSprite(id as Animal, 'happy');
  if (!seen) image.className = 'unmet';
  return image;
}

export function openBook(layer: HTMLElement, book: Book): void {
  const sheet = document.createElement('dialog');
  sheet.className = 'friends-book';
  sheet.setAttribute('aria-label', 'Regulars’ Book');
  sheet.innerHTML = `<header>Regulars’ Book<button>Close</button></header>
    <nav aria-label="Customers"></nav><article aria-live="polite"></article>`;
  const nav = sheet.querySelector('nav')!;
  const page = sheet.querySelector('article')!;
  sheet.querySelector('button')!.onclick = () => sheet.close();
  sheet.onclose = () => sheet.remove();
  for (const [index, id] of CAST.entries()) {
    const { seen, hearts, favouriteOrder } = book[id]!;
    const [name, quirk, story] = friends[id]!;
    const tab = document.createElement('button');
    tab.setAttribute('aria-label', seen ? name : 'Unmet customer ' + (index + 1));
    tab.append(portrait(id, seen));
    tab.onclick = () => {
      nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
      tab.setAttribute('aria-current', 'page');
      const hint = reserved.includes(id) ? 'Coming in a future visit' : 'Meet them at the hatch';
      page.innerHTML = `<small>${index + 1} / ${CAST.length}</small>
        <b>${seen ? name : 'Mystery guest'}</b>
        <div aria-label="${hearts} of ${MAX_HEARTS} hearts">${Array.from({length: MAX_HEARTS}, (_, i) => i < hearts ? '<i></i>' : '<i class="empty"></i>').join('')}</div>
        <strong>${seen ? 'Loves ' + recipe(favouriteOrder).name : hint}</strong>
        <em>${!seen ? 'Their story is waiting…' : hearts === MAX_HEARTS ? '“' + story + '”' : quirk}</em>`;
      page.prepend(portrait(id, seen));
    };
    nav.append(tab);
  }
  layer.append(sheet);
  sheet.showModal();
  const first = CAST.findIndex(id => book[id]!.seen);
  nav.querySelectorAll('button')[Math.max(0, first)]!.click();
}

export function showHeart(layer: HTMLElement, id: string, seat: number): void {
  const note = document.createElement('div');
  note.className = 'friend-heart';
  note.setAttribute('role', 'status');
  note.style.left = seat === 1 ? '75%' : '25%';
  note.textContent = friends[id]![0] + ' loves this one!';
  layer.append(note);
  setTimeout(() => note.remove(), 1800);
}
