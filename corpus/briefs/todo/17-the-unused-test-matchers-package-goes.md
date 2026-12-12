# Brief 17: The unused test matchers package goes

**Depends on:** nothing.

**Builder:** Sonnet: one dependency and one config line.

**Before you start:** run `brief-board guide`.

## Context

`@testing-library/jest-dom` adds extra checks for page tests. It has been installed since the start and never used, and the unused-code check has had to ignore it. The client's page tests exist now (screens, sign-in, the player, sync) and do fine without it, so it goes. The owner asked for the leftover lint work on 2026-12-12.

## What is there (checked 2026-12-12)

The package appears in the root `package.json` (6.9.1), its lockfile and the `ignoreDependencies` line of `knip.config.js`. No file imports it.

## Decisions

All settled. None is open.

- **Drop it**, rather than write a setup file that registers it. A test that one day needs a matcher can bring it back.

## Files you OWN

- The root `package.json` and `package-lock.json`, `knip.config.js`
- `corpus/todos/the-rules-and-flags-left-lowered-for-now.md` (its last item goes, so it closes), `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The tests, the other dependencies

## Acceptance

- `npm ci` and `npm run check` pass, with the same number of tests.
- `grep -rn jest-dom . --include=*.json --include=*.js --exclude-dir=node_modules` finds nothing.

## Owner steps

- None. No shipped code changes.
