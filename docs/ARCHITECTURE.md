# Architecture

Plain HTML, CSS and canvas with no build step. The scripts are plain `<script>` tags that share global scope, loaded in the order below. The canvas fills the window: the stage is at least 390×560 units and grows to match the screen's shape.

## Files

| File | Contents |
|------|----------|
| `js/config.js` | Version, modes, rooms and their six named places, timings |
| `js/save.js` | Find counts, completed rooms, settings and the `taught` flag |
| `js/audio.js` | Sound effects made with Web Audio |
| `js/layout.js` | Pure geometry: stage size, background crop, toy row, the six places, where a toy peeks |
| `js/art.js` | Pictures that exist, loading, trimming empty space around them |
| `js/particles.js` | Sparkles and bursts |
| `js/toys.js` | Shared drawing helpers and the 12 drawn toys |
| `js/pieces.js` | The 36 drawn furniture pieces, their sprites and outlines |
| `js/game.js` | State (`menu`, `play`, `win`), hiding toys, taps, hints, room changes. All delays run on the game clock |
| `js/draw.js` | Rooms, furniture, toy row, houses, curtain, menu and win pictures |
| `js/main.js` | Canvas sizing, screens, frame loop, input, service worker updates |
| `index.html`, `css/style.css` | Page markup and styles |
| `sw.js`, `manifest.webmanifest` | Offline cache and PWA install |
| `tests/run.mjs` | Test runner |

## Pictures

Put a file in `art/game/` (`room-*` as `.jpg`, the rest `.webp`), add it to `ART` in `js/art.js` and to `ASSETS` in `sw.js`. Nothing else changes. `art.js` trims see-through space, and the toy's peek follows the real outline. The floor line of a room picture is `BG_ANCHOR.line` in `layout.js`. A piece whose shape cannot hide a toy on some side lists its allowed sides in `pieces.js`; check this when its picture arrives.

## Updates

`js/main.js` registers `sw.js` and checks for updates two ways:

- It calls `registration.update()` on load, when the tab regains focus, and every minute. A new service worker takes over as soon as it installs.
- Every two minutes, and whenever the tab becomes visible, it fetches `js/config.js` with caching disabled and compares `GAME_VERSION`.

Either way, the page reloads to pick up the new version, but not in the middle of play. A pending reload happens at the next menu or win screen.

## Sound

- Songs are in `assets/music/`, effects in `assets/sfx/`. Both are made by the scripts in `games-refresh/tools` (outside this repo).
- `js/tracks.js` (songs and credits) and `js/clips.js` (effect files and credits) are written by those scripts. `js/music.js` and `js/sfx.js` are shared by the games (master copies in `games-refresh/shared`).
- Songs are not in the service worker's install list. After the first tap the page fetches them one at a time into the `hide-seek-rooms-music-v1` cache, which game updates keep. A song is played from a `blob:` URL, never straight from a cached address (iPhone Safari needs Range answers the service worker does not give).
- The synth sounds play only if an effect file is missing.
- Every song and recording must have its credit; the tests check it.
