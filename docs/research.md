# Reference research: Good Coffee, Great Coffee and Good Pizza, Great Pizza

## Bottom line

The prototype already has the genre's core: tap-to-select tools, "ingredients right, order free", a timing minigame and tips that fall with waiting. It is missing what gives the genre its charm and pressure. Those are cryptic orders with a "What?" button, a ticket that holds the customer's words rather than a recipe, a recipe book that pauses time, and an end-of-day ledger. One deliberate difference stays: both reference games serve one customer at a time, and Good Toast lets you juggle.

## Reference mechanic, toast version, verdict

| Reference mechanic | Toast version | Verdict and why |
|---|---|---|
| Stations run left to right on one long counter that you pan freely. Big equipment sits along the back, and dashed set-down spots run along the front. The top bar shows the day, the time, the customer's happiness in percent, a receipt and money. A phone in the corner opens recipes [L, screenshots]. | Round 3 copies this layout. Bread, 2 toasters, 3 spreads, 2 toppings and the knife run along the back. 6 dashed spots run along the front. The counter is a separate screen. | **Keep.** Layout and proportions follow the reference. The art stays original. |
| Customers state orders in their own words. Some are cryptic ("Moo!", "I am hot and steamy, what am I?") [P, C, S]. | Customers say the plain recipe name once. | **Change.** Add cryptic lines per recipe. This is the genre's main joke and the reason to read the ticket. |
| A "What?" button makes the customer restate the order plainly. Asking starts the customer's timer [L]. | None. | **Add.** "What?" costs a little patience, so the player chooses between guessing and asking. |
| The ticket is a transcript of the conversation. Asking "What?" makes it more precise [L]. | The ticket shows the customer's words. "What?" replaces them with the plain order. The ticket never shows icons. | **Changed in round 2.** The owner picked words only. The recipe book holds the icons. |
| A recipe book on the counter tablet or the phone pauses the game [L]. | None. Recipes are only learned from tickets. | **Add.** A book that pauses time is cheap to build and makes cryptic orders fair. |
| Tap a tool, then tap the item. Ice is one tap per scoop, syrups are tap then tap, and toppings are tap then tap [L]. | Tap a spread tub, then rub. Tap a topping, then tap. Tap the knife, then swipe. | **Keep.** It matches the genre's input model. |
| Proportions matter but order does not. Drinks are judged on the ratio of parts, not on how they look [L]. | Ingredient order does not matter. Correct ingredients and full spread coverage do. | **Keep.** |
| Toppings cannot be removed. A wrong topping means you throw the drink away [L]. | Toppings cannot be removed either. The bin exists. | **Keep.** Throwing a mistake away is part of the loop. |
| Timing minigames. Hold to grind and release at the sixth fill frame. Tap when the arrow is in the green zone. Steam milk until the bar reaches the yellow zone [L]. | Swipe the toaster lever down, then up at the ticket colour. | **Keep.** Toasting already is this minigame. |
| Pizza sauce and cheese spread by holding and moving the cursor over the dough. Every bit costs money [B]. | Rub the toast to spread. Spreading is free. | **Keep rubbing, consider cost.** Charging for spread adds a "don't overdo it" skill. Unconfirmed: whether the pizza game penalises too much sauce. |
| Pizza toppings are about 18 pieces each, and overloading hurts the tip [search summary, unconfirmed]. | Toppings are a single tap each. | **Keep.** Counting pieces is fiddly on a phone. |
| Pick up the cutter, rotate it and slice into 6 slices [B]. Customers may ask for a different count [search summary, unconfirmed]. | Tap the knife, then swipe straight for rectangles or diagonal for triangles. | **Keep.** One swipe is faster and fits a 5-minute day. Judging uneven cuts is unconfirmed in both sources. |
| Latte art is optional, freezes time, and has no penalty if skipped [L, PB]. | None. | **Later.** An optional, time-frozen decoration step, such as a honey drizzle, could be a post-v0.1 unlock. |
| One order at a time. You take an order, make it and serve it. Screenshots in L show one customer at the counter with two reply bubbles. | Round 3: one customer at a time, with replies "Coming right up!" and "Huh?". Two toasters and six set-down spots stay. | **Keep, changed in round 3.** The owner asked to match Good Coffee. Rounds 1 and 2 let you juggle up to 4 customers. That version is in git history. |
| Serve by tapping the bell [L]. The owner, from playing it: you swipe the finished item up, it goes to the counter, and you hand it to the customer. | The bell sends the plate to a shelf at the counter, and the player drags it to a customer. | **Keep.** It matches the real game. The owner chose this flow. |
| A happiness meter in percent. Tips fall sharply below 50 percent. Big orders drain slower [L, PB]. | Mood has 3 faces, at 45 seconds and at 90 seconds. | **Change.** Show a meter and give bigger recipes more patience. |
| A bad coffee gets a full refund, which loses 100 percent [L, PB]. A bad pizza gets a smaller tip, but the customer still pays [PB]. | Mistakes only cut the tip, with a floor of 0.5 times the price. | **Keep the pizza rule.** It fits the owner's "no game over". PB calls coffee refunds "unnecessarily cruel for a cozy game". |
| A day runs 8:00am to 8:00pm on an in-game clock. An order taken before closing can still be finished [L]. One ad per day is "around one per four minutes", which suggests a day of about 4 real minutes [L, inferred]. | A 5-minute real-time countdown. | **Keep 5 minutes, add the closing rule.** Customers already holding a ticket at 0:00 stay until served. |
| End of day shows revenue and tips, minus rent and supplies, which gives profit [B, P]. | "Day done" with served count, coins and perfect count. | **Change.** A short ledger makes upgrades feel earned. |
| Upgrades are longer days, patient customers, more tables or a mascot for more customers, a faster oven, and a topping guide or cup markers [B, L]. | Coins buy equipment and unlock recipes (plan). | **Keep and map.** Longer day, patient customers, an extra seat, a faster toaster, and a colour guide on the toaster. |
| Ingredients are unlocked with money. Pepperoni first, then sausage, mushrooms and others [B]. | Recipes unlock with coins. | **Keep.** |
| Machines break down and are repaired at day end [L]. | None. | **Drop.** It is a hidden penalty that L calls annoying. |
| Stamina is 10 per day, refills at 1 per 6 minutes, and gems come from ads [L, P]. | None. | **Drop.** No monetisation in v0.1. |
| A news show before each day, daily challenges and chapter quests [P, L, S]. | None. | **Later.** These add flavour after the core loop is fun. |

## Answers to the 7 questions, with sources

Source keys: [L] levelwinner.com beginner's guide. [P] pocketgamer.com review. [PB] punishedbacklog.com review. [G] goodcoffeegreatcoffee.app beginner guide. [C] cozygamingpanda.com order translations. [S] Steam page for Good Pizza, Great Pizza. [B] ps4blog.net review of Good Pizza, Great Pizza on Switch.

Pages not read: thegamer.com timed out twice. Both fandom wikis, for coffee and pizza, returned 403 from the site. touchtapplay.com and talkandroid.com blocked automated readers. Facts marked "search summary" come from a web search summary of those pages, not from the pages themselves.

1. **Screen structure.** The coffee workstation runs left to right: espresso grinder and machine with small glasses and cups, then milk, ice and the steam wand, then large glasses with hot and cold water, then syrups and toppings [L]. You take the order at the counter and "go into the back of the house" to make it [P]. Serving happens by tapping the bell [L]. Unconfirmed: whether movement between the counter and the workstation is a swipe, a button or automatic. L notes that a smaller screen means "less space to navigate".
2. **Gestures.** Drag the portafilter to the grinder. Hold the grind button and release at the sixth fill frame. Tap firmly to tamp. Drag the portafilter back to the machine. Tap the brew button when the arrow is in the green zone [L]. For milk, tap the carton, then hold on the jug. Drag the jug to the wand and raise or lower it to change between steaming and stirring [L]. For ice, tap the scoop, then tap the glass. For water, tap the container, then hold on the glass [L]. For syrups and toppings, tap, then tap the drink [L]. To throw a drink away, drag it to the bottom of the screen [L]. In the pizza game on Switch, you spread the dough, select the sauce, then hold A and move the stick to spread. Cheese works the same way. R sends the pizza to the oven [B].
3. **Spreading.** Pizza sauce and cheese are select-then-hold-and-move, with a slow-cursor button [B]. Every bit costs money, so "you can't be too generous" [B]. Coffee liquids are judged by proportion in parts. An espresso is 2 parts, a scoop of ice is 1 part, and a full drink is 9 parts. Overflow is not possible [L]. Steamed milk is judged by temperature zones [L]. Latte art is free drawing with brush size, stroke type and mirror tools. It is not scored after the tutorial chapter [L, PB].
4. **Pizza cutting.** You pick up the cutter, rotate it and slice into 6 slices [B]. Unconfirmed: how uneven cuts are judged. A search summary says customers may ask for other slice counts.
5. **Several items at once.** Unconfirmed. The guides describe one order at a time. L recommends filling the milk jug while the espresso brews, so overlapping steps inside one order is possible. Burning in the oven is unconfirmed. A search summary says "well done" orders go through the oven 2 or 3 times.
6. **Orders.** Customers say the order in their own words, sometimes as a riddle [P, S, C]. "What?" gives a plainer version, starts the customer timer and makes the ticket more precise [L]. The ticket at the top of the screen is a transcript of the conversation [L]. You can check recipes on the tablet before taking an order, at no happiness cost [L].
7. **Scoring and progression.** Happiness drains while the customer waits. Tips depend on happiness, with a big drop below 50 percent. Complex orders drain slower [L]. A wrong coffee is refunded at 100 percent [L, PB]. A day runs from 8:00am to 8:00pm, and orders taken before closing can still be finished [L]. End of day shows revenue and tips, minus rent and supplies [B]. You pay for the items used and thrown away [P]. Upgrades are longer days, patient customers, a mascot or tables for more customers, a faster oven, and a toppings guide or cup guide. Machine upgrades and new models also exist [L, B].

## Source URLs

- [L] https://www.levelwinner.com/good-coffee-great-coffee-beginners-guide-tips-tricks-strategies/
- [P] https://www.pocketgamer.com/game-reviews/good-coffee-great-coffee/
- [PB] https://punishedbacklog.com/good-coffee-great-coffee-review/
- [G] https://goodcoffeegreatcoffee.app/guides/beginner-guide
- [C] https://cozygamingpanda.com/good-coffee-great-coffee-order-translations/
- [S] https://store.steampowered.com/app/770810/
- [B] https://www.ps4blog.net/2020/12/beyond-playstation-good-pizza-great-pizza-review/
