# GameHub (formerly PlayStack)

A U.S.-focused browser game hub, inspired by dautri.com, shipped as **one self-contained HTML file**
(`dist/gamehub.html`). Renamed from PlayStack to **GameHub** in Nov 2026 (saved-data keys still start with `ps_`
/`playstack_` on purpose, so nobody loses their profile). The folder is still called `playstack/`.
Offline it needs no server: profile, XP, stats and streaks live in the browser's localStorage. With an
online service configured (section 5e) it also gets real chat, rooms and ranked Elo.

Inna is the owner of this project. **She has no coding background** — explain things in plain English,
skip the jargon, and don't hand back code snippets as an explanation. She wants direct, practical
output: say what changed and what it does, not how clever the implementation is.

---

## 0. How Inna updates the site (live since Nov 2026)

* Live at **https://gamehub.us.com**. **Since Nov 24 2026 hosted on Cloudflare Pages** (project `gamehub`,
  gamehub-8w2.pages.dev, output `dist/site`, no build command; every push to `main` goes live in ~2 min, free).
  Domain registered at Porkbun, nameservers at Cloudflare (DNS: CNAME @ and www → gamehub-8w2.pages.dev, proxied).
  The old Netlify site is disconnected from GitHub and kept only as a backup for a week. Supabase backend,
  Google sign-in configured. Discord: https://discord.gg/BE5xR57DHm.
* **The code lives on GitHub: https://github.com/xfg1617/gamehub (branch `main`)**, pushed Nov 23 2026. Work in a
  clone of it; after a change: `python3 build.py`, run the tests, commit (including the built `dist/site/`) and push
  `main`. Once Inna links the repo in Netlify (GITHUB-DEPLOY.md step 3), every push to `main` goes live by itself.
  `tools/tailwind/node_modules` is not in git: `cd tools/tailwind && npm install` in a fresh clone.
* **Deploys (Nov 2026): moving to GitHub → Netlify** (`backend/GITHUB-DEPLOY.md`). Netlify publishes `dist/site/`
  (`netlify.toml`): index.html + `og/*.png` banners + favicon + `_redirects` (`/r/*` → index.html), and runs
  `netlify/edge-functions/room-preview.js` (made by build.py) for link previews. **Commit the built `dist/site/`**
  (Netlify builds nothing). Until her repo is connected: send `dist/upload-to-netlify/index.html` (or the
  `dist/site` folder for drag-and-drop) and a fresh `gamehub.zip`.
* Each session: unzip / clone, read this file, make the change, `python3 build.py`, run `t_all.py` + the tests for
  what changed, then push (or send files).
* Always tell her whether Supabase needs a change (new SQL, settings). Usually it doesn't.
* Logos: `logo/` (full logo navy/transparent, 512 icon navy/transparent).

## 0b. Two sessions at once (Nov 28 2026, Inna)

* Inna runs two Claude sessions: **one works on Where Am I? only, the other on the rest of the site.**
* The Where Am I? session owns: `src/games/geo*.js`, `src/css/39-geo.css`, `functions/api/mly.js`, `tools/geo/`,
  `assets/site/geo/`, `test/*geo*`. **The other session must not change these files**; if something there needs a fix,
  tell Inna so she can pass it on. The Where Am I? session doesn't change anything else (except its own notes, its
  What's new entry and Vietnamese lines for its own text).
* Both push to `main`, so **before every build: `git fetch origin main && git merge origin/main`**, then build, test and push.
  The built files (`dist/gamehub.html`, `dist/site/index.html`) clash whenever both sessions change things: never pick one
  side, just rebuild after merging. If a push is refused, fetch, merge, rebuild and push again.

## 1. Non-negotiable design rules

These were decided over many rounds. Do not drift from them, and do not "modernise" the look.

* **Arcade / pixel-art look.** Navy ocean background, ink-outlined square panels with hard drop
  shadows, chunky 3D-press buttons that visibly depress.
* **Square corners everywhere.** Only actual game pieces (pool balls, checkers, poker chips) are round.
* **No purple or indigo gradients. No neon glows. No soft rounded-square "card" sections.**
  Anything that looks like a generic AI-generated website or a SaaS dashboard is wrong.
* **Fonts:** `Outfit` and `Plus Jakarta Sans` for UI text; `Arcade Pixel` (Jersey 15) for pixel labels,
  applied via the `.pix` class.
* **Palette** (set at runtime in the Tailwind config, also available as CSS variables):
  `ink #050E18`, `canvas`, `card`, `elevated`, `well`, `line`, `bone #F7F4EC`, `muted #9DB4CC`,
  `amber #F5B041`, `teal #2DD4BF`, `coral #FB7185`, `emerald #34D399`.
* **Art is hand-drawn SVG or canvas.** No stock images, no icon fonts, no emoji as the main artwork
  (emoji are fine as small avatars/labels).
* **Accounts (changed Nov 2026, Inna's request):** everyone starts as an invisible *anonymous* guest (no sign-in
  needed to play). "Save progress · Log in" lets a guest create a real account (email + password, or Google); the
  new account starts fresh (Inna's rule, Nov 2026; same Supabase user, upgraded). Logging in on another device loads
  the account's progress. 13+ only (checkbox on sign-up, Terms/Privacy page). Names are unique online.

## 2. How the file is built

The shipped artifact is `dist/gamehub.html`. **Never hand-edit it** — it is generated. Edit the files below
and rebuild.

```
base/playstack_base.html   the page itself: layout, menus, profile, Naval Grid, Daily Word,
                           Four-in-a-Row, sounds, navigation, the keyboard/bootstrap code
src/core.js                the shared game framework (registerGame, timers, setup screens, room codes,
                           leave check, chat, motion helpers, chips, ...)
src/icons.js               pixel icons for the older registered games' tiles (new games add their own)
src/css/NN-name.css        styles, added in file-name order — the number keeps the order CSS needs
src/games/*.js             one file per game, added in alphabetical order
src/dict.json              word list for Word Connect
build.py                   inserts the CSS before </style> and the JS before section "8. KEYBOARD LISTENERS"
```

```bash
python3 build.py              # rebuild dist/gamehub.html (styling is built in; add --cdn to skip that)
node --check dist/_check.js   # syntax-check the generated script block
```

**Styling is built into the file:** `build.py` runs Tailwind 3.4 from `tools/tailwind/` (its `node_modules` is not
in the zip — `cd tools/tailwind && npm install` to get it) over the finished page and puts the CSS at the END of
`<head>` (where the old CDN put it, so Tailwind classes win over the page's own rules — e.g. `lg:hidden` on the
phone tab bar). Without the tool the build keeps the CDN and says so. Classes made from pieces at run time must be
listed in `SAFELIST` in build.py.

Adding a new game needs **no build.py change**: drop `src/games/foo.js` (and `src/css/NN-foo.css`) in.
History: until Nov 2026 only the built HTML existed; `src/` was re-created from it and proven to rebuild it
byte-for-byte. All earlier edits to the old base (sound engine, navigation, profile stats) are now simply part
of `base/playstack_base.html`.

## 3. The game framework (`src/core.js`)

A game is one IIFE that ends with `registerGame(mod)`.

```js
const mod = {
  id, name, icon, cats, sub, color, tone, btn,     // tile + shelf placement
  blurb,                                            // one line on the tile
  rules: { tag, steps: [...], tip },                // shown in the Rules view
  profileTiles: (s) => [...], extraRows: (s) => '', // profile page stats
  engine: { ... },                                  // pure functions, for headless tests
  open(root) { ... }, close() { ... },
};
registerGame(mod);
```

Helpers available to every game — **always use these, never the raw browser equivalents**, because
they are cancelled automatically when the player leaves a game:

| use | instead of |
| --- | --- |
| `gTimeout` / `gClear` | `setTimeout` / `clearTimeout` |
| `gInterval` / `gClearInt` | `setInterval` |
| `gRaf` | `requestAnimationFrame` |
| `gOn(target, type, fn)` | `addEventListener` |
| `gSleep(ms)` | a bare promise (resolves `false` if the player left) |

Also: `gameShell(root, mod, toolsHTML, maxCls)` builds the header; `setupScreen(body, mod, opts, onStart)`
builds the pre-game options screen; `makeClock(host)` returns `{start, stop, idle}`;
`reportGame(id, result, {elo, xp, label})` records the match; `gstat(id)` gets that game's stat object;
`gameResult({...})` shows the end-of-game modal; `showToast(msg, 'error')`; `esc`, `pct`, `srow`,
`rnd`, `pick`, `shuffle`; `profile` (the live player object).

`GT.cur` is a session token. Every game does `tok: ++GT.cur` on start and checks
`if (G && G.tok === tok)` inside delayed callbacks, so a game that was closed can't keep running.

**Sound:** `SFX.play(name)`. Defined names include `move capture check card deal chip dice ball rail
pocket roll crash pins strike meow nope draw reveal vote coin word wrong win lose tick`. New sounds are
built with `SFX.def(name, fn)` using `SFX.tone({type,f1,f2,t,d,v})` and `SFX.noise({...})` — no audio files.

## 4. Games currently in the hub

In `base/` (older, not in `GAME_MODS`): **Naval Grid** and **Daily Word** (offline versions). Four-in-a-Row now
lives in `src/games/fourinarow.js`; online versions: `navalnet.js` (hidden tile) and `wordduel.js`.

In `src/games/` (all registered through `registerGame`): Chess, Checkers, **Pool**, Poker,
Blackjack, Bowling, Word Connect, Find the Impostor, Hot Potato Cats, Color Clash, Property Tycoon,
Doodle Guess (was Doodle Chain), **Tic-Tac-Toe**, **Dominoes**, **Frontier Isles**, **Manor Mystery**, and since
Nov 24 2026 **Hedge Run**, **Bullshit** (was Fibber), **Tunnel Trouble**, **Guild Masters** (see 5o).

Like Property Tycoon (our Monopoly-style game), **Frontier Isles** (Catan-style) and **Manor Mystery**
(Clue-style) are *original* games in a familiar genre: own names, art, suspects, tools and rooms. Never use
the trademarked names, characters or art of the games they resemble.

* **Tic-Tac-Toe** — 3 computer levels (Unbeatable = perfect minimax; `test/t_ttt.py` checks all 6,112
  games), pass & play, best of 1/3/5. Board squares must stay equal: rows/cols are `minmax(0,1fr)`.
* **Dominoes** — double-six, Draw or Block rules, 2–4 players, play to 100/150 or one round. The line is a
  "snake": rows alternate direction (`layoutLine`). Tiles keep `data-fk` ids, so `gFlip` slides played tiles
  from hand/seat to the table and drawn tiles out of the boneyard. `test/t_dom.py`.
* **Frontier Isles** — 19-hex island, 5 resources, roads/villages/towns, bank trade 4:1 (or 3:1), the
  Bandit on a 7, Longest Road, first to 8/10. Bots place by number probability ("dots") and spread.
  **Trading between players:** on your turn "🤝 Trade with players" builds any offer (give / want); each bot
  answers via `botAccepts` (it values cards by `wants`: what its next town / village / road needs) and
  refuses anyone within 2 points of winning; if several accept, you pick. Bots also ask the table on their
  turn (`botOffer`, 1-for-1, then 2-for-1): you get Accept / No thanks (auto-declines after 15 s), other bots
  may take it. Cards fly both ways (`swap`). `test/t_isles.py`, `test/t_itrade.py` (`window.__fast` speeds them up).
* **Manor Mystery** — deduction: 6 suspects, 6 tools, 9 rooms on a 3×3 map (corner passages). Bots keep a
  knowledge grid and deduce from passes, shown cards and hand sizes (`deduce`); Sharp bots only accuse when
  certain. Notebook auto-fills only direct facts. `test/t_manor.py`.
* **Word Connect** works by tapping letters (tap the last one again to undo, ⌫ Back); there is **no Enter
  button** — as soon as the letters spell a word not found yet, it goes in by itself (`autoEnter`, after a
  short pause). Dragging still submits on release; the Enter key still works. `test/t_wc_tap.py`.

## 5. Pool — the physics engine (`src/games/pool.js`)

Rewritten to be a real simulation; don't replace it with arcade approximations without being asked.

**Units.** 1 ball = 57 mm = 22 px, so **385 px = 1 m**; `g = 3777 px/s²`. Table playing surface is
912 × 452 px (2.37 m × 1.17 m). Frame is x-right, y-down, **z into the screen**.

**Ball state:** `x, y, vx, vy, wx, wy, wz, on, n, m` where `m` is a 9-float body→world orientation
matrix used only for drawing (so numbers and stripes really turn as the ball rolls).

**Constants:** `MU_S 0.2` (sliding), `MU_R 0.021` (rolling), `MU_BB 0.06` (ball-ball),
`MU_C 0.25` (cushion), `E_BB 0.95`, `ALPHA_Z 14` (spin decay), `DT 1/960`, `VMAX 2700` (7 m/s).

**The key idea:** a struck ball **slides** on the cloth until the contact point stops slipping
(slip `u = (vx + R·wy, vy − R·wx)`), then **rolls**. That one distinction is what produces draw,
follow and stun. Cushions lose energy with speed (`e = max(0.5, 0.86 − 0.04·v_in_m/s)`) and side-spin
changes the rebound angle. Cushion segments end in rounded jaw tips, so balls can rattle out of pockets.

**Verified behaviours** (keep these true if you touch the physics — `test/t_pphys.py` checks them):

| check | expected |
| --- | --- |
| ball rolling at 1 m/s | travels ≈ 2 m |
| centre hit, full contact | cue ball stops dead |
| natural roll, full contact | cue ends at 2/7 of impact speed |
| bottom spin | cue ball comes back |
| half-ball cut with stun | cue leaves at ≈ 90° to the object ball |
| running vs reverse english | ≈ −14° vs ≈ +8° off the no-spin rebound |
| 60 random breaks | no ball escapes the table, no NaN |
| one physics frame | well under 1 ms |

**Controls** (Inna specified these; don't "simplify" them):
press-and-drag anywhere on the table to swing the aim line; a full-width **pull-back power bar**
(pull left, release to shoot, < 3 % cancels); and a **cue-ball picture** to choose the hit point
(top = follow, bottom = draw, sides = english), which resets to centre after each shot.
Mouse wheel / arrow keys / ◀ ▶ buttons fine-tune the aim; Space re-fires at the last power.
The aim preview runs the *same* physics on a cloned table, so the ghost ball is exact.

## 5b. Motion — how fast things move (`MOTION` in `src/core.js`)

Inna found the games too fast and glitchy, so every game now shares one calm pace. Keep it.

* `MOTION` holds the timings (slide 480 ms, deal 440 ms, flip 340 ms, card-to-card stagger 150 ms).
* `gSnap(root)` + `gFlip(root, before, {from})` — give moving things a `data-fk` id (use `gKey(obj)`
  for card objects); after a redraw they slide from their old spot, new ones fly in from `from`
  (the deck), and a card whose `data-face` changed turns over. `gFlip` returns how long it takes, so
  the game can wait that long before the next move. `playingCardHTML(c, {fk})` supports this.
* `gSlide(el, fromRect(s))` slides one piece (chess, checkers hops); `gGhost(el)` fades a captured
  piece; `gFly(from, to, html)` sends a card across the table (Hot Potato Cats, poker chips).
* **Never put a CSS entry animation (like the old `deal-in`) on HTML that gets redrawn** — it replays on
  every redraw. That was the "cards blink" bug in poker and blackjack.
* Bots wait for the previous move to land, then "think" ~0.7–1.5 s before moving.
* Property Tycoon's board is built once and then only changed squares are updated; pawns live in
  their own layer and hop one square at a time. Below 560 px wide it switches to a tall 8×14 board.
  Square art is pixel SVG from the `ART` table in `tycoon.js` (no emoji). Each square's colour band faces
  the centre of the board; when a square is bought, its outer edge turns the owner's colour.
* Tycoon dice are **flat on purpose** (no CSS 3D): the earlier 3D cubes made some browsers flash
  semi-transparent dark lines/rectangles at random spots on the board while rolling. A throw = the die
  flies in, spins, flicks through faces (slowing down), squashes on two bounces and lands. The player
  holds the button (or the dice) to shake and lets go to throw; longer shake = harder throw. No see-through
  shadows under the dice. Don't bring back `perspective` / `preserve-3d` here.

* Chips (Poker, Blackjack) are drawn by `chipSVG(value)` (one chip from above) and `stackSVG(amount)`
  (towers of chips from the side) in `core.js`. Poker: a bet slides from the seat to the spot in front
  of it, bets sweep into the pot when a betting round ends, the pot slides to the winner. Blackjack:
  chips fly into the betting circle; at the end the dealer pays into the circle and you collect, or
  the dealer takes the bet.
* Checkers: the computer's slide is started *after* your turn begins, because starting your turn
  redraws the board (that redraw used to cut its slide off, so its pieces jumped).
* Property Tycoon auctions (setting, on by default): a skipped property goes to auction; bots value
  it by price, set completion and cash reserve (`botValue`). Naval Grid has a "Ships may touch"
  setting (`NG_TOUCH`, checked in `canPlace`).
* Tycoon board flicker fix: `sizeBoard()` sizes every square in whole *screen* pixels and lands the board
  on a screen pixel; the lines between squares are each square's own 1px border over a cream board
  (no dark gaps to shimmer). Don't put `gap` back on `.ty-board`.
* The board is re-fitted by a ResizeObserver on its column, not just on window resize. On a first visit the
  Tailwind CDN creates the two-column layout a moment *after* the board is drawn, so a board measured once
  came out ~1000px wide and pushed the side panel off screen (`test/t_tyfirst.py` reproduces this).
  Anything else that measures the page once at start-up has the same trap.
* Tycoon money is always visible: every cash change calls `moneyFlow(from, to, amount)` (a player index,
  or 'bank' = board centre, 'start', 'pot' = Free Parking, 'tile:N'), which flies green bills there.
  Balances on the player panels count up/down (`G.shown` → `G.goal`, `syncCash` runs at the end of each
  render), a receiver's balance waits until the bills arrive, and a red −$ / green +$ pops above the panel
  (or above the pawn when the panel is off screen on a phone). New money code must call `moneyFlow` too.

## 5a. Bowling (`bowling.js`) — first-person, pixel-art 3D

* Seen from the foul line through a perspective camera (`proj`, `setView`); drawn on a low-resolution
  canvas scaled up with `image-rendering: pixelated`. After a throw the camera glides down the lane and
  turns into a low "pin cam" (`camTo` blends height and tilt), then returns.
* Physics in real metres, seen from above: lane 1.054 m wide, 18.29 m to the head pin, ball 4.5–7.3 kg
  (setting), pins 1.55 kg. Straight on the oily front 11.6 m, then spin makes the ball hook. Pins topple
  when hit hard enough, slide, knock each other over and bounce off the deck's side walls. A little
  randomness (`scatter`, pins a few mm off their spots) keeps it from being the same every time.
* Checked by `test/t_bphys.py`: perfect pocket hit with hook ≈ 65–75 % strikes, head-on ≈ 10–15 %,
  slow straight ball ≈ 25 %, gutter = 0, Pro bot averages ≈ 190, Casual ≈ 130.
* Throwing (Inna asked for this): press on the ball, slide left/right low on the screen to choose the
  spot, flick upward and let go. Flick speed → ball speed (3.5–11 m/s); faster = more aim error
  (`aimError`); sideways flick → angle; the flick curving at the end → spin. Keyboard: ←/→ and hold Space.
  `test/t_bowl.py` throws with real mouse flicks and plays a whole game.

## 5c. Chat

* A global chat on the main menu and a chat room in every game (a CHAT button in the bottom-right,
  the room follows whichever game is open). Code is the CHAT block in `core.js`.
* **Offline:** just your own messages, kept in this browser (`ps_chat_v1`); no simulated people any more. **Online:** real messages only (`netChatRoom`), bots off,
  each message has a ⚑ report button.

## 5e. Online play (`src/net.js`, `backend/`)

* `src/online.json` holds the Supabase project URL + **anon public** key (never the service_role key).
  Empty = offline, and the hub behaves exactly as before (online choices hidden). `build.py` injects it
  as `window.PS_ONLINE`. Inna's setup steps: `backend/HOW-TO-GO-ONLINE.md`.
* `backend/supabase.sql` = all tables, row-level security and server functions. Players can't write
  ratings or rooms directly: `quick_match`, `create_room`, `join_room`, `add_move` (enforces turn order),
  `room_ping` (heartbeat), `report_result` (both players report; when they agree, Elo changes with K=32 for
  public/ranked rooms only; a loss counts at once; a win counts alone only if the opponent has had no
  heartbeat for 60 s), `open_rooms`. Chat: swear filter + 5 messages / 10 s limit (trigger), 3 reports hide a
  message. The file was run on a real PostgreSQL 16 with a mock of Supabase's `auth` schema: it runs cleanly
  twice and a full ranked game gives 1216 / 1184.
* Games only call `NET.*` (see the comment at the top of `net.js`). Two backends: Supabase, and a stand-in
  that links tabs of one browser (`localStorage.ps_net_local = '1'`) used by `test/t_online.py`.
* Online now: global + game chat, real "online now" count (presence), real open tables, the room-code box,
  and **Chess** (OPPONENT: Computer / Online · ranked / Friend · room code; ranked leaderboard). Next games to
  bring online: the other turn-based ones (Checkers, Four-in-a-Row, Tic-Tac-Toe, Naval Grid, Dominoes...).
* **Leaving / disconnecting (chess):** Leave (asks first: "counts as a loss"), the Lobby button, the sidebar or
  closing the page sends a `{t:'leave'}` move and reports a loss, so the other screen shows "Your opponent left
  the game. You win!" at once. A lost connection: `watchOpponent` tracks the opponent's heartbeat (by this
  computer's clock, not the server's); after 20 s it shows "X disconnected. You win in Ns" and at 65 s the
  player who stayed wins (the service accepts a lone win after 60 s). Closing a tab usually lands on this
  path (~60 s). `test/t_online_leave.py` checks all three on the real service.
* Setup screen options can be hidden with `when: (sel) => bool` (e.g. difficulty only vs the computer).
* **Inna's live project is configured** (`src/online.json`: kfydkerunjjdpcsjgmmw.supabase.co, publishable key).
  Newer Supabase projects need explicit table GRANTs (now in `supabase.sql`). `tlib.py` blocks the real
  service so ordinary tests never create junk players; only `test/t_online_real.py` connects on purpose, as
  "Test Pilot A/B" (passed: chat, presence, quick match, checkmate, Elo 1216/1184, leaderboard; a guest
  account editing `ratings` directly gets "permission denied"). Supabase-js is pinned at 2.118.0.
* **Waking up / flaky connections (Nov 2026, Inna's iPad: "permission denied for function quick_match", "TypeError: Load
  failed")**: every server call goes through `rpc()` in net.js: it refreshes the sign-in when it expires within a minute,
  and on a sign-in error (anon role → permission denied) or a dropped request it refreshes / waits 1.5 s and retries once.
  Still failing → plain messages ("Connection problem. Check your internet and try again." / "Your connection to GameHub
  timed out. Please try again."). The tab also refreshes the sign-in when it becomes visible. `test/t_net_recover.py`.
* Online identity is per browser (anonymous account): clearing site data or switching device = a new player.
  The local stand-in (`test/t_online.py`) shares localStorage between tabs, which Chromium syncs between
  renderer processes with a lag, so it can be flaky (duplicate names, lost result reports). Trust
  `test/t_online_real.py` for the online flow; it also covers room codes, resigning and "friendly = no Elo".
  `backend/cleanup-test-data.sql` removes the Test Pilot accounts.
  An optional "save my account with email" (Supabase can link an email to an anonymous user) would fix that.

## 5f. Online tables for every game (`src/netplay.js`)

One shared way to run a game table, used on this device AND online, so a game has one code path.
* A game sets `mod.online = { seats(sel), min, bots, ranked, start(body, sel, S) }`. The setup screen then gets
  a PLAY choice (This device / Online · quick match / Private room); options marked `local: true` (difficulty,
  pass & play...) only show for "This device". "Private room" shows the code box; Start opens the lobby (`npLobby`).
* Lobby: 2-seat games use the database rooms (quick match / join = ranked Elo for quick match, like chess).
  Bigger tables use the rooms table only as a registry for the code + open tables; the seats are whoever is on
  the live channel (`NET.channel(code)` = Supabase Realtime broadcast + presence, no new SQL needed). The host
  presses Start; empty seats get computer players (`NP_BOTS`).
* The session `S`: `S.seats`, `S.me`, `S.n`, `S.isHost`, `S.mine(i)`, `S.bot(i)`, `S.rng` (seeded: same shuffle on
  every screen; use it for ALL shared randomness), `S.act(a)` (a decision → the host orders it → every screen).
  Two styles:
  - **apply/drive** (Tic-Tac-Toe, Checkers): `S.on(apply, drive)`; apply(a) changes the game (returns ms to wait);
    drive() runs on the host when idle (computer moves, timed steps via `S.later`).
  - **script** (Dominoes, Color Clash, Kittens, Blackjack table): the game's async loop calls
    `await S.ask(seat, botFn, ms, filter)` at every decision; `S.ask(-1, ...)` = the table decides (timeouts,
    "first tap wins" windows like Nope / CLASH!); `S.collect(key, seats, botFn, autoFn, secs)` = everyone at once
    (bets). Call `S.track()` after `++GT.cur`.
* Offline the same code runs with `npLocal(seats)` (you = seat 0, others bots), so the offline tests cover it.
* Leaving: Leave/Lobby → `npConfirmLeave` → `_left`; missing from the channel 45 s → `_gone`. The seat becomes a
  computer player (`S.onLeft` hook); in 2-player games the other player wins. If the host leaves, the next player
  hosts. `npBar()` draws the strip under the game header (players, CPU/LEFT tags, "X disconnected" countdown).
* Blackjack online is a separate table mode (`startOnline`): 4 seats, 1,000 table chips each, N hands, no split.
* **Online so far:** Chess (own older system), Tic-Tac-Toe, Checkers, Four-in-a-Row, Dominoes, Color Clash, Kaboom
  Kittens, Blackjack, Poker, Property Tycoon (`G.NS` = table, `G.S` = money state), Word Connect (race: same letters,
  live scores, bots off), Word Duel (`wordduel.js`, Daily Word's head-to-head mode: same secret word; Daily Word
  itself stays a daily solo puzzle, its setup has a "Word Duel" choice), Bowling and Pool (the thrower's/shooter's
  screen sends the result — `res` / `end` with ball positions — so physics differences can't split the table).
* Four-in-a-Row was rebuilt as `src/games/fourinarow.js` (same id `c4`, same saved stats, uses `recordMatch` directly
  because the base page counts c4 stats there); the old base-page version is no longer reachable from the menus.
* Also online: Manor Mystery (only the asker/shower see a shown card), Find the Impostor (typed hints, everyone votes
  at once via `S.collect`), Doodle Chain (everyone plays at once on different chains; drawings sent as small JPEGs;
  3+ real players, no bots), Frontier Isles (every build/trade is a decision; offers are answered by everyone at
  once), and **Naval Grid Online** (`navalnet.js`, `hidden: true` so it has no tile; Naval Grid's setup has
  PLAY: vs the Computer / Online; fleets stay secret — the defender's screen answers each shot).
  So every game in the hub can be played online.
* Joining by code: the joiner reads the table size from the host's room (`r.settings`), not from its own screen
  (that bug sat 3-player tables as 2-player ones on the real service).
* Never use `_n` in a game action: the table puts its sequence number there.
* Tests: `test/nplib.py` (players(p, n[, real]) — on the stand-in the tabs are served from http://gamehub.test so
  window.open tabs share one process/storage; file:// tabs are cross-origin and lose updates), `t_np_ttt.py`,
  `t_np_checkers.py`, `t_np_c4.py`, `t_np_dom.py`, `t_np_cc.py`, `t_np_kk.py`, `t_np_bj.py`, `t_np_poker.py`,
  `t_np_tycoon.py`, `t_np_wc.py`, `t_np_wd.py`, `t_np_bowl.py`, `t_np_pool.py`, `t_np_manor.py`, `t_np_imp.py`,
  `t_np_doodle.py`, `t_np_isles.py`, `t_np_naval.py` (add `real` to use the real service; all pass on the stand-in;
  chess, ttt, dominoes (3 players) and kittens also passed on the real service).
* Main menu "Create Private Room" = a picker of ALL games (category tabs + compact grid, `openRoomModal` in the
  base page); the code box on the main menu looks the room up and opens the right game.

## 5g. Nov 2026 round 2 (Inna's list)

* **Hot Potato Cats** (was Kaboom Kittens; id still `kittens`): 🔥 Hot Potato (was bomb), 🧤 Oven Mitt (Defuse),
  ✋ No Way (Nope), 🍞 Toast replaced the potato cat card. Tile icon = cat holding a steaming potato.
* **Leaderboard**: online, one tab per ranked game (`rankedGames()`/`netLeaderboard` in core); the made-up offline
  board and its Overall/Naval/Streak buttons are hidden while online.
* **Queue timer**: SEARCHING/WAITING m:ss in the lobby (`np-qt`) and in chess's lobby (`ch-qt`).
* **Pool guide**: Classic (default: straight aim line to the ghost ball + two short arrows for where both balls head,
  no bounce paths) / Pro (line + ghost) / Off (short line). Like the popular online pool games.
* **Rematch** (`npRematchSlot` in netplay): every online result screen (gameResult, Impostor and Doodle end screens,
  chess) gets 🔁 Rematch. Players meet on channel `rm:<old code>`; when everyone still there agrees, the first of
  them opens a new room (ranked stays ranked) and the others join; `sel.rematch` makes the lobby start by itself.
* **Table chat**: at an online table the chat room is `t:<code>` (`NP.table`); a Table / All players switch in the
  chat header goes back to the game's general room.
* **Naval Grid Online = the offline Naval Grid** (Inna: "look and play exactly like the offline one"). `navalnet.js`
  borrows the base page's `#ng-setup-view` / `#ng-battle-view` into the game body (`giveBack()` returns them to
  `#view-naval` on close) and calls `initNavalGame(opponent, elo, 'RANKED'|'FRIENDLY')`. The base page talks to it
  through `ngNet = {ready, fire, skip, over, back}` (null offline): Deploy → `ready()`, firing → `fire(r,c)`, the turn
  timer → `skip()`; the session calls back `ngNetIncoming(r,c)` (defender answers {hit,sunk,all}) and
  `ngNetResult(r,c,res)` (shooter draws it; a sunk ship arrives as {id, cells}). The summary pop-up gets the ranked
  Elo row and a rematch slot (`#ng-sum-rm`). Test: `t_np_naval.py`.
* **Manor map**: `src/games/manor_art.js` — a cartoon manor seen from above: roof banner with chimneys, a floor
  pattern + furniture per room (greenhouse plants, library shelves, telescope, grand piano, chandelier, stove,
  barrels, billiard table, rowboat), doorways between rooms, trapdoors for the secret passages.
* **How to Play**: `src/games/zz_howto.js` (`HOWTO`, `renderHowTo`) — a grid of game titles; each opens a guide:
  goal, numbered steps, "what things mean" using real pieces (games expose `mod.art`: kittens/colorclash cards,
  dominoes tiles, chess pieces), tip, how online works, Play button.
* **Accounts** (`net.js`: `NET.upgrade / signIn / google / resetPassword / signOut / syncDown / syncUp`):
  table `saves` (`backend/accounts.sql`, one row per account, own-row access only). `saveProfileToStorage` pushes
  4 s later when logged in; at start the account's save replaces a different/older copy on the device. Google needs
  the real web address (not file://). Setup steps for Inna: `backend/GO-LIVE.md`. Tested on the stand-in
  (`test/t_accounts.py`); the real service needs Inna's Supabase steps first.
* **Legal**: `src/games/zz_legal.js` — Terms + Privacy (13+), a TEMPLATE for review; `LEGAL_INFO` filled in (owner GameHub, Inna's contact email, Indiana); domain gamehub.us.com (Porkbun)
  (owner, contact email, state). Footer links, sign-up checkbox, `#terms` / `#privacy` in the address.
* **Home page (Inna: "mainly about creating rooms and playing with friends")**: the big amber banner is now
  **Play with Friends** (`#friends-banner`: ＋ CREATE A ROOM → `openRoomModal`, and the room-code box
  `#quick-room-input` + Join). Ranked moved to the right column as a RANKED MATCH window (`.rank-screen` icon strip +
  "Find a Ranked Match").
* **Discord** (community: ideas, finding people to play with): `DISCORD_URL` + `openDiscord()` in the base page;
  buttons in the sidebar (`#nav-discord`), a COMMUNITY window in the home right column (`#discord-box`) and the footer.
  Link: https://discord.gg/BE5xR57DHm (empty = an "opening soon" toast). The pixel logo uses Discord's own blue only inside the icon.
* **Ranked Match** (right column): opens a picker of every ranked game (`openRankedModal` / `launchRanked` in the
  base page, reuses `#room-modal`; shows my Elo per game via `NET.rating`). Choosing one opens its setup with
  Online · quick match (chess: Online · ranked) and 2 players preset. Offline it says ranked needs online and opens
  the game vs the computer. The banner screen scrolls the ranked games' icons (no longer a Naval ship).
  Test: `t_ranked_banner.py`.
* **Fresh profiles (Inna: no fake "CaptainFox" profile)**: a new guest is `Player####` (random avatar), level 1,
  0 XP / streak / wins, Elo 1200 (`freshProfile(keep)`, `PROFILE_V = 2`). Profiles saved before this still had the
  made-up starting numbers: `mergeProfile` runs `removeDemoNumbers` once (subtracts `OLD_DEMO`, keeps what was really
  earned, renames CaptainFox to Player####). **A new account starts fresh** (Inna's rule): `NET.upgrade` and a
  first Google sign-in (no save online yet) reset the profile, keeping only the chosen name/avatar; online Elo in the
  `ratings` table stays with the same player. Sidebar button now reads "Sign up · Log in" and appears as soon as
  online starts (`ps-online` → `syncProfileUI`).
* **No made-up people anywhere** (Inna): `BASE_PLAYERS` (fake leaderboard) and `openTables` (fake open rooms) are
  empty, the fake "342 online" count is gone, and the pretend offline chatters (`CHAT_PEOPLE`) no longer post or
  reply. Online everything is real. `backend/cleanup-test-data.sql` removes the "Test Pilot" players Claude made on the
  real service during testing (safe after launch). Never use the real service for tests without cleaning up after.
* **Chat button** sits bottom-LEFT, next to the sidebar's profile button (`left: 254px`; phones: left, above the tab bar);
  the chat window opens above it.
* Tests added: `t_np_rematch.py`, `t_np_chat.py`, `t_accounts.py`, `t_ranked_banner.py`.

## 5h. Play modes, rooms with computer players, short links (Nov 2026, Inna)

* **PLAY = Online / Private room** for every game (+ **Solo** for games you can play alone: `SOLO_MODE` in core =
  Word Connect, Blackjack, Bowling (solo only), Doodle (Guess the Doodle); Daily Word keeps its own pop-up).
  **Pass & Play is gone** (choices matching `PASS_PLAY` are dropped). Default = Private room. With no online
  connection the old on-this-device options stay (minus Pass & Play).
* The setup screen has **no room code / link any more** when online: "Create room" opens the room first, and the code,
  invite link (+ Share) appear **in the room** (`npLobby`). The computer level (`BOT_LEVEL` key per game) and table size
  (`tableSizeKey`) are hidden on the setup screen: the room decides. A private room opens at the game's biggest table.
* **Room host controls**: COMPUTER PLAYERS [−] n [+] and COMPUTER LEVEL (`npLevelOption`; Naval = Rookie/Smart,
  Bowling = Casual/Pro). Start: alone + computers → the game's own vs-computer version on this device (`npCanLocal` /
  `npLocalSel`; Naval → `npNavalVsComputer` = offline Naval Grid); with friends → the online table with that many bot
  seats (their level rides in `sel`). Games without online bots (Word Duel: `NP_LOCAL_VS`) allow 1 computer when alone.
  Rematch brings the bots back (`rmBots`). Joiners see the bot rows (`lobby` message carries nb/lvl).
* **Naval Grid**: online the tile opens `navalnet`'s ONE setup screen (`openSetup` redirect); the old pop-up with
  "vs the Computer / Online" only shows offline. **Chess**: PLAY = Online / Private room; its room has a
  COMPUTER OPPONENT stepper (level + play as) that starts the vs-computer game.
* **Short links**: `inviteLink` = `<origin>/r/CODE` on http(s) (file:// keeps `#join=`). `handleJoinLink` reads
  `/r/CODE`, waits for the connection, looks the room up and joins. **Link previews**: the edge function asks Supabase
  `room_preview(code)` (`backend/link-preview.sql`: game, host name, has-account) and rewrites og:title/og:image:
  "Play Chess with Inna" (account) / "Play Chess together" (guest) + `og/<game>.png`. The plain site shares the logo
  banner `og/gamehub.png`. Pictures: `python3 tools/make_images.py` (after build) → `assets/site/` (banners, favicon,
  apple-touch-icon, games.json); re-run when a game or icon is added. Tab icon = favicon as a data URI in the page.
* Tests: `nplib.open_table` reads the code from the room; `nplib.start(pg)` adds computers up to the asked table size
  (or fills the room) and presses Start. `t_invite_link.py` covers short links. Checked: SQL on PostgreSQL 16 (twice,
  anon can call it), the edge function with mock rooms (account / guest / naval / closed).

## 5i. Nov 2026 round 4 (friends, new room flow, Hot Potato Cats rules, Tycoon cards)

* **Room flow (Inna: "1. choose online match or private 2. lobby with code/link, settings and chat")**: online,
  `setupScreen` first shows `pickMode()` = HOW DO YOU WANT TO PLAY? (Solo where it exists / Online match / Private
  room). Online → matchmaking; Private → the room opens at once. Presets (invite, rematch, Create Room, Ranked Match)
  skip the picker. Solo shows the old settings screen. **The room (`npLobby`)**: code + link + Invite friends + Share,
  seats + computer players, **GAME SETTINGS** the host can change while people wait (`m._roomOpts`; joiners see them
  read-only and get a toast on change), **? How to play**, Leave; the **room chat** (`t:<code>`) sits beside it
  (`.np-room`). **Private rooms never start by themselves**: the host presses Start (quick matches still auto-start).
  Chess has the same picker and room (move timer setting, room chat, Start; `ch.on('go')` starts the guest).
  Tests: `nplib.open_table` clicks `[data-mode]` and saves picks with `setupSave` first; `join()` presses the host's
  Start for 2-seat rooms; `start(pg)` for bigger tables.
* **Guide in game/room**: `openGuide(id)` (zz_howto, `guideHTML`) = pop-up; "? Guide" in every game header, "? How
  to play" in the picker and the room.
* **Chat pop-ups** (`chatPopup` in core): a new message in the current game/table chat pops up bottom-left for 4.5 s
  (and counts on the CHAT button), unless that chat is already on screen. Friend messages pop up anywhere.
* **Friends** (`src/games/zz_friends.js`, `backend/friends.sql`): Friends page (sidebar + phone header icon, badge),
  FIND A PLAYER (`search_players`), player cards (`player_card`: name, avatar, since, rankings, friend state; never an
  email), requests (Accept/Decline/Cancel), friends list with online dots (`NET.onlineIds` from presence), 1-to-1
  chat (`dms`, only friends can message, rate limit + swear filter + emails/phones hidden), Invite friends from a room
  (sends the room link; it shows a Join button → `joinRoomCode`). Tapping a name in any chat opens the card.
  Guests can use friends too (tip to make an account). `t_friends.py`.
* **Privacy**: emails never leave the account (masked on your own profile with SHOW; names can't be emails/phone
  numbers, client + SQL check; `NET.clean` and `hide_private()` hide emails/phone numbers in every chat).
* **Hot Potato Cats** closer to the familiar original, still original: generic action names (Attack, Skip, Favor,
  Shuffle, Peek, No Way), original cats (Sock, Box, Loaf, Yarn, Toast; the old Taco/Beard/Melon/Rainbow were too
  close), pixel-art cards (`kittens_art.js`, `kkArtSVG`; no emoji art). Combos: pair = **live pick** (their hand is
  shuffled with the shared rng and laid face down; you pick, they watch), three of a kind = name a card, five
  different cats = take any card from the discard pile. Favor = the target chooses. `t_kk_combos.py`.
* **Tycoon property cards** (`deedHTML` / `openDeed`, `window.tyDeed`): tap any property/rail/utility square, the
  "See the card" link when buying, or a name in your properties list. Rent by houses/hotel, set bonus, house and
  hotel cost, mortgage value; the current rent row is highlighted.
* **Slower result moments**: poker showdown holds 7.5 s (`SHOWDOWN_MS`) with a banner ("Luna wins 340 with a full
  house"), the winning five cards lit (`best5`), the rest dimmed, and a NEXT HAND IN countdown. Dominoes round end
  ~5 s, Blackjack table results 4.4 s, Tic-Tac-Toe between games 2.6 s.
* Supabase: run `backend/friends.sql` (plus `backend/link-preview.sql` from before).

## 5j. Nov 24 2026 update (held until Netlify is disconnected; goes live via Cloudflare)

* **Computer players box** in rooms stands out: amber header "ADD COMPUTER PLAYERS" / "PLAY THE COMPUTER", a line of
  explanation, bigger stepper (`.np-bots-hi`, also in Chess's room).
* **Word games use the device keyboard** (`deviceKeys(host, onKey, {tapTarget, button})` + `devkbButton()` in core):
  a hidden text box (two-space sentinel: shorter = Backspace, longer = letters; Enter as a real key) so Android
  keyboards that send no key events work too. "⌨ Use my keyboard" shows on touch screens only; tapping the board also
  opens it; the on-screen keys hide while typing (`body.devkb-on`). Daily Word, Word Duel, Word Connect. `t_devkb.py`.
* **Bigger word lists** (`tools/make_words.py` → `src/words.json`, SCOWL, licence in `src/WORDS-LICENSE.txt`; build.py
  puts them in their own `<script>` in `<head>` so they exist before the page code): ~4,900 accepted 5-letter guesses
  (`WORD_SET`), ~1,600 answers (`DW_ALL_ANSWERS` = old `WORD_DICT` + common new words; no plurals/-ed). **Daily puzzles
  up to #330 keep their old words** (`DW_SWITCH`); later days walk a fixed shuffled order (`DW_ORDER`, no repeats).
  Word Connect: puzzles still come from `src/dict.json`; ~14,000 rarer words count as **BONUS words** (`WC_EXTRA`,
  `G.bonus`, length×2 points, not needed to finish). Rude words blocked by exact form (`BLOCKED`) + a few strong
  substrings (`STRONG`); innocent words like grape/skill/canal stay. `t_words.py`.
* **Frontier Isles build buttons**: costs in words with ✓ / red, and why a button is grey ("Need 2 Stone",
  "No free spot: build a road first", "All 5 built"). `engine.render` exposed for tests. `t_isles_costs.py`.
* **Names**: saving your profile checks the online name at once ("already taken", box stays open); the auto-numbered
  name at start-up is saved with `saveProfileToStorage` (it used to call the profile-box `saveProfile`). `t_names.py`.
* **Cloudflare Pages preview**: `functions/r/[code].js` (made by build.py, same logic as the Netlify edge function,
  reads the page through `env.ASSETS`). Guide: `backend/CLOUDFLARE-MOVE.md`.
* Not done yet (Inna to decide): security fixes (room lock, CAPTCHA, hidden cards), copy protection.

## 5k. Nov 24 2026 round 2 (also held, not pushed)

* **Property Tycoon settings**: GAME LENGTH Short 15 / Medium 25 (id `quick`, kept for saved picks) / Long 40 / Classic
  (`G.timed`, `G.maxRound`). BUILDING HOUSES: whole colour (old rule) or **stand on your plot** (`G.landBuild`: one house
  per visit on the plot you landed on, `G.buildSpot`; no set or even-building needed). **Buy out land** toggle (off by
  default): after paying rent, buy the plot for 2 × (land + houses × house cost) (`buyoutPrice`, `canBuyout`, `buyout`):
  never with a hotel, never from the owner's full set (rails: all 4; utilities: both), needs the cash; houses go with it;
  bots buy only when rich and it helps a set. `window.__fast` speeds tycoon waits. `test/t_ty_rules.py`.
* **Frontier Isles dice**: every roll shows two big dice over the island (`.fi-rollfx`), the total pops up (7 = THE
  BANDIT!), lands with that number get an amber ring until the next roll (`G.hotN`). `test/t_isles_dice.py`.
* **Poker hand ranks**: `RANK_EX` / `ranksHTML` in poker.js (10 ranks, 5 example cards, the cards that make the hand lit);
  in the guide (`mod.art.ranks`) and a "🃏 Hand ranks" header button (`pkRanks()`, marks your current hand). `t_pk_ranks.py`.
* **Seats around the table**: `ringSlots(id)` / `ringFill(id, seats)` in core + `.ring4` CSS: next player on your left,
  then across, then right; phones = an arc above the table. Used by Poker, Hot Potato Cats, Color Clash. The Blackjack
  online table seats players in an arc facing the dealer (`.bj-arc`). Playing cards (Poker, Blackjack) are bigger on screens ≥ 640 px (`#gs-body`
  rules in 40-shared-cards.css; guides keep their small cards). Hot Potato Cats and Color Clash keep their original card
  and table sizes (Inna tried a bigger board and wanted the old size back). `test/shot_tables.py` takes screenshots.

## 5l. Music and emotes (Nov 24 2026)

* **Music** (`src/games/zz_music.js`, CSS in `src/css/24-music-emotes.css`): four tunes made by the browser (Web Audio,
  no files): Harbor Lights (calm), Arcade Morning (upbeat), Card Room (jazzy swing), Island Breeze (sunny). The Sound & Music
  button (sidebar `#mu-btn`, phone header `#mu-btn-m`, ♪ in game headers; see 5m) opens `#mu-pop`: sound effects, music on/off, volume, which music
  (Auto = follows the game via `AUTO`, one tune, or Shuffle) and "music during games". Saved in `ps_music_v1`; default
  **on at 35 %** (off in automated test browsers: `navigator.webdriver`, or two test tabs of music slow the online
  tests enough to time out), starting on the first tap (browsers block sound before). Stops when the tab is hidden. `window.MUSIC`.
* **Emotes** (`src/games/zz_emotes.js`): 10 silent emotes (LOL, GG, RAGE, SOB, WHAT?!, HMM, BORED, OOPS, NICE!, HOT!) drawn
  as 16×16 pixel art for **13 characters**: one per profile picture (`AVS`: 🦊🐙🐻🦉🦈🐼🦁🐸🦖🚀⚡🎯) + 🤖 for computer
  players; other emojis borrow a character (`LIKE`, else a hash). At any netplay table (`NP.S.game === activeGame`, not
  in the lobby) a face button `#em-fab` (right of the CHAT button) opens `#em-menu`; it stays open while you tap (spam allowed, a
  streak counter x2, x3...), closes on an outside tap; "Mute others" (`ps_emote_mute`). Bubbles are fixed-position above
  the player's seat (`[id$="-seat-N"]`, `[id$="-pl-N"]`, else the `#np-bar` chip, else the button) for 3 s.
  Online they go over the table channel as `emo` (`S.emote` in `npOnline`, max 5/s to the network), not as game moves.
  Chess (own online system) has no emotes yet. Inna tried emote voices and asked for them silent. `test/t_emotes_music.py`.

## 5m. Full-screen games (Nov 24 2026, Inna: "the game only uses about half of the screen")

* While a game is open `body.in-game` is set (`navigateTo`: views game / naval / daily / connect4) and
  `body[data-game=<id>]` (`openGame`). `src/css/25-fullscreen.css`: the side menu, phone top bar and footer hide, `main`
  has no max width, the game header is slim; per game, boards are sized from the height left (`--av`, ≥1024 px wide) so
  nothing scrolls on a normal screen (1690×903 checked; 1280×720 laptops scroll a little for Poker/Pool/Manor).
* Move logs (`.logbox`) are hidden; **📜 Moves** in the game header (`toggleMoves`, shown only when the game has a log)
  pops the log out as a panel. Header also has **♪** = Sound & Music.
* **Sound & Music** is one button/panel (`zz_music.js`): sidebar "Sound & Music" (the old Sound button is hidden but
  `toggleSound` still works), phone header "♪ SOUND", ♪ in every game header and the older game screens
  (`openSoundPanel(anchor)`); the panel has Sound effects + Music switches, volume, which music, music during games.
* The emote button sits right of the CHAT button (`place()` in `zz_emotes.js`); the menu opens above them.
* **Round 2 (Inna: "proportions awkward", Poker buttons under CHAT)**: a strip at the bottom is reserved for CHAT +
  emote (`main` padding-bottom 72 px; `--av = 100vh - 150px`), so nothing sits under them. Each game is a centred group:
  board sized by height + a 340 px side panel next to it (chess/checkers/ttt/c4/tycoon/isles/manor; ttt and c4 boards
  have no max width in full screen); card tables capped at ~1.4–1.75 × the height so they aren't long thin strips;
  **Poker's Fold/Call/Raise moved to the top of the side panel** (`#pk-ctl`, poker.js). Cards/tiles grow in two steps by
  screen height (≥820, ≥1000 px): Color Clash, Hot Potato Cats, Poker, Dominoes, Word Connect wheel (transform scale),
  Daily Word (zoom). Checked at 1920×1080, 1690×903, 1366×768 (some games scroll a little) and 390 px phones.
  `test/shot_poker_turn.py` checks the Poker buttons never overlap CHAT/emote.
* **Round 3, immersive (Inna's reference pictures: a full-screen table, small player tags, one compact control bar)**:
  on computers (≥1024 px) the game header (`#gs-wrap > .panel:first-child`, and the first panel of the Naval / Daily /
  Four-in-a-Row views) is a **fixed floating bar at the bottom centre**; CHAT and the emote button sit right beside it
  (`placeChat()` / `place()` in zz_emotes.js, which also moves `#chat-panel` above CHAT). `--av = 100vh - 96px`.
  Card games (poker, kittens, colorclash, dominoes, blackjack) paint the felt over the whole page (body background) and
  their `.felt` boxes go transparent, with a faint dashed oval for the table; their panels are dark, slightly
  see-through. Phones keep the header at the top.
* **Name tags (Nov 2026, Inna's reference picture)**: `nameTag({av, name, sub, badge, turn, dealer, me})` in core + `.tg-*` CSS
  (40-shared-cards.css). Poker, Hot Potato Cats, Color Clash and Dominoes draw players as `.tg-seat` (ids `pk-/kk-/cc-/dm-
  seat-N` kept for emotes and card flights): cards on the table (opponents' face-down cards fanned in `.tg-fan`), a small
  tag under them (picture, name, chips / cards, yellow count bubble, D = dealer, gold outline on their turn, teal = you).
  `t_np_cc.py` clicks through `evaluate` (real mouse clicks hit cards mid-animation on the slow two-tab stand-in).
* `test/shot_full.py [games] [d|l|m]` screenshots every game at 1690×903, 1280×720 and phone; check page height.

## 5n. Nov 24 2026 big update, part 1 (Inna's list)

* **Music** keeps playing on tab switch since Dec 9 2026 (see 5bl).
* **Chess move list** shows again (`#ch-moves` is excluded from the hidden move logs).
* **Copyright**: footer "© 2026 GameHub. All rights reserved."; Terms §5 "Our content and copyright" (all rights, original
  games not affiliated with others, contact for claims).
* **Loading screen** when a game opens (`gameLoading` in core, ~1 s, icon + name + filling bar + tip; skipped when
  `navigator.webdriver`).
* **Phone menu**: ☰ (`#m-burger`) top-left opens `#m-drawer` (built from the sidebar nav + Sound & Music + sign up +
  Terms/Privacy); the phone sound buttons are hidden.
* **Home page**: `.hp-top` (title + stats in one line), `.hp-row` = Play with Friends + `.hp-side` (Ranked, Discord bar),
  `#shelves` = ALL GAMES grid with category buttons (`renderShelves`, `shelfCat`), `.hp-bottom` = open rooms + global chat.
* **Game layout v2 (computers)**: controls bar fixed top-left; card games' side panel floats top-left under it; Poker's
  `#pk-ctl` is a bottom-centre bar; CHAT + emote bottom-left; `.ring4` column gaps; bigger Poker / Color Clash / Dominoes /
  Blackjack cards by screen height (Hot Potato Cats unchanged).
* **Animations**: `chipStream(from, to, amount, opt)` in core (chips fly one by one, a "chip" sound each); Poker bets / sweeps
  / pot payouts and Blackjack chips use it; a Poker fold throws the two cards onto `#pk-deck` (folded seats show no
  cards); `celebrate()` = pixel confetti on win results (gameResult); views fade in (opacity only: a transform would
  move the fixed game bar).
* **Friends in the game chat** (`zz_chatfriends.js`): "👥 Friends" in the chat header lists friends; tap one to message
  them inside the chat window (`NET.dmHistory` / `dmSend`, refreshes every 4 s); "← Room" goes back.
* **Pool live aiming**: `S.peek(d)` / `S.onPeek(i, d)` (netplay, channel event `peek`, not stored): the shooter sends
  aim + power ~12×/s; other screens glide the cue to it (`G.peekAim`, `G.peekPow`). `engine.G` exposed for tests.

## 5o. Nov 24 2026 big update, part 2 (rest of Inna's list, all live)

* **Board-game player lists** (Isles, Tycoon, Manor) use the name-tag style (`.pl-tag`, `--pc` = player colour).
* **Welcome pop-up + rewards** (`zz_rewards.js`): guests see the approved small pop-up (`prototypes/welcome-popup.html`)
  once on their first visit (never when arriving by invite link; `ps_welcome_v1`), and once more after their first win.
  6 extra avatars unlock by level 5/10/15/20, 50 wins, playing every game (online they need an account; locked ones show
  a 🔒 and the reason). Badges = the site's existing `BADGES` list (base page + core.js); a toast says when a new one is
  earned (`REWARDS.earned()`). Don't add a second badge list.
* **Player cards + profile page** (`zz_friends.js`, `backend/player-stats.sql`): every browser publishes a small summary
  of its stats every 15 s when it changed (`publish_stats`: level, games, wins per game, earned badges, last 12 results;
  never an email). A player card shows Level / Games / Win %, plus "IN <GAME>" numbers when opened during a game, and
  "View full profile" (overview, badges, games played table with rating, recent games). `t_pstats.py`.
  **Supabase: run `backend/player-stats.sql` once** (until then cards just say "No games played yet").
* **Guides** (`zz_howto.js`): online texts describe the new room flow (Online match / Private room / computer players).
* **Pool feel**: sounds scale with how hard balls hit (`poolSnd`: ball, rail, pocket, cue); the cue follows through and
  fades after a shot (`G.follow`).
* **New original games** (all with computer players, online tables, guides, tests, link-preview banners):
  - **Hedge Run** (`hedge.js`, Quoridor-style): 9×9 garden, step or plant a 2-square hedge; a hedge may never shut anyone in
    (`wallProblem`). 2 players (10 hedges) or 4 (5). Computer Easy/Medium/Hard (`aiAction`: shortest paths). Your board is
    turned so your pawn starts at the bottom. `t_hedge.py`, `t_np_hedge.py`.
  - **Bullshit** (was Fibber, id still `fibber`, `fibber.js`, bluffing card game; Inna chose the name): put 1-4 cards face down as the current rank (A, 2 ... K), anyone can shout
    BULLSHIT! within a few seconds (first tap wins, `S.ask(-1, ...)`); liar or wrong shouter takes the pile. 3-5 players.
    The doubt countdown must be stopped when the window closes (`G.stopDoubt`), or it wipes the next turn's buttons.
    `t_fibber.py`, `t_np_fibber.py`.
  - **Tunnel Trouble** (`tunnel.js`, Saboteur-style): secret Diggers vs Rascals, tunnel pieces must fit and join the tunnel,
    break/fix pick & lamp, treasure map peek, cave-in. Roles dealt from n+1 cards (sometimes no Rascal). Computer games come
    out about 50/50 (`t_tunnel.py` plays 10). `t_np_tunnel.py`.
  - **Guild Masters** (`guild.js`, Citadels-style): pick one of 8 characters each round (Shadow, Pickpocket, Trader, Monarch,
    Abbot, Merchant, Architect, Captain), take 2 gold or keep 1 of 2 cards, build; game ends at 6/7/8 buildings.
    `t_guild.py`, `t_np_guild.py`.
* **Doodle Guess** (was Doodle Chain, id still `doodle`): main mode is live **Draw & Guess**: the drawer picks 1 of 3 words,
  strokes stream live over `S.peek` (`{k, n, c, s, p}` pieces, `u` = undo, `x` = clear), guesses go through `S.act`, the
  host's `tick` ends the turn / plays computer guesses; computer drawers animate a built-in doodle (`DOODLES`). Solo
  "Guess the Doodle" kept; the old chain code is still in the file but unreachable. `t_doodle_live.py`.
* `make_images.py` was re-run (24 banners). The welcome pop-up, music, loading screen and confetti are skipped when
  `navigator.webdriver` (tests).

## 5p. Game names (Nov 24 2026, Inna's choice)

* Shown names changed (ids, saved stats and file names unchanged): Color Clash → **Uno**, Property Tycoon → **Landlord**,
  Naval Grid → **Sea Battle**, Manor Mystery → **Whodunit**, Frontier Isles → **Island Settlers**, Hot Potato Cats →
  **Kaboom Cats**, Tunnel Trouble → **Mine Saboteurs**, Guild Masters → **Castles & Kings**, Hedge Run → **Wall Maze**,
  Fibber → **Bullshit**. Older notes in this file still use the old names. Inna was told "Uno" is a Mattel trademark
  and chose it anyway; no brand subtitles on tiles.

## 5q. Nov 25 2026 tweaks (Inna)

* **Bullshit**: computers think 2-3 s, TIME TO SHOUT 5/7/10 s (default 7), cards stay turned over 2.8 s. On computers
  players sit far apart round a big table, bigger cards (36-fibber.css); with 5 players the two across sit side by side
  (`#fb-opp > .r-top` no wrap), never stacked.
* **Wall Maze**: no Move / Plant buttons. Tap a glowing square to move; the gaps between squares are buttons (`.hr-gap`,
  `data-w="h r,c"` / `"v r,c"`: the hedge covers the tapped gap and the next one right/down). Mouse: hovering shows the
  hedge (`#hr-ghost`), one click plants. Touch: first tap shows it (`G.ghostW`), second tap plants.
* **Mine Saboteurs / Castles & Kings** full-screen on computers: players panel floats left (Saboteurs) / characters
  panel floats right (Castles); map / towns fill the rest, bigger cards and buildings.

## 5r. Doodle Guess words + Vietnamese, stage 1 (Nov 25 2026, Inna)

* **Doodle Guess** is people-only now (`online.bots: false`, no Solo, offline Start just says to make a room).
  `src/games/doodle_words.js` = `DOODLE_WORDS[en|vi][easy|medium|hard]` (~500 words). The drawer gets one word of each
  level (×1 / ×1.5 / ×2 points); guessers see `KHÓ · _ _ _` (level + dashes). Room setting WORDS = English / Tiếng Việt
  (`sel.lang`). Guesses ignore accents and đ (`norm`). Drawing time defaults to 60 s. `t_doodle_live.py`.
* **Word Connect words** (Nov 25): must-find words = common words only (`tools/make_words.py` writes `src/dict.json` from
  `src/dict_source.json` + SCOWL sizes 10-35, `DROP3` removes odd 3-letter words); bonus words up to size 55 (e.g. taro).
  `autoEnter` waits 1.3 s instead of 0.26 s when the letters so far could still become a longer word (tar → taro).
* **Language** (`src/games/zz_lang.js`): `LANG.code` ('en' | 'vi', saved in `ps_lang`), switch = `#nav-lang` in the side
  menu (the phone ☰ menu copies it), `setLang()` reloads. Vietnamese works by swapping exact English lines (`VI` table)
  and a few patterns (`PAT`) as they appear (MutationObserver); chat messages, guesses and logs are skipped. Stage 1 =
  menus, home, tiles, setup/room screens, profile, friends, leaderboard, common game buttons. Part 1
  (`src/games/zz_i18n_vi.js`, `VI_MORE`, loads just before zz_lang): game descriptions, every setup option / hint, loading
  screen lines + tips, room messages. Guides: `src/games/zz_howto_vi.js` = `HOWTO_VI[id]` {goal, steps, tip, online} used by `guideHTML` when Vietnamese;
  guide labels, card words (Kaboom Cats, Saboteurs, Poker ranks) are in `VI_MORE`. Not yet: in-game messages, results,
  toasts, Terms/Privacy. Add new lines to `VI` when you add English text. `t_lang.py`.

## 5s. Home page v3 (Nov 25 2026, Inna: "more clean, less busy, bigger code input box")

* Top = `.nh` bar (`#friends-banner`): left amber "Play with friends" + ＋ CREATE A ROOM (`openRoomModal`), right a big
  code box (`.nh-code.code-row`, `#quick-room-input` + JOIN → `quickJoinFromBar`). Under it two slim links: `#rank-link`
  (`openRankedModal`) and `#discord-link`. CSS `src/css/26-home.css`. The greeting, streak/Elo boxes, ranked arcade
  screen and Discord box are gone (their JS updates are null-safe). Tiles show no NEW / SOON labels (HOT and Daily Word's
  badge stay). The global chat window is hidden on home (CHAT button still opens it); open rooms are full width.

## 5d. Game setup screens, room codes, leaving a game

* Every game opens on a setup screen (`setupScreen` in `core.js`). Options are `{ key, label, def,
  choices }`; add `toggle: true` for an On/Off switch shown under EXTRAS, and `hint` for a one-line
  explanation. Keep each game to a handful of options — Inna wants "customisable but not too much".
* The last settings a player picked are remembered per game (`ps_setup_v1`).
* Naval Grid and Daily Word use the same screen in a pop-up (`BASE_SETUP` + `openSetup`).
* Every setup screen has a ROOM CODE box with Copy code / Copy link / Share. The invite link is the page
  address plus `#join=CODE&g=game&s=settings` (`handleJoinLink` in core). **Online (fixed Nov 2026, Inna: "invite
  links aren't working")**: the link waits for the connection (`ps-online`; a failed start sets `NET.failed` and fires
  `ps-offline`), looks the room up with `NET.getRoom` (the room, not the link, says which game) and drops the friend
  straight into the host's table via `netJoin` (no extra Start press). A closed/not-yet-started room says so. It used
  to read the link before the page had connected, so online choices were hidden and the friend got a solo game.
  With no online service (or no connection) it opens that game's setup with the host's settings. Test: `t_invite_link.py`.
* Leaving a game that is in progress (Lobby button, sidebar, bottom tabs, closing the tab) asks
  "Leave this game?" first (`gameInProgress` + `askConfirm`). `GT.started` / `GT.over` track this for
  registered games; `gameResult()` marks a game as over.

## 6. Testing

Playwright + headless Chromium, driven from `test/`. `tlib.py` opens `dist/gamehub.html` and collects
page errors into `pg.errs`.

```bash
pip install playwright pillow && playwright install chromium
python3 build.py
python3 test/t_all.py      # every game opens on desktop + mobile with no console errors
```

Other checks in `test/`: `t_setup.py` (setup screens, room codes, invite links, leave check), `t_chat.py`,
`t_autoplay.py` (a scripted player clicks through games for 40 s), `t_auction.py`, `t_money.py` (Tycoon money
animations), `t_tyfirst.py` (Tycoon board fits on a first visit), `ck_ai.py` (computer's checkers pieces
slide), `chip_watch.py`, `t_bphys.py` + `t_bowl.py` (bowling physics and mouse-flick throws), `t_ttt.py`,
`t_dom.py`, `t_isles.py`, `t_itrade.py`, `t_manor.py`, `t_wc_tap.py`, `t_online.py` (two windows play
ranked chess and chat through the stand-in service). Several games honour `window.__fast` so tests can
fast-forward their waits.

If the Tailwind CDN is blocked (some sandboxes), `test/make_tw.py <folder with tailwindcss@3 installed>`
builds the same CSS locally into `test/tw_stub.js`, which `tlib.py` serves in place of the CDN. Not needed
on a normal computer. A `Failed to load resource` console line is that blocked CDN — harmless.

(Older notes mentioned `t_pphys.py`, `t_pui.py`, `t_pgame.py` for pool; those test files were not in the
folder that was handed over, so they do not exist here.)

**Always finish a change by running `t_all.py`** — one game throwing an error breaks the whole file.

## 7. Working habits for this project

* Build, then actually run the tests and look at a screenshot before saying something is done.
* Keep each game self-contained in its own file; shared behaviour goes in `core.js`.
* Mobile matters: the layout must work at 390 px wide. Check it.
* When Inna asks for a change to one game, change that game only — the other 14 are finished work.

## 5t. Nov 25 2026: player feedback (Cael) + online reliability

* **Online tables survive lost messages** (`npOnline` in netplay.js): a guest's decision gets an `_id` and is re-sent every
  ~3 s until it comes back as a table move (the host ignores repeats via `seen`); every guest also sends `sync {from}`
  every 3 s so a lost LAST move is noticed (the host answers only when it has newer moves). `test/t_np_lossy.py` plays
  Sea Battle Online with 30% of messages thrown away. Before this, one lost message on a bad connection was never re-sent.
* **Sea Battle**: online, a fired shot is marked at once (`'pend'` in `ng.playerShots`, dashed amber box) until the
  defender answers; after 6 s with no answer the banner says "Slow connection...". The aimed square shows a FIRE! tag.
* **Bullshit**: play goes on until one player still has cards (`G.places`, `placeOut`); finishing order on the result
  screen; Elo/win = 1st place. Offline, once you're out, the side button becomes "See the results now" (`endNow`).
  Your hand and turned-over cards show real pips (`pipCard`, `PIPS`); the pile is big, grows with the cards, big count.
* **Mine Saboteurs**: a broken tool explains how to fix it (`fixHelp`), matching Fix cards glow with a USE ME tag, guide
  step "Broken pick or lamp?" + Fix card picture; peeked goal stones show a big GOLD / ROCK badge; bigger "?".
* **Castles & Kings**: instant info box over buildings (`#gm-tip`, `data-tip`; no `title`), thicker brighter colour strips.
* **Landlord**: dice total (`#ty-msg`) and "Your cash" much bigger. Room GAME SETTINGS rows no longer overflow (wrap).
* **Less clutter in games (Inna)**: the online name strip (`#np-bar`) only shows for a warning ("X disconnected");
  Give up / Leave table buttons are hidden in card and board games (`25-fullscreen.css`; ← Lobby leaves and asks first);
  Kaboom Cats / Uno side panels lost their title bar; Bullshit has no side panel at all (log kept for 📜 Moves).
* **Bullshit**: the rank is random every turn (never the same twice, `S.rng` so every screen agrees); `noDoubles()` after
  each pickup is a safety net (a player saw six Eights on the old version; not reproduced). `test/t_cards_unique.py` checks
  Uno, Kaboom Cats, Dominoes and Bullshit never have a card in two places.
* **Landlord**: whose turn it is shows above the dice (`#ty-title`); pawns fill their square (shrink when sharing), your
  own has a teal ring; tapping a pawn shows the square under it (deed card or a toast).
* **Friends in a game** (`zz_friends.js`, `zz_chatfriends.js`): a friend request pops up anywhere (`frReqPop`: Accept /
  See card / Not now); tapping a player's name tag at an online table opens their player card (Add friend); the chat's
  👥 Friends view lists AT THIS TABLE with + Add friend / Accept; "Chat" on a card during a game opens the chat window.
  Fixed: the first friend request after opening the site never popped up. `test/t_friends_ingame.py`.

## 5u. Nov 25 2026 round 2 (Inna's "update these" list)

* **Computer players are slower** so people can follow: in `S.ask` (netplay) a bot seat's wait under 2 s is x1.8 (max
  2.4 s; table timers, seat -1, keep their length); Tic-Tac-Toe, Checkers, Four-in-a-Row, Wall Maze and Chess wait
  ~1.3-2.1 s. `window.__fast` still makes tests quick.
* **Game log**: "📜 Log" in the game header opens/closes it (stays open until pressed again or Esc).
* **Room lock**: the host of a private room has 🔓 Lock room (`locked` in `npLobby`): nobody new is seated, a newcomer
  gets "This room is locked by the host." and leaves; players inside see 🔒 LOCKED. `test/t_np_lock.py`.
* **Chess emotes**: online chess opens a small channel `ce:<code>` and sets a minimal `NP.S` (seats, `emote`, `leave`)
  so the emote button works; the other player's emote shows at the top of the board. `test/t_chess_emotes.py`.
  Games without seat boxes show the other player's emote at the top of `#gs-body`.
* **Copy protection** (`protect()` in build.py): the LIVE copy `dist/site/index.html` has its main script minified with
  terser (tools/tailwind: `npm install` now also installs terser 5.31.0) and starts with an address lock (gamehub.us.com,
  *.gamehub.us.com, gamehub-8w2.pages.dev + previews, localhost, file://, gamehub.test). Elsewhere it shows "This is not
  the official GameHub". `dist/gamehub.html` stays readable for tests; `python3 build.py --readable` skips it.
  `test/t_protect.py`. Can't stop a determined copier (the code always reaches the browser); it deters casual copies.
* **Small laptops (≤820 px tall)**: Whodunit rooms are shorter, Pool's Resign/New game row is hidden, Poker's
  Fold/Call/Raise move to the left under the table panel; Poker, Pool and Whodunit fit 1280x720 without scrolling.
* **Vietnamese part 2** (`src/games/zz_i18n_vi2.js`, `VI_MORE2`): result screens, profile numbers, pop-up notes, common
  prompts, today's new lines (friends, places, Landlord turns, Sea Battle, room lock) + patterns in `PAT`; CSS labels
  (FIRE!, USE ME) switch via `html[lang="vi"]`. Move logs and chat stay untranslated.
* Not done (need Inna): CAPTCHA (needs a Cloudflare Turnstile site key + Supabase setting, in that order) and truly
  secret hidden cards (needs a server-side dealer per game).
* **Turn timer = the name tag's outline** (Inna, Nov 2026): `makeClock` (core.js) also sets `--turn-left` (0-1) on the page
  and `body.clk-on` / `clk-low`; the `.tg-tag.turn` / `.pl-tag.turn` outline is a gold line that runs out round the tag
  (red and blinking for the last seconds). Poker / Uno / Kaboom Cats hide their timer boxes (Uno and Kaboom Cats lost
  that side panel entirely); Uno and Kaboom Cats now show your own name tag above your hand (`#cc-me`, `#kk-me`).
* Home page has no chat (CHAT button hidden there); `t_online.py` chats in a game's room instead.
* **CAPTCHA (Cloudflare Turnstile)**: site key in `src/online.json` (`turnstile`, public; the SECRET key only goes into
  Supabase). `captcha()` / `withCaptcha()` in net.js add `captchaToken` to the guest sign-in, log in and password reset,
  only on https gamehub.us.com / gamehub-8w2.pages.dev; invisible unless Cloudflare wants a tap; on failure or after 20 s
  the call goes ahead without a token. Supabase: Authentication → Attack Protection → CAPTCHA (Turnstile + secret key),
  switched on only AFTER this code was live. `test/t_captcha.py` (stand-ins, no real service).

## 5v. Nov 25 2026 round 3 (Inna's list)

* **Bullshit turn timer**: setting TURN TIMER 20/30/45/Off (default 30); `G.clock` (makeClock on a hidden host) runs round
  the name tag of the person choosing; on their own screen a time-out puts down one card (`botPlay`). Your own tag
  (`#fb-seat-<me>`) replaces "YOUR CARDS". Computer turns show no ring.
* **Prompt above your cards** (Uno, Kaboom Cats, Bullshit): a small label as wide as its text, invisible when empty
  (keeps its height) instead of the full-width dark strip.
* **"What just happened" notices** (`gameNote` + a 350 ms watcher in core.js): new lines in the hidden game log that
  match `IMPORTANT` (jail, skip, steal, broken, bandit, bluff caught...) pop up at the top of the game for ~4 s.
* **Guides**: more detail for Landlord (START, doubles, Jail options, cards, rails/utilities, taxes, Free Parking,
  mortgages, tap to look), Island Settlers (where you can build, Bandit, Longest Road), Whodunit (who shows a card,
  wrong accusation), Castles & Kings (why a turn was skipped, gold from colours). English + Vietnamese.
* **Sea Battle**: name tags (you / opponent, `#ng-tags`, ids `ng-seat-N`) with the turn ring on yours; the timer box and
  bar are hidden. Result pop-up has "👁 See the boards" (`ngPeekBoards`, bar to bring it back). Online, each screen sends
  its fleet at the end (`S.peek({fleet})` → `ngShowEnemyFleet`), so the loser sees the winner's ships.
* **Chat at the table**: a message from someone at an online table shows as a speech bubble above their name tag
  (`seatSay` in zz_emotes.js, called from `chatPost`); the corner pop-up is only used when there's no tag. `t_chat_bubble.py`.
* **Phones**: the bottom tab bar is gone (`.mtabs` hidden; ☰ menu has everything); in games CHAT and emote are small icons.
* **Cards**: card numbers use Outfit (6 vs 8 were hard to tell in the pixel font); Uno 6 and 9 underlined (`u69`);
  Poker bet amounts (`.chip-amt`) and status lines like "All in" (`.tg-st`, red) are bigger. Timer ring stays under badges.
* **Real card faces everywhere** (`playingCardHTML` in core.js, `PC_PIPS`): 2-10 show their number of suit symbols, Aces one
  big suit, J/Q/K a big letter; pips are a % of the card width. Tiny cards (hand-ranks guide `.pk-rc`, guide items, `.xs`)
  show one big suit (`.pc-one`). Uno and Kaboom Cats keep their own cards. Don't use `container-type` on `.pcard`: it
  broke the Poker board row.
* **Poker layout (1280-1920 wide)**: the table's sides were 260 px empty, which squeezed the five shared cards onto
  several rows and pushed your cards under the button bar; now 40 px sides, `.pk-board` never wraps, and on screens up to
  950 px tall the cards shrink a little; Fold / Call / Raise ALWAYS stay at the bottom (Inna) and the table keeps
  ~92-104 px free under your seat for them. Numbers on card tables (tag counts, chips, POT, BANK, BET) use Outfit.
* **Court cards** (`courtSVG(rank, suit)` in core.js): J / Q / K show a double-headed pixel-art figure in a frame (King:
  crown, beard, sword; Queen: crown, golden hair, flower; Jack: feathered cap, halberd), drawn for GameHub (no copied deck
  art). The hand-ranks guide uses 46x66 cards with full faces.
* **Fluid card sizes** (`src/css/41-card-sizes.css`, Inna: "different sizes on different screens, fit perfectly"): each
  card game computes one card width `--cw` from the screen height/width (Poker `(100vh-440)/5.2` capped by 5.75vw,
  40-124 px; Blackjack `(100vh-450)/3.5` / 7vw, 48-160; Bullshit `(100vh-410)/6.3` / 7vw, 40-120, and your hand also
  shrinks so all cards stay on one row: `--n` = cards held, set in fibber.js). Corners, suit, pips, aces and court
  pictures scale from the card (`--k`). Checked at 1280x720, 1366x768, 1440x900, 1536x864, 1690x903, 1920x1080,
  2560x1440 and a 390 px phone: no scrolling, Poker's shared cards in one row and your seat above the button bar,
  Blackjack's Hit/Stand on screen. Re-measure with a script like this if a layout changes.
* **Blackjack online table** (Inna): players are name tags with the turn ring (`O.clock` = makeClock on a hidden host:
  25 s while betting on your own tag, 30 s on whoever's turn it is; computers get none). You always sit exactly in the
  middle (`.bjs-side.l` | you | `.bjs-side.r`, three grid columns), lowest and with full-size cards; the others sit in
  an arc to your left/right (ends higher). Phones: the others in a compact row on top, you underneath. Seat ids
  `bjo-seat-N` (emotes, chat bubbles). `t_np_bj.py` compares seats by id (each screen sees itself in the middle).
* **Log button fix**: the hide rule `.logbox:not(#ch-moves)` counts as an id, so it beat the show rule and the log never
  opened; the show rule now has the same `:not(#ch-moves)`. Bullshit's `#fb-log` sits outside its hidden box.
* **Daily Word**: no tile in the ALL GAMES grid (`noTile` in `renderShelves`; it's in the side menu) and it is not a
  full-screen game any more (`navigateTo` no longer adds `in-game` for 'daily'), so the side menu stays.
* **Button shadows**: the game bar, Poker's bet bar and the card-game prompts have more padding at the bottom so the
  3D buttons' 5 px shadow stays inside the bar.

## 5w. Nov 25 2026: Pool bigger, ball in hand, bigger rooms, emotes on names

* **Pool layout (computers)**: `.pl-lay` grid in 25-fullscreen.css: the table fills the left (sized from `--av`), player
  boxes (`#pl-seat-0/1`, were `pl-p0/1`) + controls (`.pl-ctl`) are a 320 px column on the right, the pull-back power
  bar runs under the table. Phones keep the stack (players, table, bar, controls).
* **Ball in hand = drag and drop**: press anywhere (or on the cue ball), drag, let go. After placing, the ball stays "in
  hand" (`G.bih`) until the shot, so you can grab it again and move it; a spot on another ball is refused.
  `test/t_pool_bih.py`.
* **Rooms (≥1280 px)**: private rooms are two columns (code / link / players | computer players / settings / Start),
  up to 1560 px wide, chat 400 px and as tall as the screen allows (22-netplay.css, CSS columns with a break before
  `.np-bots`).
* **Emote / chat bubbles on names**: `target()` in zz_emotes.js falls back to the smallest box showing the player's
  name (player panels, score boxes) before the screen corner; boxes inside `[data-bub="left"]` (Pool's side column) get
  the bubble to their left. `EMOTE.target` is exposed; `test/t_emote_targets.py` checks 18 games.

## 5x. Table designs for card games (Nov 25 2026, Inna chose them from `prototypes/table-designs.html`)

* `src/games/zz_tables.js` + `src/css/27-tables.css`: six looks (Classic Felt, Harbor Night, Royal Red, Saloon Planks,
  Arcade Grid, Lagoon) for `TABLE_GAMES` = Poker, Blackjack, Uno, Kaboom Cats, Bullshit, Dominoes. Each = screen
  background, a table with stepped pixel corners (rim `::before` + cloth with a faint emblem `::after`, under Poker's whole
  ring of seats, the middle of the others, Blackjack/Dominoes' felt) and the back of playing cards (`.pc-back`; Uno and
  Kaboom Cats keep their printed backs). Phones: the `.felt` box gets the cloth + a rim-coloured edge.
* Each player picks their own: **🎨 Table** in those games' header (`gameShell` → `openTablePicker`), saved in
  `ps_table_v1`, not sent online. Colours are CSS variables `--tb-*` set on `<html>` by `TABLES.apply`.
  `test/t_tables.py`. Mine Saboteurs / Castles & Kings have their own boards and are not included.

## 5y. Doodle Guess tweaks (Nov 25 2026, Inna)

* **Stricter guesses**: `matches` accepts only the exact word (capitals, spaces and Vietnamese accents may differ); the old
  "one typo / extra s" allowance is gone. A guess one letter off (`near`) shows "so close! Check the spelling." to the
  guesser only; everyone else sees "X is close!" (never the nearly-right text).
* **ROUNDS** 1 / 2 / 3 / 5, default 5.
* **More words**: `DOODLE_MORE` in doodle_words.js is merged in (duplicates skipped): ~550 English, ~460 Vietnamese.
* **Word language stands out**: setting `hero: true` (netplay sorts it first, `.np-set-hero` amber frame, hint line,
  bigger buttons, flags). Rooms with settings but no computer-players box (Doodle) also use the two-column room layout.
  `test/t_doodle_live.py` checks the near guess and the hero setting.

## 5z. Chat and friends need an account (Nov 25 2026, Inna)

* Guests (online, no account) can play everything, use emotes and READ chat, but can't send chat messages, add or accept
  friends, or send private messages. `NET.isGuest()`; `NET.chatSend / addFriend / acceptFriend / dmSend` reject with
  "Sign up to ... It's free!" and open the sign-up box. `body.is-guest` (kept in step by a setter on `NET.account`) swaps
  every chat box's typing line for `.chat-guest` (Sign up free / Log in); the Friends page shows an ACCOUNTS ONLY panel;
  player cards show "🔒 Sign up to add friends"; the chat's Friends view asks to sign up.
* Server side: **`backend/accounts-only.sql`** (restrictive policies using `public.has_account()` = auth.users row not
  anonymous) on messages insert, friend_requests insert/update, dms insert. Checked on PostgreSQL 16 (runs twice; guest
  refused, account allowed, guest can still read). An account that hasn't confirmed its email yet is still anonymous to
  the server: the error says "Sign up (and confirm your email) to ...".
* Tests: `nplib.players(..., account=True)` by default gives stand-in players an account (`psnet_email`); `t_accounts.py`
  and `t_welcome.py` pass `account=False`. `test/t_guest_limits.py`.

## 5aa. Landlord: property pop-up + "why can't I build" (Nov 25 2026, Inna)

* YOUR PROPERTIES (`renderMine`, `#ty-mine`) is a pop-up in the middle of the screen (`.ty-mine-win` + dim `.ty-mine-bg`,
  60-tycoon.css), with a line saying the building rule; Done or a tap outside closes it. It used to sit at the bottom,
  under CHAT.
* `buildWhy(S, pi, i)` gives the reason in plain words (not on that plot / already built this visit / missing plots of the
  colour set / build evenly / unmortgage / costs $X) and is shown when +🏠 is pressed where you can't build.
* After the roll, "🏠 Build / Mortgage" shows whenever you own anything (so you can try and be told why); before the roll
  it still only shows when something can be done. `test/t_ty_build_why.py`.

## 5ab. Nov 25 2026 (Inna): emote position, language everywhere, translation audit, + Friend on tags

* **Emote / chat bubbles** beside a name box that sits in a top-to-bottom list (`stacked()` in zz_emotes.js: Landlord,
  Island Settlers, Mine Saboteurs...), towards the middle of the screen (`.side` / `.side-r`), not over the player above.
* **Language switch everywhere, no reload**: `setLang` switches at once (text nodes remember their English in `ORIG`, so
  English comes back without reloading; a game in progress carries on). Next to every ♪ button (game headers) there is an
  EN/VI button (`.lang-mini`, added by an observer in zz_lang.js); the side menu / ☰ switch still works. Event `ps-lang`.
* **Translation audit**: `python3 test/audit_vi.py [games]` plays every page and game online (stand-in) in Vietnamese and
  writes the English still visible to `test/shots/vi_left.txt`. Part 3 = `src/games/zz_i18n_vi3.js` (`VI_MORE3` exact
  lines incl. Landlord streets, Whodunit rooms/tools/suspects, Castles & Kings buildings/characters, badges, sound panel,
  sign-up; `VI_PAT_MORE` number patterns). A line in CAPITALS gets the Vietnamese of its normal spelling (`upper()`).
  Left in English on purpose: player/computer names, the game log (📜) and some "what happened" notices copied from it.
* **+ Friend on name tags** at online tables (zz_friends.js `tfPaint`, `.fr-add-mini`, accounts only): one tap sends the
  request; "✓ Accept" when they asked you. `test/t_tag_friend.py`.
* Uno / Kaboom Cats / Bullshit: the table design sits under the whole ring of seats (was a thin strip at 1280 px).
* **Landlord buy-out = negotiation** (Nov 25 2026, Inna: "instead of double price"): after paying rent the player offers
  any amount from what the plot is worth (`plotWorth` = land + houses, also `buyoutPrice`) up to their cash (− / + picker,
  `priceAsk`, ids `hg-go` / `hg-no` / `hg-yes`, `#ty-offer`); the owner sells, refuses, or asks for more (`bo2`); the
  buyer pays that or walks away (`bo3`, `bo-yes` / `bo-no`). Computers: `botMax` (buyer, 1.5x worth, 2.4x if it helps a
  set, keeps a cash reserve) and `botMin` (owner, 1.6x, 2.6x+ if they own others of the set). `+ Friend` labels on tags
  are drawn with CSS `::before` so they never mix into game text the tests compare.
* **Rejoin an online table** (Nov 25 2026, Inna): when a netplay table starts, the browser remembers it
  (`npRemember` → localStorage `ps_np_cur:<uid>`: code, game, start message, net, ranked; not for Sea Battle, whose fleets
  live on one screen). Leaving on purpose (`S.leave`) or a finished game (`gameResult`) forgets it. When the page connects
  (`ps-online`) and a table is remembered (< 3 h), a box offers **Rejoin** (`#np-rj`, `npRejoin`): it joins the channel,
  sends `rejoin`; every screen still there answers `rejoin-ok` with the move list (parts of 150); the host gives the seat
  back if a computer had taken it (`_back` action: `st.bot = false`). The game is started again from the same seed and
  the moves are replayed with `NP.catchup = true` (gTimeout waits 0, motionOff, `S.act` sends nothing) until the session
  is idle (`S._idle`). 2-player games that already gave the win to the other player can't be rejoined ("already
  finished"). Chess has its own system and no rejoin yet. `test/t_np_rejoin.py` (reload, and away > 45 s).

## 5ac. Chess on the shared table + Sea Battle rejoin (Nov 25 2026, Inna)

* **Chess uses netplay now** (`mod.online = { seats: 2, ranked: true }`, apply/drive like Checkers): the old own online
  system (onlineLobby, quitOnline, watchOpponent, sendNet/onRoom on the rooms table, the `ce:` emote channel, the
  chess-only "opp: online/friend" choice) is gone. Colours: online the shared dice pick White (`G.whiteSeat =
  S.rng.rnd(2)`), on this device PLAY AS (side) decides; moves are actions `{t:'mv', s, f, to, p}`; resign / leave /
  disconnect via the table; ranked Elo via `S.finish` (game id still `chess`, so ratings and stats are kept). Rooms,
  quick match, rematch, emotes, lost-message protection and **rejoin** come from netplay. The special `chess ? 'friend'`
  cases in core / base page / rematch are gone. `test/t_np_chess.py` (room, 12 moves, reload + rejoin, resign);
  `t_online.py`, `t_chess_emotes.py`, `t_invite_link.py` updated (`data-mode="quick"` / `"room"`); `t_online_leave.py` /
  `t_online_real.py` (real service) updated but not run.
* **Sea Battle rejoin**: pressing Deploy saves your fleet on this device only (`ps_ng_fleet:<code>:<uid>`, navalnet.js);
  it is never sent to the other player. On rejoin the fleet is put back before the replay, so every missed shot is
  answered on the same ships; the save is removed when the game ends. `test/t_np_naval_rejoin.py`.

## 5ad. An address for every page (Nov 25 2026, Inna)

* `src/games/zz_router.js` (only on http/https; file:// copies and most tests are unaffected): `/` home, `/friends`,
  `/profile`, `/leaderboard`, `/how-to-play`, `/daily-word`, and each game by its shown name (`gameSlug`: `/landlord`,
  `/castles-and-kings`, `/sea-battle` = the Sea Battle setup); `/r/CODE` invites are left to `handleJoinLink`.
  `navigateTo` / `openGame` are wrapped: after each change the address is pushed (new history entry) and the tab title
  set ("Chess · GameHub"). Back / Forward (`popstate`) open that page; during a game in progress it asks "Leave this
  game?" first and stays put on "Keep playing". Opening or refreshing an address waits for the connection (`ps-online` /
  `ps-offline`, max 8 s) and then opens it; an unknown address goes home. Cloudflare Pages serves index.html for any
  path because there is no 404.html (keep it that way). `test/t_router.py` (stand-in at http://gamehub.test).

## 5ae. Nov 25 2026 round 5 (Inna's list; prototypes in `prototypes/round5/`, approved)

* **Pool**: rejoin no longer stalls (during the replay `strike` starts the shot at once and `resolve` begins the next turn
  at once, so each replayed `end` finds its shot started); ball in hand is watched live (`S.peek({c, h})`, `G.peekCue`;
  a placed cue ball is shown 0.8 s before the shot); breaks differ (`rack(sh, rnd)` puts each ball up to ~0.4 px off its
  spot with tiny gaps, shared dice; the break stroke gets a hair of random aim/speed on the shooter's screen).
  `t_np_pool_rejoin.py`, `t_np_pool_bih.py`.
* **Uno** plays on for places (`G.places`, `isOut`, `nextIdx` skips players who are out; only computers left → ranked by
  cards held). `t_uno_places.py`. **Find the Impostor**: rounds until the impostor is caught or 2 are left (`oneRound`,
  `G.outs`, `G.rounds`; 2 tied votes in a row = impostor escapes), no "it might be you" vote hint, 83 word pairs in 10
  categories. `t_imp_rounds.py`. **Doodle**: no "cái" in Vietnamese words. **Mine Saboteurs** left as is (no-Rascal
  games are the original rule; Inna: don't change).
* **Game log** is a window you drag by its title bar (`#lb-grip`, `logPlace`, spot saved in `ps_logpos`). `t_log_move.py`.
  **CHAT button** is back on the home page (global chat; `chatKeyFor('play')` = 'global').
* **No more Elo / ranked mode**: Elo rows are dropped from result screens (gameResult filters /elo|rating/), Ranked Match
  link → Points leaderboard, profile/player cards show points. The server still keeps old ratings (unused).
* **Points** (core.js `POINTS`, wraps `recordMatch`): 1st 10 · 2nd 6 · 3rd 3 · others 1; 2-player win 10 / draw 5 / loss 1;
  solo up to 5; only computers at the table = half; `pointsBonus()` +2 (for fun moments). Games pass `place` to
  `reportGame` (Uno, Bullshit, Poker, Landlord, Isles, Castles, Dominoes, Doodle). Saved as `profile.points` /
  `profile.ptsWeek`; online `NET.addPoints` → **`backend/points.sql`** (`add_points` max 12 per call, once per 15 s;
  `points_board('week'|'all'|'friends')`). Leaderboard page = `pointsBoard()`. Tested on PostgreSQL 16.
* **Settings pop-up** before every game (`settingsPop(m, sel, done, o)` in core): lists the game's settings; on this device
  "Start now"; online every screen counts down 5 s then the game starts (`launch` in netplay). Skipped under webdriver
  unless `window.__showSettingsPop`.
* **Random Game** (`src/games/random.js`, first tile): setup SESSION 1/3/5 games, GAME LENGTH quick/normal, WHICH GAMES,
  same game twice. Online: the room is a normal netplay table for 'random' (up to 8 seats, computer players allowed);
  on Start every screen picks the same game with the shared dice (`npRandomNext`, `npFitGames`, `npSizes` from the tiles'
  "2-4 PLAYERS"), and the group moves to a new room for it (`npGoNext`: leader opens, others join; `sel.rematch` = auto
  start, `sel.rnd` = random settings in setupScreen, `sel.session` rides along in the room settings). Solo / offline:
  `startLocal` / `randomLocalSlot` play random games against computers. `t_random_points.py`, `t_np_random.py`.
* **Same room after a game** (`npRematchSlot` rewritten): the leader (first player still there) picks "X again", "🎲 Random
  game" or any game that fits the group (`np-ngrid`); others see who is choosing. In a session: standings (each screen
  sends its points on `rm:<code>` as `pts`), "Next game" (auto after 15 s), champion after the last game. `t_np_next.py`.
* **Room address**: in a room or at an online table the address is `/r/CODE` (`NP.lobby` / `NP.table`, `ROUTER.sync`).
  Opening that link when you were at that table (`npSaved`) rejoins straight away (no box). Tests use `rejoin(pg)` in nplib.
* **Turn timers** for the games that had none (`turnClock(key, secs, onOut)` + `turnOpt()` in core; clock chip `#tt-host`):
  Tic-Tac-Toe, Wall Maze, Dominoes, Castles & Kings, Mine Saboteurs, Whodunit, Island Settlers (setting TURN TIMER; when it
  runs out the computer's choice is played for you). Bowling has none (it is a throw, not a turn). `t_turn_timer.py`.
* Vietnamese for all of this: `src/games/zz_i18n_vi4.js` (`VI_MORE4`, `VI_PAT4`).
* Supabase: run **`backend/points.sql`** once (until then the leaderboard says it is not switched on; points still count
  on each device).
* **Whodunit map**: only the 9 rooms (`.mm-clean`: no roof/lawn), bigger pieces with a white ring, YOU label, dimmer room
  art; moving details (`AMBIENT` in manor.js: plants sway, stars twinkle, steam, candle, waves, a cat walking through
  the Grand Hall, timed by the clock so redraws don't restart them).
* **Friends chat** (zz_friends.js `paintFriendChat`, css 29-friends-chat.css): header with avatar + online state + Player
  card / Invite to my room, bubbles (yours right, teal), day lines, invites as amber cards with Join; friend rows open the
  chat and show the last message. In-game chat: a tab row under the title (`chatTabs()`: Table | All players | 👥 Friends).
* **Guest player card**: guests publish `guest: true` in their stats; their card says GUEST, explains they can't be added
  yet, no Add friend button. `t_guest_card.py`.
* **Fun moments** (`funMoment(seatId, {icon,label,burst,sub,key,fire,mine})` in core; badge re-added after redraws by
  a MutationObserver; +2 points via `pointsBonus` when it is you; nothing sent online, every screen spots the same
  moment): Bullshit 🔥 2+ right calls in a row / 🎭 3 bluffs through; Pool 🔥 3 balls in one visit; Bowling 🦃 turkey;
  Poker ⚡ all-in won / 😎 3 pots in a row without showdown; Chess ⚡ mate within 20 moves; Checkers 🦘 double jump;
  Kaboom Cats 🛡️ saved twice; Landlord 👑 two full sets; Sea Battle 🎯 3 hits in a row; Doodle ⚡ guess < 6 s / 🎨 everyone
  guessed; Impostor 🕵️ survived 2+ rounds. `t_fun.py`.
* **How-to videos** (`src/games/zz_howto_video.js`, `playHowTo(id)`): "▶ Watch how to play (with voice)" at the top of every
  guide: slides made from the guide (title, goal, steps, each "what things mean" item with its picture, tip, Play) with a
  typing caption and the browser's own voice (speechSynthesis, en-US / vi-VN; no Vietnamese voice on the device =
  captions only). Controls ⏮ ⏸ ⏭ 🔊 ✕, arrows, Esc. Sample: `prototypes/round5/how-to-play-uno-video.mp4` (silent recording).
* **Phones**: the game top bar is one row of icon buttons (`.gs-lbl` hidden ≤640 px); Castles & Kings and Island Settlers
  put the prompt / choices / your buttons first (CSS `order` with `display: contents`); Kaboom Cats / Uno hands are one
  swipeable row; Pool stands upright (`G.up`: canvas H×W with `setTransform(0,1,-1,0,H,0)`, taps turned back in `pt`).
  Turn timer chip sits bottom-right on phones.
* **Real sounds** (Nov 26 2026, Inna sent Kenney's CC0 Casino Audio + Impact Sounds; licences in `src/sfx/`): 53 short mono
  MP3s in `src/sfx/<sound>_<n>.mp3` (~284 KB), built into the page as `window.SFX_FILES` by `sfx_js()` in build.py.
  `realSnd(name, vol, pitch)` in core plays a random recording (pitch nudged ±5 %); decoded on the first tap; the old
  synth plays until then or if decoding fails. Mapped: card/deal/draw/shuffle/fan (cards), chip, dice, move/capture
  (wood piece), bowling pins/crash/strike (layered wooden knocks + plank clatter), Pool `poolSnd` (ball = clay-chip
  clack pitched down, rail = soft thud, pocket = wood knock, cue = light tap; volume follows how hard). Sample:
  `prototypes/round5/real-sounds-sample.mp3`. `test/t_real_sounds.py`.
  **Card + pool sounds remade (Nov 26 2026, Inna: "better quality")**: `tools/make_sfx.py` builds ball / rail / pocket / cue /
  card / deal / draw / shuffle / fan from how they really happen (resin clack + short ring, rubber cushion + wood, pocket
  drop + return-track roll, leather tip; paper snap, swish, felt pat, riffle of ~50 ticks + bridge + tap; small room echo).
  Our own sounds, no licence. Re-run it to change them; demo `prototypes/round5/new-card-pool-sounds.mp3`. Chips, dice,
  pieces, pins stay Kenney.
  **Pool = real recordings** (Nov 26 2026, Inna: "i want realistic pool sounds"): `tools/make_pool_sfx.py` downloads CC0
  recordings from freesound.org (environment allows freesound.org + cdn.freesound.org) and cuts single hits at hand-picked
  times (`PICK`): 8 ball clacks, 5 cue strikes, 1 cushion, 3 pocket drops; credits in `src/sfx/LICENSE-freesound-pool.txt`;
  demo `prototypes/round5/real-pool-sounds.mp3`. `realSnd(name, vol, rate, lowpass)`: Pool passes a lowpass so soft hits
  are duller as well as quieter. make_sfx.py no longer writes pool files.

* **Recorded guide voice** (Nov 26 2026, Inna chose Google "Puck", Chirp 3 HD, for English and Vietnamese): every narration
  line of the how-to videos is an MP3 in `assets/site/voice/<lang>/<hash>.mp3` (594 lines, ~14 MB, copied to the live
  site; downloaded only when a video plays). `hvHash` (FNV-1a over the text) names the file, so editing a guide line just
  needs a new recording: `python3 build.py && python3 tools/voice_lines.py && python3 tools/make_voices.py` (records only
  missing lines; needs the Google key, saved by Inna as a network secret for texttospeech.googleapis.com, header
  X-Goog-Api-Key, in the `gamehub` environment). A missing file or file:// = the device voice as before. `t_hv_voice.py`.
* **How-to videos v2** (Nov 26 2026, Inna: shorter, natural, like a friend explaining; real game pictures; watchable in a
  game; no emoji): scripts in `src/games/zz_howto_scripts.js` (`HOWTO_SCRIPT[id] = {shots, lines: [picture, highlight
  selector, English, Vietnamese]}`, the Vietnamese written to sound natural, not translated). Pictures:
  `python3 tools/make_howto_shots.py` (after build) plays each game against computers and saves
  `assets/site/howto/<id>/<n>.jpg` (2x, ~3.6 MB) + `index.json` with where each highlighted part is; the player zooms
  towards it and outlines it (`.hv-shot`, `.hv-focus`). "▶ Video" in every game's top bar (`gs-video`, opens over the
  game; its end button goes back to the game). Written guides lose their emoji (`guideHTML`). Voice: 248 lines,
  re-recorded with Puck. `test/t_hv_align.py` checks every yellow outline sits exactly on its part (laptop + phone); a shot can
  say `show: '<selector>'` to scroll that part fully into the picture; `make_howto_shots.py naval` redoes one game. After changing a script line: build → voice_lines.py → make_voices.py (and make_howto_shots.py
  if a picture or highlight changed). Samples: `prototypes/voices/howto-video-*.mp4`.

## 5af. Update log (Nov 26 2026, Inna)

* **"What's new"** link in the footer (`#upd-link`) opens the update log pop-up (`openUpdates`, `src/games/zz_updates.js`,
  CSS `src/css/30-updates.css`): every update by date, newest first (LATEST tag), English + Vietnamese (`UPDATES[i].en/vi`,
  redrawn on `ps-lang`). A small amber dot marks the link until the newest update has been seen (`ps_upd_seen`).
  **After each update for players, add an entry at the TOP of `UPDATES`** (player words, no technical terms, both
  languages; use the site's Vietnamese game names). Before Nov 23 there is no dated history: "Early November 2026".
  `test/t_updates.py`.
* **"What's new" pop-up** (Nov 26 2026, Inna: "every time we launch an update, show a pop-up when a player enters the site;
  don't overlap with the new-player pop-up"): `autoShow()` in zz_updates.js. A **returning** player (`window.PS_RETURNING`
  = their profile `playstack_friendly_v3` existed when the page opened, read in the base page before a first visit saves
  one) whose `ps_upd_seen` isn't the newest entry's key (`updKey()` = `id` or `date`) gets `openUpdates({latest: true})`
  once: only the newest update + "See all updates" / "Let's play!". Only on the home screen (`activeView === 'play'`, not
  `in-game`), never when arriving by invite link (`/r/`, `join=`; shown next visit), never while another pop-up is open
  (welcome, sign-up, guide, room picker, rejoin box, video). New players are marked up to date silently (they get the
  welcome instead). The welcome (`zz_rewards.js`) waits while the update pop-up is open. Two updates on one day: give
  the second entry an `id` ('2026-11-26b'). Tests: `window.__showUpdPop` / `window.__showWelcome` lift the webdriver skip.
* **Welcome pop-up timing** (Nov 26 2026, Inna: "takes too long, the player could've joined a game"): `maybeWelcome` in
  zz_rewards.js no longer waits for the connection: on a site with online play it shows ~0.5 s after the page opens (first
  visit only: `!PS_RETURNING`; not when logged in on this device = a non-anonymous `sb-*-auth-token` in localStorage; not
  from an invite link). If the player is in a game / another pop-up is open it waits and shows back on the home screen.
  `test/t_welcome.py` checks it shows within 2 s and waits during a game.

## 5ag. Owner's private stats page (Nov 26 2026, Inna)

* `gamehub.us.com/my-stats` or **Site stats** in the side menu (`#nav-stats`, added only when `NET.isOwner()` is true):
  `src/games/zz_ownerstats.js` (`openOwnerStats`, full-page `#os-page`, CSS `src/css/31-ownerstats.css`). Tiles (real
  players = played a game, all visitors, came back, accounts, new today, active today, games played, online now), a
  14-day stacked bar chart (played / only looked; hover a day for signed up, rooms opened, chat messages; "Show as a
  table"), most played games. Only counts, never names or emails.
* **Privacy is on the server**: `backend/owner-stats.sql` = table `site_owners` (no website access), `is_site_owner()` and
  `owner_stats()` (raises "This page is private." for anyone else; anon can't call it). Inna adds herself once with an
  insert by email typed in the SQL Editor (never put her email in a file). Tested on PostgreSQL 16 (runs twice, guest
  refused, anon refused, owner gets correct counts, Test Pilots excluded). Stand-in: the tab with
  `sessionStorage.ps_owner_test = '1'` is the owner. `test/t_ownerstats.py`.

## 5ah. TikTok clips (Nov 26 2026, Inna: "post videos on TikTok to attract people", first batch English)

* `tools/tiktok/` (needs a built `dist/gamehub.html`): `rec.py` plays the site in a 540x960 phone layout and grabs every
  screen update with its time (Chrome screencast, JPEG) plus the game's own sound (SFX master -> MediaRecorder; both
  on one clock). `make.py` scenes play games with computers (`AUTOPLAY` wraps `npLocal` so seat 0 is a computer too;
  Landlord uses `__tycoonSim`), `watch()` marks game-log lines ("It was a lie", "got burned", "Wild +4", "wins ... with",
  "pays ... rent"), `CUTS` pick the moment; `cut.py` frames the game area on the navy grid (1080x1920, 30 fps), hook
  line on top (site fonts), levelled sound, 2.6 s end card (logo, FREE / NO DOWNLOAD / 25 GAMES, gamehub.us.com, link
  in bio). Recordings are saved in /tmp/gh_tiktok/<name>.json: `make.py --recut <names>` re-cuts with a new hook.
* Clips in `prototypes/tiktok/` + `captions.txt`: bowling, pool, fibber, kittens, colorclash, poker, tycoon, tour.
  Hooks must match what happens in the clip; keep "Bullshit" / brand names out of captions; music is added in TikTok.
* **Gameplay clips in the how-to videos** (Nov 27 2026, Inna: "real video game play instead of one screenshot"):
  `tools/make_howto_clips.py` (after build) lets the computers play each game in a 1280x720 window (rec.py screencast;
  `AUTOPLAY` makes seat 0 a computer, `__noMine` for games that wait for "your" taps, a `nudge` action every 2.5 s for
  turn-by-turn games, Impostor's reveal/ready tapped, Bowling thrown with `botPlan`), gives each script line (after the
  title) its own 5 s slice in order, measures that line's highlight mid-slice, and writes `assets/site/howto/<id>/c<n>.mp4`
  (silent H.264, ~25-120 KB) + `howto/clips.json`. The player (`zz_howto_video.js`) plays the clip (muted, looping, the
  still as poster) with the outline on top; if a clip can't play it falls back to the still with the still's outline.
  75 clips / 19 games (~5 MB). Doodle, Random, Daily Word, Sea Battle, Blackjack, Word Connect keep stills.
  `t_hv_align.py` checks outlines on clips too. Sample `prototypes/round5/howto-video-with-gameplay.mp4`.

## 5ai. Nov 27 2026 (Inna's list)

* **⚙ Settings in every game's top bar** (`showGameSettings` in core; `settingsPop` keeps `GT.setView = {id, m, sel, extra}`
  before every game): the same list as the box before the game, no countdown, "Back to the game".
* **Friend conversation inside the game chat** (`openDm` in zz_chatfriends.js) = the Friends page look: `.dm-b` bubbles
  (yours right), day lines, times, room invites as `.dm-inv` cards with Join (`frRoomCode`, `joinRoomCode`). `t_chat_dm_tidy.py`.
* **Rooms in capped games** (Bowling's 830 px lane): `#gs-body:has(.np-room)` has no max width; the two-column room only
  splits when each column gets 340 px (`column-width`).
* **After a game** (`npRematchSlot`): everyone who just played counts as present at once (the presence list arrives later;
  a player is gone only after 10 s missing; `members()` on channels, both backends) -> the next-game choice shows at once
  and the false "The other players have left the table." is gone. Random Game sessions: 3 s countdown for everyone, then
  the next game starts by itself (settings box before it 4 s). `t_np_random.py`, `t_np_rematch.py` (rewritten), `t_np_next.py`.
* **Site stats in the owner's own time** (Nov 27 2026, Inna: "my correct time wherever I go"): the page sends this device's
  time zone (`Intl...timeZone`) to `owner_stats(tz)`; days, "today" and the 14-day bars use it (`at time zone tz`; an
  unknown zone falls back to UTC). Until the updated `backend/owner-stats.sql` is run, the page falls back to the old
  no-argument function and says "Days are in world time (UTC)". Tested on PostgreSQL 16 (UTC / Ho Chi Minh / Indianapolis).

## 5aj. Five new games (Nov 27 2026, Inna; prototypes in `prototypes/round6/`, approved)

* **Caro** (`caro.js`, 39-caro.css): 15×15 or 19×19, five in a row; Vietnamese "blocked at both ends" rule is a setting,
  **off by default** (Inna). Computer Easy / Medium / Hard (`aiMove`: 5-square window scoring; Hard adds threat search:
  makes/blocks open fours and double threats; beats Easy 20/20, Medium ~65%). apply/drive netplay like Tic-Tac-Toe.
  Vietnamese name "Cờ Caro"; Tic-Tac-Toe's Vietnamese name became "Cờ Ca-rô 3×3". `t_caro.py`, `t_np_caro.py`.
* **Thirteen** (`thirteen.js`, 39-thirteen.css; shown as "Tiến Lên" in Vietnamese): 2-4 players, 3 low / 2 high,
  ♠<♣<♦<♥; singles, pairs, triples, quads, straights, runs of pairs; bombs on 2s (+1/-1 point, ×2 for a pair of 2s);
  places per hand → points; HANDS 1/3/5. `classify`, `beats`, `combos`, `botMove`. Uses the card-table look (TABLE_GAMES,
  25-fullscreen / 27-tables selectors copied from Bullshit with `#th-opp`). `t_thirteen.py`, `t_np_thirteen.py`.
* **Trivia Rush** (`trivia.js`, 39-trivia.css; questions `trivia_q1-8.js` = `TRIVIA_Q`, 1,091 questions (tripled Nov 27), 12 categories,
  each `[cat, level, en, 'right|w|w|w', vi, vi answers or '']`): QUESTIONS IN English / Tiếng Việt (hero setting), category,
  10/15/20, time, difficulty; solo or 2-8, computer players (Easy/Smart/Genius). Everyone answers via `S.collect`;
  500 + up to 500 for speed, streak bonus from 3 in a row. Add questions in the same format. `t_trivia.py`, `t_np_trivia.py`.
* **Funny Answers** (`funny.js`, 39-funny.css; prompts `funny_prompts.js`, our own, EN + natural VI, clean / crazy): people
  only (3-8, `bots: false`). Paired prompts (prompt j → players j, j+1), votes hidden by name, 100 × round per vote, winner
  bonus, CLEAN SWEEP (all votes, needs 2+ voters) +250 × round; final round everyone answers, gold/silver/bronze 300/200/100.
  Vietnamese name "Trả Lời Bá Đạo". `t_np_funny.py` (3 players).
* **Werewolf** (`werewolf.js`, 39-werewolf.css; "Ma Sói"): people only (5-12, Inna). Roles: wolves (auto 1/2/3), Seer,
  Doctor, optional Hunter, Witch; reveal roles of players who are out (setting). Night: EVERYONE taps a player (hides who
  has powers); wolves' majority = target; Seer's result shows on their screen only; Doctor can't repeat; Witch step after.
  Day: news, talk (Ready to vote), vote (tie = nobody), Hunter shot. Narrator = browser voice (`say`, off under webdriver).
  Roles are in every screen's memory (like other card games: not server-secret). `t_np_werewolf.py` (5 players).
* All five: guides EN + VI (zz_howto / zz_howto_vi), video scripts (Werewolf's video is the long one, 11 lines, its
  pictures are staged by `js` in its shots), `zz_i18n_vi5.js` (VI_MORE5 / VI_PAT5), banners (make_images.py), What's new
  entry `2026-11-27b`. Trivia Rush's old "coming soon" placeholder was removed from CATALOG.

## 5ak. Nov 27 2026 round 7 (Inna)

* **Say What!?** = the new shown name of Funny Answers (id still `funny`; same name in Vietnamese). Prompts rewritten in the
  short fill-in-the-blank, pop-culture style Inna showed (`______` blanks; "crazy" = cheeky, never explicit, site is 13+);
  Vietnamese prompts built on Vietnamese everyday jokes (Tết relatives, con nhà người ta, kẹt xe, nhậu, Zalo...). All our own.
* **Online count** is no longer shown to players (side menu line hidden: `#online-count` kept hidden for old code; chat
  header count empty); only the owner's stats page shows ONLINE NOW. **Home page**: Points leaderboard and Discord links
  removed (both stay in the side menu); no CHAT button on the home page (`chatKeyFor('play')` = null).
* **Werewolf video**: introduces every role (Werewolf, Seer, Doctor, Hunter, Witch, Villager) with its own role-card
  picture, then night / morning / talk / vote (15 lines). The "voice changed half way" bug: two lines were recorded after
  the last build, so the live site was missing them and fell back to the device voice. `make_voices.py` now also writes
  new files into `dist/site/voice/`. Rule: after recording, rebuild before committing.
* **Refreshed look everywhere** (`src/css/95-refresh.css`, Inna liked the prototypes): plain dark blue background on every
  page since Dec 1 2026 (Inna: "just dark blue"; the grid and water texture are switched off; games with their own scenery keep theirs), and the game's top bar is a row of separate chips (no panel): ← Lobby, the
  game's name as an amber pixel chip (`.gs-name`), icon chips ⚙ 📜 ? (+ 🎨 Table in card games), ▶ Video, ♪, VI.
  All how-to pictures and gameplay clips were retaken with the new look.
* **No ▶ Video button in game bars** (Inna: the ? Guide pop-up has the video). `t_hv_voice.py` opens it from the Guide.
* **Friends see what you're playing**: the lobby presence also carries `g` (what this screen has open: a game id,
  `room:<game>` while waiting in a room, or ''); `NET.setActivity` re-tracks when it changes (checked every 3 s in
  zz_friends.js), `NET.activityOf(id)`, `friendStatus(id)` → "PLAYING CHESS" / "IN A POKER ROOM" / "ONLINE". Shown in the
  friends list, friend chat header, invite list and the chat's Friends view. No SQL needed (presence). `t_activity.py`.
* **Trivia Rush scoring like Doodle Guess**: a right answer = 20-100 by speed (+10 per answer in a streak beyond 2); the
  places at the end go into the site's normal points as before.
* **Fun-moment badges** (Bluff King etc.): big amber chips beside the name tag (right side, tilted, bouncing; the
  corner of board-game player boxes), so they no longer hide under the tag or cover cards (28-points.css).
* **Next game without people who left** (Inna, Nov 27 2026): `npRematchSlot` leaves out players whose seat was handed to
  a computer during the game (`seat.left`), and leaving the result screen (Back to lobby, closing it, closing the tab)
  sends `bye` on `rm:<code>` so the others drop that player at once (no 10 s wait). `test/t_np_next_left.py`.
* **Werewolf: 6 more roles** (Nov 27 2026, Inna: "add all roles"), each an On/Off room setting (off by default): **Cupid**
  (`cupidStep`, first night, picks two lovers `G.lovers`; 💘 on their tags for the lovers/Cupid; one out → the other leaves
  heartbroken, `afterOut`), **Elder** (`G.elderLife`: survives the first bite), **Village Fool** (voted out → stays,
  `p.noVote`, left out of later votes), **Jester** (team 'jester'; voted out → `G.jester`, wins alone), **Wolf Cub**
  (replaces one wolf; `isW()` = wolf or cub; when out `G.cubRage` → next night the two most-picked players are taken),
  **Lycan** (village; `seerW()`: the Seer sees WOLF; the Seer only ever sees WOLF / NOT A WOLF, never the role name).
  `deal` always leaves at least one Villager, so with few players not every extra fits. Guide + video lines for every role
  (video shots 11-16). `test/t_ww_roles.py` (scripted seats on one screen; `G.dawns` records each night's victims).
* **Say What!? crazy prompts** (Nov 27 2026, Inna): +30 grown-up prompts per language in the "Three things..." / hear-me-out /
  headline style (our own; cheeky, never explicit, site is 13+). Crazy mode now deals the crazy prompts first (72 per
  language) and only falls back to family ones if a game runs out; Family friendly = clean only.
* **Frozen host / away players** (Nov 27 2026, Inna: "players get disconnected or the game freezes and the timer still
  runs"): in `npOnline` the host sends `hb` every 2 s (`{n, gone}`); a host that is still "present" but silent for 10 s
  counts as away (warning after 3 s, a computer takes its seat and the next player hosts after 20 s, 30 s in 2-player
  games; ordinary players keep 15 / 45 s). A screen that was asleep while hosting hands over (`demote`: only to the
  rightful host = `pickHost()`); any screen whose seat was given away while it was asleep / cut off (`hb.gone` or a
  `_gone` for its own seat) calls `backIn()` = a proper rejoin (`npRejoin`: rebuilt from the other screens' moves, then
  `_back` returns the seat). `backIn` sets `S._left` and drops `NP.S` first so closing the stale copy never sends `_left`.
  `test/t_np_hostfreeze.py` freezes the host's page from inside (headless Chrome can't freeze a tab: timers and incoming
  messages are held while `window.__frozen`, then run on `__wake()`).
* **Cold-open TikTok clips** (Nov 27 2026, Inna: "hooks instantly, 1-2 seconds in"): `tools/tiktok/hook.py` cuts the saved
  recordings (/tmp/gh_tiktok/*.json from make.py) so the clip STARTS on the payoff (pins flying / the break) with the hook
  text from frame 0, then replays the whole shot, then the end card. `prototypes/tiktok/hook_bowling.mp4`, `hook_pool.mp4`
  (+ captions in captions.txt). Check the first frames with ffmpeg before sending.
* **Edited promo** (Nov 27 2026, Inna: "an actual edit of the website with an instant hook"): `tools/tiktok/edit.py` →
  `prototypes/tiktok/edit_promo.mp4` (13.5 s): pins flying + "POV: you found a website with 25 free games" from frame 0,
  then cuts on a 120 bpm drum loop made in the script (ours) through Pool / Kaboom Cats / Uno / Bullshit / Poker / Chess /
  Isles (punch-in zoom, white flash on each cut except the first, big amber labels), a pan down today's home page (fresh
  phone screenshot, built frame by frame with Pillow) with "NO DOWNLOAD" / "SEND A LINK", end card. Segments are
  re-encoded when joined (a straight copy froze the pan). Uses the make.py recordings in /tmp/gh_tiktok.

## 5al. Bump Off (Nov 28 2026, Inna's design; prototypes in `prototypes/round8/`)

* `src/games/bumpoff.js` + `src/css/39-bumpoff.css`; Vietnamese name "Đụng Thuyền". Bumper boats on a round pond, 2-6 players,
  computer boats (Easy / Smart), online tables. Every turn: **plan in secret** (all boats visible, only the plans are hidden:
  drag from your boat = direction + power, or arrow keys + Enter; READY; others show ? / ✓) → **reveal** (everyone's arrow,
  2.2 s) → **GO** (everyone moves at once, bumps, off the edge = out). Last boat floating wins the round; ROUNDS TO WIN 2/3/5.
* Settings: **WHERE BOATS START** (`spawn`: random spots / around the edge = fair ring / close together = chaos; `spawn()`),
  players, rounds, PLANNING TIME 8/10/15, pond shrinks after turn 2 (toggle), computer level.
* Online: plans arrive through `S.collect` (stored on every screen, drawn only at the reveal). `simulate()` is a fixed-step
  simulation using only + - * / and sqrt (drag factor written out as `KD`) on the shared target radius `G.Rgoal`, so every
  screen computes the same thing; the host's end positions are then sent as a table decision (`S.ask(-1, ...)`, 'end') and
  every screen snaps to them. Rejoin replays instantly (`NP.catchup` skips the animation).
* Tests: `test/t_bumpoff.py` (start settings, repeatable movement, a whole match with real drags, phone width),
  `test/t_np_bumpoff.py` (3 people + 1 computer: every screen agrees after each turn). Guide EN/VI, What's new `2026-11-28b`,
  banner `og/bumpoff.png`. How-to video: 3 staged pictures (plan with your arrow, reveal, GO with a bump) + 7 lines EN/VI (Puck).


## 5am. Nov 28 2026: Bump Off aiming + new pond, voice chat (Inna)

* **Bump Off aiming** (Inna: "dragging is kinda buggy, make the arrow follow the mouse"): the arrow's tip now sits exactly on
  the pointer (power = distance / `reach(VMAX)`; the tip = where the boat would stop alone). Mouse: the arrow follows the
  mouse while planning, a click locks it (amber, "LOCKED · PRESS READY"), clicking again re-aims. Touch: finger down + slide,
  it stays where you lift. Keys still work. A faint dotted circle shows the full-power range.
* **Bump Off pond** is drawn at the screen's real resolution (`fit()`: canvas = box width × devicePixelRatio, everything
  scaled from the 360×380 pond units, no more pixelated scaling): mown-stripe grass, flowers, stones, reeds, a plank
  boardwalk with posts, life ring and flag (`scenery()`, cached per size in `G.bg`), gradient water with drifting waves, a
  hazard-striped shrinking zone, outlined arrows with a % label, bumper boats with a rubber ring, deck, nose and captain,
  foam + ripple rings. How-to pictures retaken, line 3 re-recorded (Puck).
* **Voice chat** (`src/games/zz_voice.js`, `src/css/32-voice.css`, `window.VOICE`): only in PRIVATE rooms and their tables
  (`npMarkPrivate` / `npIsPrivate` in netplay.js, kept in sessionStorage for rejoin; never quick match), accounts only
  (guests see Sign up). 🎤 button right of the emote / CHAT button; panel: notes (nothing recorded, mute anyone, be kind),
  Join voice, people in voice with talking bars + per-person mute (`ps_voice_v1`), Hold to talk (default; hold the panel
  button, the 🎤 button or the V key) / Open mic (loudness check sends `talk` on/off), Leave voice. Leaving the room leaves
  voice. Peer to peer WebRTC mesh (max 8), the smaller user id calls; handshake over `NET.channel('vc:<code>')` (`sig`
  {to, sdp|ice}). Talking = green outline + 🔊 on that seat's name tag (`.vc-speak`).
  Relay for blocked networks: `functions/api/turn.js` (Cloudflare Pages Function) makes 2-hour Cloudflare TURN passwords
  if Inna adds the secrets TURN_KEY_ID + TURN_KEY_API_TOKEN in Cloudflare Pages settings; without them it returns none
  (STUN only: most players still connect). `test/t_voice.py` (Chromium's fake microphone; tlib.launch passes the flags and
  treats http://gamehub.test as secure). No Supabase change.
* **Sound & Music panel = three sliders** (Inna): Sound effects (`ps_sfx_vol`, sets `SFX._master()` gain 0.6 × vol), Music (`st.vol`),
  Voice chat (`VOICE.setVol`, in `ps_voice_v1`). Sliding to 0 turns that sound off (OFF label); sliding up turns it on again.
* **Google sign-in fix (Nov 28 2026, Inna: "after signing in with Google the site still shows Sign up · Log in")**: the page
  tidied its address (router pushState) before supabase-js loaded, so `#access_token=...` was gone and the old guest session
  stayed. `supaBackend()` now copies the Google answer from the address at page load (`AUTH_BACK`), puts it back for
  `createClient` (detectSessionInUrl) and then cleans the address. "Sign up with Google" on a Google account that already
  has GameHub (`identity_already_exists`) logs in with it instead; other Google errors show a toast. A guest whose saved
  sign-in is older than the account asks the server (`getUser` → `refreshSession`). `test/t_google_return.py`.
* **Voice "connecting" fix**: on the live site the answering screen was still fetching relay details when the caller's
  connection details arrived, and they were thrown away. Now relay details are fetched on Join, and each side sends ONE
  message with its whole gathered address list (no trickle ICE); not connected in 15 s → the caller starts again (3 tries,
  then "NO CONNECTION" + a tip, still retrying every 10 s). `t_voice.py` runs with `window.__vcIceDelay` (slow network).
* **Voice chat made easy (Nov 28 2026, Inna)**: speech bubbles pointing at the 🎤 button (`.vc-bub`, `placeBubbles`):
  a **reminder** ~2.5 s after entering a private room ("Want to talk while you play? Join voice chat", Join voice / Not now,
  fades after 14 s, once per room) and, while others are in voice, "Luna is in voice chat. Join them!" (shown again when
  more join; guests get "Sign up to talk"). Who is in voice is seen through a listen-only channel (`NET.channel(name, meta,
  {quiet: true})`: subscribed but not counted as present, both backends). After joining, a **tip**: "Hold the 🎤 button to
  talk, let go to stop" (+ V key on computers; short version after 3 joins), the button bobs with a HOLD label; the first
  hold turns the tip into "That's it!"; while talking the button says ON AIR. Notes "Bao joined / left voice". Joining once
  turns on **auto-join** for later private rooms in this tab (`ps_vc_auto`, only when the mic is already allowed; Leave
  voice turns it off). The button's picture ignores taps (`.vc-fab > *`), so a tap right after a hold still opens the panel.
* **Bump Off controls v3 (Nov 28 2026, Inna)**: no power bar and no READY button. Round / phase banner / clock sit in a strip
  ABOVE the pond (`.bo-top`; they used to cover the pond on phones). Mouse: the arrow follows, a click locks the move in;
  touch: drag, lifting the finger locks it in (arrows under 6 % are ignored); keys + Enter still work; time up = the
  current arrow is used. `engine.send()` for tests / how-to shots. Name tags show rounds won as stars inside the tag
  (`.bo-wins`: gold = won, dim = still to win). Players column sits right beside the pond (`.bo-wrap` flex, centred).
  If the last boats all fall in on the same move, the one that went in LAST wins the round (`end[i].out` = the step it
  went in; same step = nearer the middle), never "nobody wins".
* **Trivia Rush: change your answer** (Inna): tap another answer until the question closes. `S.collect(..., {change: ms})`
  in netplay accepts a newer answer from the same (human) seat; once everyone has answered it still waits `ms` (2.5 s)
  after the last change, or until time runs out. Speed points count from your last tap. `t_trivia.py` checks it.

## 5an. Case Files prototype (Nov 28 2026, Inna: "detective cases, solve together with evidence"; saved, not on the site)

* `prototypes/round9/case-files.html` (playable, one page) + `case-files-solution.html` (spoiler walkthrough) + screenshots.
  Co-op detective game for two: **Detective A = the scene** (hotel map, search spots, interviews), **Detective B = the
  records** (door log, generator log, receipts, housekeeping/porter logs, phone records, statements). Each holds half the
  answer; a shared **evidence board** (pin, drag, red strings, sticky notes, activity feed). Confront questions unlock
  only when the right clue is pinned. Accuse = who / how / why + 3 evidence; stars (−1 per hint / wrong accusation /
  weak evidence); reveal = timeline + red herrings + found/missed clues.
* Case #001 "The Harbor Pearl" (our own story): Marcus Bell took the brooch with the housekeeping cart's spare key LIB-C,
  through the library garden door during the 9:20-9:34 blackout, to pay a $12k debt. Red herrings: Ethan (bar receipt
  9:28), Victor (chef + generator log 9:34), Daisy (heel prints; she is the witness), Lily (porter log 9:12-9:47).
* To make it a real game: netplay room for 2 (each screen sees only its side; board synced over the table channel),
  Vietnamese, save progress for multi-night cases, scene art, more cases (writing + fairness check is the main work).

## 5ao. Where Am I? (Nov 28 2026, Inna: "add a guess-the-place game"; our own name, not the brand)

* `src/games/geo.js` + `src/css/39-geo.css`; Vietnamese name "Tôi Ở Đâu?". A real photo; tap the photo to zoom in / drag to
  look around; drop a pin on our own world map (SVG, x = lon + 180, y = 90 - lat; zoom with + / − / wheel / pinch, drag to
  pan, tap to pin), press GUESS (can move the pin and guess again until the round closes: `S.collect(..., {change})`;
  time up = the pin on the map counts). Score = 5000 × e^(−km / region scale) (world 2000 km, USA 700, Vietnam 220,
  Asia 1400, Europe 550). Reveal: every pin + a dashed line to the real spot (green flag), the map zooms to fit them.
  Settings: WHERE IN THE WORLD (hero: world / USA / Vietnam / Asia / Europe), ROUNDS 5/8/10, TIME 30/60/90 s, players 1-8,
  computer level Tourist / Traveller / Explorer (`botGuess`: real spot + random error). Solo (SOLO_MODE) or online.
  Fun moment 🎯 SPOT ON (< 25 km). `test/t_geo.py`, `test/t_np_geo.py` (nplib serves gamehub.test/geo/* from assets).
* **No Wikimedia photos any more** (Inna, Nov 28 2026: "only use Mapillary"): the landmark photos, geo_places.js, their
  credits and the tools that fetched them (find.py, make_geo.py, pick.json, places.py) were deleted; their places became
  extra street spots. Every round is a Mapillary street view (5as). Don't bring photos back without asking.
* **Map**: Natural Earth (public domain) via world-atlas 2.0.2 + topojson-client 3.1.0, `tools/geo/make_map.js` (run with
  those npm packages): 1:110m in `src/games/geo_map.js` (in the page) and 1:50m in `assets/site/geo/map50.json`, which the
  live site loads (sharper when zoomed). Rings that cross the date line are unwrapped and drawn twice (a straight cut
  made a streak across the map).

## 5ap. Case Files on the site (Nov 28 2026, Inna: "go back to the detective game")

* `src/games/casefiles.js` + `src/css/39-casefiles.css` (Vietnamese name "Hồ Sơ Vụ Án"), from the round 9 prototype. Cases
  are data: `src/games/case_001.js` pushes a function onto `window.CASE_DEFS` (gets the pixel-portrait maker `face`, returns
  PEOPLE / SUSPECTS / CLUES / ROOMS / TALK / HINTS / KEY / STRONG / HOW / WHY + brief, timeline, red herrings, wrong-guess
  messages). New case = new case_NNN.js; the setup's THE CASE list picks it up.
* Solo (SOLO_MODE) = one player holds both halves (Scene / Records switch). Online = 2 people (`bots: false`): seat 0 is
  Detective A (scene + asks the interview questions), seat 1 is B (records; sees the interview answers read-only). Every
  change is a table action through `apply` (find, pin, unpin, move on drop, tie, ask, hint, propose / answer / cancel), so
  both boards stay the same and a rejoin rebuilds them. An accusation needs the partner's "Agree" (solo: instant); wrong
  = −1 star with a reason; −1 per hint, −1 for weak evidence. If the partner leaves, you get both halves.
* Case text is English for now (UI, guide and What's new are in Vietnamese too). No how-to video (Inna: none needed).
  `test/t_casefiles.py` (solo, full case), `test/t_np_casefiles.py` (two partners, shared board, agree/not yet).
* **Case Files v2 (Nov 28 2026, Inna: "rooms with items to click, many with nothing; do things by hand")**: the scene is 8
  drawn rooms (room buttons on top; `ART` kinds in casefiles.js draw every object from shapes; `FLAT` items like rugs are drawn
  first). Tap an object → CLOSE LOOK: most say something but hold "Nothing useful here"; only clue objects (`c:`) can be
  pinned; a small tick marks objects you already looked at; NO "x of y searched" counters anywhere. Records = a cabinet with
  5 drawers of documents (`DRAWERS`), many unimportant; documents are rows the detective taps to mark (yellow); pinning
  puts only the marked lines on the board card ("No lines marked yet" otherwise), "Update the card" re-sends new marks
  (`mark` action). Board cards never show a conclusion (scene cards: the found text, cut short). Interviews: plain questions
  + "Show them something from the board..." (any pinned card; `TALK[p].show[id]` = a real reaction, else `shrug`), shown as
  a conversation. Reveal counts only key evidence (A clues + STRONG + `USEFUL`). Solo is on the first screen (Solo / Online
  match / Private room) and holds both halves. Tests updated: `t_casefiles.py`, `t_np_casefiles.py`.
* **Case Files v3 (Nov 28 2026, Inna: "pin anything you see; records like a big cabinet of real documents you note and pin")**:
  every room object can be pinned (`card(id)`: clue objects keep their clue id, others are `it:<room>:<i>`; on the board all
  scene cards use the object's name + the same icon, so decoys look like clues; "Nothing useful here" is gone). Every pin
  can carry the player's own note (`note`, sent with `pin` / `mark`, shown on the card; `pinBar` / `pinActs`). Records =
  a drawn steel cabinet (`.cf-cab`): a drawer opens to folders with staggered tabs (`.cf-fold`), the document lies on a
  wooden desk as real paper (`paperHTML`, doc `look` in the case data: log, receipt, phone, notebook, statement, letter,
  notice, form, menu; `C.org` = hotel name on letterheads); tapped lines get a highlighter stroke. Watch out: the chat's
  `.cf-row` rule in 21-core-chat.css is dark, `.cf-sheet` resets it.

## 5aq. Case Files #002 "The Night Gallery" (Nov 28 2026, Inna: different evidence types + a different answer every game)

* **Inna plays these cases: never write the solutions in chat, commit messages or notes.** They live only in
  `src/games/case_002.js` and show on the in-game reveal screen.
* `case_002.js` returns `{ make(cfg), variants }`; `start()` calls `make({v, off, code})` with the table's shared dice
  (`S.rng`, same on every screen and after a rejoin), or a fixed version for VERSION: Classic (setup option `ver`, only for
  cases with `make`). Everything (who was where minute by minute `S`, clues, lab results, statements, reveal) is built from
  that one version.
* New engine parts in casefiles.js (used when a case sets them): `TOOLS` = tool belt (Look / Flashlight for `dark` rooms,
  pointer-following light / UV with glowing marks / Magnifier / Evidence bag, `BAG` slots); item fields `uv` `mag` `lab`
  (per test: mag, uv, prints, threads) and clue ids `c` `cu` `cm`; `room.before` = the 7:30 pm photo to compare.
  `desk: 'control'` = B's control room: Cameras (`CAMS`, time slider 7-11 pm, play, pin a frame `cam:<cam>:<min>`), Photos
  (48, worked out from the case, `ph:x:<n>`), Lab (bagged items, tests → `lab:<key>:<test>` cards), Files (the cabinet).
  Frames are drawn from the minute-by-minute schedule (`whereAt`, `peopleAt`, `frameSVG`, sprites by clothes colours, a
  WHO'S WHO legend). Board: Evidence board / Timeline wall (shared `tl` entries). Showing a frame in an interview: the
  person in it reacts (`frameReact`). `isStrong` counts frames around the swap. Actions: bag, test, tl, untl, look+tool.
* `engine.fair(C)` checks one version; `test/t_case2_fair.py` runs it on every culprit x 3 time nudges x 3 codes (no
  solutions printed). `test/t_case2.py` (solo, every tool, accuse), `test/t_np_case2.py` (two partners, same version).
* `.cf-wrap` has 84 px bottom padding so CHAT / emote never cover the accuse button.
* **No repeats** (Inna: "make sure someone never plays the same case again"): a shuffled case starts with "Opening the case
  file..."; every player sends `hist` (the versions they already had, `gstat('casefiles').seen[caseId]`, saved with the
  profile so it follows an account); when all have answered (or the host's `go` after 5 s) `buildCase()` picks, with the
  shared dice, a version none of them has had; once a player has seen all, their list restarts but never repeats the last
  one. Rejoin replays the same `hist` actions, so it rebuilds the same version. `test/t_case2_repeat.py`.
* Phones: room buttons, tool belt and control-room tabs are one swipeable row; the partner note is hidden; an open
  document shows above the cabinet. `test/shot_case2_sizes.py` checks 7 screen sizes x 13 views (no sideways scroll).
* **Case types** (Nov 28 2026, Inna): the setup asks CASE TYPE (`cat`: quick / standard / big, only types that have cases;
  each case has `cat`) and then THE CASE of that type by name (`c_<type>` keys; `caseFor(sel)`). Numbers (#001) are no
  longer shown anywhere. No-repeat keeps `seen[id]` (this round) and `last[id]` (never twice in a row).

## 5ar. Trivia Rush clean-up + Where Am I? map (Nov 28 2026, Inna)

* **Trivia difficulty**: Easy = level 1 only, Medium (new) = level 2 only, **Hard = level 3 only** (it used to include level 2).
  All 1,091 questions were re-read: ~110 too-easy "hard" ones moved down, `trivia_q9.js` adds 33 new hard ones, so every
  category has 20+ hard questions in both languages (`t_trivia.py` checks). ~120 Vietnamese lines rewritten to sound natural
  (no answer given away in the question). Questions about English words (baby animal names, group names, "tittle"...) have
  an empty Vietnamese text and are left out of Vietnamese games (`pool()` in trivia.js). Question files are now one JSON
  array per line (rewritten by a script).
* **Where Am I? map** (`tools/geo/make_map.js`, world-atlas 2.0.2 + us-atlas 3.0.1 + topojson-client 3.1.0): one filled shape per
  country in 5 soft colours (neighbours differ), coast + borders, US state lines (dashed, when zoomed in), and names placed by
  `labelsSVG` in geo.js: countries (shown when big enough on screen), seas (`GEO_SEAS`), US states (full name or postal code),
  cities (`src/games/geo_cities.js`, `GEO_CITIES` tiers 1-3, Vietnamese cities with accents), no overlaps (greedy by priority).
  Vietnamese names for common countries / seas (`GEO_VI`). In-page map `geo_map.js` (1:110m, ~236 KB), live site `map50.json`
  (1:50m, ~1.7 MB).

## 5as. Street views for Where Am I? (Nov 28 2026, Inna chose Mapillary over Google Street View)

* Inna's Mapillary **Client Token** (MLY|...) is saved as the Cloudflare Pages secret **MAPILLARY_TOKEN** and as this
  environment's network secret for **graph.mapillary.com** (never ask for it in chat, never put it in a file).
  **Mapillary only accepts `Authorization: OAuth MLY|...`** (Bearer = every search comes back empty). The network secret
  was fixed on Nov 28 (Prefix `OAuth`); the server function adds `OAuth ` itself.
* Mapillary quirks: busy areas refuse big searches ("Please reduce the amount of data"), so searches start ~90 m across
  (±0.0004°) and widen only while empty; `/images?sequence_ids=X` lists a whole drive (hundreds), `/images?image_ids=a,b`
  gets details for several at once; answers take 8-12 s, so the game waits up to 25 s and asks for two rounds ahead.
* **Found on the live site (Nov 28, by a second session, merged here):** a single picture (`/<id>?fields=...`) answers fast
  with the key in the link (`access_token=`), while searches (`/images?...`) only work with the key in the header, so
  `get()` in mly.js picks the way per call. Empty answers are cached 2 min (not 30); the street walk calls wait at most
  7 s (`within`, the walk is optional); the game waits up to 45 s and shows the reason under "THIS STREET DIDN'T LOAD"
  (`G.svWhy`: none / no key / slow / net / http N). **Health check:** open `https://gamehub.us.com/api/mly?check=1` in a
  browser: says whether MAPILLARY_TOKEN is set, its shape (never the key), and whether a search and one picture work.
  Only one session should work on Where Am I? at a time (two sessions pushed to main at once on Nov 28).
* `functions/api/mly.js` (Cloudflare Pages Function, like turn.js; only our own pages may call it): `/api/mly?lat&lon&seed[&img]`
  searches Mapillary around the spot (small box first, see above), prefers 360° pictures, nearest first (`seed` 0-3 picks
  a different one so games differ), and returns `{ok, pano, by, walk: [{id, u, h}], at}` (up to 5 pictures each way along
  the same sequence, ≥10 m apart; `h` = compass angle). Cached 30 min (`caches.default`). Nothing found → `{ok: 0}`.
* Game (`geo.js`): street views only (no setting). Spots = `GEO_STREETS` (`src/games/geo_streets.js`,
  233 checked spots (138 with 360° views; San Francisco, Ha Long Bay, Bora Bora, Zion, Ly Son had none), USA 46, Vietnam 40, Asia 48, Europe 42, + Americas / Africa / Oceania for Whole world; source
  `tools/geo/streets.py`). Each round **only the table's host** asks the function (`fetchSV`, the next round is asked ahead)
  and shares the answer as a table decision (`S.ask(-1, ..., 'sv')`), so every screen shows the same view and rejoin replays
  it. A street with no view → the host tries up to 3 spare streets (`G.spare`, the rest of the shuffled list) and sends the
  one that worked as `alt` (every screen swaps to it); nothing at all (offline, file://) → "THIS STREET DIDN'T LOAD", you
  can still guess. Tests use the stand-in `test/geo_stub.js` (`__mlyAPI`, `__mlyNone`, `__mlyFailIds`, `__mlySmall`).
  Viewer: a 360° picture is a wrapping band (`#geo-sv`, background-image; drag = turn, + / − / wheel / double-click = zoom,
  `G.look {yaw, pitch, z}`, the picture's middle faces `h`); flat pictures use the photo zoom; ◀ ▶ walk (`#geo-walk`,
  `G.svAt`). Credit "© Mapillary contributors, CC BY-SA 4.0" always; the photographer and the Mapillary link only after the
  answer (they'd give the place away). Tests: `window.__mlyAPI` stand-in (Mapillary's picture host is blocked here):
  `test/t_geo_street.py`, `test/t_np_geo_street.py`.
* `python3 tools/geo/check_streets.py [ids]` (rewritten Nov 28, Inna: "make sure you can move along the street on all
  locations, the right vertical or horizontal"): for every spot it picks a picture that is on a **walkable street** (its
  sequence has >= 2 more pictures >= 10 m apart within 400 m) and has the **right shape** (full 360 = spherical 2:1 first,
  then wide photo; upright only as a last resort; partial panoramas never). Spots with no walkable street are dropped
  (Nov 28: 226 kept, 129 in 360, 97 wide, 0 upright). With ids it re-checks only those. `flat`: 1 wide / 2 square / 3 upright.
* mly.js sends `r` (width / height) for every walk picture, `pano` only for full 360s (`full()`), walks only through
  pictures of the same kind (`kind()`), and when the saved picture has no street it tries the next 3 sequences.
* **Nov 30 round 2 (Inna: "hover more responsive, less laggy; a map that fills the whole box; better quality; some pics
  way too zoomed in")**: the map's coastlines / countries / borders are built once per map (`svg._map`, strokes with
  `vector-effect: non-scaling-stroke`), only names + pins are redrawn; dragging / zooming changes just the viewBox
  (`quickView`, full redraw 120 ms after it stops). `fit()` never shows past the poles (y 4..172) or the world's edges, so
  the map always fills its box (taller boxes pan sideways; world view starts centred on lon 10). Hover grows in .22 s, shrinks
  .3 s after a .3 s wait. Sharper streets: mly.js sends `o` = thumb_original_url (4096-5760 px wide); `sharpen()` swaps it
  in after it loads when the 2048 copy would look soft. 360 framing `bandH()`: ~110° across, up to 140° on wide short boxes
  (at least ~55-60° top to bottom), never over ~110° top to bottom; − zooms out below the start (`zMin`).
* **Nov 30 round 3 (Inna)**: dragging the map never selects names (`user-select: none` + preventDefault on pointerdown);
  fewer names at once (countries when size x pixels-per-degree >= 70, seas tiers at 0 / 7 / 14 ppd, cities 6 / 12 / 24,
  states from 9); each street starts zoomed all the way out (`zMin`: never past the picture's top / bottom, at most 180°
  across; `G.look.out`); the map shrinks the moment the pointer leaves (no wait, .2 s); faster loading: the host asks for the
  next two streets ahead, `warm()` starts downloading each picture as soon as it is known, the walk calls wait at most 4 s.
* **Touch screens smoother** (Nov 30, Inna): while the map is dragged / pinched / wheel-zoomed, `quickView()` only moves the
  already-drawn map with a CSS transform (from `G.drawn` = the view it was drawn at; `.geo-map { overflow: visible }` shows
  what lies past the edge); `drawMap()` runs once 140 ms after it stops (`settle()` on the next touch). Pinch keeps the world
  point between the fingers in place. Street view: two-finger pinch zooms; full-size pictures are skipped on touch screens
  (too heavy to decode). `test/t_geo_pinch.py` (synthetic touch: 7x zoom, steady 16.7 ms frames).
* **Phones v2** (Nov 30, Inna: "phone looks bad"): `.geo-mapbox { overflow: hidden; contain: paint }` (the smooth-drag
  map had spilled over the street on phones); round + clock and the credit sit ON the picture; street height
  `clamp(190px, 100dvh - 420px, 47dvh)`; map fills the middle; slim GUESS bar; compact player row clear of CHAT. Sideways
  phones: same overlays, walk arrows bottom-right. `test/shot_geo_phone.py` (5 phone sizes, round + answer).
* **More places** (Nov 30, Inna): `tools/geo/add_cities.py` searches around every map city not used yet
  (`cities_countries.json` = GEO_CITIES + country from Natural Earth shapes): centre, 8 points at 3 km, 8 at 7 km; keeps
  spots that pass check_streets' test, 3 per tier-1 city, 2 per tier-2, 1 otherwise, >= 1.5 km apart, at the picture's own
  position; appends to streets.py (`c_` ids). Then `check_streets.py <ids>`. Nov 30: +113 -> 250 places (Europe 58, USA 48,
  Americas 46, Asia 44, Vietnam 29, Africa 15, Oceania 10). Country names in Vietnamese fall back to `GEO_VI`.
* **Only 360° views** (Inna, Nov 30): check_streets.py `ONLY360 = True` (looks out to ~2 km for one), mly.js's backup search
  and saved pictures accept only `full()` 360s. 137 places (Europe 31, Asia 30, USA 26, Vietnam 20, Americas 20, Africa 5,
  Oceania 5). Set ONLY360 False to allow wide photos again.
* **Sharp daytime pictures only** (224 places after it: Europe 54, USA 46, Americas 43, Asia 37, Vietnam 23, Africa 13, Oceania 8; Dec 1 2026, Inna: "some images are still very low quality"): check_streets.py `good()` =
  full 360, Mapillary `quality_score` >= 0.7, width >= 4000 px, sun >= 8 degrees up when taken (`sun()`: lat / lon /
  captured_at). Searches ask for panoramas only (`is_pano=true`, limit 500): with plain searches busy cities returned 100
  flat photos and the 360s were missed. mly.js's backup search does the same (`goodPic`, `sunUp`) and its walk skips
  pictures with quality < 0.5. Re-check everything: `python3 tools/geo/check_streets.py` (slow: run in the background
  with a long timeout; it only writes at the end).
* **Layout v3** (Nov 30, Inna sent a GeoGuessr-style picture: "map gets bigger when hover, extremely smooth"): computers =
  street fills the screen, map in the bottom-right corner. The map is laid out at its BIG size (`--mapw-big`) and shrunk with
  `transform: scale(var(--mapk))` (vars set by `sizeCorner()` in geo.js), so hover = one GPU transform animation (.55 s,
  no redraw, pin clicks stay exact because pt() reads the live box); shrinking waits .45 s; `.geo-wrap.reveal` keeps it big.
  GUESS = full-width button under it; the message is a pill at the top centre (`.geo-msg` fixed). Replaced the Nov 28
  side-by-side version (v2), which was checked 1280x800 / 1440x900 / 1470x956 / 1512x982 / 1728x1117 (`shot_geo_sizes.py pano mac`); phones upright = street (40dvh)
  over map (fills the rest), nothing scrolls (`main` padding removed for this game); phones sideways = street left, map
  right. A ResizeObserver keeps the map drawn for its box. 360 band height = max(1.8 x width, 1.65 x height) (~100° across);
  flat photos `object-fit: contain`. `test/shot_geo_sizes.py [pano|flat|tall] [few]` screenshots 11 sizes and reports
  scrolling.
* `tools/geo/streets.py` also has 96 spots made from the old landmark places (`p_` ids, Nov 28); check_streets.py adds the
  ones with a view to geo_streets.js.

## 5at. Recorded music track (Nov 29 2026, Inna)

* **Nonstop Remix** (`TRACKS.nonstop`, `FILES` in zz_music.js): Inna's mp3 (45 min, 16 MB; she says it is free to use) at
  `assets/site/music/nonstop.mp3` → live site `/music/nonstop.mp3`, streamed by an `<audio>` element only when picked
  (not part of Auto or Shuffle; only offered on http/https, not in file:// copies). Pauses on tab switch, resumes from
  the same spot; volume = music slider. `test/t_music_file.py` (nplib serves gamehub.test/music/*).

## 5au. Smooth small details (Dec 1 2026, Inna chose all of `prototypes/round10/smooth.html`)

* `src/css/96-smooth.css` + `src/games/zz_smooth.js`. Buttons / tiles sink and spring back, lift on hover; tap ripple (a
  box laid OVER the tapped thing, nothing added inside buttons); pages glide in (game view only fades: a moving parent
  would shift its fixed bar); every dark full-screen pop-up (`.fixed.inset-0.bg-black/..`) grows in when shown and fades
  out through `closeModal`; lists cascade when their page opens (`smCascade`, home tiles also on category change);
  segmented buttons' highlight slides (`.sm-slide`, remembered on pointerdown, found again by position if the screen was
  redrawn); profile numbers count up and numbers that change roll with a floating +N / −N; the turn ring updates every
  frame (`smTurnRing`, called from makeClock); toasts, phone menu items and chat messages slide in; Create a Room and the
  turn tag breathe. All one-shot classes (never replayed by redraws). Off for "reduce motion"; the JS parts are off
  under `navigator.webdriver` (tests). Known older failures (not from this): t_setup "Daily Word hard mode rule",
  t_lang "switching back gives English at once".

## 5av. Case Files big case "Gold on New Year's Eve" / "Vàng Đêm Giao Thừa" (Dec 2 2026, Inna: Vietnamese style)

* `src/games/case_003.js` (`id: 'tet'`, `cat: 'big'`). **Never write its solutions in chat, commits or notes.** Tết at an old
  villa in Đà Lạt; 5 versions (each suspect can be the culprit) x 3 time nudges. All text is `L(en, vi)`.
* **Bilingual cases**: case defs are now `(face, L, kit)`; `L(en, vi)` picks the current language; on `ps-lang` (dispatched on
  `document`) the running case is rebuilt from the same `G.cfg`, keeping all progress (everything is keyed by ids).
* New engine parts in casefiles.js (used when a case sets them): `CHAPTERS` ({title, text, check: [{q, right, choices}], lead});
  rooms / drawers / people (`ch`) and interview questions (3rd element) open by chapter; the Briefing has a check-in (action
  `chap`; each wrong answer = half a star, `G.chMiss`); Accuse is locked until the last chapter. `save: true` = progress saved in
  `gstat('casefiles').saves[id]` ({cfg, acts, ch}) after every action; opening the case again offers Continue (action `load`
  replays the saved actions) or a fresh one; solving clears it. Locks: item `lock` + `lt`, document `lock` + `lt` (keypad, action
  `unlock`). `slowLab`: lab results asked before the last chapter come back next chapter (`labWait`). Case-supplied `BG`
  (camera backgrounds), `ART` (room objects, get `kit.R`), `PLACES`, `SPAN` (camera minutes), `camText`, `PHOTOS: false`,
  `strongFrame`, `check()` (fairness). Figures can carry `L` (torch) and `G` (red bundle).
* Tests: `test/t_case3_fair.py` (all versions, EN + VI), `test/t_case3.py` (chapters, slow lab, locks, save + continue,
  Vietnamese mid-game, solve, phone width).

## 5aw. Case Files: every case in Vietnamese (Dec 2 2026, Inna: "make vietnamese available for all cases")

* The older cases (The Harbor Pearl, The Night Gallery) stay written in English; their Vietnamese is in
  `tools/cases/vi_harbor.txt` / `vi_gallery.txt` (pairs of lines: the English as a JSON string with times "9:20 pm" as `{T}`
  and 4-digit numbers as `{N}`, then the Vietnamese with the same placeholders in the same order).
  `python3 tools/cases/make_vi.py` turns them into `src/games/case_vi.js` (`window.CASE_VI[id]`); run it, then build.
* `viCase()` in casefiles.js: in Vietnamese every string of the case (and of `make()` results, `fmt`, `wrong.who`) is swapped;
  strings not in the list keep their text with times turned into 24-hour form (21:20); the title uses `titleVi`.
  Ids, art and the minute-by-minute schedule are never touched, so fairness and saved progress are the same in both languages.
* **Changing an English line in case_001/002 means changing it in the .txt too**, or it shows in English.
  `test/t_case_vi.py` lists any English sentence left, checks 24-hour times, Night Gallery fairness in Vietnamese and opens
  both cases. New cases should use `L(en, vi)` like case_003 instead.
* **Interview lines follow a language switch** (Dec 2 2026, Inna: "click the button and it doesn't change"): the interview
  log keeps the question index (`i`) / shown card (`sid`) and `talkLine()` rebuilds the words from the case at every
  draw; before, questions already asked stayed in the language they were asked in. Lines saved before this keep their text.
* **Evidence board fits every card** (Dec 2 2026, Inna: "if I pin more than it can show it doesn't appear but still shows
  pinned"): new cards go to the first free spot in a grid as wide as the board (`spot()`), and `fitBoard()` (run before
  the strings are drawn) pulls cards in from past the right edge and makes the cork taller than its lowest card. Dragging
  a card past the bottom grows the board. Checked with 30 notes at 1440, 1024 and 390 px: all visible, none overlapping.

## 5ax. Case Files new look + smooth cameras (Dec 2 2026, Inna approved `prototypes/round11/`)

* Rooms (all cases, engine-level in casefiles.js): `wallSVG` (wallpaper pattern from `room.wall`, crown moulding, panelled
  lower wall, skirting; gardens = night-sky gradient, stars, rain, hedges), new `FLOOR` patterns (planks, checked tiles,
  flagstones, patterned carpet, tufted grass), `itemShadow` (soft ellipse under floor furniture, drop shadow behind wall
  things), `roomLight` (warm ceiling light, depth shading, dark corners; taps go through). SVG ids use the `SVGN` counter.
  `shade(hex, k)` darkens/lightens. Objects lift 3 px under the pointer and their dashed outline crawls (CSS).
* Camera footage plays smoothly: `playLoop()` (gRaf) runs `G.cam.t` in fractions of a minute at `G.cam.sp` minutes per
  second (speed button 1× / 3× / 8×, default 3×) and only swaps the pictures (big camera every frame, small ones every
  third). `whereSmooth()` / `peopleAtT()`: someone changing place walks out to the nearest edge in the first half of the
  minute before and in from the edge in the second half; on whole minutes it equals `whereAt()`, so pinned frames, photos
  and `fair()` are unchanged. Walking figures swing their legs and bob; everyone has a floor shadow. The stamp shows seconds
  (`secStr`). Stopping snaps back to the whole minute. CCTV look in CSS: scanlines, moving grain, dark corners, blinking REC.
* **The feel of the job** (same day, Inna: "make the player feel like they are actually doing the job", "very smooth
  animation"): all in casefiles.js + CSS, one-shot classes only, skipped when `calm()` (tests / reduce motion; tests switch
  them on with `window.__cfFx`). `caseIntro()` = the case folder (org tab, CONFIDENTIAL stamp, cover swings open, ~2.9 s,
  tap to skip, once per game: `G._intro`). `labCall(id)` = after your own lab test the lab "phones" (ring, result typed
  out; the result is in the Lab as before). `afterRender()`: tabs glide in, a new room fades in, a document slides onto the
  desk, a drawer opens, a new interview answer slides in and a caught-out suspect shakes with a sweat drop (`hot`).
  `flyPin(rect)` sends a card to the Evidence board tab (it bumps). Sounds made with SFX.def: cfType, cfStamp, cfPaper,
  cfRing, cfRadio (partner pinned something), cfDrawer. `reportHTML()` = typed police report at the top of the reveal
  (org, case, detectives, minutes, rank from the stars: Rookie / Junior Detective / Detective / Inspector / Chief
  Inspector) with a CASE CLOSED stamp. Cameras: 🔍 zoom (2.4×, follows the pointer via --zx / --zy). `test/t_case_fx.py`.
* **Harder longer cases** (same day, Inna: "we solved the pearl case in 10 minutes; the pearl can be the intro"): every
  case that isn't `cat: 'quick'` (`hard()`) needs 4 pieces of evidence (`EVN()`), allows 2 hints (`HINTN()`), a wrong
  accusation costs 2 stars and only says "something is wrong: who, how or why". The Night Gallery: the culprit has a hood
  up on camera while sneaking through the corridor (flag `H` added in case_002's make), so they are recognised by their
  shoes: everyone has their own shoe colour (`SHOES`, `shoeOf`, in the order of the cast) shown in WHO'S WHO. Every version
  still has 12+ strong clues. Tests pick 4 pieces of evidence now (t_case2 / t_case3).

## 5ay. Vietnamese letters in one font (Dec 2 2026, Inna: screenshot of "nằm" / "mạc" in a different font, "fix font")

* Outfit has no Vietnamese letters (Google only has latin / latin-ext for it), so "ằ", "ạ"... came from a system font in the
  middle of a word. `zz_lang.js`: in Vietnamese, `viFont(true)` adds `@font-face` rules named 'Outfit' that point at Plus
  Jakarta Sans (latin, latin-ext, vietnamese files from fonts.gstatic.com, weights 400-800; declared after Google's, so
  they win): all Outfit text is drawn in Jakarta and every letter matches. English removes them. In English, a smaller
  set (`#vi-glyphs`, only the Vietnamese letter range) still gives Vietnamese words Jakarta's accented letters.
  Trivia Rush with Vietnamese questions marks its table `lang="vi"` and uses Jakarta for all its text (39-trivia.css).
  If Google renames the font files, re-make the list: fetch fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400..800
  with a browser user agent and rename the family to 'Outfit'.

## 5az. No double-tap zoom on phones (Dec 2 2026, Inna: "clicking twice on the phone, especially to choose cards, zooms in")

* `src/css/97-touch.css`: `:where(html, body, body *) { touch-action: manipulation }` (no double-tap zoom; scrolling and
  pinch zoom still work; zero weight, so games' own `touch-action: none` on drag areas still wins). In games, taps don't
  select words or open the copy menu (`user-select: none`, `-webkit-touch-callout: none`, except typing boxes).
  Checked on an iPhone 13 emulation in Uno, Kaboom Cats, Poker, Bullshit, Thirteen and Where Am I?.

## 5ba. Dec 3 2026 (Inna): badges stop blinking, typed bets, host can remove players

* **Fun-moment badges blinked on every move** (Inna's screenshot: ALL-IN HERO / BLUFF KING): the table is redrawn after each
  move and `funPaint()` puts the badges back, which replayed their pop-in. Now only a badge just earned has `.fx-new` (the
  pop-in); badges put back are drawn still, and the bobbing box starts at the current point of its rhythm
  (`animationDelay = -(now % 1600)`). Site-wide check (every game played by computers ~16 s while listening for
  `animationstart` on finite animations): no other part replays; Caro / Tic-Tac-Toe animate only the new piece.
* **Typed bets** (Inna: "make bet amount typable, remove the slide bar"): Poker's raise slider is gone; `#pk-amt`
  (`.bet-input`, 40-shared-cards.css) takes digits, − / + step by the minimum raise, Min / ½ pot / Pot / All in fill it,
  Enter raises; the amount snaps to 5s between the minimum and all in. Blackjack: `#bj-bet` (solo) and `#bjo-amt` (online
  table) are typing boxes next to the chips; Enter deals / bets. 20 px text so iPhones don't zoom on focus.
* **Host removes a player during the game** (Inna: "host can kick other players while playing"): netplay `S.kick(i)` /
  `S.canKick(i)` (host only, online, a human seat that isn't you) sends `{t: '_left', s, kick: 1, uid}`: the seat becomes a
  computer player exactly like leaving (2-player games: the host wins). Every screen keeps `S._kicked` (also sent in the
  host's `hb`); the removed screen runs `kickedOut()` (back home, a pop-up "The host removed you from this game.", the saved
  table forgotten), never `backIn`; a rejoin from a removed player is answered `kicked` ("The host removed you from that
  game."). Buttons: "Remove from this game" on the player card (tap a name tag) and "Remove" in CHAT → 👥 Friends → AT THIS
  TABLE (`npCanKick(uid)`, `npKick(uid)` asks first). Vietnamese in zz_i18n_vi5.js. `test/t_np_kick.py` (3 players, Uno).

## 5bb. Owner X-ray (Dec 3 2026, Inna: "an admin tool for my account to win any game", also against online players)

* `src/games/zz_owner.js` + CSS in `31-ownerstats.css` (listens for `ps-online` on document, re-checks every 5 s). Only when `NET.isOwner()` (server: `is_site_owner`, same as the
  stats page; stand-in: `sessionStorage.ps_owner_test`; tests: `window.__ownerTools`) a 👁 chip appears after the game's
  name chip; it opens a draggable panel "X-RAY · ONLY YOU SEE THIS", refreshed every 0.6 s, read from what the screen
  already holds (`GAME_MODS[id].engine.G`; Kaboom Cats / Blackjack got `get G()` / `get O()`): Poker hole cards + next
  board cards, Uno / Kaboom Cats / Bullshit / Thirteen / Dominoes hands (+ next draws, Hot Potato positions, last cards put
  down, boneyard), Blackjack dealer hole card + next cards, Trivia answer, Doodle word, Impostor, Werewolf roles + lovers,
  Mine Saboteurs roles + gold stone, Castles & Kings hands, Whodunit solution, Case Files solution. Works the same at
  online tables (cards come from the shared seed). Sea Battle fleets stay on their own screen, so they can't be shown.
  Poker's panel (Dec 4): who would win if nobody folds + each hand's name, players' cards as card chips, STILL TO COME by
  street (Flop / Turn / River, burned cards skipped; `test/t_owner_poker.py` checks they are the cards really dealt).
  Where Am I? (read from `geo`'s `engine.G`, no change to geo files): the place + country, 📍 Pin it / 🎯 Pin + guess
  (pin a few hundred metres off the spot; `test/t_owner_wai.py`).
  Nothing is sent to other players. A game where the panel showed something adds no points (`window.__ownerUsed`, checked
  in core.js's points wrapper; reset when a game opens). No What's new entry (owner-only). `test/t_owner_xray.py`.

## 5bc. Rematch for everyone + Four-in-a-Row matches (Dec 4 2026, Inna)

* After an online game every player sees **🔁 Rematch: <game> again** at once (`npRematchSlot`, netplay.js); the player
  who isn't choosing sends `ask` on `rm:<code>` and the choosing player's screen opens the rematch; if nothing happens in
  4 s the asker opens it itself (`next('same', true)`). The choosing player still has again / random / pick another game.
  `t_np_rematch.py`, `t_np_next.py`.
* **Four-in-a-Row MATCH** One game / Best of 3 / Best of 5 (`len`, default one game): `gameEnd` counts wins (`G.wins`,
  `G.draws`), between games the host sends `{t:'next', g}` after 2.6 s, the other player goes first next game, the result
  screen shows the match score. Tic-Tac-Toe and Caro already had best-of. `test/t_c4_match.py` (vs computer + online).

## 5bd. Dig Deep (Dec 7 2026, Inna: "something like Krillion", our own version; prototype `prototypes/round14/`)

* `src/games/digdeep.js` + `src/css/39-digdeep.css`; Vietnamese name "Đào Sâu". Each prompt ("Name a fruit that is red") gets
  ONE typed answer; the fewer players who give it, the deeper the pixel drill digs: meters = 120 × ln(100 / share %)
  (COMMON ≥10 %, UNCOMMON ≥3, RARE ≥0.5, VERY RARE ≥0.1, else LEGENDARY = 💎 fun moment). Earth layers by depth (topsoil,
  clay, stone 1100 m, crystal caves 2200, magma 3500, gem core 5000); canvas drawn into an ImageData buffer, only when moving.
* Prompts: `digdeep_prompts_en.js` (70) / `digdeep_prompts_vi.js` (50, written for Vietnamese players), `window.DIG_P[lang]` =
  `[id, prompt, 'answer:share/other spelling,...']`. Matching (`find`): exact spelling first (Vietnamese words that differ only
  by accents: cỏ / cờ), then without accents / đ, small spelling slips, plurals, a / the / con / trái... Not on the list = shake,
  try again. Add prompts in the same format (ids e71.., v51..); `test/t_digdeep.py` checks the lists.
* Solo (SOLO_MODE): **Today's dig** = 7 prompts, same for everyone, picked from the date (Dig #1 = Dec 7 2026, `dailySet`:
  a seeded shuffle per cycle, no repeats inside a cycle: 10 days English, 7 days Vietnamese; more prompts = longer cycles),
  once per day per language (`gstat('digdeep').daily`), streak, COPY RESULT (emoji squares). Practice = any number.
  Tables (2-8, computer players Easy/Smart/Clever): `S.collect` per prompt; an answer two players both gave digs half.
* Real players' answers: `NET.digCounts` / `NET.digSubmit` → **`backend/digdeep.sql`** (dig_answers / dig_totals / dig_done,
  daily counted once per player per day). Only solo games use the live counts (blended with the built-in share, K = 40), so
  a table's screens always agree. Without the SQL the game uses the built-in shares.
* Tests: `test/t_digdeep.py`, `test/t_np_digdeep.py`. What's new `2026-12-07`.
* **Dec 8 2026 (Inna: "more fun, more effects", "only show how deep", "more answers, more questions")**: after an answer you see
  only your depth (rarity stamp after a suspense count-up), never the list of other answers. Hot drill (`hotMult`: 2 RARE+
  in a row x1.1, 3 x1.25, 4+ x1.5), last prompt = FINAL DRILL x2, 14 buried treasures (`TRE`, seeded per layer, Treasure
  Album n/14 in `gstat('digdeep').tre`), layer break banners + shake, titles per layer (`TITLES`), best-depth line, NEW RECORD.
  More prompts: `digdeep_prompts_en2.js` / `_vi2.js` = `window.DIG_P2[lang] = {add: {id: 'extra answers'}, new: [...]}`;
  `prompts()` merges them (extra answers skip names already on the list). Now 120 EN (avg 37 answers) / 90 VI (avg 32).
  Inside the single-quoted strings, write apostrophes as \' and never use / or , inside an answer (they split).
* **Dec 8 2026 round 2 (Inna: "more immersive", "1000 questions, no repeat")**: the dig fills the screen on computers
  (`.dd-wrap` fixed). Pixel world drawn per row (`genRow`: materials, caves, water, lava, crystals, gems + glow) and LIT:
  ambient + headlamp light buffer, lava / crystals / gems glow; creatures (`CRIT`: worm, mole, beetle, bat, lizard, fly) flee
  the drill; dust motes; shake. Ambient sound built from SFX nodes (`ambStart/ambTick/ambStop`: rumble, drill motor, grind,
  birds, drips, lava, chimes), off under webdriver. Depth gauge on the right (`gaugeHTML/gauge`).
  **1,000+ prompts each language**: write `tools/digdeep/<lang>_NN.txt` (`prompt | most common, next, alias/other spelling,
  answer:share, ...`, 8+ answers, `#` comments) and run `python3 tools/digdeep/make_prompts.py [en|vi]` → `src/games/
  digdeep_p3_<lang>.js` (`window.DIG_P3`; shares made automatically from the order; it refuses repeated prompts and prompts
  already in the older lists). **No repeats**: practice / table games pick with `freshPick` (prompts never seen by this
  player, `gstat('digdeep').seen[lang]`, and not in the next 21 days of daily digs; the host's pick is a table decision
  `{t:'list', ids}`); when all are used, the older half comes back. `markSeen` on every prompt shown.
* **Profile MATCHES** (base page) now adds up every game's played count (it used to be Sea Battle + Four-in-a-Row only).

## 5be. Rewards everywhere (Dec 7 2026, Inna approved `prototypes/round16/rewards-showcase.html`)

* `src/games/zz_juice.js` + `src/css/33-juice.css` (`window.JUICE`, `openRewards()`). Wraps `recordMatch`, `awardXP`, `gameResult`
  and `funMoment`, so every game gets it with no change. Saved in `profile.rw` (follows an account; no SQL change):
  `own` (items), `eq` {frame, color, title}, `st` play streak {day, n, best, sh = shields, got}, `mis` today's missions, `ws`
  win streak, `fresh` (NEW marks).
* **After a game** the result screen (`#g-modal`) gets a reward block above its buttons: points, first game today +10 XP,
  wins in a row, XP from the game, missions done, level bar (LEVEL UP pop-up `.jr-lvup` per level), this week's rank
  (Bronze 0 / Silver 60 / Gold 150 / Diamond 300 points, `TIERS`), promotion, streak, chest (first win of the day, then 25 %
  per win, or all 3 missions done; tap to open, WEAR IT). The old single "Points" box is removed there. Games without that
  screen (Sea Battle, Daily Word...) get a small card bottom-right (`jr-mini`).
* Every level gives something: `LEVEL_ITEM`, the zz_rewards avatars at 5/10/15/20 (`LEVEL_AV`), else a free chest. Streak
  gifts `STREAK_ITEM` 3/7/14/30 days (only from streaks, `x: 1`); a shield every 7 days (max 2) covers a missed day.
  Missions: 3 a day from `SLOTS` (picked from the date), XP only (not leaderboard points); all 3 = +50 XP + a chest.
  Everything is free and cosmetic (13+ site, no real money, no guilt messages).
* **Combos in games**: `JUICE.good(el, label)` (sparks, pop label, rising tone, x2 COMBO chip, ON FIRE at 5 with a small
  shake) and `JUICE.miss()` (COMBO LOST after 3+). Called in trivia.js, wordconnect.js, pool.js, bowling.js, checkers.js,
  chess.js for your own moves only; skipped during rejoin replays (`NP.catchup`).
* What you wear shows in the side menu (avatar outline, name colour, title chip) and to others: `myPublicStats().cos`
  (`JUICE.look()`), drawn on player cards / full profiles with `JUICE.deco()` (zz_friends.js).
* Side menu "Rewards" (`#nav-rewards`, badge = missions left / ! for new items), home strip `#jr-home` under the friends
  banner (streak, missions, rank). All text EN/VI through `L()` (`data-no-tr`).
* **Rewards page v2** (Dec 8 2026, Inna: "less cluttered, easier on the eyes"): `openRewards` draws `.jr2-*` (33-juice.css):
  header (name, level, XP to next level, thin bar), three quiet cards with one big number (Streak + 7 dots, Today's
  missions as a checklist, This week's rank + bar to the next one), collection with underline tabs and plain tiles (locked
  = greyed picture), and all explanations folded into `<details>` "How rewards work". Phones: Streak + Week side by side,
  missions under them. `test/t_juice.py` uses `.jr2-it`.
* Under `navigator.webdriver` the block is drawn at once with no pop-ups, sounds or sparks (`window.__juiceFx = true` turns
  the full show on). `test/t_juice.py`.

## 5bf. Era Siege (Dec 7 2026, Inna: "add age of war"; our own game in that genre, prototype `prototypes/round15/era-siege.html`)

* `src/games/erasiege.js` + `src/css/39-erasiege.css`; Vietnamese name "Công Thành". Never call it by the other game's name.
  Two forts on one side-scrolling field (pixel canvas 560 x 170, drawn at low resolution and scaled up). Buy soldiers
  (fighter / ranged / heavy: fighters beat ranged, ranged beat heavies, heavies beat fighters, x1.5 / x0.75), up to 5 in
  line; kills give gold + experience; a full bar = Advance Era (Cave → Kingdom, `ERAS`); 2 turrets per fort (sell for half
  in the last era); one special per era (Boulder Fall / Arrow Storm). Keys 1 2 3 T S A, arrows / drag / wheel / minimap to
  look around (the camera follows your front line again after 4 s). Offline: speed 1× / 2× and pause.
* **Siege time** (7 min): fort hits do 2.5x and more every second, AND both forts crumble a little faster every second
  (two hard computers otherwise held the middle for 20+ minutes); if a fort reaches 0 that way, the fort with more left
  wins (then kills). Games end by ~8 minutes at the latest.
* vs the computer: setup COMPUTER LEVEL Easy / Normal / Hard (`ai()`), or a room with 1 computer (`npCanLocal`, `BOT_LEVEL`).
* **Online 1 vs 1** (not apply/drive replays): the host's screen runs the battle (`G.sim`, fixed 30 steps a second) and
  sends a picture of it ~10x a second with `S.peek(snap())`; the other screen draws it (`fromSnap`, soldiers glide between
  the last two pictures) and sends its buttons as table actions `{t:'cmd', c, k}` that only the host carries out. The host
  sends `{t:'end', w}` once. Each screen sees itself on the left in teal (`vT`, `vX` mirror the field when you are seat 1).
  No rejoin: `mod.noRejoin` (netplay skips `npRemember`), since the battle only lives on the host's screen.
* Tests: `test/t_erasiege.py` (engine, buttons, keys, a whole computer-vs-computer game with `window.__esBoth` /
  `__esFast`, phone), `test/t_np_erasiege.py` (friend's soldier reaches the host, same soldiers / positions / gold on both
  screens, one winner). Banner `og/erasiege.png`. No how-to video recorded yet (the guide's video button builds slides).

## 5bg. Games grid in each player's own order (Dec 7 2026, Inna: "each player has different games positioned")

* `personalOrder(ids)` / `gameScores(ids)` in core.js, used by `renderShelves` (ALL and every category tab). Worked out on the
  player's own device from `profile.history` / `profile.stats` (nothing sent online, no SQL): favourites (plays in the last
  14 days, a little for all-time), just played (last 3 days), new on the site (`RELEASED` dates, only for players who haven't
  played it, fades over 21 days: **add a new game's release date to `RELEASED`**), taste (share of plays per category from
  `SHELVES`), a small head start for `POPULAR` games, and a per-player shuffle (`ps_order_seed` in localStorage, changes
  weekly). Random Game stays first. The grid is ordered when the home page is drawn, not while you look at it.
  `window.__gameOrder()` lists the scores. `test/t_game_order.py`.

## 5bh. Era Siege v2 (Dec 7 2026, Inna: "better sound, graphics, more addicting", "upgradable soldiers", "stats on hover")

* **Third era GUNPOWDER** (Grenadier / Musketeer / Field Cannon, Cannon Tower, Cannon Barrage). Cannons and cannon balls,
  shells and boulders hit an area (`SPLASH`). Two hard computers reach it in a normal game.
* **Upgrades** (`sd.ups[0..3]`, command `up`, keys Q W E R, row `#es-ups` under the buttons): fighters / ranged / heavies
  ★★★ (+25 % health and damage each, `UPK`, kept through eras; cost = the current era's soldier × 4 / 7 / 11) and a gold
  mine (+1.6 gold a second per level, 120 / 260 / 450). A soldier keeps the level it was trained at (`u.lv`, gold pixels
  over its head). Upgrades ride in the snapshot (`s[11]`, `u[8]`), so they work online.
* **Stat cards** (`#es-tip`, `tipHTML` / `unitTip`): hover any button or upgrade, or a soldier on the field (computers only).
* **Look**: dithered sky, birds, team-coloured soldiers in three ranks, hit flashes, falling soldiers, +gold coins (3×5 pixel
  font), muzzle flashes and smoke, explosions, boulder shadows, forts that shake, crack, burn and sink when they fall,
  a white flash and fanfare on a new era. **Sounds**: all `SFX.tone/noise` + a few `realSnd` knocks (`SND`), rate-limited,
  plus war drums when many soldiers fight (`drums`, faster in siege time).
* **Hooks**: kill streak banners (`#es-big`), COUNTER! tag on the soldier that beats what is coming, glowing Advance Era
  button, gold chip bump, 3 stars per computer level (win / fort above half / within 6:00, `gstat('erasiege').stars`, shown
  in the setup hint and the result).
* Online the guest gets the same effects by comparing two snapshots (`diffEv`): shots and falls carry ids now.
* **Real sounds** (same day, Inna: "i want real sounds"): 50 short CC0 recordings from freesound.org in `src/sfx/es<name>_<n>.mp3`
  (clang, thud, bow, arrowhit, sling, musket, cannon, boom, rock, gallop, trumpet, drum, coin, hammer, crumble, horn, grunt,
  fall; ~400 KB, built into the page like the other sounds), credits in `src/sfx/LICENSE-freesound-erasiege.txt`. Made by
  `python3 tools/sfx_era/make.py [names]` (checks each recording is CC0 on its page, cuts clean hits; the `PICK` table
  says which recording and where); find more with `tools/sfx_era/search.py "words"`. In the game `SND.*` calls
  `es(name, vol, rate, lowpass)` = `window.realSnd('es' + name, ...)` and falls back to the made-up sound until the
  recordings are decoded (first tap). Sample: `prototypes/round15/era-siege-real-sounds.mp3`. `test/t_es_sounds.py`.
* **Cave era sounds** (same day, Inna: "better sound for first era"): sets `escclub` (wood on wood), `escstone` (rock on
  wood / dirt), `escgrunt` (caveman), `esccry` (war cry, sometimes when a club man is trained), `escstomp` (mammoth steps,
  after its trumpet and when a heavy falls), `escslide` (rockslide = Boulder Fall), `escdrum` (tribal drum, used for the war
  drums while YOUR era is the Cave). `SND.club / stone / rockhit / stomp / caveman / cry / slide` in erasiege.js; a Cave
  soldier dying grunts. Sample `prototypes/round15/era-siege-cave-sounds.mp3`.

## 5bi. Living scenes behind every game (Dec 9 2026, Inna approved `prototypes/round17/immersive.html`: "look exactly like the sample")

* `src/games/zz_scenes.js` + `src/css/34-scenes.css` (`window.SCENES`). A low-resolution pixel canvas `#sc-bg` behind the page
  (z -1) and, on computers, a foreground canvas `#sc-fg` (z 3, moves with the mouse; cleared over the top-left bar 640x64 and
  the CHAT corner 260x80). Each scene = `bg` (cached), `frame` (moving details), light map (`amb` + `lights`, multiplied),
  `post`, `fg`, a quiet sound bed on the Sound effects slider (`sound`, `tick`), `react` (wraps funMoment / gameNote /
  gameResult: flash, crowd, fireworks...). 30 fps (phones 20), paused when the tab is hidden; one still frame under
  webdriver (`window.__scenesFx` turns motion on) or "reduce motion".
* `SCENE_OF`: card room (Poker, Blackjack, Uno, Kaboom Cats, Bullshit, Thirteen, Dominoes; look follows the 🎨 table design),
  park (Chess, Checkers, Caro, Tic-Tac-Toe, Four-in-a-Row, Wall Maze), pool hall, sea (Island Settlers, Sea Battle), mine,
  village (Werewolf, night/day), castle, mansion (Whodunit), city (Landlord), stage (Trivia, Say What!?, Impostor), studio
  (Doodle), library (word games); Bowling / Bump Off = sound only (`quiet`). Not: Dig Deep, Case Files, Where Am I?,
  Era Siege, Random (they have their own worlds).
* **Like the sample**: on computers the card table is drawn in the room picture (`TBL` + `tableBox()` read the table
  element's box every frame: a round wooden rail with brass studs, cloth in the design's colours `--tb-feltc` / `--tb-rimc`,
  a pool of lamp light), and the CSS stepped table is hidden. Pool: two lamp shades hang over the table's top edge, hall
  dark around it (`focusBox('#pl-cv')`). Island Settlers: no blue box, the island floats in the sea with shallow water and
  breathing surf lines round it. Mine Saboteurs: see-through board cells in a lantern-lit pool. Poker: your own two cards
  are 1.3x the board card size and lie a little crooked (they grow upwards, so Fold / Call / Raise stay clear).
* Mine Saboteurs (computers): YOUR CARDS is a fixed column at the right (`#tt-hand`, 2 cards per row), so the page never
  scrolls (Inna, Dec 9 2026).
* `test/t_scenes.py` (right scene per game, no errors, foreground never over the top bar, off on the home page).
  `prototypes/round17/scenes-moving.mp4` = a recording with motion on.

## 5bj. No scrolling in games on computers (Dec 9 2026, Inna: "make sure I don't have to scroll in games")

* Checked every game you can start alone at 1280x720, 1366x768, 1440x900, 1536x864, 1690x903 and 1920x1080: the page never
  scrolls. Re-check after layout changes with a script that opens each game and compares `scrollHeight` with the window.
* `src/games/zz_fithand.js` (`fitHands()`): on computers, when your Kaboom Cats / Uno hand would wrap onto a second row,
  the cards overlap (negative left margins) so they stay on one row; the hovered card comes to the front (41-card-sizes.css).
* Short screens (≤ 820 px tall, computers), 25-fullscreen.css: Word Connect = smaller wheel, buttons on one row, Finish
  round moved under the clock (CHAT used to cover it); Bowling hides its Give up / New game row (like Pool); Sea Battle's
  setup (`#ng-setup-view`) and battle boards are sized from the height. Case Files bottom padding 72 px.
* Fixed: Case Files' How to play showed "${EVN()}" (single quotes instead of backticks).
* Phones (390 px) still scroll in about 17 games (board and panels stacked); not changed yet.

## 5bk. Sea Battle at dusk (Dec 9 2026, Inna approved `prototypes/round18/sea-battle.html`)

* `src/games/zz_naval_fx.js` + `src/css/35-naval.css` (`window.NGX`), on top of the base page's Sea Battle (offline and
  Sea Battle Online, which borrows the same views). On while `#ng-setup-view` / `#ng-battle-view` is on screen (`body.ngx-on`).
  `#ngx-bg` = dusk sky, sun + its glitter, moving sea, warships firing on the horizon (faint boom), gulls; `#ngx-rail` = deck
  rail in front (computers, 96 px, clear of the CHAT corner); a 160x160 pixel canvas `.ngx-cv` inside every `.ocean-board`
  (moving water, pixel warships with wakes, fire, scorch, buoys for misses, oil under sunk ships, fog on the enemy sea);
  `#ngx-fx` = shells, explosions, splashes, smoke rising off burning ships, shake, red flash when you are hit.
  In battle the old ship sprites / effect layers are hidden (setup keeps the draggable sprites).
* Timing: `fireAtEnemy` and `runNavalAIShot` (base page) call `NGX.fire(side, r, c)`, which launches the shell and returns
  its flight time; the base page waits that long so the result lands with the shell (0 = no animation: tests, reduce
  motion). Shots nobody announced (the other player online) get their own shell and appear when it lands; rejoin replays
  show at once. Under webdriver it draws ~2 still frames a second and no shells (`window.__scenesFx` = full show).
* The scene engine only plays the sea sound for Sea Battle now (`SCENE_OF` naval / navalnet = 'quiet').
* Laptops: boards are `min(440px, 100vh - 430px)` so they stay above the rail (no scrolling at 1280x720).
* Shot timing (Dec 9 2026, Inna: "fire, travel, land timing perfect"): `launch` plays the gun at once and a whistle that falls
  for exactly the flight (`SFX.tone` with `a` = flight) and stops on impact; the shell's start uses `performance.now()` (same
  clock as the base page's wait); `B.fly[i] = {t0, dur}` closes the target corners in step with the flight (blink at the end);
  a shadow runs under the shell. The base page skips its old whoosh / 320 ms wait when `NGX.fire` / `NGX.anim` animate.
* Turn ring (Inna: "timer isn't running"): `startNgTimer` / `stopNgTimer` call `smTurnRing`; during the other side's turn
  `showEnemyTurnClock` runs a display-only clock (kind 'enemy', no tick sound, does nothing when it runs out) so their tag's
  ring counts down too. Waiting for the opponent to deploy shows no ring.
* **Layout 1 is live** (Inna chose it from `prototypes/round18/sea-battle-v2.html`): on computers `#ng-battle-view` is a
  3-column grid (your sea | middle panel with banner + both name tags | enemy sea), boards `--ngb` = min(480px, 100vh-290px,
  (100vw-400px)/2) (35-naval.css). Name tags show the fleet as pixel ship icons (`ngShipIcon`, `ngFleetSub` in the base page:
  sunk = dark hull + red X) + "N of 5 ships afloat" (the old dashes are gone).

## 5bl. Music styles + phone fit (Dec 9 2026, Inna approved `prototypes/round19/`)

* **Music styles** (zz_music.js `STYLES`, chips `.mu-chip` + `.mu-info` + Next ⏭ `.mu-nx` in 24-music-emotes.css): Auto / Arcade
  (the 4 synth tunes) / Lo-fi / Café / Piano / Adventure / Vietnamese / Funk / Party (Nonstop Remix) / Shuffle. `st.pick` = a
  style id (old single-tune picks are mapped: harbor/card/island → arcade, nonstop → party). Six full songs
  (`tools/music_full/make.py`, ours) at `assets/site/music/{lofi,bossa,cozy,epic,viet,funk}.mp3`, tracks `m_*`; file styles
  only on http(s). A style plays its songs one after another (`advance`); Next on a one-song style plays another style's
  song (`held` keeps it until the style changes). Auto = `AUTO_STY` per game (menus Lo-fi; on file:// the Arcade tunes by
  `AUTO`). Panel text is EN/VI through `T()` (`data-no-tr`). **New song = add a TRACKS entry + its id in a style's list.**
  `test/t_music_file.py`, `test/t_emotes_music.py`.
* **Phones** `src/css/98-phone-fit.css` (from `prototypes/round19/phone/phone-fit.css`): every game's bottom gap 150 → 64 px;
  Chess / Checkers / Wall Maze / Word Connect fit 390x844 (Chess moves box and Checkers rules note hidden, slim clocks).
* **Phone tray is live** (Dec 9 2026, Inna said yes): `src/games/zz_phtray.js` + `src/css/99-phtray.css`. On phones (<= 640 px) in
  a game listed in `CFG` (manor: Notebook / Players; tycoon: Players; isles: Players / Cards / Trade; tunnel: Players; guild:
  Characters / Players; poker: Table) those panels get `.ph-sheet` (fixed, off screen; `.open` slides it up) and a bar `#ph-tray`
  sits between the emote button and the turn clock chip (the chip shrinks to 76 px). Nothing is moved in the page, so games
  redraw as usual; a MutationObserver re-marks replaced panels. Labels EN/VI. **New game that scrolls on phones: add its
  side panels to `CFG`.** `test/t_phtray.py`.
* **Pool on phones** (Inna: "most of the screen should be the pool table"): players one slim line each, the upright table
  `calc(100dvh - 236px)` tall (~85 % of the width), `.pl-ctl` = one fixed bar bottom-right of CHAT (hit point 42 px, ◀ ▶,
  power %, clock only while a timer runs), `#pl-msg` floats over the table's bottom edge.
* 98-phone-fit.css round 2: Word Duel (smaller squares), Era Siege (shorter field, upgrades in one row), Bowling (End game /
  New game hidden), Word Connect, Dig Deep (no bottom gap). Every game you can start alone fits 390x844 except Bullshit
  (~30 px with 13 cards) and Case Files (reading pages: records, interviews, accuse scroll on purpose).
* **Music keeps playing in other tabs / apps** (Inna): the tab being hidden no longer suspends the music; the synth schedules
  2.2 s ahead while hidden (timers slow down in background tabs); Media Session shows the song on the lock screen with
  Next / Play / Pause. Phones may still stop it when the screen locks (their rule).

## 5bm. Menu pages redesign (Dec 9 2026, Inna approved `prototypes/round20/gamehub-simple.html`)

* `src/css/9m-menus.css` (named so it loads after every other style file). Only pages outside games (`body:not(.in-game)`):
  plain dark blue with a soft light in the middle (no moving background: Inna found the scenes too busy), the side menu
  floats as an ink-outlined panel (active link = amber fill), page titles are amber pixel words on an ink chip.
* Home: "Play with friends" is a sign with still bulbs round the edge, the code box a separate booth. Game tiles are arcade
  machines (`renderShelves` in core.js: `.gtile.cab` > `.gbx` (flag, `.gname` on the top sign, `.gart` screen, `.gdeck`) +
  `.gsub` below; the screen is dimmed until hover).
* Leaderboard (`pointsBoard` in core.js): `.pb2` = dark scoreboard `.pb2-board` (tabs + rows in pixel amber) | `.pb2-side`
  (your points + cream note `.pb2-note` with how points work). Profile: the player card has `.pf-id` = cream ID card on a
  clip with a barcode; overview numbers are cream tickets; badges stand on a wooden shelf. Not a town theme (Inna).

## 5bn. Christmas touch (Dec 9 2026, Inna approved `prototypes/round20/gamehub-christmas.html`)

* `src/games/zz_xmas.js` + `src/css/9n-xmas.css`. On only Dec 1 - Jan 6 (switches itself off; next year it comes back on
  Dec 1 by itself). Override: `window.__xmas` or localStorage `ps_xmas` = 'on' / 'off'. Menu pages only (`body.xmas`, hidden
  while `in-game`).
* Snow caps (`.xm-cap`) on the Play-with-friends sign, the code booth, the streak strip and the scoreboard; never on game
  tiles (Inna). Christmas lights round the sign (twinkle), HAPPY HOLIDAYS / GIÁNG SINH VUI VẺ line, holly, Santa hat on the
  logo, a light garland under the streak strip, red highlights (active menu link, chosen category, tile sign on hover),
  candy-cane profile lanyard.
* `#xm-bg` (z -1, 1/3 resolution): stars, moon, shooting stars, Santa's sleigh every 9-16 s, swaying ornaments, snowy hills
  with lit trees, a cabin with chimney smoke, light snowfall (~0.4 ms a frame, 30 fps, 20 on phones; paused when hidden or in a
  game). One still frame under webdriver (`window.__xmasFx` = motion) or reduce motion. `XMAS.frame(t, sleighX)` for screenshots.


## 5bo. Faster opening + Problems list (Dec 9 2026, Inna: "do 1, 2, 3" of the improvement list)

* **Background data** (build.py `LAZY`, `lazy()`, `split_lazy()`): the big data files (trivia_q*, digdeep prompts, case_*,
  doodle_words, funny_prompts, zz_howto_scripts and the recorded sounds `SFX_FILES`) are wrapped in `/*@LAZY*/` markers.
  `dist/gamehub.html` keeps them inside (tests unchanged); the LIVE copy cuts them out into `dist/site/d/<hash>.js`
  (terser, no mangling) and the page loads it right after it shows (`PS_DATA` in core.js, 5 tries; `PS_LAZY_URL` is the
  `__PS_LAZY__` placeholder build.py fills in). Live page 4.7 MB → 2.7 MB (0.9 MB compressed).
  Games that need the data (`LAZY_GAMES`: trivia, digdeep, casefiles, doodle, funny) show LOADING... until it arrives;
  `gameOpened()` = promise that the last asked game is open (netJoin, netplay start/rejoin and Random Game wait on it
  before pressing Start); `playHowTo` waits too. **A new big data file: add its name to `LAZY` and its game to
  `LAZY_GAMES`; never read lazy data at page start.** The build keeps the data file of the last commit too, so a tab
  opened before an update still loads. `test/t_lazy.py` serves dist/site (normal and slow data file).
* **Problems list** (`src/games/zz_errlog.js`, `backend/error-log.sql`): page errors on players' screens (game or menu,
  device "Phone · iOS Safari", error text + code place, times) are sent every 30 s / when the page hides
  (`NET.reportErrors` → `report_errors`, max 10 per note, 40 a day per browser, kept 30 days); connection noise is skipped.
  The owner's Site stats page has PROBLEMS · LAST 7 DAYS (`owner_errors`, owner only, worst first). Live code is minified,
  so places read `index.html:LINE:COL`. **Supabase: run `backend/error-log.sql` once.** Tested on PostgreSQL 16 (twice,
  merging, junk, non-owner and anon refused). `test/t_errlog.py`.
* **Phone fit check (Dec 9 2026)**: every game you can start alone was measured at 390x844: only Poker and Daily Word still
  scrolled (Case Files' reading pages and the people-only setup screens of Doodle / Say What!? / Werewolf scroll on purpose).
  Poker (98-phone-fit.css + `fitPokerPhone` in zz_fithand.js): the betting bar is fixed just above the CHAT / Table strip;
  the table is `100dvh - 248px` and its `.ring4` is scaled down (transform, top centre) to fit, so short phones never scroll
  and the bar never covers your cards. Daily Word: no footer, smaller board (`#dw-grid` from the height), one-row header,
  keyboard above CHAT. `test/t_phone_fit2.py` (4 phone sizes).

## 5bp. Dec 10 2026 (Inna: "1 2 3 4 7 8" of the improvement list)

* **Quick match fallback**: in `npLobby` (netplay.js), a quick-match search that is still alone after 20 s
  (`window.__npOfferMs` in tests) shows `#np-vsai` "Nobody else is looking right now" + **🤖 Play the computer instead**
  (`vsComputer()` → `playLocal()` with the biggest computer table `npCanLocal` allows, `aiSize()`); searching goes on
  until it is pressed. Not for people-only games (`bots: false`). `test/t_np_quick_ai.py`.
* **Join a friend's room**: while waiting in a PRIVATE room the presence activity is `room:<game>:<code>`
  (zz_friends.js; quick-match searches never share a code). `friendRoom(id)` / `friendJoinBtn(id)` → amber **Join**
  (`data-fjoin`, one capture-phase click handler → `joinRoomCode`) in the Friends list, the friend chat header and the
  chat's Friends view. A locked room still refuses ("locked by the host"). Fixed: a player in a room showed as
  "PLAYING ..." (NP.table is already set in the room; `!!NP.lobby` is the test now). `test/t_friend_join.py`.
* **Era Siege how-to video**: `HOWTO_SCRIPT.erasiege` (2 staged shots: both sides played by the hard computer for a
  moment, 8 lines EN/VI, voice Puck). `t_hv_align.py` passes.
* **Bullshit on phones**: your hand is one row; `fitHands()` (zz_fithand.js) overlaps the cards (at least 17 px of each
  shows) and 98-phone-fit.css shortens the pile area (zoom .8 on phones ≤ 760 px tall). No scrolling at 390x844 / 375x667.
* **Install as an app (PWA)**: `assets/site/manifest.webmanifest`, `icon-192/512.png`, `icon-maskable-512.png` (from
  `logo/gamehub-icon-512.png`) and `sw.js` (only handles page loads, network first; keeps the last page so the app can
  say it's offline; never caches game files, so updates arrive at once). `src/games/zz_install.js` adds the manifest link
  and registers sw.js on https only; "Install app" (`#nav-install`, after Discord, copied into the phone ☰ menu) =
  the browser's install box (`beforeinstallprompt`), or on iPhone/iPad Safari a pop-up with Share → Add to Home Screen.
  Hidden when already installed. `window.__installTest` lets tests run it on file://. `test/t_install_legal.py`.
* **Google pages (SEO)**: `python3 tools/make_seo.py` (after a build) writes `assets/site/seo.json` (every game's slug,
  name, blurb); the build turns it into `functions/<slug>.js` (Cloudflare Pages Functions marked SEO PAGE: serve the site
  with "Play Chess online free · GameHub", the game's description, banner and a canonical link; regenerated each build,
  old ones removed), `dist/site/sitemap.xml` and `robots.txt` (no /r/, /api/, /my-stats). **Re-run make_seo.py when a
  game is added or renamed.** After the first deploy Inna can add the sitemap in Google Search Console (optional).
* **Vietnamese part 6**: `src/games/zz_legal_vi.js` (`legalTextVi`: the whole Terms + Privacy in Vietnamese, with a note
  that the English text is the official one; **changing zz_legal.js means changing this too**; re-drawn on a language
  switch) and `src/games/zz_i18n_vi6.js` (`VI_MORE6`, ~220 lines: results, toasts, tips, Landlord cards, Pool fouls...;
  made from a scan of `showToast` / quoted sentences in the game files). Left in English: the unused old Doodle Chain
  prompts and text built from pieces at run time (would need patterns in `VI_PAT6`).

## 5bq. Looks to collect + Party (Dec 10 2026, Inna approved `prototypes/round21/avatar-frames.html` + `cosmetics.html`)

* **Looks** (`src/games/zz_looks.js` + `src/css/9p-looks.css`, `window.LOOKS`): items join the Rewards collection through
  `JUICE.ITEMS` / `JUICE.KINDS` (zz_juice.js now takes `it.art`, `it.how`, `start` items owned by everyone, legendary rarity
  ~3 % of chests). Kinds: 13 moving pixel frames (`FRAMES`, 48x48 canvas round the picture: any element whose style has
  `--afr:<name>` gets one, `deco()` gives that), card backs (`BACKS`), chess sets (`SETS`, `pieceImg`, chess.js `pieceSVG`
  asks `LOOKS.chessPiece`), pool cues (`CUES`: butt colours via `cueButt` in pool.js + `poolTrail` behind the cue ball),
  dice (`body.dz-<id>` CSS on Landlord / Island Settlers dice, your own screen only), Sea Battle ships (`SHIPS`, your own
  fleet, `drawShip(..., mine)` in zz_naval_fx.js) and win effects (`WINS`, `celebrate()` plays yours instead of confetti).
* **Others see them**: the room presence meta carries `cos` (`LOOKS.myCos()`), seats keep it, `LOOKS.seatCos(i)` reads a
  seat's looks (only known names, `safeCos`). Name tags (`[id*="-seat-"] .tg-av`) get the frame, seats get their card back
  (`.cb-seat` / `.cb-plain`), chess draws each side with its owner's set, pool uses the shooter's cue, and a win effect is
  sent as `wfx` on the table channel (`S.winfx`) so the others see it with "X wins!".
* **Coins** (`profile.rw.coins`): +5 per finished game, +12 per win, +25 with a chest; a coins line on the result screen.
  **Today's shop** (Rewards page): 4 items from the date (chest items only), prices 120 / 300 / 700 / 1500.
  **Goals** (`goal` on an item, checked after every game: "Win 25 games of Pool"...), **sets** (`SETS_`: Pirate, Space,
  Tết) give a bonus item + coins. Season items (Winter Dec 1-Jan 6, Tết Jan 15-Feb 28) only drop in their season.
  All free and only for looks (13+ site, no real money). Motion is off under webdriver (`window.__looksFx` = on).
  `test/t_looks.py`.
* **Party** (`src/games/party.js`, hidden game `party`): START A PARTY on the home page (`#nh-party`) / Party in the side
  menu (`#nav-party`) → `startParty()` opens a private room (voice chat works there) whose one setting is NEXT GAME
  (every online game, or Surprise me). On Start everyone moves into a new room for that game (`npGoNext`, auto start);
  a game that doesn't fit the group (`fits`) becomes a random one that does. Excluded from `npSizes`. Party code must not
  touch `LANG` at load time (party.js loads before zz_lang.js: a `typeof LANG` there throws and stopped the page).
  `test/t_np_party.py` (3 players + looks seen by others). No Supabase change.

## 5br. Scene posts never cover floating panels (Dec 10 2026, Inna: screenshot of Mine Saboteurs' players list half hidden)

* The scenes' foreground (`#sc-fg`: mine posts, castle branches, chair backs...) is now cleared over every panel that floats
  over a game (`fixedBoxes()` in zz_scenes.js: `#gs-body > .grid > div`, `#tt-hand`, `#gs-body .panel` with position fixed,
  re-measured every 0.5 s). Mine Saboteurs' players list and cards, Castles & Kings' characters panel are fully visible.
* **Christmas on game start screens** (Dec 10 2026, Inna: "too bland, check all games"): zz_xmas.js sets `body.xm-pre` while a
  game is open but not started (`#gs-body` has `.su-modes`, `.np-room` or `#su-go`): the winter night `#xm-bg` shows (scene
  canvases hidden), those panels get a snow cap, a red title bar and a row of lights (`.xm-lights`). Gone once play starts.


## 5bs. GameHub's own emails (Dec 10 2026, Inna: "the password reset mail says supabase and some weird address")

* `backend/CUSTOM-EMAIL.md` = Inna's steps: Resend (free) + DNS records in Cloudflare + Supabase custom SMTP (sender
  noreply@gamehub.us.com, name GameHub; she types the Resend key herself), Site URL https://gamehub.us.com, and the three
  templates in `backend/email-templates/` (reset password, confirm signup, change email = guests making an account),
  GameHub look, English + Vietnamese.
* The template buttons link to `<site>/?token_hash=...&type=recovery|email|email_change` (not the supabase.co address).
  net.js: `AUTH_BACK` also keeps `token_hash`; after the client starts it calls `sb.auth.verifyOtp` and then
  `NET.onRecovery` (new password) or "Email confirmed"; a used/expired link shows a toast. Old-style links still work.

## 5bt. Guests can chat + match history for guests (Dec 10 2026, Inna)

* Guests can send chat messages (`NET.chatSend` no longer needs an account; the `.chat-guest` "sign up to chat" line is never
  shown). Friend requests, accepting and private messages still need an account. **Supabase: run `backend/guest-chat.sql`**
  (removes the "accounts only: send chat" rule; `accounts-only.sql` no longer adds it). Until then the server refuses a
  guest's message with "Sign up (and confirm your email) to chat".
* Guests' own profile page shows the full stats like an account (the old STATS LOCKED panel is gone) with a GUEST note
  ("saved on this device only"), and every profile has a MATCH HISTORY panel (last 10 of `profile.history`) under the
  overview. A guest's player card (seen by others) shows RECENT GAMES (`psRecent`, from the published `hist`) and
  View full profile. `test/t_guest_limits.py`, `test/t_guest_card.py`.

## 5bu. Private messages with guests (Dec 10 2026, Inna: "allow texting guests but can't add friend")

* Guests can send private messages to anyone and anyone can message a guest; two accounts still need to be friends.
  Adding / accepting friends still needs an account. Server: **`backend/guest-dms.sql`** (`is_guest_id(uuid)`, the dms insert
  rule = friends OR either side is a guest; drops "accounts only: message"; friends.sql / accounts-only.sql now match it).
  Limits stay (dm_guard: 6 per 10 s, swear filter). Tested on PostgreSQL 16 (guest→account, account→guest allowed;
  account→stranger, spoofed sender and guest friend request refused).
* `NET.dmSend` has no account check; `NET.dmPeople()` = everyone you have a conversation with (newest first). Stand-in:
  `d.acct[uid]` = has an account (set in `start()`).
* Friends page for guests: ACCOUNTS ONLY sign-up box + FIND A PLAYER + **MESSAGES** (`#fr-other`, `paintOther`) + the chat
  window; accounts also see MESSAGES for conversations with non-friends. `FR.people` holds non-friends; `openFriendChat(id,
  who)`. Player cards: **💬 Message** (`msgBtn`) when you are a guest or the card is a guest's. In-game chat 👥 view:
  guests get Message buttons for the table + their conversations. Pop-up tag MESSAGE (not FRIEND) for non-friends.
  `test/t_guest_limits.py` (guest + 2 accounts).
