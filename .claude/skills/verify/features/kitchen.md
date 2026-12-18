# Kitchen and toasting

## Sub-features
Pan the long counter, bread to toaster or plate, dial, lever, eggs, spread rubbing, toppings, knife, swipe plate up.

## How to get to it (user POV)
Reply to a customer; the screen slides to the kitchen. The arrow at the screen edge goes between rooms.

## Driving it with Playwright
`Bot.makeToast(item)` in `tests/live/bot.ts`. Pan with a drag on the empty strip between equipment and plates.

## Gotchas
The toaster pops by itself at the dial level. Eggs are ready from 7 s. Elements off screen need panning first (`show(selector)`).
