# sports-app

A zero-equipment calisthenics trainer for a returning beginner who trains at home, on the floor. It opens on today's session, already decided, and walks you through it one exercise per page.

<p align="center">
  <img src="docs/images/workout.gif" width="300" alt="A workout on a phone. The Push day screen shows the knee push-up first, 3 sets of 10, with the front plank and prone T raise under Then. Tapping Start workout opens the knee push-up page with its figure, a target of 10 reps, last time 9 and what was logged before; Log 10 marks the set and Next set fills the first set dot. The front plank page follows, and its countdown ring runs down from 46 seconds.">
</p>

**Status:** Personal project, live at `/sports-app/`. You sign in once with an account on the service, or with Ward as an optional second way in. After that the app opens offline. The "Up first" redesign of 2026-11-13 and the shorter screens of 2026-12-04 are built on `main` and wait for a deploy; the images show `main` on 2026-12-07.

## What it does

- Opens on today's session. The rotation is Push, Legs, Cardio, with a core and posture block every day, and it moves only when you train. Miss a week and the next session is still the next session.
- Shows one exercise per page: an animated figure, the target, a dot per set and a Next button. Holds get a countdown that is only a guide; Next always works.
- Lets you call it an easier or harder day, which shifts today's numbers by two reps or five seconds and changes nothing after today.
- Raises the targets on a fixed schedule, about one rung every six weeks. A rung is the same movement made harder by tempo, pauses, range or leverage, never a new exercise.
- Lets you log each set if you want to. The player shows what you logged last time; the schedule never reads it.
- Says on screen what floor training cannot do. The pull slot is posture work, because pulling strength needs a bar.

Hevy, Strong and Freeletics are built around logging and charts. This one makes the decision before you open it and follows a schedule you could read on day one. It needs no equipment. It has no rest timer, no audio cues and no adaptive progression, on purpose.

## Screenshots

| This month and the next sessions | The push target across the ladder | 186 bodyweight exercises to look up |
|---|---|---|
| ![Plan screen: This month, a calendar with training days filled in and today ringed, then Coming up: session 28, Push, with its three targets](docs/images/plan.webp) | ![Progress screen: 27 sessions, 0 ladders finished, a chart of the planned push target by session, rung 3 of 9, and the start of the milestones](docs/images/progress.webp) | ![Exercise reference: a search for "pushups" finds 2 of 186, with the Pushups entry open, showing its muscles and four numbered steps](docs/images/exercise-reference.webp) |

The screens show a made-up account, `demo`, with 27 generated sessions. How each image was made: [docs/images/shots.md](docs/images/shots.md).

## How it works

`client/` is a React and Vite PWA that works offline. Today's prescription is a pure function of how many sessions you have done per movement pattern; it lives in `client/src/domain/`, where eslint rejects any clock read, browser API or random number. Your history is one plain JSON document in `localStorage`. After each session the client saves it there first, then sends the whole document to `server/`, a Fastify service on `node:sqlite` that keeps snapshots keyed by your Ward account. If that fails, you lose a log line, not a workout. `shared/` holds the document types and API schemas both sides import.

```mermaid
flowchart LR
  phone["Phone<br/>installed PWA"] --> client["client/<br/>React + Vite"]
  client -->|"save first"| local[("localStorage<br/>one JSON document per user")]
  client -.->|"sync when online"| server["server/<br/>Fastify + node:sqlite"]
  server -.->|"Sign in with Ward, optional"| ward["Ward<br/>estate sign-in"]
  server --> db[("SQLite<br/>snapshots per user")]
```

More on the docs site: [architecture](corpus/wiki/architecture.md), [the progression engine](corpus/wiki/progression-engine.md) and [state and sync](docs/docs/state.mdx).

## Run it locally

Requires Node 22.18 or later. Accounts live in the state service, so start it beside the app. Ward is optional, for the "Sign in with Ward" button.

```bash
npm install
cp .env.example .env
npm run seed       # asks for a username and a password
npm run server     # the state service on 127.0.0.1:8787
npm run dev        # in a second terminal: http://localhost:5173/sports-app/
```

Env vars, tests and a local Ward: [docs/getting-started.md](docs/getting-started.md).

## Project layout

| Path | What lives there |
|---|---|
| `client/` | The PWA. `src/domain/` is the schedule and the ladders, `src/ui/` the screens |
| `server/` | The state service, with its own [README](server/README.md) |
| `shared/` | Document types, the username rule and the API schemas |
| `docs/` | The Docusaurus docs site, plus the images in this README |
| `corpus/` | Project wiki and briefs: decisions, programme, status |
| `infrastructure/` | Dockerfile and compose file for the state service |
| `scripts/` | `import-library.mjs`, which rebuilds the exercise reference |

## Docs

- [docs/](docs/README.md): setup and the images used here
- Docs site: `/sports-app/docs/`, built from `docs/`
- Project wiki: [corpus/](corpus/index.md), with the programme, the training science behind it, and every decision
- [PRODUCT.md](PRODUCT.md) for who it is for; [SPEC.md](SPEC.md) is the v1 design and partly out of date

## License

No license; all rights reserved. The exercise reference is imported from free-exercise-db, which is public domain. [NOTICE.md](NOTICE.md) says what was imported and why, and [corpus/wiki/licensing.md](corpus/wiki/licensing.md) has the licence history.
