// The fixed skeleton of the page: counter and kitchen rooms, the top bar and the popup layers.
import { sprite } from './sprites';

export function mountScene(root: HTMLElement): void {
  const art = document.documentElement.style;
  art.setProperty('--ticket', `url("${sprite('ticket')}")`);
  art.setProperty('--book', `url("${sprite('book')}")`);
  root.innerHTML = `
<section id="hatch" aria-label="Customer hatch" hidden>
 <div class="hatch-seat" id="seat0"><img alt="" hidden><div class="hatch-copy"><div class="hatch-line" id="say"></div><div class="hatch-actions"></div><progress class="hatch-patience" max="1" aria-label="Customer patience"></progress></div></div>
 <div class="hatch-seat" id="seat1"><img alt="" hidden><div class="hatch-copy"><div class="hatch-line" id="say1"></div><div class="hatch-actions"></div><progress class="hatch-patience" max="1" aria-label="Customer patience"></progress></div></div>
</section>
<div id="hud"><span class="pill" id="clock">Day 1 · 8:00 AM</span><span class="pill" id="happy">☺ –</span><span class="sp"></span><button id="phone" type="button" data-book aria-label="Recipe book" style="display:none">Book</button><div id="ticket" aria-label="Order ticket"><i></i><i></i><i></i></div><button class="pill" id="mute" aria-label="Sound on" aria-pressed="false">♪</button><span class="pill" id="stars">★ –</span><span class="pill" id="coins">$0.00</span></div>
<div id="hint" style="display:none"></div>
<div id="banner"></div>
<div class="pop" id="over"></div><div class="pop" id="book"></div><div class="pop" id="tk"></div><div class="pop" id="rv"></div>
<div id="rot"><div>Turn your phone sideways to play</div></div>`;
}
