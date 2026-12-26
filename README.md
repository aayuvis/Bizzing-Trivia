# Bizzing Trivia

*Know a little about everything.* A trivia app for ages 6 to 14, one of the Bizzing family. 37,272 questions in 33 topics
and five levels, moved here from Bizzing Bee, each with a fact behind the answer. What a child misses comes back until it sticks.

```bash
npm start          # http://localhost:8080 (add ?demo for a sample child; it saves nothing)
npm test           # every question, and every rule: about 2 seconds
npm run check      # the app in Chromium, four sizes, light and dusk, offline: about 20 seconds (needs Playwright)
./deploy.sh --dry  # what would be published
```

| Where | What |
| --- | --- |
| **Today** | Today's ten (up to four that slipped, the rest new) and the next stop |
| **Learn** | 33 topics in seven lands; each topic, at each level, is a road of ten-question stops |
| **Review** | Missed questions: right on two later days and they are won back. The coach names the topic that trips you |
| **Explore** | **Hive Mind** (Classic, Trivia Squares, Against the Clock), The Climb, Quiz Night (2–4 players), True or False, Picture Round, Riddles Aloud |
| **Me** | Faces, medals, coins, topics, settings, the grown-ups' page |

No accounts, ads, analytics or streaks. Nothing about a child leaves the device.

`from-bee/` is Bee's Trivia and Hive Mind exactly as they were. It is the source record and never ships. How the bank was
made, and every question held back with its reason: `tools/migrate-bank.cjs`, `docs/bank-report.json`.
