# Brief 11: Exercise art, the pilot: one component and five drawings

**Blocked by:** an image model that draws more than pixel art is available (a Codex or Grok login for sprite-gen, or another tool the owner names). The owner, 2026-12-11: "Don't change the assets for Auto-service 28, tavi 30, sports-app 11-14 yet with anidoodle and sprite-gen"; pixel art doesn't fit every site.

After this, the five rungs each ladder starts on are shown as a drawn, looping movement by sprite-gen with a floor drawn by anidoodle, the tempo of each rung still sets how fast it moves, and every other rung still shows today's rigged figure until its batch lands.

**Depends on:** nothing in the repo. The owner's steps below come first. [Brief 09](../done/09-fewer-words-on-every-screen.md) does not touch these files.

**Builder:** Opus. A new component, a data-driven clock, a packing script and the first look of the art.

**Before you start:** run `brief-board guide`.

## Context

On 2026-12-02 the owner wrote: "Also for the exercise ones, can you use anidoodle and sprite-gen?" The owner is new to exercise, so the app picks the exercises and cues itself (this brief asks the owner for nothing but a look).

How exercises are shown today, from the code:

- [ExerciseFigure.tsx](../../../client/src/ui/ExerciseFigure.tsx) draws five SVG stick-figure rigs in [figures/](../../../client/src/ui/figures/) (push, squat, hinge, prone, plank), one per ladder, chosen by `rung.figureId`. It shows in two places: the Up first card on Today (76 px on a phone, 160 on desktop, in [ExerciseRow.tsx](../../../client/src/ui/components/ExerciseRow.tsx)) and the Player (96 px, 320 on desktop, in [Player.tsx](../../../client/src/ui/components/Player.tsx)). Thens and cardio show a pattern icon.
- Five rigs cover 38 rungs. [motion.ts](../../../client/src/ui/figures/motion.ts) `buildTimeline(figureId, modifier)` turns a rung's `modifier` (`eccentricSeconds`, `pauseSeconds`, `pauseAt`) into a timeline, so "3-second lowering" really takes three seconds and a 2-second hold really stops. That is why rungs that differ only by tempo can share a drawing.
- The gap: the pose is often not the exercise. Dead bug, front plank, side plank, hollow hold and the L-sit all draw `plank`. The wall push-up and the full push-up share `push`. [library.ts](../../../client/src/domain/library.ts) holds 186 third-party reference entries with text only; they have no figure and are out of this work (186 drawings would cost days of machine time for a lookup page).
- Today's rules, to be overridden by this work: [technical-decisions.md](../../wiki/technical-decisions.md) "Figures: five poses, animated on a data-driven clock" (five poses, "drawing is never on the critical path"), and the figure exception in [design-system.md](../../wiki/design-system.md) (loops, linear timing, stops and holds its end pose under reduced motion). The clock and the linear timing and the reduced-motion rule stay. The five poses and the SVG stick figures do not.

The worked example is presentation-sites brief 24 (`corpus/briefs/done/24-subcort-step-pictures-by-anidoodle-and-sprite-gen.md`) and its outcome, with `corpus/wiki/research-art-tools.md`. Read both. Brief 24 measured 4 to 11 minutes of machine time per sprite-gen figure, touch-ups on two of three, and a 63 KB inline cost for three figures. This brief is built around those numbers.

## Decisions

All settled. None of them is open.

- **Which tool draws what.**
  - **sprite-gen** (`pixel-draw`, the only mode with a working provider here) draws the figure: one drawing per distinct movement, four frames `a,b,c,d`, 48 px, side view facing right. A movement drawing is indexed by position in the rung's timeline, not played as a fixed film. Frame `a` is the top or start pose, `c` the lowered pose, `b` and `d` the way down and the way up.
  - **anidoodle** draws the floor and the props the figure stands on: one flat single-ink stage still per setting. The pilot needs the floor only. The wall and the low step (for the wall push-up, the wall squats and the heels-elevated squat) come in the batch briefs. Brief 24 used anidoodle for a still too, and the stage is the same kind of work: a still, no film.
  - **Why anidoodle gets only the stage.** The app has sixteen palettes and a dark mode, and its guardrails ban shadows and uniform fade-ins, so no raster file can carry a colour. Both tools' output is therefore reduced to ink tones and tinted by the theme (next point). anidoodle's films draw themselves in once, which the app's rules ban, so it contributes stills. If the owner does not approve the stage still at the look stop, or it cannot be made to pass the checks below, the pilot ships sprites alone and the report says anidoodle has no slot here, as brief 24's outcome would. That is a recorded result, not an open question.
- **The theme.** sprite-gen draws with four palette entries: ink, mid, light and one accent. `design/exercise-art/pack.mjs` turns each grid into run-length data and the component draws them as inline SVG `<rect>` runs with `shape-rendering: crispEdges`, ink as `currentColor`, mid as `var(--tx2)`, light as `var(--tx3)`, accent as `var(--accent)`. The stage still is drawn as flat ink on white by anidoodle, and `pack.mjs` converts it to a one-channel alpha PNG that the component paints with `mask-image` over `var(--line2)`. No hex colour reaches the app, so the sixteen palettes and both themes work, and the existing contrast and token tests still apply.
- **Offline.** The PWA precaches `js,css,html,png,svg,woff2` ([vite.config.ts](../../../client/vite.config.ts)). So the figures ship as data in JavaScript chunks and the stage as PNG, and nothing is an MP4, WebP or WebM.
- **The clock stays.** `buildTimeline` keeps driving the timing, linear, with no easing. The component generates CSS keyframes that step through the four frames over the timeline's segments (lowering `a` to `c` through `b`, raising `c` to `a` through `d`, a hold keeps its frame), the same way `motionStyles` drives the rig. No per-frame script. Four frames make a slow lowering a visible two-step; the pilot's look stop is where the owner says whether that reads as slow enough, and a rung's frames are not increased without that approval.
- **Static holds** (front plank, side plank, hollow hold, end-range isometric, L-sit) draw one frame `a`. If sprite-gen's `--frames` rejects a single frame, run it with four and use frame `a`.
- **Reduced motion** shows the frame at the rung's `LOWERED_PHASE` pose, as the rig does today. The cue text carries the rest.
- **The overlays** (`ElevationMarker`, `HandPositionDots`, `AngleArc`, `TempoDot`) stay off for a rung that has art: the drawing shows the elevation, the one-sided work and the pause itself. The rig keeps them for rungs without art.
- **The rig stays as the fallback** until every rung has art, so the three batches land one at a time. [Brief 14](14-exercise-art-batch-pull-and-the-rig-goes.md) removes the rig when no rung needs it.
- **Mapping, not a type change.** `client/src/ui/art/index.ts` maps `rung.id` to a drawing id (`RUNG_ART`). The domain types do not change, so brief 09's edits to `ladders.ts` do not collide. Rungs that differ only by tempo share a drawing, by the names in [ladders.ts](../../../client/src/domain/ladders.ts): full push-up with its 3-second and 3-second-plus-hold variants; bodyweight squat with its two tempo variants; glute bridge with its hold variant; the bilateral sliding leg curl with its slow variant; knee push-up (knees set back) with the slow-lowering one. By that count there are about 31 drawings for 38 rungs. Step 2 writes the exact table into the art README, and the later briefs use it.
- **Pilot rungs:** each ladder's starting rung, because the six-week clock reaches them first: `push-03-knees`, `squat-02-bodyweight`, `hinge-02-glute-bridge-2s-top-hold` (drawn as the glute bridge), `core-02-plank`, `pull-02-prone-t`.
- **Pixel size.** All sprites are 48 px so they scale by whole numbers: 2x in the 96 px Player box, 3x in the 160 px box, 6x in the 320 px box. The 76 px Up first box on a phone gets the sprite at 1.58x with `crispEdges`; uneven pixel widths at that one size are accepted. Controller's call (owner may overrule): the alternative is widening that box to 96 px, which changes Today's phone layout.
- **Budgets.** At most 6 KB of packed data per drawing, 25 KB per ladder chunk (gzipped 8 KB), about 150 KB for the whole set (gzipped about 45 KB), and 6 KB per stage PNG. Each ladder's data is a dynamic `import()` chunk, loaded when a rung of that ladder is shown, so the first load does not grow by the whole set. The builder reports the real sizes against these.
- **Colour rules, from brief 24.** No skin tones or clothing colours: plain figures with no face. No logos, brands or trademarked marks. No equipment (the app is zero equipment): the only props are a wall, the floor and a low step.
- **Where things live.** `design/exercise-art/` holds the commands (`draw.sh`), sprite-gen's run folders (with the checkout path in `report.json` made relative, as game-engine did), the anidoodle scene source, `pack.mjs`, touch-up scripts and a README with versions, the drawing table and every touch-up. It is out of lint, format and knip (the builder adds the ignores). `client/src/ui/art/` holds the packed data and the component.
- **Guards, from brief 24:** anidoodle is the pinned clone at `4ae27d2`, no plugin install, no vendoring, no sound pack, no narration; sprite-gen runs `pixel-draw` only, on the Claude plan, version 4.3.0.
- **Cost, stated once:** about 31 drawings at 4 to 11 minutes of machine time is roughly 2 to 5 hours of owner-machine time across the four briefs, plus touch-ups. That is why this brief draws five and each batch draws a ladder or two.

## Owner steps first

Note how long each part takes you; the outcome records it.

1. **anidoodle** is already cloned from brief 24. If it is not, `git clone https://github.com/alexgreensh/anidoodle`, then `git -C anidoodle checkout 4ae27d2`. Scaffold the stage folder outside the repo:

   ```bash
   node anidoodle/skills/anidoodle/engine/tools/scaffold.mjs exercise-stage --film stage --size 960x480 --duration 1
   cd exercise-stage && npm install && npx playwright-core install chromium
   ```

   Give the controller the paths of `anidoodle` and `exercise-stage`. The builder writes the scene and corrects any flag the clone rejects.

2. **The five figures,** with sprite-gen 4.3.0 from game-engine's virtualenv, active. From the repo root:

   ```bash
   mkdir -p design/exercise-art && cd design/exercise-art
   P='#10151a,#5c6670,#a9b2ba,#0d7153'
   S="side view facing right, flat tones, no outline, a plain figure with no face, no skin or clothing colours, one accent tone on the working limb"
   sprite-gen pixel-draw --out-dir pixel-draw/push-knees-back --size 48 --palette "$P" --style "$S" --candidates 2 --frames a,b,c,d \
     --motion "kneeling push-up with the knees set back: arms straight at the top, chest lowers to a fist above the floor, presses back up" \
     --subject "One person doing a knee push-up, hands under the shoulders, knees on the floor behind the hips, body straight from knees to head."
   sprite-gen pixel-draw --out-dir pixel-draw/squat-bodyweight --size 48 --palette "$P" --style "$S" --candidates 2 --frames a,b,c,d \
     --motion "stands, sits the hips back and down until the thighs are level with the floor with the arms forward, then stands" \
     --subject "One person doing a bodyweight squat, feet shoulder-width apart, chest up, arms reaching forward for balance."
   sprite-gen pixel-draw --out-dir pixel-draw/glute-bridge --size 48 --palette "$P" --style "$S" --candidates 2 --frames a,b,c,d \
     --motion "lying on the back with knees bent, the hips lift until shoulders, hips and knees are one line, then lower" \
     --subject "One person doing a glute bridge on the floor, knees bent, feet flat, arms along the sides."
   sprite-gen pixel-draw --out-dir pixel-draw/front-plank --size 48 --palette "$P" --style "$S" --candidates 2 --frames a \
     --subject "One person holding a front plank on the forearms, body one straight line from head to heels."
   sprite-gen pixel-draw --out-dir pixel-draw/prone-t --size 48 --palette "$P" --style "$S" --candidates 2 --frames a,b,c,d \
     --motion "lying face down with the arms by the sides, the arms lift out to a T with the thumbs up and the shoulder blades squeezed, then lower" \
     --subject "One person lying face down on the floor doing a prone T raise, forehead near the floor, arms out to the sides."
   ```

   By brief 24's speeds this is about 20 to 55 minutes on the plan. Looking at the drawings while they run is fine.

3. Commit nothing from the clone or the virtualenv. The run folders land inside the repo's `design/exercise-art/`.

## Files you OWN

- `design/exercise-art/` (new)
- `client/src/ui/art/` (new): the component, `RUNG_ART`, the packed data and the stage PNG
- `client/src/ui/ExerciseFigure.tsx` (choose art or rig)
- `client/src/ui/figures/__tests__/ExerciseFigure.test.tsx`, a new `ArtFigure.test.tsx`, and any Playwright spec for the figure
- `knip.config.js`, `eslint.config.js`, `prettier.config.js` (the `design/exercise-art/` ignores only)
- the corpus: `wiki/technical-decisions.md`, `wiki/design-system.md`, `wiki/status.md`, `log.md`

## Files you must NOT touch

- `client/src/domain/` (the rungs, ladders and timeline inputs), `client/src/ui/figures/` except as `ExerciseFigure.tsx` reads it
- the Today and Player layouts, [brief 09](../done/09-fewer-words-on-every-screen.md) and [brief 10](../done/10-fewer-elements-on-the-main-screens.md)'s files except `ExerciseRow.tsx` and `Player.tsx` if a box size must change
- the anidoodle clone and the sprite-gen install (read only)

## Steps

1. **Read** brief 24 and its outcome, `research-art-tools.md`, anidoodle's `SKILL.md` and the style recipes (pick the one that gives a flat single-ink floor and wall in side view), `motion.ts`, `ExerciseFigure.tsx`, and the five rigs.
2. **The drawing table:** save the five commands above as `design/exercise-art/draw.sh pilot` (the later briefs add `push`, `squat`, `hinge`, `core` and `pull` stanzas to the same script), and write `design/exercise-art/README.md` first with the 38 rungs, the drawing each uses (about 31), the unit (reps or seconds) and whether it is a static hold. Batches 12 to 14 use this table.
3. **The stage:** write the anidoodle scene for the floor (a plain ground line and a soft mat band, flat ink on white), render its still, run `gate.mjs`, and pack it to an alpha PNG of 6 KB or less. Verify the three checks: it follows a palette change through the mask, it is precached (PNG), and it reads at 96 px and 320 px.
4. **The component:** `ArtFigure` draws the stage and the figure frames, loads its ladder's data with a dynamic import, reads `buildTimeline`, and generates the stepped keyframes. `ExerciseFigure` uses it when `RUNG_ART` has the rung and the rig otherwise. While a ladder's chunk loads, show the rig for that rung so nothing blinks empty.
5. **`pack.mjs`:** run-length data from a grid, with the colour index mapped to the four tokens. Pick one candidate per figure, copy its grid into `design/exercise-art/grids/`, touch up where a limb breaks the colour rules or the lowered pose does not read, and record each touch-up in the README. Remove absolute paths from the run folders.
6. **First look, then stop.** Put the knee push-up on Today in dev, screenshot Up first and the Player at 1280x800 light and 390x844 dark, and with a slow rung beside a fast one. **Stop and report.** The owner approves the look of the figure and the stage, and says whether four frames read as a slow lowering. Adjust until approved. Do the other four after the approval.
7. **Tests:** the figure uses art for a mapped rung and the rig for an unmapped one; reduced motion draws the lowered frame and no animation; a 3-second lowering generates a longer step than a 1-second one; no hex colour is in the component's output. Keep the rig's tests.
8. **Record:** the README (versions, table, touch-ups, sizes), the override of the two decisions pages (date 2026-12-02, old lines kept), status and log. The outcome lists each tool's owner minutes and the bytes added.

## Acceptance

- [ ] The five pilot rungs show a drawn, looping figure on Today and in the Player. Every other rung still shows the rig. No rung shows nothing while its chunk loads.
- [ ] A rung with a 3-second lowering moves visibly slower than one with a 1-second lowering, a hold stops on its frame, and under reduced motion the lowered frame shows and nothing moves.
- [ ] No hex colour in the shipped figure or stage code; both follow a palette and dark mode change. The first load does not include the figure data (a dynamic import per ladder).
- [ ] Sizes are reported against the budgets (6 KB per drawing, 25 KB per ladder chunk, 6 KB per stage) with the real numbers, and the PNG and chunks are in the precache.
- [ ] `design/exercise-art/` holds the commands, run folders with no absolute path, the scene source, `pack.mjs` and a README with the table. It is out of lint, format and knip.
- [ ] `npm run check` exits 0 and `bash corpus/lint.sh` passes. The look was approved by the owner before the last four drawings.

## Owner steps

- The steps above, before the build.
- Approve the first look at step 6.
- After the build, from the vps-deploy checkout: `node cli.ts sports-app deploy`. Look at Today and a session on an Android phone and on a desktop, then say keep or remove for each tool and give the minutes each took you. End move: `ready_for_deploy`.

## Owner decisions

Asked 2026-12-02 (owner): "Also for the exercise ones, can you use anidoodle and sprite-gen?" The owner asked for both tools on the exercises and left the split to the controller. The controller's calls: sprite-gen for the looping figure and anidoodle for the floor and props, the theme tint through masks and token colours, four frames driven by the existing tempo clock, the rig kept as a fallback, the 1.58x scale at the 76 px phone box, and the pilot rungs.
