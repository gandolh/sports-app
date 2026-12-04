---
title: Unslop sports-app's UI text and look
created: 2026-12-01
status: promoted
tags: [ui, copy, research]
---

Promoted 2026-12-02: the owner's ask to cut the narrative text is the go for the word rows. They are built by [brief 09](../briefs/done/09-fewer-words-on-every-screen.md), which also takes the ten owner calls (see its Decisions).

The findings, the reasons and the owner calls are on [the wiki page](../wiki/ai-tells.md). This todo waits for the owner's go on that page and on its ten owner calls. No brief is filed from it yet. Quoted strings are copied from the source as of 2026-12-01.

Every row below replaces a dash or fixes a name, and keeps every fact, number and name. A row's "Today" cell is the exact piece of the cited line, so a find-and-replace on it is enough. The dash rows follow the board's own ruling: its notes say the em dashes were drawn as the figure dash U+2012 to pass a gate, and "the code brief may keep the app's em dash or rewrite those sentences with a comma or a colon" (`design/estate-redesign/manifests/sports-app.board-notes.md`, "Other notes", "Copy"); its critique adds that the code brief "should rewrite those sentences with a comma or a full stop".

## The words (77 rows)

Every cue row below is in `client/src/domain/ladders.ts`, so the cue facts (reps, holds, body positions) stay exactly as they are. Where a dash joined two sentences the proposal makes two sentences, where it set off a list the proposal uses a colon before the list, and where it set off an aside the proposal uses commas.

## Cues and notices (ladders.ts)

### Postural notice

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/domain/ladders.ts:20` | `cannot be trained at home — this slot builds the` | `cannot be trained at home. This slot builds the` | 13 |

### Push ladder

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/domain/ladders.ts:32` | `is the rep — a short push does not count.` | `is the rep. A short push does not count.` | 13 |
| `client/src/domain/ladders.ts:36` | `still feel fresh — that is failure of the plank` | `still feel fresh. That is failure of the plank` | 13 |
| `client/src/domain/ladders.ts:94` | `on the way down only — "three, two, one" from straight arms` | `on the way down only: "three, two, one" from straight arms` | 13 |
| `client/src/domain/ladders.ts:106` | `setup as in rung 5 — hands under your shoulders, legs straight, one line from heel to head — and the same` | `setup as in rung 5: hands under your shoulders, legs straight, one line from heel to head, and the same` | 13 |
| `client/src/domain/ladders.ts:107` | `for two seconds — chest a fist off the floor, elbows at 45°, body still one straight line — then press up` | `for two seconds: chest a fist off the floor, elbows at 45°, body still one straight line. Then press up` | 13 |
| `client/src/domain/ladders.ts:119` | `instead of flaring wide — that is what shifts` | `instead of flaring wide. That is what shifts` | 13 |
| `client/src/domain/ladders.ts:120` | `are both dropped here — the narrow hands are` | `are both dropped here. The narrow hands are` | 13 |
| `client/src/domain/ladders.ts:132` | `stay on rung 8 — failing an archer twists` | `stay on rung 8. Failing an archer twists` | 13 |
| `client/src/domain/ladders.ts:134` | `alternate sides every rep — each side counts` | `alternate sides every rep. Each side counts` | 13 |

### Squat ladder

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/domain/ladders.ts:149` | `Steady tempo — about one second down` | `Steady tempo, about one second down` | 13 |
| `client/src/domain/ladders.ts:164` | `you stop reaching parallel — a shallower squat` | `you stop reaching parallel. A shallower squat` | 13 |
| `client/src/domain/ladders.ts:173` | `on the way down only — "three, two, one" from standing to thighs parallel — then stand back up` | `on the way down only: "three, two, one" from standing to thighs parallel. Then stand back up` | 13 |
| `client/src/domain/ladders.ts:185` | `Same stance as rung 3 — feet hip-width, toes slightly out, arms forward — and the same` | `Same stance as rung 3: feet hip-width, toes slightly out, arms forward, and the same` | 13 |
| `client/src/domain/ladders.ts:190` | `hold the bottom still — heels lifting` | `hold the bottom still: heels lifting` | 13 |
| `client/src/domain/ladders.ts:199` | `Depth is what this rung adds — the elevation exists` | `Depth is what this rung adds. The elevation exists` | 13 |
| `client/src/domain/ladders.ts:225` | `Torso stays upright — you are going down` | `Torso stays upright. You are going down` | 13 |
| `client/src/domain/ladders.ts:253` | `just touch the stack — touch, do not sit and rest — then stand straight back up` | `just touch the stack. Touch, do not sit and rest. Then stand straight back up` | 13 |
| `client/src/domain/ladders.ts:198` | `a 2–4 cm book` | `a 2 to 4 cm book` | 13 |

### Hinge ladder

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/domain/ladders.ts:268` | `Brushing is the bottom of the rep — do not settle` | `Brushing is the bottom of the rep. Do not settle` | 13 |
| `client/src/domain/ladders.ts:282` | `for a rest at the bottom — the bottom is still just a brush` | `for a rest at the bottom. The bottom is still just a brush` | 13 |
| `client/src/domain/ladders.ts:294` | `hips dead level — no dipping toward the free-leg side` | `hips dead level. No dipping toward the free-leg side` | 13 |
| `client/src/domain/ladders.ts:295` | `Reps count per side — finish one side, then switch.` | `Reps count per side. Finish one side, then switch.` | 13 |
| `client/src/domain/ladders.ts:306` | `only slightly bent — roughly two hand-lengths` | `only slightly bent, roughly two hand-lengths` | 13 |
| `client/src/domain/ladders.ts:308` | `Reps count per side — finish one side, then switch.` | `Reps count per side. Finish one side, then switch.` | 13 |
| `client/src/domain/ladders.ts:330` | `into a bridge — one straight line from knee to shoulder — and keep them up` | `into a bridge, one straight line from knee to shoulder, and keep them up` | 13 |
| `client/src/domain/ladders.ts:344` | `five full seconds — "five, four, three, two, one" as your heels travel away and your legs straighten — resisting slowly` | `five full seconds: "five, four, three, two, one" as your heels travel away and your legs straighten, resisting slowly` | 13 |
| `client/src/domain/ladders.ts:358` | `no pause at either end — do not carry` | `no pause at either end. Do not carry` | 13 |
| `client/src/domain/ladders.ts:358` | `Reps count per side — finish one side, then switch.` | `Reps count per side. Finish one side, then switch.` | 13 |

### Core ladder

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/domain/ladders.ts:372` | `for the whole hold — that flatness is the exercise` | `for the whole hold. That flatness is the exercise` | 13 |
| `client/src/domain/ladders.ts:374` | `The clock runs continuously — there is no rest between sides.` | `The clock runs continuously. There is no rest between sides.` | 13 |
| `client/src/domain/ladders.ts:386` | `for the whole time — this is a hold, not a rest position` | `for the whole time. This is a hold, not a rest position` | 13 |
| `client/src/domain/ladders.ts:399` | `feet stacked — or the lower knee down` | `feet stacked, or the lower knee down` | 13 |
| `client/src/domain/ladders.ts:401` | `Split it evenly — half the seconds on one side` | `Split it evenly. Half the seconds on one side` | 13 |
| `client/src/domain/ladders.ts:426` | `hollow position of rung 4 — lower back pressed flat, shoulder blades and heels off the floor, arms overhead — and do not start rocking` | `hollow position of rung 4: lower back pressed flat, shoulder blades and heels off the floor, arms overhead. Do not start rocking` | 13 |
| `client/src/domain/ladders.ts:427` | `as one piece — your hips and shoulders must not` | `as one piece. Your hips and shoulders must not` | 13 |
| `client/src/domain/ladders.ts:440` | `do not start the clock — this rung fails through the wrists` | `do not start the clock. This rung fails through the wrists` | 13 |
| `client/src/domain/ladders.ts:442` | `toward straight legs — but keep the tuck` | `toward straight legs, but keep the tuck` | 13 |

### Posture (pull) ladder

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/domain/ladders.ts:457` | `The lift is small — the work is the squeeze` | `The lift is small. The work is the squeeze` | 13 |
| `client/src/domain/ladders.ts:469` | `forehead on the towel — but your arms now go` | `forehead on the towel, but your arms now go` | 13 |
| `client/src/domain/ladders.ts:483` | `pull them down to your ribs with palms facing forward for a W — three again.` | `pull them down to your ribs with palms facing forward for a W, three again.` | 13 |
| `client/src/domain/ladders.ts:497` | `does not count — go slower and use` | `does not count. Go slower and use` | 13 |
| `client/src/domain/ladders.ts:510` | `Hold that end position — the bottom of the pull — completely still` | `Hold that end position, the bottom of the pull, completely still` | 13 |
| `client/src/domain/ladders.ts:523` | `on the clock — maximum squeeze held at the very end` | `on the clock. Maximum squeeze held at the very end` | 13 |

### Cardio protocol

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/domain/ladders.ts:603` | `for the full sixty seconds — high knees or fast bodyweight squats` | `for the full sixty seconds: high knees or fast bodyweight squats` | 13 |
| `client/src/domain/ladders.ts:605` | `between rounds — the easy interval is simply` | `between rounds. The easy interval is simply` | 13 |
| `client/src/domain/ladders.ts:611` | `volume-dependent benefits — blood pressure, blood lipids, the dose-response ` | `volume-dependent benefits are not: blood pressure, blood lipids, the dose-response ` | 13 |
| `client/src/domain/ladders.ts:612` | `mortality curve — are not. This app` | `mortality curve. This app` | 13 |
| `client/src/domain/ladders.ts:609` | `roughly 20–45% of the guideline` | `roughly 20 to 45% of the guideline` | 13 |

## Screens and messages

### Today: history prompts

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/ui/routes/index.tsx:340` | `so no owner is recorded in it —{" "}` | `so no owner is recorded in it. It holds{" "}` | 13, gone with the cut |
| `client/src/ui/routes/index.tsx:368` | `usually repairable by hand — it is plain JSON` | `usually repairable by hand. It is plain JSON` | 13, gone with the cut |

### Player

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/ui/components/Player.tsx:256` | `Log the set, or just tap next — nothing here is required.` | `Log the set, or just tap next. Nothing here is required.` | 13, gone with the cut |

### Progress

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/ui/routes/progress.tsx:262` | `log — this line was knowable on day one.` | `log. This line was knowable on day one.` | 13, gone with the cut |
| `client/src/ui/routes/progress.tsx:274` | `Nothing yet — the first one lands the first time` | `Nothing yet. The first one lands the first time` | 13, gone with the cut |

### Plan

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/ui/routes/plan.tsx:144` | `not when the calendar does — ` | `not when the calendar does. ` | 13, gone with the cut |
| `client/src/ui/routes/plan.tsx:206` | `so a week away changes nothing here — you come back to` | `so a week away changes nothing here. You come back to` | 13, gone with the cut |

### Account

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/ui/routes/account.tsx:125` | `Nothing yet — the first one lands the first time` | `Nothing yet. The first one lands the first time` | 13, gone with the cut |
| `client/src/ui/routes/account.tsx:281` | `has reached the top of its ladder — ${rung.name}. ` | `has reached the top of its ladder: ${rung.name}. ` | 13 |
| `client/src/ui/routes/account.tsx:59` | `A bodyweight exercise reference — 325 movements with instructions` | `A bodyweight exercise reference, 325 movements with instructions` | 13, gone with the cut |
| `client/src/ui/routes/account.tsx:126` | `from the home screen.` | `from Today.` | 11, gone with the cut |

### Exercise reference

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/ui/routes/library.tsx:39` | `asked to do next — the programme is still the five ladders` | `asked to do next. The programme is still the five ladders` | 13, gone with the cut |

### Backup

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/ui/components/SyncSettings.tsx:48` | `Backing up now is safe — there is nothing there to lose.` | `Backing up now is safe. There is nothing there to lose.` | 13 |
| `client/src/ui/components/SyncSettings.tsx:77` | `documents by hand — both are plain JSON.` | `documents by hand. Both are plain JSON.` | 13 |
| `client/src/ui/components/SyncSettings.tsx:143` | `is also uploaded to it — the app never waits for that` | `is also uploaded to it. The app never waits for that` | 13, gone with the cut |

### Milestone labels

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/domain/milestones.ts:27` | `split across both sides — 45 on each.` | `split across both sides, 45 on each.` | 13 |
| `client/src/domain/milestones.ts:34` | `(${rung.name}) — there is no rung ` | `(${rung.name}). There is no rung ` | 13 |

### Storage and read-only banner text (reaches the Read-only and Not saved banners)

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/persistence/store.ts:251` | `Nothing was changed — the previously saved history is intact.` | `Nothing was changed. The previously saved history is intact.` | 13 |
| `client/src/persistence/store.ts:392` | `Your history can be evicted — export or sync regularly.` | `Your history can be evicted. Export or sync regularly.` | 13 |
| `client/src/persistence/codec.ts:233` | `not valid JSON — ${messageOf(cause)}` | `not valid JSON: ${messageOf(cause)}` | 13 |
| `client/src/persistence/codec.ts:259` | `version of the app — update the app rather` | `version of the app. Update the app rather` | 13 |
| `client/src/persistence/codec.ts:409` | `unknown field — did you mean` | `unknown field, did you mean` | 13 |
| `client/src/persistence/codec.ts:506` | `missing — all five counters (` | `missing. All five counters (` | 13 |
| `client/src/persistence/codec.ts:551` | `missing — expected null (sync not configured)` | `missing. Expected null (sync not configured)` | 13 |
| `client/src/persistence/codec.ts:673` | `"entries"} — one per set ` | `"entries"}, one per set ` | 13 |
| `client/src/persistence/codec.ts:674` | `this exercise prescribed — got ${arr.length}.` | `this exercise prescribed, got ${arr.length}.` | 13 |
| `client/src/persistence/codec.ts:705` | `"push-04-full" — one of ` | `"push-04-full", one of ` | 13 |
| `client/src/persistence/codec.ts:706` | `an identifier — got ${describe(value)}` | `an identifier, got ${describe(value)}` | 13 |

### Notes on four rows

- `client/src/ui/routes/index.tsx:340`: the dash stood in for a verb, so the proposal adds "It holds" (8 characters longer than today). The sentence then reads "It was saved before this app had accounts, so no owner is recorded in it. It holds 5 sessions. Nothing has been written yet."
- `client/src/ui/routes/plan.tsx:144`: after the full stop, `who` starts a sentence, so "a missed day" must become "A missed day" in the line above it (`client/src/ui/routes/plan.tsx:142`). Weekday names already start with a capital.
- `client/src/ui/routes/account.tsx:59`: only the dash moves. The count "325" is wrong (the reference holds 186 exercises); see "Found while reading" on the wiki page, which is a separate fix.
- `client/src/ui/routes/account.tsx:126`: the one pattern 11 row. The Progress page says "from Today" (`client/src/ui/routes/progress.tsx:275`) and the tab is named Today.

## The look (1 finding, 2 rows)

| File and line | Today | Fix | Rule |
|---|---|---|---|
| `client/src/ui/routes/account.tsx:65` | `className="inline-flex min-h-[var(--tap-row)] items-center rounded border border-edge px-[var(--sp-4)] text-btn font-semibold text-tx"` on the link to the reference: a 12 px radius, a 1 px border and no fill | Give the link the shared secondary button's look (`rounded-[14px] border-[1.5px] border-edge bg-s1`, as `SecondaryButton` has it at `client/src/ui/components/Buttons.tsx:17-18`), or render a `SecondaryButton` as the link | Product slop test: mismatched controls (one control styled two ways) |
| `client/src/ui/components/SignInSettings.tsx:61` | The same `className` string on the "Sign in" link | Same fix | Product slop test: mismatched controls |

## Tests that move

- `client/src/ui/__tests__/screens.test.tsx:447` asserts `"Push has reached the top of its ladder — Archer push-up."`. It becomes `"Push has reached the top of its ladder: Archer push-up."` with the `account.tsx:281` row.
- No other test asserts the text in these rows. `client/src/ui/__tests__/screens.test.tsx:237`, `:270`, `:289` and `:436` assert only the part before or after the dash (`"The rotation moves when you train, not when the calendar does"`, `"this line was knowable on day one"`, `"Nothing yet"`). The codec tests (`client/src/persistence/__tests__/codec.test.ts`, `store.test.ts`, `sync.test.ts`) assert `"not valid JSON"`, `"newer version of the app"`, `"missing"`, `"unknown field"` and `'did you mean "sessionsDone"'`, all of which survive.
