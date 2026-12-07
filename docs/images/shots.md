# README images

How each image was made, so the next refresh is a re-run. Re-take an image when the screen it shows changes.

| File | Shows | How to reach that state | Viewport | Data | Taken |
|---|---|---|---|---|---|
| workout.gif | Today screen, Start workout, a knee push-up set logged and the dots filling, then the front plank countdown | demo data below, open the app, tap Start workout, Log 10, Next set ×3, Start 46s, then one frame a second | 390×844 @2x, dark, ten frames stitched, scaled to 480 px wide | made-up `demo` account | 2026-12-07 |
| plan.webp | Plan: the month calendar and the next sessions | demo data, open `/plan` | iPhone 14 (390×844 @3x), dark, scaled to 780 px wide | made-up `demo` account | 2026-12-07 |
| progress.webp | Progress: totals, milestones, the push target chart | demo data, open `/progress` | same | made-up `demo` account | 2026-12-07 |
| exercise-reference.webp | Exercise reference with "pushups" searched and the Pushups entry open | demo data, open `/library`, search `pushups`, open the first entry | same | free-exercise-db content, no user data | 2026-12-07 |

These use the dark theme (`sports-app.theme` set to `dark` in `localStorage`), the direction PRODUCT.md describes.

The dev server serves the app at `SPORTS_APP_BASE`, which `npm run dev` reads from the root `.env`: `/sports-app/` with
a `.env` copied from `.env.example`, `/` with no `.env` at all. The 2026-12-07 run had no `.env`, so its addresses below
start at `/`; at `/sports-app/` without one, the app shows its 404 page.

## Demo data

Every screen needs a username. Signing in would need the state service and an account, so the captures skip it and use a fresh browser profile, a made-up user called `demo`, and a history generated with the app's own pure functions.

1. Save this as `seed-doc.ts` anywhere outside the repo, then run `node /path/to/seed-doc.ts > /tmp/demo-doc.json` from the repo root (keep the output out of the repo). It writes 27 sessions over the last seven weeks, most of them logged, so the next session is a Push day.

   ```ts
   const root = `file://${process.cwd()}`
   const { emptyDoc, serialise } = await import(`${root}/client/src/persistence/codec.ts`)
   const { prescribe, toSessionResult, recordSession } = await import(`${root}/client/src/domain/schedule.ts`)

   const daysAgo = [46, 44, 43, 41, 40, 38, 36, 35, 33, 31, 29, 28, 26, 22, 21, 19, 17, 15, 14, 12, 10, 8, 7, 5, 3, 2, 1]
   const variants = ['medium', 'medium', 'easy', 'medium', 'hard', 'medium']

   let doc = emptyDoc('demo')
   daysAgo.forEach((ago, i) => {
     const at = new Date()
     at.setUTCDate(at.getUTCDate() - ago)
     at.setUTCHours(6 + (i % 3), 10, 0, 0)
     let result = toSessionResult(prescribe(doc, variants[i % variants.length]), at.toISOString())
     if (i % 4 !== 2) {
       result = {
         ...result,
         exercises: result.exercises.map((e, j) => ({
           ...e,
           logged: Array.from({ length: e.sets }, (_, s) => Math.max(1, e.targetValue - ((i + j + s) % 3 === 0 ? 1 : 0))),
         })),
       }
     }
     doc = recordSession(doc, result)
   })
   process.stdout.write(serialise(doc))
   ```

2. Start `npm run dev`. Before the app loads, set `localStorage['sports-app.session.v3'] = 'demo'` and
   `localStorage['sports-app.state.v3.demo']` to the text of `/tmp/demo-doc.json`, as `client/e2e/fixtures.ts` does
   with an init script, and answer every `**/api/**` request with 503 so nothing reaches a state service.
3. Open <http://localhost:5173/>.

## Capture

On 2026-12-07: Playwright scripts outside the repo with the preinstalled Chromium, service workers blocked, `en-GB` and
`Europe/Bucharest`, seeding `localStorage` in an init script that runs once per context. Stills used
`devices["iPhone 14"]` without `defaultBrowserType`, waited for `document.fonts.ready` and two seconds, and became WebP
with

```bash
ffmpeg -y -loglevel error -i shot.png -vf scale=780:-1:flags=lanczos -c:v libwebp -quality 82 shot.webp
```

The GIF is stitched from ten screenshots at 390×844 @2x with touch, not recorded: Today, the player after Start workout,
after Log 10, after Next set, the front plank page after two more Next presses, then five frames a second apart after
Start 46s. The player's buttons take a DOM `click()`. Each frame got a hold time in an ffmpeg concat file
(`file '01.png'` / `duration 1.6`, and so on, the last file listed twice), then:

```bash
ffmpeg -f concat -safe 0 -i list.txt \
  -vf "scale=480:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" \
  -vsync vfr -loop 0 workout.gif
```

The result is about 11.8 seconds and 0.3 MB.
