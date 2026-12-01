import type {
  ExerciseRecord,
  Pattern,
  RungId,
  SessionResult,
  Settings,
  StateDoc,
  SyncSettings,
  Variant,
} from "@sports-app/shared/types.ts";
import { CURRENT_SCHEMA_VERSION, PATTERNS, VARIANTS, isPattern, isVariant } from "@sports-app/shared/types.ts";
import { LEGACY_USERNAME, USERNAME_RULE, isValidUsername } from "@sports-app/shared/username.ts";
import { ROTATION } from "../domain/types.ts";

export type ParseResult =
  { readonly ok: true; readonly doc: StateDoc } | { readonly ok: false; readonly error: string };

export interface ParseOptions {
  readonly username?: string | undefined;
}

const MAX_REPORTED_PROBLEMS = 20;

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/;

const TOP_LEVEL_KEYS = ["schemaVersion", "username", "cyclePosition", "sessionsDone", "settings", "history"] as const;

const SETTINGS_KEYS = ["persistGranted", "sync"] as const;

const SYNC_KEYS = ["baseUrl", "secret"] as const;

const SESSION_KEYS = ["completedAt", "position", "variant", "exercises"] as const;

const EXERCISE_KEYS = ["pattern", "rungId", "sets", "targetValue", "logged"] as const;

export function emptyDoc(username: string): StateDoc {
  const sessionsDone = {} as Record<Pattern, number>;
  for (const pattern of PATTERNS) sessionsDone[pattern] = 0;
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    username,
    cyclePosition: 0,
    sessionsDone,
    history: [],
    settings: {
      persistGranted: null,
      sync: null,
    },
  };
}

export type MigrationResult =
  { readonly ok: true; readonly value: JsonObject } | { readonly ok: false; readonly error: string };

export interface MigrateOptions {
  readonly username?: string | undefined;
}

type MigrationStep = (raw: JsonObject, options: MigrateOptions) => JsonObject;

function dropEffortFromExercises(raw: JsonObject): JsonObject {
  const history = raw["history"];
  if (!Array.isArray(history)) return raw;

  const migrated = history.map((session) => {
    if (!isPlainObject(session)) return session;
    const exercises = session["exercises"];
    if (!Array.isArray(exercises)) return session;
    return {
      ...session,
      exercises: exercises.map((exercise) => {
        if (!isPlainObject(exercise)) return exercise;
        if (!("effort" in exercise)) return exercise;
        const { effort: _dropped, ...rest } = exercise;
        return rest;
      }),
    };
  });

  return { ...raw, history: migrated };
}

function collapseAdaptiveState(raw: JsonObject, options: MigrateOptions): JsonObject {
  const history = Array.isArray(raw["history"]) ? raw["history"] : null;

  const { ladders: _ladders, sessionsCompleted: _sessionsCompleted, ...rest } = raw;

  return {
    ...rest,
    username: isValidUsername(raw["username"]) ? raw["username"] : (options.username ?? LEGACY_USERNAME),
    sessionsDone: countSessionsPerPattern(history),
    settings: dropRetiredSettings(raw["settings"]),
    history: history === null ? raw["history"] : history.map(migrateSession),
  };
}

function countSessionsPerPattern(history: readonly unknown[] | null): Record<Pattern, number> {
  const counts = {} as Record<Pattern, number>;
  for (const pattern of PATTERNS) counts[pattern] = 0;
  if (history === null) return counts;

  for (const session of history) {
    if (!isPlainObject(session)) continue;
    const exercises = session["exercises"];
    if (!Array.isArray(exercises)) continue;
    const seen = new Set<Pattern>();
    for (const exercise of exercises) {
      if (!isPlainObject(exercise)) continue;
      const pattern = exercise["pattern"];
      if (isPattern(pattern)) seen.add(pattern);
    }
    for (const pattern of seen) counts[pattern] += 1;
  }
  return counts;
}

function migrateSession(session: unknown, index: number): unknown {
  if (!isPlainObject(session)) return session;
  const { day: _day, ...rest } = session;
  const exercises = session["exercises"];
  return {
    ...rest,
    position: index % ROTATION.length,
    variant: isVariant(session["variant"]) ? session["variant"] : "medium",
    exercises: Array.isArray(exercises) ? exercises.map(migrateExercise) : exercises,
  };
}

function migrateExercise(exercise: unknown): unknown {
  if (!isPlainObject(exercise)) return exercise;
  const sets = exercise["sets"];
  if (!Array.isArray(sets)) return exercise;

  const { sets: _sets, ...rest } = exercise;
  const first = sets[0];
  const targetValue = isPlainObject(first) ? first["targetValue"] : undefined;

  return {
    ...rest,
    sets: sets.length,
    ...(targetValue === undefined ? {} : { targetValue }),
  };
}

function adoptLogging(raw: JsonObject): JsonObject {
  return raw;
}

interface V4Insertion {
  readonly startRungIndex: number;
  readonly insertedAt: number;
  readonly sessionsPerRung: number;
}

const V4_TO_V5_INSERTIONS: ReadonlyMap<Pattern, V4Insertion> = new Map<Pattern, V4Insertion>([
  ["push", { startRungIndex: 2, insertedAt: 3, sessionsPerRung: 14 }],
  ["hinge", { startRungIndex: 1, insertedAt: 4, sessionsPerRung: 14 }],
  ["squat", { startRungIndex: 1, insertedAt: 5, sessionsPerRung: 14 }],
]);

function keepPlaceAcrossInsertedRungs(raw: JsonObject): JsonObject {
  const counters = raw["sessionsDone"];
  if (!isPlainObject(counters)) return raw;

  const moved: Record<string, unknown> = { ...counters };
  let changed = false;
  for (const [pattern, insertion] of V4_TO_V5_INSERTIONS) {
    const count = counters[pattern];
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0) continue;
    const v4Index = insertion.startRungIndex + Math.floor(count / insertion.sessionsPerRung);
    if (v4Index >= insertion.insertedAt) {
      moved[pattern] = count + insertion.sessionsPerRung;
      changed = true;
    }
  }
  return changed ? { ...raw, sessionsDone: moved } : raw;
}

function dropRetiredSettings(value: unknown): unknown {
  if (!isPlainObject(value)) return value;
  const { soundEnabled: _sound, voiceEnabled: _voice, skipWarmupByDefault: _skipWarmup, ...rest } = value;
  return rest;
}

const MIGRATIONS: ReadonlyMap<number, MigrationStep> = new Map<number, MigrationStep>([
  [1, dropEffortFromExercises],
  [2, collapseAdaptiveState],
  [3, adoptLogging],
  [4, keepPlaceAcrossInsertedRungs],
]);

export function migrate(raw: JsonObject, fromVersion: number, options: MigrateOptions = {}): MigrationResult {
  let current = raw;
  let version = fromVersion;

  while (version < CURRENT_SCHEMA_VERSION) {
    const step = MIGRATIONS.get(version);
    if (!step) {
      return {
        ok: false,
        error:
          `schemaVersion: no migration from version ${version} to ` +
          `${CURRENT_SCHEMA_VERSION}. This document was written by a build ` +
          `whose format this one no longer understands.`,
      };
    }
    try {
      current = step(current, options);
    } catch (cause) {
      return {
        ok: false,
        error: `schemaVersion: migration from version ${version} failed: ${messageOf(cause)}`,
      };
    }
    version += 1;
  }

  return { ok: true, value: current };
}

export function parse(text: unknown, options: ParseOptions = {}): ParseResult {
  if (typeof text !== "string") {
    return { ok: false, error: `expected the document as text, got ${describe(text)}` };
  }
  if (text.trim() === "") {
    return { ok: false, error: "the document is empty" };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (cause) {
    return { ok: false, error: `not valid JSON — ${messageOf(cause)}` };
  }

  if (!isPlainObject(raw)) {
    return {
      ok: false,
      error: `the document must be a JSON object, got ${describe(raw)}`,
    };
  }

  const version = raw["schemaVersion"];
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    return {
      ok: false,
      error:
        `schemaVersion: expected a whole number >= 1, got ${describe(version)}. ` +
        `Every state document carries a schemaVersion; a file without one is ` +
        `probably not a state document at all.`,
    };
  }
  if (version > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      error:
        `schemaVersion: this document is version ${version} but this build ` +
        `understands up to ${CURRENT_SCHEMA_VERSION}. It was written by a newer ` +
        `version of the app — update the app rather than editing the file down.`,
    };
  }

  const migrated = migrate(raw, version, { username: options.username });
  if (!migrated.ok) return { ok: false, error: migrated.error };

  const ctx: Ctx = { problems: [] };
  const doc = validateDoc(ctx, migrated.value);

  if (ctx.problems.length > 0 || !doc) {
    return { ok: false, error: formatProblems(ctx.problems) };
  }
  return { ok: true, doc };
}

export function serialise(doc: StateDoc): string {
  const out: string[] = [];

  out.push("{");
  out.push(`  ${key("schemaVersion")}${num(doc.schemaVersion)},`);
  out.push(`  ${key("username")}${str(doc.username)},`);
  out.push(`  ${key("cyclePosition")}${num(doc.cyclePosition)},`);
  out.push("");

  const counters = PATTERNS.map((pattern) => `${key(pattern)}${num(doc.sessionsDone[pattern])}`);
  out.push(`  ${key("sessionsDone")}{ ${counters.join(", ")} },`);
  out.push("");

  out.push(`  ${key("settings")}{`);
  out.push(
    `    ${key("persistGranted")}${doc.settings.persistGranted === null ? "null" : bool(doc.settings.persistGranted)},`,
  );
  const sync = doc.settings.sync;
  if (sync === null) {
    out.push(`    ${key("sync")}null`);
  } else {
    out.push(`    ${key("sync")}{`);
    out.push(`      ${key("baseUrl")}${str(sync.baseUrl)},`);
    out.push(`      ${key("secret")}${str(sync.secret)}`);
    out.push("    }");
  }
  out.push("  },");
  out.push("");

  if (doc.history.length === 0) {
    out.push(`  ${key("history")}[]`);
  } else {
    out.push(`  ${key("history")}[`);
    doc.history.forEach((session, si) => {
      const sessionComma = si === doc.history.length - 1 ? "" : ",";
      out.push("    {");
      out.push(`      ${key("completedAt")}${str(session.completedAt)},`);
      out.push(`      ${key("position")}${num(session.position)},`);
      out.push(`      ${key("variant")}${str(session.variant)},`);
      if (session.exercises.length === 0) {
        out.push(`      ${key("exercises")}[]`);
      } else {
        out.push(`      ${key("exercises")}[`);
        session.exercises.forEach((exercise, ei) => {
          const comma = ei === session.exercises.length - 1 ? "" : ",";
          const fields = [
            `${key("pattern")}${str(exercise.pattern)}`,
            `${key("rungId")}${str(exercise.rungId)}`,
            `${key("sets")}${num(exercise.sets)}`,
            `${key("targetValue")}${num(exercise.targetValue)}`,
          ];
          if (exercise.logged !== undefined) {
            fields.push(`${key("logged")}[${exercise.logged.map(num).join(", ")}]`);
          }
          out.push(`        { ${fields.join(", ")} }${comma}`);
        });
        out.push("      ]");
      }
      out.push(`    }${sessionComma}`);
    });
    out.push("  ]");
  }

  out.push("}");
  return out.join("\n") + "\n";
}

function key(name: string): string {
  return `${JSON.stringify(name)}: `;
}

function str(value: string): string {
  return JSON.stringify(value);
}

function bool(value: boolean): string {
  return value ? "true" : "false";
}

function num(value: number): string {
  return JSON.stringify(value) ?? "null";
}

export type JsonObject = { readonly [key: string]: unknown };

interface Ctx {
  readonly problems: string[];
}

function bad(ctx: Ctx, path: string, message: string): void {
  if (ctx.problems.length < MAX_REPORTED_PROBLEMS) {
    ctx.problems.push(`${path}: ${message}`);
  }
}

function formatProblems(problems: readonly string[]): string {
  if (problems.length === 0) {
    return "the document could not be read, but no specific problem was recorded";
  }
  if (problems.length === 1) return problems[0] ?? "";
  const shown = problems.map((p) => `  - ${p}`).join("\n");
  const overflow = problems.length >= MAX_REPORTED_PROBLEMS ? "\n  - (further problems not listed)" : "";
  return `${problems.length} problems in the state document:\n${shown}${overflow}`;
}

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function describe(value: unknown): string {
  if (value === undefined) return "missing";
  if (value === null) return "null";
  if (Array.isArray(value)) return `an array of ${value.length}`;
  if (typeof value === "object") return "an object";
  if (typeof value === "string") return JSON.stringify(truncate(value, 40));
  return String(value);
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max)}…`;
}

function messageOf(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

function checkKeys(ctx: Ctx, path: string, obj: JsonObject, allowed: readonly string[]): void {
  for (const found of Object.keys(obj)) {
    if (allowed.includes(found) || found.startsWith("_")) continue;
    const suggestion = allowed.find((a) => a.toLowerCase() === found.toLowerCase());
    bad(
      ctx,
      path === "" ? found : `${path}.${found}`,
      suggestion
        ? `unknown field — did you mean "${suggestion}"?`
        : `unknown field. Allowed here: ${allowed.join(", ")}. ` +
            `(Keys starting with "_" are ignored, if you wanted a note.)`,
    );
  }
}

function objectAt(ctx: Ctx, path: string, value: unknown): JsonObject | undefined {
  if (!isPlainObject(value)) {
    bad(ctx, path, `expected an object, got ${describe(value)}`);
    return undefined;
  }
  return value;
}

function arrayAt(ctx: Ctx, path: string, value: unknown): readonly unknown[] | undefined {
  if (!Array.isArray(value)) {
    bad(ctx, path, `expected an array, got ${describe(value)}`);
    return undefined;
  }
  return value;
}

function intAt(ctx: Ctx, path: string, value: unknown, min: number): number | undefined {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    bad(ctx, path, `expected a whole number, got ${describe(value)}`);
    return undefined;
  }
  if (value < min) {
    bad(ctx, path, `expected a whole number >= ${min}, got ${value}`);
    return undefined;
  }
  return value;
}

function finiteAt(ctx: Ctx, path: string, value: unknown, min: number): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    bad(ctx, path, `expected a number, got ${describe(value)}`);
    return undefined;
  }
  if (value < min) {
    bad(ctx, path, `expected a number >= ${min}, got ${value}`);
    return undefined;
  }
  return value;
}

function stringAt(ctx: Ctx, path: string, value: unknown): string | undefined {
  if (typeof value !== "string") {
    bad(ctx, path, `expected a string, got ${describe(value)}`);
    return undefined;
  }
  return value;
}

function validateDoc(ctx: Ctx, raw: JsonObject): StateDoc | undefined {
  checkKeys(ctx, "", raw, TOP_LEVEL_KEYS);

  const schemaVersion = CURRENT_SCHEMA_VERSION;

  const username = validateUsername(ctx, raw["username"]);
  const cyclePosition = intAt(ctx, "cyclePosition", raw["cyclePosition"], 0);
  const sessionsDone = validateSessionsDone(ctx, raw["sessionsDone"]);
  const settings = validateSettings(ctx, raw["settings"]);
  const history = validateHistory(ctx, raw["history"]);

  if (username === undefined || cyclePosition === undefined || !sessionsDone || !settings || !history) {
    return undefined;
  }
  return { schemaVersion, username, cyclePosition, sessionsDone, history, settings };
}

function validateUsername(ctx: Ctx, value: unknown): string | undefined {
  const text = stringAt(ctx, "username", value);
  if (text === undefined) return undefined;
  if (!isValidUsername(text)) {
    bad(ctx, "username", `expected ${USERNAME_RULE}, got ${describe(value)}`);
    return undefined;
  }
  return text;
}

function validateSessionsDone(ctx: Ctx, value: unknown): Readonly<Record<Pattern, number>> | undefined {
  const obj = objectAt(ctx, "sessionsDone", value);
  if (!obj) return undefined;

  checkKeys(ctx, "sessionsDone", obj, PATTERNS);

  const counts = {} as Record<Pattern, number>;
  let complete = true;

  for (const pattern of PATTERNS) {
    const path = `sessionsDone.${pattern}`;
    if (obj[pattern] === undefined) {
      bad(
        ctx,
        path,
        `missing — all five counters (${PATTERNS.join(", ")}) must be present, ` +
          `even for a pattern you have never trained (use 0).`,
      );
      complete = false;
      continue;
    }
    const count = intAt(ctx, path, obj[pattern], 0);
    if (count === undefined) {
      complete = false;
      continue;
    }
    counts[pattern] = count;
  }

  return complete ? counts : undefined;
}

function validateSettings(ctx: Ctx, value: unknown): Settings | undefined {
  const obj = objectAt(ctx, "settings", value);
  if (!obj) return undefined;
  checkKeys(ctx, "settings", obj, SETTINGS_KEYS);

  const rawPersist = obj["persistGranted"];
  let persistGranted: boolean | null | undefined;
  if (rawPersist === null) {
    persistGranted = null;
  } else if (typeof rawPersist === "boolean") {
    persistGranted = rawPersist;
  } else {
    bad(
      ctx,
      "settings.persistGranted",
      `expected true, false, or null (meaning "not requested yet"), got ${describe(rawPersist)}`,
    );
  }

  const sync = validateSync(ctx, obj["sync"]);

  if (persistGranted === undefined || sync === undefined) return undefined;
  return { persistGranted, sync };
}

function validateSync(ctx: Ctx, value: unknown): SyncSettings | null | undefined {
  if (value === null) return null;
  if (value === undefined) {
    bad(ctx, "settings.sync", 'missing — expected null (sync not configured) or { "baseUrl": …, "secret": … }');
    return undefined;
  }
  const obj = objectAt(ctx, "settings.sync", value);
  if (!obj) return undefined;
  checkKeys(ctx, "settings.sync", obj, SYNC_KEYS);

  const baseUrl = stringAt(ctx, "settings.sync.baseUrl", obj["baseUrl"]);
  const secret = stringAt(ctx, "settings.sync.secret", obj["secret"]);
  if (baseUrl === undefined || secret === undefined) return undefined;
  return { baseUrl, secret };
}

function validateHistory(ctx: Ctx, value: unknown): readonly SessionResult[] | undefined {
  const arr = arrayAt(ctx, "history", value);
  if (!arr) return undefined;

  const sessions: SessionResult[] = [];
  let complete = true;

  arr.forEach((entry, i) => {
    const session = validateSession(ctx, `history[${i}]`, entry);
    if (!session) {
      complete = false;
      return;
    }
    sessions.push(session);
  });

  return complete ? sessions : undefined;
}

function validateSession(ctx: Ctx, path: string, value: unknown): SessionResult | undefined {
  const obj = objectAt(ctx, path, value);
  if (!obj) return undefined;
  checkKeys(ctx, path, obj, SESSION_KEYS);

  const completedAt = validateTimestamp(ctx, `${path}.completedAt`, obj["completedAt"]);
  const position = intAt(ctx, `${path}.position`, obj["position"], 0);
  const variant = validateVariant(ctx, `${path}.variant`, obj["variant"]);

  const rawExercises = arrayAt(ctx, `${path}.exercises`, obj["exercises"]);
  const exercises: ExerciseRecord[] = [];
  let exercisesComplete = rawExercises !== undefined;
  rawExercises?.forEach((entry, i) => {
    const exercise = validateExercise(ctx, `${path}.exercises[${i}]`, entry);
    if (!exercise) {
      exercisesComplete = false;
      return;
    }
    exercises.push(exercise);
  });

  if (completedAt === undefined || position === undefined || variant === undefined || !exercisesComplete) {
    return undefined;
  }
  return { completedAt, position, variant, exercises };
}

function validateTimestamp(ctx: Ctx, path: string, value: unknown): string | undefined {
  const text = stringAt(ctx, path, value);
  if (text === undefined) return undefined;
  if (!ISO_INSTANT.test(text) || !Number.isFinite(Date.parse(text))) {
    bad(ctx, path, `expected an ISO-8601 instant like "2026-07-06T07:12:00.000Z", got ${describe(value)}`);
    return undefined;
  }
  return text;
}

function validateVariant(ctx: Ctx, path: string, value: unknown): Variant | undefined {
  if (isVariant(value)) return value;
  const quoted = VARIANTS.map((variant) => `"${variant}"`);
  const list = `${quoted.slice(0, -1).join(", ")} or ${quoted[quoted.length - 1]}`;
  bad(ctx, path, `expected ${list}, got ${describe(value)}`);
  return undefined;
}

function validateExercise(ctx: Ctx, path: string, value: unknown): ExerciseRecord | undefined {
  const obj = objectAt(ctx, path, value);
  if (!obj) return undefined;
  checkKeys(ctx, path, obj, EXERCISE_KEYS);

  const rawPattern = obj["pattern"];
  let pattern: Pattern | undefined;
  if (isPattern(rawPattern)) {
    pattern = rawPattern;
  } else {
    bad(ctx, `${path}.pattern`, `expected one of ${PATTERNS.join(", ")}, got ${describe(rawPattern)}`);
  }

  const rungId = validateRungId(ctx, `${path}.rungId`, obj["rungId"]);
  const sets = intAt(ctx, `${path}.sets`, obj["sets"], 1);
  const targetValue = finiteAt(ctx, `${path}.targetValue`, obj["targetValue"], 0);

  const rawLogged = obj["logged"];
  const logged = rawLogged === undefined ? undefined : validateLogged(ctx, `${path}.logged`, rawLogged, sets);

  if (
    pattern === undefined ||
    rungId === undefined ||
    sets === undefined ||
    targetValue === undefined ||
    (rawLogged !== undefined && logged === undefined)
  ) {
    return undefined;
  }
  return { pattern, rungId, sets, targetValue, ...(logged === undefined ? {} : { logged }) };
}

function validateLogged(
  ctx: Ctx,
  path: string,
  value: unknown,
  sets: number | undefined,
): readonly number[] | undefined {
  const arr = arrayAt(ctx, path, value);
  if (!arr) return undefined;

  if (sets !== undefined && arr.length > sets) {
    bad(
      ctx,
      path,
      `expected at most ${sets} ${sets === 1 ? "entry" : "entries"} — one per set ` +
        `this exercise prescribed — got ${arr.length}. Fewer is fine: logging some ` +
        `of the sets and stopping is normal, and leaving the field out entirely ` +
        `means "not logged".`,
    );
    return undefined;
  }

  const values: number[] = [];
  let complete = true;

  for (let i = 0; i < arr.length; i += 1) {
    const entry = finiteAt(ctx, `${path}[${i}]`, arr[i], 0);
    if (entry === undefined) {
      complete = false;
      continue;
    }
    values.push(entry);
  }

  return complete ? values : undefined;
}

function validateRungId(ctx: Ctx, path: string, value: unknown): RungId | undefined {
  const text = stringAt(ctx, path, value);
  if (text === undefined) return undefined;
  const dash = text.indexOf("-");
  const prefix = dash === -1 ? "" : text.slice(0, dash);
  if (!isPattern(prefix) || text.length <= dash + 1) {
    bad(
      ctx,
      path,
      `expected a rung id like "push-04-full" — one of ${PATTERNS.join(", ")} ` +
        `followed by "-" and an identifier — got ${describe(value)}`,
    );
    return undefined;
  }
  return text as RungId;
}

export interface DocSummary {
  readonly username: string;
  readonly cyclePosition: number;
  readonly historyLength: number;
  readonly lastSessionAt: string | null;
  readonly sessionsDone: readonly { readonly pattern: Pattern; readonly sessions: number }[];
}

export function summarise(doc: StateDoc): DocSummary {
  const last = doc.history.length > 0 ? doc.history[doc.history.length - 1] : undefined;
  return {
    username: doc.username,
    cyclePosition: doc.cyclePosition,
    historyLength: doc.history.length,
    lastSessionAt: last?.completedAt ?? null,
    sessionsDone: PATTERNS.map((pattern) => ({ pattern, sessions: doc.sessionsDone[pattern] })),
  };
}
