# CLAUDE.md — Bizzing Trivia

Read this, then [README.md](README.md). A trivia app for ages 6–14 on Bizzing Bee's architecture (26 Dec 2026, the owner:
"Using the bizzing bee architecture create a trivia app"; "Copy bizzing trivia and hive mind to this repo … I am removing it
from bizzing bee"). Work autonomously, verify headlessly, batch and ship.

## Shape

Vanilla JS, **no build**: classic scripts on `window`, `state → HTML string`, every tap a `data-act`.

| File (`app/`) | Owns |
| --- | --- |
| `store.js` | The storage seam (the only file that names localStorage), versions, backup, PIN |
| `engine.js` | Every rule: known, missed, won back, stops, Today's ten, level, coins, medals, games. Pure; the day and the dice are passed in |
| `bank.js`, `bank/` | Questions, one file a topic a level, loaded when needed. **Generated: never edit** |
| `games.js` | Every round of questions, one round object `BT.R`, one question card |
| `views.js` · `main.js` · `ui.js` | The tabs and pages · drawing, routes, acts, keys · small shared pieces |
| `sw.js` | Offline. The app under the release's stamp; questions in their own cache, named for the bank |

## Rules

1. **`from-bee/` is an archive.** Never edit it, never ship it. `trivia-all.json` in it still holds questions Bee's owner
   deleted: never serve it.
2. **The bank is made, not typed.** Change `tools/migrate-bank.cjs`, run it, run `npm test`. A question leaves only with a
   reason in `docs/bank-report.json`. Never loosen `test/bank.cjs`; fix the question.
3. **The facts have no sources** and no second reader has checked them. Never claim otherwise. New questions need a source.
4. **Known means right the first time. Won back means right on two later days** (after 1, then 3). True or False and the
   clock are never evidence that something is known, though their misses still come back.
5. **An answer holds, right or wrong, until Next**: the fact is the lesson. (The family's other apps move on by themselves
   after a right answer; here only Against the Clock does.)
6. **Coins only for learning**: 1 a new right answer when six in ten of the round are right, a stop 5, the summit 10, a whole
   level 20, at most 100 a day. Tapping at random earns nothing (`test/engine.cjs`). No streaks, chance or ads; medals are
   never for time.
7. **True and false are drawn in equal number.** Four in five of the statements in the bank are true.
8. **Child data is a first name, an age band and a face.** Nothing is sent. Change `privacy.html` first if that ever changes.
9. **The five-tab layout**: a bar on a phone, a rail from 900px; any other page fills the window with ONE close button; at most
   one accent button (`.go`) a page; solid blocks, no borders or shadows; Hanken Grotesk; light and dusk. A game is one
   bright colour and one character. Hive Mind is pink, and Brainiac is hers and the app's.
10. **Everything works by touch and by keys**: 1–4, Enter, Esc, ← →. No emoji in a control.
11. Never put a model identifier or a key in anything pushed.

## Open

- **The family wallet and the Hive.** Coins live in `k.coins` with the family's events and amounts. The shared wallet and activity
  drop-ins refuse an app id they do not know; `trivia` must first be registered in Bizzing_Schedule.
- **Not built**: music, My Feed, worlds and extras in a shop.
- The right answer is the longest choice about 36% of the time (chance is 25%). Fixing it means rewriting choices.

## Verify and ship

`npm test` and `npm run check`, commit, push, then `./deploy.sh`. Prove a new check by breaking what it guards.
Development is on `claude/cool-dirac-awn0hb`; `gh-pages` is the live site.
