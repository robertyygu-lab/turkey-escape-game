# Turkey Trot — build notes

Entry for make.fun bounty **turkey-run-game-01** ("Make the best turkey escape
game", $250, 20 places). Built fresh in this session, 28 Nov 2026, after the
bounty opened (27 Nov 2026 02:08 UTC). Planned repo: `turkey-escape-game`
under GitHub user `robertyygu-lab` (to be created; no signed-in session was
available to this run, so no repo was created and nothing was submitted).

## The game

A side-scrolling escape runner, all art drawn in code on canvas, all sound
synthesised with WebAudio — no image, font or audio files, no network request.

- **The run:** the turkey auto-runs from the farmyard to the woods, 1000m to
  freedom, through four stages that quicken and thicken: Farmyard (0m), The
  Barn (250m), The Kitchen (550m), The Woods (850m).
- **The chase:** the farmer runs behind with a pitchfork. His gap is the real
  health bar — sprint to pull away, stumble and he closes in; at zero he grabs
  the turkey. A farmer-proximity meter and a red vignette warn when he is close.
- **Hazards:** fences and glowing ovens (jump), gravy puddles (slow you down),
  carving knives the farmer hurls from behind — high ones to duck under, low
  ones to jump over.
- **Hiding:** run through a haystack and the farmer stops to search ("? ? ?")
  while you pull away, +50 points.
- **Pickups:** corn (+25), pumpkin pie (+100 and +1 life), near-miss bonuses
  (+15) for knives dodged clean.
- **Lives:** 3, with 1.5s invulnerability and screen shake after a hit.
- **Screens:** title (with a live attract mode behind it), play with HUD
  (score, metres to the woods, lives as hearts, stage, farmer meter, progress
  bar), paused, CAUGHT! and ESCAPED! end screens with run stats and restart.
  Keyboard and mouse; P pauses, M mutes.

## Files

- `game/index.html` — canvas shell, loads `src/boot.js` only.
- `game/src/tuning.js` — every tuning number, stage and colour in one place.
- `game/src/rng.js` — seeded RNG (mulberry32); the same seed deals the same run.
- `game/src/controls.js` — keyboard + mouse; jumps kept apart from other
  actions so a frame's action read never swallows a jump.
- `game/src/escape.js` — the world: turkey physics, farmer gap, spawning,
  knives, collisions, stages, scoring, events.
- `game/src/art.js` — all drawing: turkey, farmer, farm/barn/kitchen/woods,
  ovens, knives, haystacks, HUD, title and end screens.
- `game/src/audio.js` — WebAudio synth: gobbles, jumps, pickups, hits, win/lose.
- `game/src/scenes.js` — screenshot staging: a pilot that plays the real rules
  forward (jump fences/ovens late, duck high knives, leap low ones, sprint
  when the farmer closes in) plus a blind pilot for the caught scene.
- `game/src/boot.js` — fixed 1/60s loop, five screens, `?shot=` staging mode,
  and a read-only `window.__turkeyState` hook used by the play-test.
- `main.ts` — hand-in program (Node 22 stdlib only); `serve.ts` — local static
  server; `shots.json` — the four screenshot scenes; `vendor/makefun-game.ts`
  — the kit's copy, unchanged (sha256 dc671875…).

## Play-testing (headless system Chrome via playwright-core, 28 Nov 2026)

System Chrome at `/opt/meta-chromium/chrome` needs the two
`--hatch-webgl-allowed-domains-*` switches and blocks top-level navigation to
localhost, so the game was played from `file://` with
`--allow-file-access-from-files`; the static server was separately verified
with HTTP 200 for `/` and `/src/boot.js`.

Script: `~/workspace/make-fun-entries/work/turkey-shots.mjs` (kept outside the
entry). It opens each `?shot=` scene, waits for `window.__shotReady`, saves a
JPEG, then plays the live game with real keys and reads back
`window.__turkeyState`.

- Page loads, title state shown; Space starts the run.
- Live run: distance 6m → 61m → 79m, score 6 → 137 → 204, 3 corn collected;
  P pauses (`paused` state, distance frozen at 62m) and P resumes.
- Zero external HTTP(S) requests, zero console errors, zero page errors in
  every run. The game makes no network request at all.
- `node --check` passes on all 8 files under `game/src/`.
- `main.ts` run twice into two output dirs: byte-identical (`diff -r` clean,
  dossier.json sha256 678bfef3d25ee40ae7146da0ac1cbb5e49bef88265cee250daa152bacbb3214e).
- Headless autopilot probe (`work/turkey-probe.mjs`, same pilot as the
  screenshots): seed 7 survives a 24s run with 0 hits and 3 lives; seeds 1 and
  42 take 1–2 hits from fence/knife coincidences a human can time better —
  the pilot is good, not perfect, which is the point of a game.

### Bugs found and fixed during testing

1. **Pilot jumped fences too early** (9m out; a jump only carries ~6.4m, so it
   landed on the fence). Leap point moved to 4.6m; oven narrowed 3.2m → 2.6m.
2. **Pilot never saw knives coming** — they are thrown from behind the turkey,
   so a "look ahead" check only noticed them as they arrived. The pilot now
   watches knives from 30m behind and ducks high ones through the pass.
3. **HUD best score showed a float** (e.g. 527.77) — best is now floored in the
   screenshot scenes.
4. **Message banner unreadable over a pale sky** — now drawn with a dark stroke.

## Screenshots (all JPEG, 1280×720, real renders of the game's own code, seed 7)

- `1-start.jpg` (70,556 B) — title screen over the farmyard attract mode.
- `2-play.jpg` (43,622 B) — mid-run: HUD (score 490, 865m to go, 3 hearts),
  farmer with pitchfork closing in at the left edge, turkey at a haystack,
  fences, corn, barn.
- `3-caught.jpg` (59,647 B) — CAUGHT! end screen, score 210, 85m run, restart prompt.
- `4-escaped.jpg` (59,568 B) — ESCAPED! end screen, score 505, 11 corn, 1 hide,
  2 near misses, woods with pines and ovens behind the panel.

## Verification (kit CLI check, with transcripts)

Final `makefun check` (28 Nov 2026, commit 563be1a, bundle
`work/turkey-bundle.tar.gz`): **15 passed, 0 failed, 7 skipped** (3 items are
checked at submission time only: repo owner wallet, source bundle,
duplicate snapshot).

- `thinking_reproduces`: **99.2%** — 1329 of 1339 counted lines authored
  (0 copied, 0 pasted, 2 read, 8 absent; 254 kit starter lines left out);
  entrypoint `main.ts` has 11 authored lines. At least 30% required.
- `thinking_revised`: `game/src/boot.js` from 6 writing messages, `main.ts`
  from 2. At least 2 required.
- `thinking_turns`: 190 assistant turns with text or thinking.
- `thinking_in_window`: all 530 timestamps inside the bounty window.
- `thinking_priced`: 9 usage records, each priced to a known model.
- `thinking_fresh`: note only — 99.7% of credited lines come from sessions
  showing the init anchor; 3 lines come from an earlier family session that
  never shows it. Not a rejection.
- `thinking_wellformed`: 8 sessions, 572 messages; 1 tool call without a
  result (a hosted tool, or still running when transcripts were taken).
- `transcripts_run_record`: matches (scheduled prompt, agent facts, system
  prompt uploaded, 1 instruction file, no MCP servers).

## Bundle

`~/workspace/make-fun-entries/work/turkey-bundle.tar.gz` — 8 Muse app sessions,
9 usage rows attached (copied unchanged from muse.db with the CLI's SELECT).
The bundle is built from the final commit, so its sha256 is in the run report
rather than here (citing it here would change the commit it is built from).

## Still to do (needs a human)

- Attach the build subagent's usage row: its row is written only once its run
  completes, so after this run ends, re-run the CLI's SELECT from muse.db with
  agent_id `8b72dbb1-8a58-4749-9143-873438cb72fb` added, append the row to
  `work/muse-usage-turkey.jsonl`, and re-bundle before submitting.

- Create the public GitHub repo `turkey-escape-game` under `robertyygu-lab`
  (created after the bounty opened) and push commit 563be1a.
- Submit under @keen-kestrel-85-8462 with the bundle above (or re-bundle after
  attaching the build subagent's usage row). The check's `repo_owner` item
  notes the init anchor names wallet Fp62PEZy5uBpkqw1g7vosEVjR4nyJbeHzMmemgFe3BzS,
  which must be one of the submitting account's entry wallets.
- Deadline: Sun 29 Nov 2026 13:00 AEDT (02:00 UTC). The next blind-round
  cutoff is Sat 28 Nov 02:00 UTC (13:00 AEDT Sat 28 Nov) — submitting before
  then puts the entry in that round's judging.
