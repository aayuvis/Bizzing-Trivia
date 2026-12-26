# Bizzing Trivia

*Know what nobody else knows.* A trivia app for ages 6 to 14, one of the Bizzing family. 37,255 questions moved here from
Bizzing Bee, each with a fact behind the answer, 83 niche topics cut from them, and 19 picture topics made from the family's own art.

```bash
npm start          # http://localhost:8080 (add ?demo for a sample child; it saves nothing)
npm test           # every question, and every rule: about 2 seconds
npm run check      # the app in Chromium, four sizes, light and dusk, offline: about 20 seconds (needs Playwright)
./deploy.sh --dry  # what would be published
```

| Where | What |
| --- | --- |
| **Cards** | A deck of ten: guess, turn it over, read the fact. Pocket the good ones, ask for "more like this", then three questions on what you saw |
| **Master** | 135 topics from simple to niche to pictures. Up to five sets of ten, then a crown quiz (10 of 12) wins the crown and its title |
| **Buzz** | The month's news worth knowing, written for children, each story with its sources, and a ten-question quiz |
| **Play** | Today's ten and 17 games: five to look at, four big, five quick, three to play together |
| **Me** | Coins and the shop (faces, card looks, "take two away"), crowns, pocket, review and coach, medals, the grown-ups' page |

No accounts, ads, analytics or streaks. Nothing about a child leaves the device.

`from-bee/` is Bee's Trivia and Hive Mind exactly as they were. It is the source record and never ships. How the bank was
made, and every question held back with its reason: `tools/migrate-bank.cjs`, `tools/fact-fixes.cjs`, `docs/bank-report.json`.

## Pictures and what came from the family

`tools/visual.mjs` makes `app/pics/` and the picture topics from the sibling repos: Geography (195 flags, country shapes, painted
landmarks and national parks, ages of the Earth, creatures), English (storybook scenes, where sayings come from), India (great
Indians, dishes, wild places), Bee (creatures) and the painted scenes of all of them. Paintings are labelled as paintings. Flags are
flag-icons (MIT); India is drawn as the Survey of India draws it. `tools/niche.cjs` cuts the niche topics out of the bank.

## A new month of the Buzz

Add an edition to the top of `app/buzz.js`: six or more stories, each found in at least two trusted sources, no crime, war, disaster
or party politics, with a "wow" line and a painted scene from `pics/plates`; then ten questions whose answers are in the stories.
`npm test` holds it to that. A grown-up reads it before it is published.
