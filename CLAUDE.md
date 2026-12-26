# CLAUDE.md — Bizzing Trivia

Read this, then [README.md](README.md). A trivia app for ages 6–14 on Bizzing Bee's architecture (26 Dec 2026, the owner:
"Using the bizzing bee architecture create a trivia app"; "Copy bizzing trivia and hive mind to this repo … I am removing it
from bizzing bee"). Work autonomously, verify headlessly, batch and ship.

**The second release** (the owner, 26 Dec 2026): "simple app… i learn trivia through cards… random facts… trivia master a topic… simple to
niche… a monthly buzz… many different types of trivia games and currency to win and spend", "visual Trivia too", "look at other repos".
Tabs: **Cards · Master · Buzz · Play · Me**. What a trivia-hungry child wants, and what each part is for: a "no way!" every few seconds
(cards), something to stump a grown-up with (pocket, Stump), to be THE shark kid (crowns and titles), a rabbit hole (more like this),
someone to beat and something to show for it (rivals, coins, the shop).

## Shape

Vanilla JS, **no build**: classic scripts on `window`, `state → HTML string`, every tap a `data-act`.

| File (`app/`) | Owns |
| --- | --- |
| `store.js` | The storage seam (the only file that names localStorage), versions, backup, PIN |
| `engine.js` | Every rule: known, missed, won back, stops, Today's ten, level, coins, medals, games. Pure; the day and the dice are passed in |
| `cards.js` | The deck on the front tab |
| `buzz.js` | The month's news, by hand, each story with its sources |
| `bank/niche.js`, `bank/visual.js`, `pics/` | Niche and picture topics. **Generated** by `tools/niche.cjs` and `tools/visual.mjs` |
| `bank.js`, `bank/` | Questions, one file a topic a level, loaded when needed. **Generated: never edit** |
| `games.js` | Every round of questions, one round object `BT.R`, one question card |
| `views.js` · `main.js` · `ui.js` | The tabs and pages · drawing, routes, acts, keys · small shared pieces |
| `sw.js` | Offline. The app under the release's stamp; questions in their own cache, named for the bank |

## Rules

1. **`from-bee/` is an archive.** Never edit it, never ship it. `trivia-all.json` in it still holds questions Bee's owner
   deleted: never serve it.
2. **The bank is made, not typed.** Change `tools/fact-fixes.cjs` or `tools/migrate-bank.cjs`, run the second, then
   `tools/visual.mjs`, then `npm test`. A question leaves only with a
   reason in `docs/bank-report.json`. Never loosen `test/bank.cjs`; fix the question.
3. **The facts have no sources** and no second reader has checked them. Never claim otherwise. New questions need a source.
   **The fact check of 26 Dec 2026** has now read every question once. First pass: every quotation, every record, 411 that go out of
   date, 264 at random (70 put right, 13 held back: `tools/fact-fixes.cjs`). Second pass: the other 35,400 (`tools/fact-fixes-2.json`:
   886 put right, 4 held back; the second file wins). The readers caught 50 of 51 mistakes planted among them, but the planted ones were
   easy: subtle errors remain. They worked mostly from general knowledge, with about 100 look-ups. NOT read: the wrong choices of the
   word-meaning questions. A saying nobody can trace is "often credited to", never "said". Records are dated ("in 2019…").
4. **Known means right the first time. Won back means right on two later days** (after 1, then 3). True or False and the
   clock are never evidence that something is known, though their misses still come back.
   A card just turned over is a start, not knowledge (`learnCard`): it goes to Review, whatever was answered minutes later.
   An answer given with a bought help is not evidence either.
5. **An answer holds, right or wrong, until Next**: the fact is the lesson. (The family's other apps move on by themselves
   after a right answer; here only Against the Clock does.)
6. **Coins only for learning**: 1 a new right answer when six in ten of the round are right, a set 5, a game played well (four in five) 5, the summit
   10, a crown 20, at most 100 a day. Tapping at random earns nothing (`test/engine.cjs`). No streaks, chance or ads; medals are
   never for time. The shop sells looks and helps, never a question or a topic.
7. **True and false are drawn in equal number.** Four in five of the statements in the bank are true.
8. **Child data is a first name, an age band and a face.** Nothing is sent. Change `privacy.html` first if that ever changes.
9. **The five-tab layout**: a bar on a phone, a rail from 900px; any other page fills the window with ONE close button; at most
   one accent button (`.go`) a page; solid blocks, no borders or shadows; Hanken Grotesk; light and dusk. A game is one
   bright colour and one character. Hive Mind is pink, and Brainiac is hers and the app's.
10. **Everything works by touch and by keys**: 1–4, Enter, Esc, ← →. No emoji in a control.
11. **A painting says it is a painting.** Pictures are the family's own; India is the Survey of India's depiction; only the 195 are
    asked as countries; near-identical flags are never offered together. No deity is a quiz picture.
12. **The Buzz**: no pictures (owner, 26 Dec 2026: "they are wrong and out of context"; each story leads with a number of its own), at least two trusted sources a story, nothing frightening, and a grown-up reads an edition before it goes out.
13. Never put a model identifier or a key in anything pushed.

## Open

- **The family wallet and the Hive.** Coins live in `k.coins` with the family's events and amounts. The shared wallet and activity
  drop-ins refuse an app id they do not know; `trivia` must first be registered in Bizzing_Schedule.
- **A second reader** is still owed to Geography's landmarks and ages of the Earth, and so to the picture topics cut from them.
- **December 2026's Buzz** had every claim checked again on 26 Dec against at least two outlets, through search summaries only (the pages
  themselves could not be opened from the build). A grown-up has not read it yet.
- **A human second reader** for the bank; start with the shelves with the most errors (word origins, word meanings, space, books).
- **Not built**: music, My Feed.
- The right answer is the longest choice about 36% of the time (chance is 25%). Fixing it means rewriting choices.

## Verify and ship

`npm test` and `npm run check`, commit, push, then `./deploy.sh`. Prove a new check by breaking what it guards.
Development is on `claude/cool-dirac-awn0hb`; `gh-pages` is the live site.
