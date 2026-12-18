// The fixed skeleton of the page: counter and kitchen rooms, the top bar and the popup layers.
import { sprite } from './sprites';

export function mountScene(root: HTMLElement): void {
  const art = document.documentElement.style;
  art.setProperty('--ticket', `url("${sprite('ticket')}")`);
  art.setProperty('--book', `url("${sprite('book')}")`);
  root.innerHTML = `
<div id="view"><div id="screens">
 <section class="scr" id="counter"><div id="say"></div><div id="replies"></div><div id="tablet" data-book></div><div id="custleft"></div><button id="toKitchen" data-go="1" aria-label="Go to kitchen">›</button></section>
 <section class="scr" id="kitchen"></section>
</div></div>
<div id="hud"><span class="pill" id="clock">Day 1 · 8:00 AM</span><span class="pill" id="happy">☺ –</span><div id="ticket" aria-label="Order ticket"><i></i><i></i><i></i></div><span class="sp"></span><button class="pill" id="mute" aria-label="Sound on" aria-pressed="false">♪</button><span class="pill" id="stars">★ –</span><span class="pill" id="coins">$0.00</span></div>
<button id="toCounter" data-go="0" aria-label="Go to counter" style="display:none">‹</button>
<div id="phone" data-book style="display:none">Book</div>
<div id="hint" style="display:none"></div>
<div id="binzone">Drop here to throw away</div><div id="banner"></div>
<div class="pop" id="over"></div><div class="pop" id="book"></div><div class="pop" id="tk"></div><div class="pop" id="rv"></div>
<div id="rot"><div>Turn your phone sideways to play</div></div>`;
}
