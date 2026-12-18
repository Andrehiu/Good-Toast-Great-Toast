# Page loads

## Sub-features
Root element, landscape lock message in portrait.

## How to get to it (user POV)
Open the page on a phone held sideways.

## Driving it with Playwright
`npx playwright test tests/live/verify.spec.ts --trace off`.

## Gotchas
Portrait shows "Turn your phone sideways". The tests use 844x390, so they never see it.
