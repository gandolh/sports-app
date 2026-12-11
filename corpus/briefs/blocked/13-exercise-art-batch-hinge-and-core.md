# Brief 13: Exercise art, batch two: the hinge and core ladders

**Blocked by:** an image model that draws more than pixel art is available (a Codex or Grok login for sprite-gen, or another tool the owner names). The owner, 2026-12-11: "Don't change the assets for Auto-service 28, tavi 30, sports-app 11-14 yet with anidoodle and sprite-gen"; pixel art doesn't fit every site.

After this, every hinge and core rung shows a drawn, looping movement or, for a hold, a drawn still.

**Depends on:** [brief 12](12-exercise-art-batch-push-and-squat.md) (it adds the wall and step stages and the `draw.sh` shape this batch extends).

**Builder:** Sonnet. The pilot's recipe on 10 more drawings.

**Before you start:** run `brief-board guide`, then read brief 11's Decisions and the README in `design/exercise-art/`.

## Context

The hinge ladder rotates at 14 sessions a rung. The core ladder is the daily block and moves at 42 sessions a rung, so its later rungs are reached last, but its drawings share the file and the recipe with the hinge. On 2026-12-02 the owner asked: "Also for the exercise ones, can you use anidoodle and sprite-gen?" The look was approved in brief 11, so this batch asks for no look approval.

The drawings, from [ladders.ts](../../../client/src/domain/ladders.ts) (the art README's table is the source if it differs):

| Drawing id | Rungs it serves | Frames | Movement |
|---|---|---|---|
| `hinge-bridge-single` | Single-leg glute bridge | 4 | a glute bridge with one leg held straight up |
| `hinge-bridge-heel-far` | Single-leg glute bridge, heel far from your hips | 4 | the single-leg bridge with the planted foot set well away from the hips |
| `hinge-curl-half` | Sliding leg curl, halfway out | 4 | lying bridged on the floor with the feet on a cloth, the heels slide half way out and back |
| `hinge-curl` | Bilateral sliding leg curl and its 5-second slide-out variant | 4 | the same with both heels sliding all the way out and back |
| `hinge-curl-single` | Single-leg sliding leg curl | 4 | a bridged slide with one heel sliding out and back, the other leg lifted |
| `core-dead-bug` | Dead bug | 4 | lying on the back with arms and knees up, the opposite arm and leg lower toward the floor and return |
| `core-side-plank` | Side plank | 1 (static hold) | a side plank on one forearm, body one line |
| `core-hollow-hold` | Hollow hold | 1 (static hold) | on the back, shoulders and legs lifted off the floor in a shallow curve |
| `core-hollow-rock` | Hollow rock | 4 | the hollow shape rocking back and forth on the back |
| `core-tuck-lsit` | Tuck L-sit progression | 1 (static hold) | sitting with the hands on the floor beside the hips, the hips lifted, knees tucked |

## Decisions

All settled. None of them is open.

- Brief 11's decisions and brief 12's apply without change. No new stage: the hinge and core drawings use the floor. The sliding leg curl's cloth is drawn as a thin flat strip under the heels, as part of the figure's sprite, not as a prop.
- `draw.sh hinge` and `draw.sh core` are added. The builder generates them from this table and brief 12's script shape.
- The L-sit's hands-on-floor pose is the most likely to need a touch-up; the builder records it. A static hold's single frame also serves reduced motion.
- Touch-ups follow brief 11's rule.

## Files you OWN

- `design/exercise-art/`, `client/src/ui/art/` (the hinge and core chunks and `RUNG_ART` rows), the art tests, `wiki/status.md`, `log.md`

## Files you must NOT touch

- `client/src/domain/`, `client/src/ui/figures/`, the component's timing logic, the other ladders' data

## Steps

1. Generate the two `draw.sh` stanzas from the table. Hand the owner the two commands.
2. After the owner's runs, pick candidates, touch up, pack (6 KB a drawing, 25 KB a chunk) and add the `RUNG_ART` rows.
3. A contact sheet of every new rung, light 1280x800 and dark 390x844, each checked against its cues.
4. Update the README, status and log.

## Acceptance

- [ ] Every hinge and core rung shows its drawing. A static hold shows one frame and does not move even with motion allowed.
- [ ] The tempo variants (the 5-second slide-out) share the base drawing and run on their own clock.
- [ ] Sizes are reported against the budgets. `design/exercise-art/` holds the relative-path run folders and the touch-ups.
- [ ] `npm run check` exits 0 and `bash corpus/lint.sh` passes.

## Owner steps

- Before the build: `bash design/exercise-art/draw.sh hinge` then `bash design/exercise-art/draw.sh core`, from the repo root with game-engine's virtualenv active (about 40 to 110 minutes).
- After the build, from the vps-deploy checkout: `node cli.ts sports-app deploy`. Look at a leg day and a core hold on an Android phone.

## Owner decisions

Asked 2026-12-02 (owner): "Also for the exercise ones, can you use anidoodle and sprite-gen?" The controller's calls: the batch order and which rungs are static holds.
