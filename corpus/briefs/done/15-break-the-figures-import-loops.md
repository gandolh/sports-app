# Brief 15: Break the figures import loops

After this, `client/src/ui/figures/` has no import cycle, the `no-circular` rule is an error again, and no caller changes.

**Depends on:** none. Briefs 11-14 (exercise art) touch the same folder later; this change is small so they still apply.

**Builder:** Sonnet. One type move and one config line.

**Before you start:** run `brief-board guide`.

## Context

The todo [the-rules-and-flags-left-lowered-for-now](../../todos/the-rules-and-flags-left-lowered-for-now.md) lists the `.dependency-cruiser.cjs` item: `no-circular` was lowered to a warning on 2026-11-11 for two loops, both closed by `rig.ts` importing the `MotionTimeline` type from `motion.ts`:

- `motion.ts` → `rig.ts` → `motion.ts`
- `motion.ts` → `primitives.tsx` → `rig.ts` → `motion.ts`

Checked against today's code: `rig.ts:1` imports the type from `./motion.ts`, and `motion.ts` imports the rig functions and `RigPartId`. Cruising `client/src` reports exactly these two warnings. The `primitives.tsx` loop runs through `rig.ts`, so it goes with the first.

## Decisions

All settled, none open. Controller's calls (2026-12-11):

- The types `MotionSegmentPhase`, `MotionSegment` and `MotionTimeline` move from `motion.ts` to the existing `figures/types.ts`. They are types only, so no value import changes.
- `figures/index.ts` keeps exporting the same names, now from `types.ts`, so no caller changes. The two tests that import `MotionTimeline` import it from `types.ts`.
- The lowered `no-circular` entry is removed from `.dependency-cruiser.cjs`, so the house-style rule applies at error severity.
- The knip item in the todo stays open (it waits on the client's test pass). The todo keeps `status: open`.

## Steps

1. Move the three types to `types.ts`; update the imports in `rig.ts`, `motion.ts`, `index.ts` and the two tests.
2. Remove the `no-circular` entry from `.dependency-cruiser.cjs`.
3. Run `npx depcruise client/src --config .dependency-cruiser.cjs`: zero violations. Then typecheck, the figures' tests, and `npm run check` once.

## Files you OWN

- `client/src/ui/figures/types.ts`, `motion.ts`, `rig.ts`, `index.ts` and `__tests__/rig.test.ts`, `__tests__/motion.test.ts`
- `.dependency-cruiser.cjs`
- the corpus: the todo, `log.md`, `wiki/status.md` if it names the warning

## Files you must NOT touch

- everything else under `client/`, `server/`, `shared/`

## Acceptance

- [ ] Depcruise reports no violations, with `no-circular` at its error default.
- [ ] No exported name of `figures/index.ts` changed.
- [ ] `npm run check` exits 0 and `bash corpus/lint.sh` passes.

## Owner steps

None for a deploy: a type-only move ships the same client.

## Outcome (2026-12-11)

Built in one code commit; `npm run check` exit 0. `MotionSegmentPhase`, `MotionSegment` and `MotionTimeline` moved to `figures/types.ts`; the `primitives.tsx` loop ran through `rig.ts`, so it went with the first (no value import needed a third module). `figures/index.ts` exports the same names. `no-circular` is an error again and depcruise reports zero violations. The knip item stays open in the todo. No behaviour change, no walk.
