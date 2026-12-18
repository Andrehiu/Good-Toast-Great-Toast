# Day, summary, shop

## Sub-features
3-minute day, quick 1-minute day, closing rule, ledger, goal bonus, reviews, shop, next day.

## How to get to it (user POV)
Start screen button "Open the café", or "Quick 1-min day".

## Driving it with Playwright
`day.spec.ts` plays a full day and reads the ledger from `window.__gtgt`. `shop.spec.ts` buys the cheapest item between days.

## Gotchas
A full day is 3 minutes of real time; raise the test timeout. A customer already waiting at 8 PM stays until served.
