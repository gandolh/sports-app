---
summary: What an unslop pass would change in sports-app's UI text and look, researched 2026-12-01 (brief 08, nothing changed). The words have one real tell, the em dash (77 Change rows, 76 of them dashes, nearly all in the exercise cues), and 10 Owner calls; no AI vocabulary, emoji, exclamation mark or chatbot phrase. The look is nearly clean (detector 2 hits on 98 files; 1 Change finding, 1 Owner, 10 Keep). Built 2026-12-04 by brief 09 (the word rows, 65 applied, 12 gone with the cuts); the look row waits.
updated: 2026-12-04
---

# AI tells in sports-app's text and look

Research for [brief 08](../briefs/done/08-find-the-ai-tells-in-the-ui-text.md). Nothing outside `corpus/` changed then. Every Change row
(words and look) is in [the todo](../todos/unslop-the-ui.md). The word rows were built on 2026-12-04 by [brief 09](../briefs/done/09-fewer-words-on-every-screen.md): 65 of 77 applied, 12 gone with the cuts; owner calls 2, 6(a) and 9 built, 4 reversed by the owner's ask, the rest kept as recommended. Quoted strings are
copied from the source as of 2026-12-01, so they keep its curly apostrophes and entities.

## Summary

| Part | Measure | Count |
|---|---|---|
| Words | Strings read (hand estimate; each ternary branch and template literal once) | about 450: 170 cue lines, 38 exercise names, 38 stop rules, about 205 in screens, messages and milestones |
| Words | Counted apart | `client/src/domain/library.ts`: 186 third-party entries, 684 instruction lines (see owner call 7) |
| Words | Files read | about 45 in full or at their message sites (`client/src`, `client/index.html`, `client/vite.config.ts`, 3 server files) |
| Words | Findings | 77 Change rows (76 pattern 13, 1 pattern 11), 10 Owner calls, 9 Keep groups (below) |
| Look | Files given to the detector | 98 (48 `.tsx`, 47 `.ts`, 2 `.css`, 1 `.html`; 26 are tests) |
| Look | Detector hits, by rule | 2: `overused-font` 1, `bounce-easing` 1 |
| Look | Judged findings | 12: 1 Change (two rows), 1 Owner, 10 Keep |

Sports-app has little slop. The copy is plain, names its cause and its next step, and the board's rules ("imperative and
factual", sentence case) are kept everywhere except one habit: the em dash. 46 lines of `ladders.ts` and 29 other lines carry
one or two, because the cues were written in long sentences. The look follows the approved design; the one miss is two links
styled as buttons by hand on screens the board did not draw.

## What was searched

- **Words.** `client/src/` (screens, components, `domain/`, `persistence/`, `session/`), `client/index.html`,
  `client/vite.config.ts` (the web manifest), and `server/src/` for errors. Server error bodies never reach the page: the client
  reads only the status code (`client/src/persistence/sync.ts:78` builds the text from `describeStatus(response.status)`), and
  sign-in errors arrive as codes that `client/src/ui/components/authMessages.ts` words. Not UI text: comments, log lines, test
  titles, `docs/`, the corpus, seed data.
- **Greps.** `—`, `–`, `…`, `“ ” ‘ ’` and the entities `&rsquo; &ldquo; &hellip; &mdash;`, `!` inside strings, emoji ranges, the AI
  vocabulary of patterns 7 and 31 (the skill's lists plus additionally, crucial, delve, enhance, seamless, robust, leverage,
  utilize, empower, elevate, unlock, journey, vibrant, effortless, powerful, facilitate, numerous), and
  `Oops|Whoops|Uh oh|Successfully|Something went wrong|Please |Welcome to|Get started|Let's|Click here|Click <`. Nothing matched in
  the app's own text except `Something went wrong` once (`authMessages.ts:51`, Keep) and `leverage` once as an exercise term
  (`ladders.ts:240`, Keep). `Utilizing` and `Elevate` match only in `library.ts`. Then every UI file was read, and every named
  thing was listed with its names (pattern 11).
- **Approved words.** `design/estate-redesign/` (README, direction, board notes, the seven twins in `work/sports-app/twins/`,
  both critiques). Twin text was stripped of tags and compared with the figure dash (U+2012) and curly apostrophes normalised.
- **Look.** On 2026-12-01, from the repo root:
  `node <run folder>/impeccable/scripts/detect.mjs --json client/src client/index.html`. Stderr was empty, so it did not run
  degraded; exit code 2 (findings present). The repo has no `.impeccable/config.json` and no `DESIGN.md`, so no config, design
  record or inline ignore was loaded, and a `--no-config` run would add nothing. The detector reads `.tsx .ts .css .html`
  here, all 98 files; the app has no PHP or other template. The JSON stayed in the session scratchpad. Then the stylesheet and
  the screens' components were read by hand against the product slop test and `corpus/wiki/design-guardrails.md`.
- **Left out.** Rendered checks (contrast at real sizes, overflow, motion) need a running app.

## The words, before and after

Pattern 13 (em dash) is the finding. The board drew six of these sentences with a figure dash (U+2012) to pass a gate, and its
notes say the code brief "may keep the app's em dash or rewrite those sentences with a comma or a colon" (board notes, "Other
notes"); the critique's last bullet says "a comma or a full stop". So a drawn sentence's dash is a Change; its words stay.

| File and line | Today | Proposed | Pattern |
|---|---|---|---|
| `client/src/domain/ladders.ts:36` | `still feel fresh — that is failure of the plank` | `still feel fresh. That is failure of the plank` | 13 |
| `client/src/domain/ladders.ts:94` | `on the way down only — "three, two, one" from straight arms` | `on the way down only: "three, two, one" from straight arms` | 13 |
| `client/src/domain/ladders.ts:106` | `setup as in rung 5 — hands under your shoulders, legs straight, one line from heel to head — and the same` | `setup as in rung 5: hands under your shoulders, legs straight, one line from heel to head, and the same` | 13 |
| `client/src/domain/ladders.ts:426` | `of rung 4 — lower back pressed flat, shoulder blades and heels off the floor, arms overhead — and do not start rocking` | `of rung 4: lower back pressed flat, shoulder blades and heels off the floor, arms overhead. Do not start rocking` | 13 |
| `client/src/domain/ladders.ts:510` | `Hold that end position — the bottom of the pull — completely still` | `Hold that end position, the bottom of the pull, completely still` | 13 |
| `client/src/domain/ladders.ts:611-612` | `volume-dependent benefits — blood pressure, blood lipids, the dose-response ` and `mortality curve — are not.` | `volume-dependent benefits are not: blood pressure, blood lipids, the dose-response ` and `mortality curve.` | 13 |
| `client/src/domain/ladders.ts:198` | `a 2–4 cm book` | `a 2 to 4 cm book` | 13 (en dash range) |
| `client/src/ui/components/Player.tsx:256` | `Log the set, or just tap next — nothing here is required.` | `Log the set, or just tap next. Nothing here is required.` | 13 (drawn) |
| `client/src/ui/routes/progress.tsx:262` | `log — this line was knowable on day one.` | `log. This line was knowable on day one.` | 13 (drawn) |
| `client/src/ui/routes/plan.tsx:144` | `not when the calendar does — ` | `not when the calendar does. ` ("a missed day" becomes "A missed day", `plan.tsx:142`) | 13 |
| `client/src/ui/routes/index.tsx:340` | `so no owner is recorded in it —{" "}` | `so no owner is recorded in it. It holds{" "}` (8 characters longer: the dash stood in for a verb) | 13 |
| `client/src/domain/milestones.ts:34` | `(${rung.name}) — there is no rung ` | `(${rung.name}). There is no rung ` | 13 |
| `client/src/persistence/store.ts:251` | `Nothing was changed — the previously saved history is intact.` | `Nothing was changed. The previously saved history is intact.` | 13 |
| `client/src/persistence/codec.ts:409` | `unknown field — did you mean` | `unknown field, did you mean` (a comma keeps the lower case that `codec.test.ts:481` asserts) | 13 |
| `client/src/ui/routes/account.tsx:126` | `from the home screen.` | `from Today.` (`progress.tsx:275` says "from Today"; the tab is Today) | 11 |

All 77 rows are in the todo. A dash joining two sentences becomes two; before a list or quoted count, a colon; around an aside, commas;
where commas would blur a safety cue (`ladders.ts:426`, `:611-612`) the sentence is split. No proposal drops a fact, number or name.

Patterns with no hit in the app's own text: 1-10, 12, 15, 16, 18, 20-24, 26 (see owner call 8), 28-31. Pattern 17 (title case)
appears only in the third-party library data (owner call 7). Pattern 19 is owner call 1; pattern 14 is owner call 9.

### Keep groups (words)

| Group | Where | Reason |
|---|---|---|
| Exercise names (38) | `client/src/domain/ladders.ts`, lines with `name:` | Sentence case, plain facts; `Glute bridge, 2-second hold at the top` is drawn |
| The board's words | `Up first`, `Then`, `How to do it`, `Tap a row for how to do it` (`index.tsx:207`), `How it is going`, `Weekly goal`, `Easier`, `Harder`, `Start workout`, `Session complete.`, `Read-only`, `Nothing was changed` | Word for word in the twins and the direction sheet |
| The easier/harder help | `index.tsx:156` | Drawn; the "two reps or five seconds" equals `VARIANT_STEP` (`client/src/domain/schedule.ts:19`, `{ reps: 2, seconds: 5 }`) |
| Note and stop-rule labels | `What this slot does not train`, `Stop the set when` (drawn), `Read before starting`, `What a missed day costs`, `What this chart plots`, `What this dose reaches`, `What this list is not` | One label form, sentence case, as the board set it |
| Sign-in messages | `authMessages.ts:11-49` | Each names the cause and the next step; `Something went wrong. Try again.` (`:51`) is the catch-all for a code the app does not know, and has a next step |
| Server errors | `server/src/plugins/errors.ts`, `server/src/features/state/routes.ts:40` | Never reach the page (see What was searched) |
| aria labels | `Sections`, `Exercise N of M` (`SessionBar.tsx:26`), `This set`, `Trained on N of the last 42 days.` (`Heatmap.tsx:35`), `This week: N of 7 sessions.` (`index.tsx:247`), `Stop this session. Nothing is recorded.` | Drawn or one plain name each |
| Manifest and title | `client/vite.config.ts:35-37`, `client/index.html:54` | `Calisthenics`, `Zero-equipment calisthenics trainer`: the product name and a plain description; there is no meta description |
| Fallback texts | `index.tsx:73` `Unknown error.` | Unreachable: `doc` is null only with a pending legacy history, handled above it |

## The look, before and after

Two detector hits, ten hand-read findings, each ruled below.

| File and line | What is there | Verdict | Rule or test point |
|---|---|---|---|
| `client/src/ui/tokens.css:4` | `font-family: "Inter";` | Keep: a recorded decision ("Inter throughout", `decisions-redesign.md`); the critique dismissed `overused-font` | `overused-font` |
| `client/src/ui/tokens.css:104`, `client/src/ui/components/Dots.tsx:16` | `--ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1);` used once (`Dots.tsx:16`: the class `ease-[var(--ease-spring)]`) on a colour transition of the set dots | Owner (call 9) | `bounce-easing` |
| `client/src/ui/routes/account.tsx:65`, `client/src/ui/components/SignInSettings.tsx:61` | A link styled by hand as a button: `rounded border border-edge` and `text-btn`: 12 px, 1 px border, no fill; `SecondaryButton` (`Buttons.tsx:17-18`) is 14 px, 1.5 px, `bg-s1` | Change: give the links the secondary button's look; neither screen is drawn | Mismatched controls |
| `client/src/ui/routes/index.tsx:200`, `plan.tsx:199`, `progress.tsx:233`, `account.tsx:134` | Cards with the classes `border-line`, `bg-s1` and `shadow-1` (a 1 px edge and a 2 px and 8 px soft shadow, `tokens.css:47`) | Keep: drawn ("edge, `sh-1` and radius 16", critique); too small for `gpt-thin-border-wide-shadow`, which did not fire | Thin border with soft shadow |
| `client/src/ui/components/Shell.tsx:92`, `Buttons.tsx:8` | The footer's top shadow (`shadow-2`) and, in `Buttons.tsx:8`, the primary button's `shadow-btn` | Keep: the direction sheet draws the footer with `sh-2`; the twins carry `sh-btn` | Shadow |
| `client/src/ui/components/Ring.tsx:55` | `<linearGradient id={gradientId}` on the progress ring's stroke | Keep: recorded: "a gradient progress ring, within the accent's own hue" (`decisions-redesign.md`); no gradient text or button | Gradient |
| `client/src/ui/routes/plan.tsx:217`, `progress.tsx:286`, `account.tsx:137`, `SyncSettings.tsx:177` | `Eyebrow` labels (a session number or a status word) above a line of text | Keep: 13 px sentence-case label naming the item, no chip, no capitals; the board set labels this way | Eyebrow or kicker |
| `client/src/ui/components/Shell.tsx:57`, `StatTiles.tsx:23` | `border-l` between facts and between tiles | Keep: a separator between peers, not a card's coloured side stripe; the critique asked for the divider | Side stripe |
| `client/src/ui/routes/progress.tsx:283`, `ExerciseRow.tsx:113`, `Comparison.tsx:24` | A `bg-s2` panel inside a card (milestones, honest note under the rows, the last-time strip) | Keep: drawn (Progress, Then card, set card) | Cards in cards |
| Radii `10`, `12`, `14`, `3`, `4` px beside the `--r` scale | `rounded-[12px]` (8), `[10px]` (3), `[14px]` (2), `[3px]` (3), `[4px]` (4) | Keep: the twins draw 10, 12, 14, 3, 4 and 16 | Inconsistent radii |
| `client/src/ui/components/LogControls.tsx:61` | A 4 px fade-in on the "log other" panel, `ease: [0.2, 0, 0, 1]`, 160 ms | Keep: ease-out, no overshoot, 160 ms, on a reveal | Gratuitous motion |
| `client/src/ui/components/LogControls.tsx:79`, `ui/Field.tsx:6` | The Reps field is `rounded-[10px] border-[1.5px]`; the sign-in, backup and search fields (`Field.tsx:6`) are 12 px with a 1 px border | Keep: the Reps field is the drawn one; the others share one class string | One control styled two ways |

Searched and not found: gradient text, glows and halos, purple-to-blue palette (the accent is mint), numbered section labels,
pulsing dots, uppercase or tracked capitals (`grep uppercase` is empty; `capitalize` appears only on library data), emoji as icons
(the icons are inline SVG in `icons.tsx`), `backdrop-filter`, skeleton loaders, `font-weight: 300`, icon tiles stacked over
headings (the tile sits left of the name), display fonts in labels, a decorative illustration (the figures are the exercises).

The guardrails page is out of date on one line: `corpus/wiki/design-guardrails.md` and `design-system.md:62` still say
"`box-shadow: none` globally" and "no gradients anywhere", but the approved redesign draws `sh-1`, `sh-2` and a gradient ring.
The approved look wins; the two wiki lines need a dated note, which this brief does not write.

## Found while reading

No pattern number fits these, so they stay outside the counts.

- **A stale count.** `client/src/ui/routes/account.tsx:59` says `325 movements`; `library.ts` has 186 entries (the reference
  moved to free-exercise-db on 2026-11, `licensing.md:20`) and `library.tsx:101` prints the real count. Fix: the count or
  its removal.
- **A false claim.** `client/src/ui/routes/library.tsx:107-108` says anything "needing a bar, a bench or a machine is
  deliberately absent", but `library.ts:178` is `Bench Dips`, `:1069` starts "Hang from a chin-up bar" and `:1165` "Stand
  facing a Smith machine bar". The data is from the source's "body only" filter. Zero equipment is an invariant, so this is the
  owner's to rule.
- **A wrong message.** `client/src/ui/routes/plan.tsx:182` and `progress.tsx:183` fall back to `The document could not be read.`
  when `doc` is null with no `readOnly` or `error`. That is exactly the pending legacy history (`client/src/ui/document.ts:50-56`),
  which is not unreadable and has its own prompt on Today.
- **Words older than the board that differ from the twins.** `ladders.ts:164` says `a shallower squat` (since 2026-07-29), the twin
  `a shallow squat`; the twin diverged. The same holds for owner call 2.

## Owner calls

1. **Apostrophes and quotes (pattern 19), estate-wide.** Curly apostrophes: 12 lines in 6 files (`library.tsx:107` also has curly
   double quotes; `SyncSettings.tsx:23,159,188`, `authMessages.ts:23,29,49`, `__root.tsx:15`, `account.tsx:107`, `index.tsx:156,344,368`,
   the last seven as `&rsquo;`). Straight apostrophes: 10 lines in 5 files (`ladders.ts` 6, `index.tsx:162,172` aria labels,
   `store.ts:149`, `sync.ts:310`). The board set them curly. Recommend keep (the approved board chose them). Going straight
   moves `screens.test.tsx:77-78` only if the aria labels change, and none the other way.
2. **Code words that differ from the board (older than it).** The board draws `3 sets, rung 2 of 9`; the code prints
   `3 sets · rung 2 of 9` (`ExerciseRow.tsx:28,30`), and the phone's session line joins its facts with `·`
   (`format.ts:118`, split again by `Shell.tsx:34`). Brief 05's outcome recorded the dot as "the app's own". The board also draws
   `Change` and `Logged` where the code has `Target change` and `You logged` (`Comparison.tsx:59,65`), and `sets done` where
   `Dots.tsx:9` says `sets marked`. Choices: keep the code's words, or follow the board. Recommend follow the board for the
   dots (its Floor 10 rejects them) and keep `Target change` and `You logged`, which say more. The dots move
   `screens.test.tsx:50,128,531`.
3. **A dash as a blank cell.** `Comparison.tsx:64` shows `"—"` when nothing was logged; the board draws a figure dash. Choices:
   keep it, or write `none`. Recommend keep: an empty cell is conventionally a dash, and the screen-reader text
   (`:66`) already says "You did not log that session."
4. **Voice lines (pattern 27, 25).** Sentences that state a stance rather than a fact: `account.tsx:283-284` and `milestones.ts:36`
   (`That is the ceiling of what floor-only training offers, and reaching it is a finish.` and `... not a setback.`, said twice),
   `account.tsx:220-222` (`a text editor is a better repair tool than anything this app could offer`), `index.tsx:369-370`
   (`would look exactly like months of work having never happened`), `ladders.ts:612` (`This app would rather say so than imply
   otherwise.`, in a notice the board draws only for the postural one) and `ladders.ts:604` (`there never will be`). Choices: keep
   the voice, or cut each to its fact. Recommend keep: they say why the app behaves as it does (the honest-note stance), and only the
   dashes change.
5. **Filler words in cues (pattern 30).** `completely` (`ladders.ts:107,510`), `very` (`:200,523`), `dead level` (`:294,307`),
   `fighting for every inch` (`:344`), `absolutely` (`:413`), `simply` (`:523,605`), `genuinely` (`:605`). Choices: keep, or cut.
   Recommend keep: the cues were written for an owner new to exercise, the words carry no facts but set the effort, and no
   mechanical rule applies.
6. **Names (pattern 11).** (a) `Log out` / `Logging out…` / `Not logged out` (`SignInSettings.tsx:85,87,96,99`) beside `Sign in`
   and `Signed in as`; and the `Session` heading (`:89`) for a login while `Session 17` names a workout. (b) `Backup`
   (`SyncSettings.tsx:50`) over `Not syncing`, `Stop syncing` and `In sync`; `the service`, `a state service` and `the sync service`
   (`sync.ts:307`). (c) What the app prescribes is the schedule (`account.tsx:107`), the programme (`library.tsx:39`), the plan (the
   tab) and the rotation (`plan.tsx:144`). (d) The history is also `document` (`account.tsx:47`, `plan.tsx:182`) and `file`. Choices:
   keep, or pick one word each. Recommend change (a) to `Sign out` and rename the heading `Signing out`, since the page already says
   `Sign in with Ward`; the rest keep (distinct contexts). (a) moves `signin.test.tsx:448,458,479,488` and `screens.test.tsx:457`.
7. **The reference's own text (`library.ts`).** 186 entries from a public-domain source; 170 names are in Title Case
   (`Push-Ups With Feet Elevated`, `library.ts:1929`), the style the rest of the app does not use; `capitalize` is also set in
   `library.tsx:134`; `Utilizing` (`library.ts:2577`). The file is generated by `scripts/import-library.mjs`, so a hand edit
   is lost on the next import. Choices: keep the quoted data, or lower-case the names in the importer. Recommend keep.
8. **Storage-failure wording (pattern 26).** `store.ts:220,266,285` speak in the save pipeline's terms: `Refusing to save`, `the staged
   copy`, `Could not promote the staged save`. They reach the Not saved banner only when browser storage fails. Choices: keep, or
   reword to say what the person can do. Recommend keep: they are exact for a bug report, and no test asserts them.
9. **Bounce easing on the set dots** (look). `--ease-spring` has an overshoot (`1.4`) and is used once, on the dots' colour
   transition (`Dots.tsx:16`), as `design-system.md:147` records ("used exactly once, on segment fill"). A colour cannot
   overshoot visibly. Choices: keep the recorded token, or use `--ease-out` and delete the token. Recommend change: it costs nothing and
   removes a detector hit; the board draws the dots but not their easing.
10. **Colon lead-ins in cues (pattern 14).** 19 cue lines open with a label and a colon (`Safety check first:` 6, `Steady tempo:` 4,
   `On the floor:` 2, `Same setup as rung 1:`). Choices: keep, or fold them into sentences. Recommend keep: each colon sits before
   an example or a list, which the skill allows, and the board draws `Same setup as rung 1:`.

## What the pass would do

- **Files.** `client/src/domain/ladders.ts` (48 lines), `client/src/domain/milestones.ts`, `client/src/persistence/codec.ts`
  (8 lines), `client/src/persistence/store.ts` (2), `client/src/ui/routes/index.tsx`, `plan.tsx`, `progress.tsx`, `account.tsx`,
  `library.tsx`, `client/src/ui/components/Player.tsx`, `SyncSettings.tsx` and `SignInSettings.tsx` (the look row). Owner calls
  taken add the files in their rows.
- **Tests and selectors.** Only `client/src/ui/__tests__/screens.test.tsx:447` moves (it asserts the `ladder — Archer push-up`
  sentence). Other assertions on these strings (`screens.test.tsx:237,270,289,436`, the codec, store and sync tests) match only
  text before or after the dash and survive. No e2e spec asserts any of it.
- **Deploy.** Client only: `node cli.ts sports-app deploy` from vps-deploy (`wiki/status.md`: the redesign awaits the same `deploy`
  phase). No server file changes.
- **Size.** Sonnet, two commits: one for the 77 text rows and the test line, one for the two link styles. `npm run check`
  once at the end. The ten owner calls are one more small commit each if taken.
