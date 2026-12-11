# Brief 12: Exercise art, batch one: the push and squat ladders

**Blocked by:** an image model that draws more than pixel art is available (a Codex or Grok login for sprite-gen, or another tool the owner names). The owner, 2026-12-11: "Don't change the assets for Auto-service 28, tavi 30, sports-app 11-14 yet with anidoodle and sprite-gen"; pixel art doesn't fit every site.

After this, every push and squat rung shows a drawn, looping movement, and the wall and the low step the figures use are drawn by anidoodle.

**Depends on:** [brief 11](11-exercise-art-pilot-the-component-and-five-drawings.md), built and approved. The component, `pack.mjs`, the drawing table and the look are all its.

**Builder:** Sonnet. It runs the pilot's recipe on 11 more drawings.

**Before you start:** run `brief-board guide`, then read brief 11's Decisions and the README in `design/exercise-art/`.

## Context

Brief 11 built the component and drew the first rung of each ladder. The two ladders the six-week clock reaches first are the push and the squat, each rotating at 14 sessions a rung. This batch draws the rest of them. On 2026-12-02 the owner asked: "Also for the exercise ones, can you use anidoodle and sprite-gen?" The owner approved the look on the first drawing in brief 11, so this batch asks for no look approval except the two new stages.

The drawings, from [ladders.ts](../../../client/src/domain/ladders.ts) (the table in the art README is the source if it differs):

| Drawing id | Rungs it serves | Frames | Stage | Movement |
|---|---|---|---|---|
| `push-wall` | Wall push-up | 4 | wall | standing an arm's length from a wall, hands on it at chest height, the chest lowers to the wall and presses back |
| `push-knees-short` | Knee push-up, knees under your hips | 4 | floor | the knee push-up with the knees directly under the hips |
| `push-full` | Full push-up and its 3-second and 3-second-plus-hold variants | 4 | floor | a full push-up from straight arms to the chest a fist above the floor |
| `push-diamond` | Diamond push-up | 4 | floor | a full push-up with the hands touching under the chest in a diamond |
| `push-archer` | Archer push-up | 4 | floor | a wide push-up that shifts the weight over one straight arm and back |
| `squat-wall-assist` | Assisted squat, fingertips on a wall | 4 | wall | a squat with the fingertips on a wall for balance |
| `squat-heels-up` | Heels-elevated squat | 4 | step | a squat with the heels on a low step |
| `squat-split-wall` | Split squat, one hand on a wall | 4 | wall | a split squat with one hand on a wall |
| `squat-split` | Split squat | 4 | floor | a split squat, back knee toward the floor, front shin upright |
| `squat-single-assist` | Assisted single-leg squat | 4 | floor | a one-leg squat with the other leg forward and one hand on a support |
| `squat-pistol` | Pistol squat progression | 4 | floor | a one-leg squat to a box-height stop with the free leg straight ahead |

## Decisions

All settled. None of them is open.

- Brief 11's decisions apply without change: 48 px, side view facing right, four tokens, the timeline-driven frames, static holds as one frame, the budgets, the rig as fallback, no props except the wall, the floor and the low step.
- **Two new stages** by anidoodle, drawn the same way as the floor: `wall` (a plain vertical slab with the floor line) and `step` (the floor with a 4 cm low step under the heels, drawn as a flat block, no brand and no equipment look). The owner sees the two stills with the first drawings that use them (`push-wall` and `squat-heels-up`), not before. If the owner dislikes a stage, only that stage is redrawn.
- **Commands.** `design/exercise-art/draw.sh` takes a ladder name and runs one `sprite-gen pixel-draw` per drawing in this table, with brief 11's `P` and `S` variables and `--frames a,b,c,d`. The builder generates it from this table at step 1, so the owner runs one line.
- **Order of work:** the owner runs `bash design/exercise-art/draw.sh push`, then `squat`. The builder can start on the push drawings while the squat runs.
- Touch-ups follow brief 11's rule: only scripted, each recorded in the README.

## Files you OWN

- `design/exercise-art/` (the new drawings, scenes, `draw.sh`, README rows)
- `client/src/ui/art/` (the push and squat data chunks, `RUNG_ART` rows, the two stage PNGs)
- the art tests, `wiki/status.md`, `log.md`

## Files you must NOT touch

- `client/src/domain/`, `client/src/ui/figures/`, the component's timing logic (a change there is a new brief), the other ladders' data

## Steps

1. Generate `draw.sh` from the table. Hand the owner the two commands.
2. After the owner's runs, pick one candidate per drawing, touch up, and pack each (budget: 6 KB a drawing, 25 KB a ladder chunk).
3. Draw and pack the wall and step stages. Add the `RUNG_ART` rows for all 11 drawings' rungs, using the README table.
4. Screenshot every new rung once on Today or the Player (a short contact sheet is enough), light 1280x800 and dark 390x844, and check each against its cues: the lowered pose is the one the cue describes.
5. Update the README, status and log.

## Acceptance

- [ ] Every push rung and every squat rung shows its own drawing, and a tempo variant shares its base drawing and runs on its own clock.
- [ ] The wall and step stages draw behind the rungs that use them, tinted by the theme, with no hex colour.
- [ ] Sizes are reported against the budgets. The push and squat chunks are loaded only when a rung of that ladder shows.
- [ ] `design/exercise-art/` holds the run folders with relative paths, the touch-ups and the table updates.
- [ ] `npm run check` exits 0 and `bash corpus/lint.sh` passes.

## Owner steps

- Before the build: `bash design/exercise-art/draw.sh push` then `bash design/exercise-art/draw.sh squat`, from the repo root with game-engine's virtualenv active (about 45 to 120 minutes of machine time in all, by brief 24's speeds).
- After the build, from the vps-deploy checkout: `node cli.ts sports-app deploy`. Look at a push and a squat session on an Android phone.

## Owner decisions

Asked 2026-12-02 (owner): "Also for the exercise ones, can you use anidoodle and sprite-gen?" The controller's calls: the split of work into three batches in the order the clock reaches the ladders, and the two new stages.
