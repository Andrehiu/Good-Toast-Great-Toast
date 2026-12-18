# Counter and orders

## Sub-features
Customer, speech bubble, "Coming right up!", "Huh?", order ticket, tray of 3 plates, serving by drag.

## How to get to it (user POV)
Start a day; the first customer walks up after 1 s.

## Driving it with Playwright
`Bot.reply(huh)` taps `[data-reply="huh"]`, then `[data-reply="ok"]`. Serving drags `[data-src="landed"]` onto `#cust`.

## Gotchas
Patience starts at the first reply. Day time pauses while a popup (book, ticket, reviews) is open.
