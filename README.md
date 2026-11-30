# Tidebound — a tidal atoll survival game

Shipwrecked on a lonely atoll. The tide comes and goes, the reef shark hunts
after dark, and storm surges swallow the low sand. Gather shells, fish and
driftwood, build a stilt hut and a raft, and live through the tide, the night,
the shark and the surge. Survive to Day 4 to become Tidebound.

## How to play

- **WASD / arrow keys** — walk. **Click** the sand or a resource to walk there.
- **E** — gather the nearest shell, fish or driftwood.
- **H** — build a stilt hut (5 driftwood): food stored here stays above the tide.
- **R** — build a raft (4 driftwood + 2 shells): ride out the storm surge on it.
- **F** — build a campfire (2 driftwood): light and warmth that keep the shark away.
- **T** — craft a torch (1 driftwood + 1 shell), **L** — light it after dark.
- **C** — cook a fish at a lit campfire. **1** — eat a fish (+25 hunger).
  **2** — eat cooked fish (+45 hunger, +5 health).

Watch your health and hunger, mind the tide meter, and get out of the water
— or into the light — when the shark's fin cuts the lagoon at night.

## Entry

Built for the make.fun bounty "Make the best survival game":
https://make.fun/bounty/best-survival-game-20261130-2200

Static files only — open `game/index.html` from any static server and play
in desktop Chrome. No network requests, no copied art or names: every line of
the game and every pixel is original.

Screenshots are deterministic `?shot=` scenes: `?shot=start`, `?shot=play`,
`?shot=night` and `?shot=build` stage the real game, played forward by an
autopilot from a fixed seed, then freeze the frame.
