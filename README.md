[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Ldz177/makefun-best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Ldz177/makefun-best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# The Last Light

A point & click adventure, built for make.fun's **best point and click game** bounty.
Milo, the young keeper of a storm-bound lighthouse, must light the great lamp before
the storm swallows the ship *Gull* waiting out in the black water.

## How to play

Serve the game (any static server works) and open it in a desktop browser:

```
node serve.ts
# open http://localhost:8080
```

No build step, no network: every picture is drawn by hand on canvas, every sound is
synthesised with WebAudio.

- **Click the floor** — Milo walks there.
- **Click a thing** — Milo walks to it and uses it (or looks at it with a right-click).
- **Click an item in the inventory strip**, then click a thing — use the item on it.
- **Click a dialogue line** — advance the conversation. `Esc` puts an item away, `M` mutes.

## The story

1. **The rug** hides the brass key your mother always hid there.
2. The key opens the **iron-bound chest** — inside, the last can of lamp oil.
3. **Barnaby**, the old owl on his perch, has lost his spectacles and cannot see his
   own feet. Find them in the **armchair** and give them back: he remembers the boy
   who brought them before, and hands over his matches.
4. Climb the **stair door** to the lamp room. Pour the **oil** into the great lamp —
   a dry wick will not catch — then strike a **match**.

Barnaby remembers everything you do: his lines change after you meet him, after you
find his spectacles, and after you give them back. The telescope shows the *Gull*
waiting in the storm — and answering, once the light burns.

Light the lamp, and the ending screen tells you how fast you did it.

## Layout

- `game/index.html` — the page; `game/src/main.js` boots the loop.
- `game/src/config.js` — tuning numbers and the storybook palette.
- `game/src/state.js` — the game state, inventory and the flags Barnaby remembers.
- `game/src/world.js` — the two scenes, their hotspots and the puzzle rules.
- `game/src/dialogue.js` — the dialogue queue, the typewriter, Barnaby's lines.
- `game/src/render.js` — all hand-drawn art: cottage, lamp room, Milo, the owl.
- `game/src/input.js` — pointer and keyboard input, click classification.
- `game/src/audio.js` — synthesised sound effects and wind ambience.
- `game/src/shots.js` — the staged screenshot scenes (`?shot=cover|dialogue|lantern|ending`).
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — the tiny static server for local play.
- `shots.json` — which `?shot=` scenes the four screenshots come from.

## Screenshots

Four real renders of the game's own code, taken in a desktop browser:

1. `1-cover.jpg` — the cottage: Milo, three glowing hotspots, Barnaby speaking, two items in the inventory.
2. `2-dialogue.jpg` — Barnaby hands over his matches after Milo returns his spectacles.
3. `3-lantern.jpg` — the lamp room: the oiled lamp waiting for a match.
4. `4-ending.jpg` — the light is lit; the *Gull* answers with three blinks.
