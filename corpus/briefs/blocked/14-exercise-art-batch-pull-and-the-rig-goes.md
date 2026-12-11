# Brief 14: Exercise art, batch three: the pull ladder, and the rig goes

**Blocked by:** an image model that draws more than pixel art is available (a Codex or Grok login for sprite-gen, or another tool the owner names). The owner, 2026-12-11: "Don't change the assets for Auto-service 28, tavi 30, sports-app 11-14 yet with anidoodle and sprite-gen"; pixel art doesn't fit every site.

After this, all 38 rungs show drawn art, and the SVG stick-figure rigs that were the fallback are removed.

**Depends on:** [brief 13](13-exercise-art-batch-hinge-and-core.md).

**Builder:** Opus. The drawings are routine, but the removal reads every caller of the rig before deleting it.

**Before you start:** run `brief-board guide`, then read brief 11's Decisions and the README in `design/exercise-art/`.

## Context

The pull ladder is the postural daily block: it moves at 42 sessions a rung, so it is reached last. On 2026-12-02 the owner asked: "Also for the exercise ones, can you use anidoodle and sprite-gen?" With this batch no rung lacks art, so the rig in [figures/](../../../client/src/ui/figures/) and its overlays have no caller left.

The drawings, from [ladders.ts](../../../client/src/domain/ladders.ts) (the art README's table is the source if it differs):

| Drawing id | Rungs it serves | Frames | Movement |
|---|---|---|---|
| `pull-y` | Prone Y raise | 4 | lying face down, the arms lift overhead into a Y with the thumbs up, then lower |
| `pull-ytw` | Prone Y-T-W combo | 4 | the arms lift to a Y, move to a T, then to a W, one frame each, and return |
| `pull-snow-angel` | Reverse snow angel | 4 | lying face down, the arms sweep from the sides up overhead and back, hovering off the floor |
| `pull-lat-slide` | Prone lat slide | 4 | lying face down with the arms overhead, the hands slide back toward the hips and out again |
| `pull-end-range` | End-range isometric hold | 1 (static hold) | lying face down, arms lifted at the end of their range, held |

The prone T raise was drawn in brief 11.

## Decisions

All settled. None of them is open.

- Brief 11's decisions apply without change. `draw.sh pull` is added from this table.
- **The rig is removed** once `RUNG_ART` covers every rung. Delete `client/src/ui/figures/` (the five rig files, `overlays.tsx`, `primitives.tsx`, `rig.ts`, `types.ts`, `constants.ts`, the index and the rig's tests) and the rig branch and placeholder box in `ExerciseFigure.tsx`, then delete whatever `npm run check` (knip) reports dead. Keep `buildTimeline`, `LOWERED_PHASE`, `MOTION_SCALE` and `BASE_PHASE_SECONDS` (the art clock uses them): move them to `client/src/ui/art/` if the figures folder goes. While a ladder's chunk loads, show an empty well the size of the figure, not a rig.
- **The wiki is updated, not only the code:** `technical-decisions.md` "Figures: five poses" and `design-system.md`'s figure exception get a dated note that the rig is retired (2026-12-02 override, old lines kept), and `ai-tells.md` or other pages that name `figures/` are corrected.
- The 35 and 38 figures in the old text are replaced by the real counts.

## Files you OWN

- `design/exercise-art/`, `client/src/ui/art/`, `client/src/ui/ExerciseFigure.tsx`
- `client/src/ui/figures/` (deleted)
- the tests that reference the rig, `knip.config.js` if a rig entry sits there
- the corpus: `wiki/technical-decisions.md`, `wiki/design-system.md`, `wiki/status.md`, `log.md`

## Files you must NOT touch

- `client/src/domain/`, the Today and Player layouts

## Steps

1. Generate the `draw.sh pull` stanza. Hand the owner the command.
2. After the owner's run, pick candidates, touch up, pack, add the `RUNG_ART` rows. Contact sheet, light 1280x800 and dark 390x844.
3. Check that every one of the 38 rung ids has a `RUNG_ART` row (a test: iterate `LADDERS`).
4. Remove the rig as in Decisions. Run `npm run check:fast` while working.
5. Update the wiki pages, status and log. The outcome reports the total bytes added for the whole set against the 150 KB budget, the minutes each tool took the owner across briefs 11 to 14, and the owner's keep or remove for each tool.

## Acceptance

- [ ] Every rung id in `LADDERS` has art (a test fails when a rung has none), and no code imports the rig.
- [ ] The total packed art is reported against the budgets, with the per-ladder chunk sizes.
- [ ] `client/src/ui/figures/` is gone, `buildTimeline` and its tests live on, and knip reports nothing dead.
- [ ] `npm run check` exits 0 and `bash corpus/lint.sh` passes.

## Owner steps

- Before the build: `bash design/exercise-art/draw.sh pull`, from the repo root with game-engine's virtualenv active (about 20 to 55 minutes).
- After the build, from the vps-deploy checkout: `node cli.ts sports-app deploy`. Look at a session on an Android phone, then say keep or remove for each tool and give the minutes each took you.

## Owner decisions

Asked 2026-12-02 (owner): "Also for the exercise ones, can you use anidoodle and sprite-gen?" The controller's calls: removing the rig at the end, and keeping the timeline helpers.
