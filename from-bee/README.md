# Bee Trivia and Hive Mind, as they were in Bizzing Bee

Copied byte for byte from `aayuvis/Bizzing-Bee`, branch `claude/amazing-knuth-4aemgz`, commit `eecba3cdd7b87d51fa0cde9b72d55814ac14f827`
(26 Dec 2026), before they were removed from Bee. **Do not edit anything here.** It is the source record and the input
to `tools/migrate-bank.cjs`; it never ships with the app.

| What | Files (`spellbound-app/`) |
| --- | --- |
| The question bank, as served | `trivia-data.js`, `trivia-q1.js` … `trivia-q5.js`, `trivia-words.js` |
| The authoring master (older: it still holds questions Bee's owner deleted; never serve it) | `trivia-all.json` |
| Hive Mind and Word Lore (one engine) | `lore.js` |
| Bee Trivia, the older quiz | `trivia.js` |
| Topic stickers, art, Hive Mind's and Word Lore's characters | `trivia-icons.js`, `app-art/`, `avatars/` |
| The recorded riddles | `voice/tq*.mp3` |
| Authoring pipeline and clean-up tools | `pipeline/`, `tools/`, `qc-*.json` |
| Their tests | `tests/` |
| What the two screens stood on, for reference (stage kit, page helpers, trivia training) | `saga2.js`, `saga2.css`, `app3*.js`, `boot-lazy.js`, `store.js`, `icons.js`, `kid-safe.js`, `figurative-data.js` |

The two screens do not run from this folder alone: Bee's page around them is not copied.
