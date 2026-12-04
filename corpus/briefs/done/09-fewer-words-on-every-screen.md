# Brief 09: Fewer words on every screen

After this, the screens say what a heading, a label or a control already says once and stop. The paragraphs that explain the app's stance are gone, the exercise cues keep every fact, and the em dashes the unslop research found are rewritten.

**Depends on:** nothing.

**Builder:** Sonnet. It is mostly deletion plus a list of exact find-and-replace rows.

**Before you start:** run `brief-board guide` (the repo's `CLAUDE.md` says so).

## Context

On 2026-12-02 the owner wrote: "On the sports app reduce the narative text. Make it more minimalist and simple." This brief is the words half; [brief 10](../done/10-fewer-elements-on-the-main-screens.md) is the elements half.

[Brief 08](../done/08-find-the-ai-tells-in-the-ui-text.md) found 77 Change rows (76 em dashes, almost all in the exercise cues in [ladders.ts](../../../client/src/domain/ladders.ts)) and ten owner calls, and left them in [the todo](../../todos/unslop-the-ui.md) and [ai-tells.md](../../wiki/ai-tells.md) to wait for the owner's go. The 2026-12-02 ask is that go for the word rows. This brief promotes the todo.

What the screens say today, found by reading the routes and components:

- Today ([index.tsx](../../../client/src/ui/routes/index.tsx)): the help line under the buttons ("Easier and harder shift today's numbers by two reps or five seconds. Neither changes what comes next."), the "Tap a row for how to do it" tip on the Then card, and two paragraphs each on the "Existing history" and "Read-only" screens.
- Plan ([plan.tsx](../../../client/src/ui/routes/plan.tsx)): the "What a missed day costs" note (built by `missedDayNote`) and a paragraph under "Coming up" that says the same thing again.
- Progress ([progress.tsx](../../../client/src/ui/routes/progress.tsx)): the "What this chart plots" note and the long empty Milestones sentence.
- Reference ([library.tsx](../../../client/src/ui/routes/library.tsx)): the "What this list is not" note, the subtitle, and the long no-match sentence.
- Account ([account.tsx](../../../client/src/ui/routes/account.tsx)): the Reference blurb (it says "325 movements"; the reference holds 186 in [library.ts](../../../client/src/domain/library.ts), so the number is wrong as well as long), the paragraph under the totals, the empty Milestones sentence, and the Recovery paragraphs.
- Account's two settings blocks ([SyncSettings.tsx](../../../client/src/ui/components/SyncSettings.tsx), [SignInSettings.tsx](../../../client/src/ui/components/SignInSettings.tsx)): an explanatory paragraph under nearly every section heading.
- Player ([Player.tsx](../../../client/src/ui/components/Player.tsx)): "Log the set, or just tap next — nothing here is required.", "The countdown is a guide. Next is live whether or not you run it.", and the cardio line "Judged by your breathing, not by a count. There is nothing to log."

The "honest note" card ([HonestNote.tsx](../../../client/src/ui/components/HonestNote.tsx)) was drawn on the estate board and its stance is recorded in [decisions.md](../../wiki/decisions.md). The owner's 2026-12-02 ask overrides it for the notes that repeat a fact the screen already shows. The card itself stays for the two notes that state a real limit.

## Decisions

All settled. None of them is open.

- **This brief overrides** brief 08's owner call 4 (keep the voice lines) and the honest-note rulings for the notes listed below. The step that records it is step 6.
- **What goes, whole:**
  - Today: the help line stays in the DOM as screen-reader text, because `aria-describedby={HELP_ID}` on Easier and Harder needs it, and is no longer drawn. The "Tap a row for how to do it" tip goes (the chevron and the "How to do it" label already say it). The two "Existing history" paragraphs become one sentence each: "This browser holds a training history saved before accounts: N sessions." and "Keep it to make it {username}'s, or start fresh. Either way the old file stays where it is." The "Read-only" screen keeps its banner and one sentence: "The saved history could not be read. Nothing was changed. Account has the file to download."
  - Plan: the missed-day note and the "Coming up" paragraph both go, with `missedDayNote`. The calendar and the session cards say it. The postural note stays here, because this is where the five ladders are listed.
  - Progress: the chart note becomes a one-line caption under the chart title: "Planned target by session." The empty Milestones text becomes "None yet."
  - Reference: the note goes, the subtitle goes, the no-match text becomes "Nothing matches “{query}”."
  - Account: the Reference blurb goes (the link stays, labelled "Exercise reference"). The totals paragraph goes. "Nothing yet" for Milestones becomes "None yet." Recovery keeps its two buttons and its warning, each cut to one sentence, and drops "a text editor is a better repair tool than anything this app could offer".
  - Settings blocks: each section keeps its heading, its fields and its error text. An explanatory paragraph under a heading goes unless it states something the fields cannot (a consequence that cannot be undone, a precondition). The builder keeps: the "You have no password here yet: set one below before you can unlink it" line, the "Replacing it starts every ladder at the bottom rung" line, and the old-secret notice only while it applies. The builder cuts the rest to the shortest line that keeps its fact.
  - Player: the three lines above go.
- **What stays, word for word:** every cue, every safety cue, every stop rule and the ladder facts (reps, holds, body positions). The postural note stays on Plan and in the Player. The cardio dose note ("What this dose reaches") stays. Error and read-only banners stay. This brief does not rewrite a cue, it only changes the dash.
- **The postural note leaves the expanded row** on Today (it renders in three places; two remain). Controller's call (owner may overrule): keep it on Plan and in the Player, where the exercise is done.
- **Brief 08's other owner calls, taken as the page recommends** (Controller's calls, the owner may overrule): 1 keep curly apostrophes, 3 keep the dash as an empty cell, 5 keep the filler words in cues, 7 keep the reference's own text, 8 keep the storage wording, 10 keep colon lead-ins. Taken as recommended and built here: call 2 (the dots say "sets done", `Dots.tsx:9`), call 6 part (a) (`Log out` becomes `Sign out`, `Logging out…` becomes `Signing out…`, `Not logged out` becomes `Not signed out`, the `Session` heading becomes `Sign out`), and call 9 (the set dots' colour change uses `--ease-out` and `--ease-spring` is deleted). Call 4 is reversed by the owner's ask, as above.
- **Dash rows.** Apply the todo's word rows after the cuts. Where a row's line was deleted or rewritten by a cut above, mark that row "gone with the cut" in the todo and skip it. Count how many fell away and put the number in the outcome.
- **The todo is promoted:** set its `status:` to `promoted` and add one line under the title pointing to this brief.

## Files you OWN

- `client/src/domain/ladders.ts` (the dash rows only), `client/src/domain/milestones.ts`
- `client/src/ui/routes/index.tsx`, `plan.tsx`, `progress.tsx`, `library.tsx`, `account.tsx`
- `client/src/ui/components/Player.tsx`, `HonestNote.tsx`, `Dots.tsx`, `SyncSettings.tsx`, `SignInSettings.tsx`, `Comparison.tsx` only if a row needs it
- `client/src/persistence/codec.ts` and `store.ts` (the dash rows only)
- `client/src/ui/tokens.css` (delete `--ease-spring` only)
- the tests that assert a changed string (see step 3)
- the corpus: `todos/unslop-the-ui.md`, `wiki/ai-tells.md`, `wiki/decisions.md`, `wiki/status.md`, `log.md`

## Files you must NOT touch

- `client/src/domain/library.ts` (generated), the schedule, the progression engine, anything under `server/` or `shared/`
- `client/src/ui/figures/`, `ExerciseFigure.tsx` (the art briefs own them)
- the layout of any screen: this brief deletes and shortens text and changes no structure, which is [brief 10](../done/10-fewer-elements-on-the-main-screens.md)

## Steps

1. Read the todo and [ai-tells.md](../../wiki/ai-tells.md). Open each file in the Context list.
2. Make the cuts and rewrites in the Decisions section. A string that stays in the DOM only for screen readers uses `sr-only`.
3. Before you delete or change a string, grep for it in `client/src/**/__tests__`, the `*.test.tsx` files and any Playwright spec. Update every assertion that matched a removed or reworded string. `screens.test.tsx` lines near 50, 128, 237, 270, 289, 436, 447 and 531 are the ones the research listed, and `signin.test.tsx` near 448 to 488 for the sign-out words.
4. Apply the surviving dash rows from the todo, rewriting each as the row proposes.
5. Run `npm run check:fast` while working and `npm run check` once at the end.
6. Record: in `wiki/decisions.md`, a dated line saying the 2026-12-02 ask overrode the honest-note rulings for the notes that were cut, and brief 08's call 4. In `wiki/ai-tells.md`, mark the word rows promoted and say how many fell away. Update `wiki/status.md` and add a `log.md` entry.
7. Shots, before and after, of Today, Plan, Progress, Reference and Account at 1280x800 light and 390x844 dark.

## Acceptance

- [ ] None of the removed paragraphs, notes or tips is in the built page, and `aria-describedby` on Easier and Harder still resolves to text.
- [ ] Every cue, safety cue and stop rule still has its facts. A diff of `ladders.ts` shows only dash changes.
- [ ] No em dash remains in any string a screen shows, except an empty cell (call 3) and quoted library data.
- [ ] The postural note shows on Plan and in the Player and not in the expanded Today row. The cardio dose note still shows.
- [ ] `Sign out`, `Signing out…`, `Not signed out` and `sets done` replace the old words, and `--ease-spring` is gone.
- [ ] No test asserts a string that is gone. `npm run check` exits 0 and `bash corpus/lint.sh` passes.
- [ ] The todo's `status:` is `promoted`.

## Owner steps

After the build, from the vps-deploy checkout: `node cli.ts sports-app deploy` (a client-only change). Then look at Today, Plan and the Player on an Android phone.

## Owner decisions

Asked 2026-12-02 (owner): "On the sports app reduce the narative text. Make it more minimalist and simple." The owner decided to cut the narrative and take the unslop rows as a go. The controller decided which notes stay (the postural and cardio notes), the new short wording, and brief 08's other owner calls as listed under Decisions.

## Outcome (2026-12-04)

Built in two commits (`9c7a81e` dash rows, `b840675` cuts and the rest); `npm run check` exit 0 (1256 tests).

- **Owner decisions.** Asked 2026-12-02 (owner): reduce the narrative text. Answered 2026-12-04 (owner): "Build as written". Brief 08's six reserved calls stand as the brief took them, as controller's calls the owner may overrule: keep curly apostrophes, keep the dash as an empty cell, keep filler words in cues, keep the reference's own text, keep the storage wording, keep colon lead-ins.
- **Dash rows.** 77 word rows: 65 applied, 12 fell away with the cuts (marked "gone with the cut" in the todo). The todo was already `promoted`; its link now points here. The two look rows are not part of this brief.
- **Cuts.** Today: the help line is `sr-only` (still the target of `aria-describedby`, rendered once after the title), the "Tap a row" tip, the two Existing-history paragraphs shortened to one sentence each, the Read-only screen cut to the title, the banner and one line linking Account. Plan: the missed-day note (`missedDayNote`) and the Coming-up paragraph. Progress: the chart note became "Planned target by session." and the empty Milestones text "None yet." Reference: note, subtitle, and the no-match tail. Account: Reference blurb (and its wrong "325"), totals paragraph, Milestones text, the Recovery paragraphs (one sentence each). Backup and Sign-in blocks: shortest line that keeps the fact. Player: the three lines.
- **Names.** `Sign out`, `Signing out…`, `Not signed out`, `Sign out of Ward too`, heading `Sign out`; the dots' label says "N of M sets done"; `--ease-spring` deleted and the dots use `--ease-out`.
- **Postural note** removed from the expanded Today row (`ExerciseRow.tsx`, and the now-unused `inset` option of `HonestNote`); it stays on Plan and in the Player. The cardio dose note stays.
- **Deviations.** `ExerciseRow.tsx` is outside the OWN list; the brief's own decision (postural note leaves the Today row) needed it. `ladders.test.ts` asserted `20–45%`; it now asserts `20 to 45%` (the todo said no test touched it). The "Session" paragraph under Sign out, the "Link a Ward account" lead sentence and the "set one to keep signing in" sentence were cut as explanatory. `useTall` in `useMedia.ts` has no caller left. A comment in `store.ts:45` still has an em dash (not a screen string, left).
- **Shots.** Before and after, five screens, 1280x800 light and 390x844 dark, kept in the run's scratch folder (not committed).
- **Owner steps.** From the vps-deploy checkout: `node cli.ts sports-app deploy`. Then look at Today, Plan and the Player on an Android phone.
