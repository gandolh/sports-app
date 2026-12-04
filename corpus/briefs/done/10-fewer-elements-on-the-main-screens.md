# Brief 10: Fewer elements on the main screens

After this, Today, Progress, Account and the Player each show one fewer thing that another screen already shows, and every card, island and surface stays.

**Depends on:** [brief 09](../done/09-fewer-words-on-every-screen.md) (it edits the same route files, so run it first).

**Builder:** Sonnet. Four screens, each a small deletion.

**Before you start:** run `brief-board guide`.

## Context

On 2026-12-02 the owner wrote: "On the sports app reduce the narative text. Make it more minimalist and simple." Brief 09 cut the words. This brief cuts repeated elements. The owner's standing taste is visible structure over flat minimalism, so no card, border or surface is removed and no screen is flattened. A thing is removed only when the same fact is on another screen or on the same screen.

What repeats today, from the code:

- Today ([index.tsx](../../../client/src/ui/routes/index.tsx)) "How it is going" shows a ring, three tiles (Sessions, Day streak, Reps ever) and the 42-day heatmap. Reps ever is also a total on Account ("Reps") and Progress has the totals card.
- Progress ([progress.tsx](../../../client/src/ui/routes/progress.tsx)) opens with a Totals card of three tiles: Sessions, Milestones and Ladders finished. The Milestones tile counts the list two cards below it.
- Account ([account.tsx](../../../client/src/ui/routes/account.tsx)) has a Milestones section that lists the same milestones Progress lists, with the same labels.
- The Player ([Player.tsx](../../../client/src/ui/components/Player.tsx)) draws the rung ticks under the heading and also prints "{pattern} ladder" beside the rung summary. Today's Up first card already draws the ticks for the same rung.

## Decisions

All settled. None of them is open.

- **Today:** the "Reps ever" tile goes. The card keeps the ring, the Sessions and Day streak tiles and the heatmap. Controller's call (owner may overrule): of the three tiles, reps is the one least tied to a daily decision.
- **Progress:** the "Milestones" tile in the Totals card goes, leaving Sessions and Ladders finished. The Milestones card keeps its list.
- **Account:** the Milestones section goes. The Progress screen is where milestones live, and Account's job is the totals, the ladders finished, backup and sign-in. The "Ladders finished" sentences stay, because Progress shows only their count.
- **Player:** the rung ticks under the heading go, and so does the "{pattern} ladder" span. The heading line keeps `rungSummary(item)`. Today's card keeps its ticks.
- **Not changed, on purpose:** the stop rule, the safety cue, the comparison with last time, the set dots, the cue list, the heatmap, the calendar and every card around them. Plan stays as brief 09 leaves it.
- **Test ids and labels:** `data-testid="milestone"` and `milestone-ordinal` stay on Progress. Tests that read them on Account move to Progress or go.

## Files you OWN

- `client/src/ui/routes/index.tsx`, `progress.tsx`, `account.tsx`
- `client/src/ui/components/Player.tsx`
- the tests that assert the removed elements (`client/src/ui/__tests__/screens.test.tsx`, `player.test.tsx`)
- the corpus: `wiki/status.md`, `wiki/design-up-first.md` only if it names a removed element, `log.md`

## Files you must NOT touch

- `client/src/domain/`, `client/src/ui/figures/`, `ExerciseFigure.tsx`, `ExerciseRow.tsx`
- `StatTiles.tsx` and the other shared components (they take fewer tiles already)

## Steps

1. Make the four removals. A removed component import is removed with it (knip fails on an unused export).
2. Grep the tests and any Playwright spec for the removed labels (`Reps ever`, the Account milestone list, `ladder` in the Player heading) and update them.
3. Shots, before and after, of Today, Progress, Account and the Player at 1280x800 light and 390x844 dark. Check that the Today card and the Progress totals card still balance with the tile count changed (two tiles, not three).
4. `npm run check:fast` while working and `npm run check` once at the end.
5. Update `wiki/status.md` and add a `log.md` entry.

## Acceptance

- [ ] Today's card shows the ring, two tiles and the heatmap. Progress's totals card shows two tiles. Account has no Milestones section. The Player has no rung ticks and no "{pattern} ladder".
- [ ] Every card, border and surface on the four screens is still there, and the shots show no gap or lopsided row where a tile was.
- [ ] The Progress milestone list still renders its `milestone` rows.
- [ ] `npm run check` exits 0 and `bash corpus/lint.sh` passes.

## Owner steps

After the build, from the vps-deploy checkout: `node cli.ts sports-app deploy` (client only). Then look at Today and the Player on an Android phone.

## Owner decisions

Asked 2026-12-02 (owner): "On the sports app reduce the narative text. Make it more minimalist and simple." The owner asked for a simpler app and left the choice of what goes to the builder. The controller's calls: which element goes on each screen (listed under Decisions).

## Outcome (2026-12-04)

Built in one commit (`e384ff9`); `npm run check` exit 0.

- **Owner decisions.** Asked 2026-12-02 (owner): reduce the narrative text and keep it simple. Answered 2026-12-04 (owner): "Build as written" for brief 09, the same lane. The four removals are the controller's calls as the brief lists them, which the owner may overrule.
- **Removed.** Today's Reps ever tile (and the now-unused reps stat); Progress's Milestones tile; Account's Milestones section; the Player's rung ticks and the "{pattern} ladder" span (and the `LADDERS` import). Every card and surface stays.
- **Tests.** Today asserts the reps label is gone; Progress no longer asserts the milestones tile; Account's milestone tests became one check that the list is absent. Progress still tests the `milestone` rows.
- **Shots.** Before and after, Today, Progress, Account and the Player at 1280x800 light and 390x844 dark, in the run's scratch folder. Today's card and Progress's totals card balance with two tiles.
- **Owner steps.** From the vps-deploy checkout: `node cli.ts sports-app deploy`. Then look at Today and the Player on an Android phone.
