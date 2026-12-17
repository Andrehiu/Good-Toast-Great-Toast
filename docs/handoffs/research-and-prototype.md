# Handoff: reference research and next prototype round

Paste the block under "Prompt" into a new session on this repo.

## Prompt

You are the planner session for Good Toast, Great Toast, a chill, cute landscape phone game about running a toast café. Read `CLAUDE.md` first: this build runs on pstack (start with the `poteto-mode` skill), and the owner rules there override pstack (nothing merges or goes live until the owner says "ship", no personal data, no new network calls in the game, ask before deleting files).

Work on branch `claude/charming-turing-9jbf1s` (pull it first). Push there only.

### Where things stand
- `docs/plan.md`: the v0.1 build plan (P0 to P9). It is behind the prototype: it still describes a single-screen counter. Do not start P0 until the owner approves the core loop.
- `prototypes/line.html`: the current core prototype, one HTML file. Live copy: https://claude.ai/artifact/SArEvYNp3JeuPa4wods9oK
- `prototypes/line-bot.js`: Playwright bot that plays a 1-minute day through every step. Run `node prototypes/line-bot.js` from the repo root. Last result: 6 served, 6 Perfect, 0 errors. It plays one order at a time, so its count is not a human number.
- `prototypes/art-directions.html`: three art styles. Owner picked A, pastel clay.
- `prototypes/toast-mechanic.html`: first throwaway (hold / pop / rush). Owner picked rush.

### Decisions so far (owner's)
- Landscape only.
- The day is a left-to-right process line the camera slides along, like an assembly line: Counter → Toasters → Prep. Prep reads left to right: plates → spread → top → cut → serve bell. The bell sends the plate back to the counter.
- Business days of 5 minutes. Serve as many customers as you can. No game over; mistakes only cost tips.
- Customers arrive with "!"; tap them and they say the order once in a speech bubble; the order stays on their ticket.
- Bread comes pre-sliced. Toasting: drag bread into a toaster, swipe the lever down, swipe up to pop at the colour on the ticket.
- Tools are tap-to-select: tap a spread tub, then rub the toast; tap a topping, then tap the toast; tap the knife, then swipe across the toast (straight = rectangles, diagonal = triangles).
- Ingredient order does not matter; correct ingredients and full spread coverage do.
- Progression: coins buy better equipment and unlock recipes.
- Original art, characters and names. Same cosy genre as Good Coffee, Great Coffee (TapBlaze) but nothing copied.

### Task 1: research the reference games
The previous session could not open these pages (its network blocked them). Read them and report the core mechanics of Good Coffee, Great Coffee and Good Pizza, Great Pizza:
- https://www.levelwinner.com/good-coffee-great-coffee-beginners-guide-tips-tricks-strategies/
- https://www.thegamer.com/good-coffee-great-coffee-beginner-tips-tricks/
- https://www.pocketgamer.com/game-reviews/good-coffee-great-coffee/
- https://punishedbacklog.com/good-coffee-great-coffee-review/
- https://good-coffee-great-coffee.fandom.com/wiki/List_of_orders
- https://goodcoffeegreatcoffee.app/guides/beginner-guide
- https://cozygamingpanda.com/good-coffee-great-coffee-order-translations/
- Good Pizza, Great Pizza: its wiki, guides and the Steam page https://store.steampowered.com/app/770810/

Answer these, citing the page for each fact, and mark anything unconfirmed:
1. Screen structure: how the line is laid out left to right, which stations exist, how the player moves between them (swipe, buttons, auto-scroll), and where serving happens.
2. Every gesture per station: what is tapped, dragged, held or swiped, and which tools are picked up first.
3. How spreading-like actions work (sauce and cheese in the pizza game, milk and latte art in the coffee game): tap-to-select, drag, or rub, and how coverage or amount is judged.
4. Cutting in the pizza game: picking up the cutter, how slices are counted, how uneven cuts are judged.
5. Can the player work on several items at once, and what happens to an item left in the oven or on the machine?
6. Orders: how customers state them, cryptic orders, asking again, the ticket.
7. Scoring, tips, patience, day length, end-of-day screen, upgrades and unlocks.

Then write `docs/research.md`: one table, "reference mechanic → toast version → keep, change or drop, and why". Write it for the owner: conclusion first, plain words.

### Task 2: propose the next prototype round
From the research, list the changes to `prototypes/line.html` that would make it feel closer to the genre, ranked by how much they change the feel. Show the owner 3 options for anything that is a design choice, with your pick. Do not edit the prototype until the owner picks. When they do, change `prototypes/line.html`, rerun `prototypes/line-bot.js` (update it if controls change), look at screenshots at 844×390, and update the artifact above with the new file.

### Reply style for the owner
Bottom line first, numbers where they matter, short. Design choices as 3 options with a pick; the owner answers with a letter. End with one question.
