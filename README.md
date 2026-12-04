# chainfire-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/feiyangwang51-spec/chainfire-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/feiyangwang51-spec/chainfire-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**CHAINFIRE — the word game where the alphabet burns.**

CHAINFIRE is a one-player word-chaining game with a twist: **the alphabet burns
down as you play.** Every letter inside a word you play gets hotter, and a letter
used inside 6 different words burns out forever — so the game is not just about
finding the next word, it is about not painting yourself into a corner of the
alphabet.

It runs in desktop Chrome straight from this repository: static files, no build
step, no network, no install.

## How to play

- **Chain words.** The game opens with a word (say GARDEN). Each word you play
  must *start with the last letter* of the word before it: GARDEN → NECTAR →
  RIVER → …
- **The twist — burning letters.** Every letter *inside* a word you play heats
  up (the dots under each letter of the on-screen alphabet track it). A letter
  heated by **6 different words burns out**: it can never appear inside a word
  again. The letter you must start with is the fireproof chain link — it may
  always open your word, and it never heats up.
- **Don't get cornered.** The board always shows how many words are still
  possible from the current letter. When that counter reaches zero, the fire
  wins on the spot. A wrong, unknown, or already-played word costs a strike;
  running out of time costs a strike; **3 strikes** ends the game.
- **Score.** 1 point per letter, +2 for each rare letter (J, Q, X, Z). Every 5
  words chained raises your score multiplier (×1, ×2, ×3…). A hint costs 10
  points. Turns start at 45 seconds and tighten slowly as your chain grows.

## Controls

- **Keyboard:** type a word and press **Enter**.
- **Mouse:** click letter tiles to spell (burned letters can only be clicked as
  the opening letter), then click **Play**.
- **Hint (−10)** fills in a word that works. **Rules** re-opens the how-to-play
  panel without ending your game.

## The wordplay, in one paragraph

Most chaining games only shrink by the words you have used. CHAINFIRE also
shrinks by the *letters* you have used: common letters (E, A, T…) burn first,
so greedy play with easy words quietly burns down the very letters you need
later. Winning play spreads across the alphabet, saves hot letters, and watches
the "words still possible" counter the way a chess player watches the clock.
A perfect game lasts about twenty words; the rarest ending is running the
dictionary completely out of fuel.

## Layout

- `game/index.html` — title / how-to-play screen, game board, game-over screen
- `game/style.css` — the ember theme and the alphabet heat map
- `game/src/words.js` — the game's dictionary (a curated list of common words)
- `game/src/game.js` — the rules engine (pure logic, no DOM; unit-tested in Node)
- `game/src/main.js` — browser wiring: timer, heat-map rendering, sounds
- `screenshots/` — title, mid-game, and game-over screenshots
- `main.ts`, `vendor/makefun-game.ts` — the make.fun hand-in program and its
  vendored dossier library

MIT licensed — see `LICENSE`.

## Run it

```sh
cd game && python3 -m http.server 8080   # then open http://localhost:8080
```

Opening `game/index.html` directly from disk also works. The make.fun hand-in
program at the repository root copies `game/` and `screenshots/` to the output
directory and writes the entry dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=5t6y5pnc&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
