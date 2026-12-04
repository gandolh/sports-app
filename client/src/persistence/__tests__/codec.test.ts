import { describe, expect, it } from "vitest";
import type { Pattern, StateDoc } from "@sports-app/shared/types.ts";
import { CURRENT_SCHEMA_VERSION, PATTERNS } from "@sports-app/shared/types.ts";
import { LEGACY_USERNAME, USERNAME_MAX_LENGTH, isValidUsername } from "@sports-app/shared/username.ts";
import { midProgram } from "../../domain/__tests__/fixtures.ts";
import { LADDERS, getRung } from "../../domain/ladders.ts";
import { rungIndexAt, targetAt } from "../../domain/schedule.ts";
import { emptyDoc, migrate, parse, serialise, summarise } from "../codec.ts";
import type { JsonObject, ParseResult } from "../codec.ts";
import { checkDocument } from "@sports-app/server/document.ts";

function mutableDoc(): Record<string, unknown> {
  return JSON.parse(serialise(midProgram)) as Record<string, unknown>;
}

function corrupt(mutate: (doc: Record<string, unknown>) => void): string {
  const doc = mutableDoc();
  mutate(doc);
  return JSON.stringify(doc, null, 2);
}

function expectRejected(text: unknown, ...expectedFragments: string[]): string {
  let result: ParseResult | undefined;
  expect(() => {
    result = parse(text);
  }).not.toThrow();
  if (!result) throw new Error("parse returned nothing");
  expect(result.ok).toBe(false);
  expect(Object.keys(result)).toEqual(["ok", "error"]);
  if (result.ok) throw new Error("unreachable");
  for (const fragment of expectedFragments) {
    expect(result.error).toContain(fragment);
  }
  expect(result.error.length).toBeGreaterThan(10);
  return result.error;
}

function expectAccepted(text: string, username?: string): StateDoc {
  const result = username === undefined ? parse(text) : parse(text, { username });
  if (!result.ok) throw new Error(`expected a valid document, got: ${result.error}`);
  return result.doc;
}

function sessionAt(doc: Record<string, unknown>, index: number): Record<string, unknown> {
  return (doc["history"] as Record<string, unknown>[])[index] as Record<string, unknown>;
}

function exerciseAt(doc: Record<string, unknown>, session: number, index: number): Record<string, unknown> {
  return (sessionAt(doc, session)["exercises"] as Record<string, unknown>[])[index] as Record<string, unknown>;
}

describe("round trip on the mid-program fixture", () => {
  it("serialises and parses back to a deeply equal document", () => {
    expect(expectAccepted(serialise(midProgram))).toEqual(midProgram);
  });

  it("is stable: re-serialising a parsed document produces identical text", () => {
    const first = serialise(midProgram);
    const second = serialise(expectAccepted(first));
    expect(second).toBe(first);
  });

  it("key order does not depend on how the object was built", () => {
    const reordered = {
      settings: midProgram.settings,
      history: midProgram.history,
      sessionsDone: {
        pull: midProgram.sessionsDone.pull,
        core: midProgram.sessionsDone.core,
        hinge: midProgram.sessionsDone.hinge,
        squat: midProgram.sessionsDone.squat,
        push: midProgram.sessionsDone.push,
      },
      cyclePosition: midProgram.cyclePosition,
      username: midProgram.username,
      schemaVersion: midProgram.schemaVersion,
    } as StateDoc;
    expect(serialise(reordered)).toBe(serialise(midProgram));
  });

  it("round-trips an empty document", () => {
    const fresh = emptyDoc("alice");
    expect(expectAccepted(serialise(fresh))).toEqual(fresh);
  });

  it("round-trips configured sync settings", () => {
    const withSync: StateDoc = {
      ...midProgram,
      settings: { ...midProgram.settings, sync: { baseUrl: "https://x.example/s", secret: "shh" } },
    };
    expect(expectAccepted(serialise(withSync))).toEqual(withSync);
  });

  it("round-trips a document whose history has been pruned by hand", () => {
    const pruned: StateDoc = { ...midProgram, history: midProgram.history.slice(-1) };
    const doc = expectAccepted(serialise(pruned));
    expect(doc.sessionsDone).toEqual(midProgram.sessionsDone);
    expect(doc.history).toHaveLength(1);
  });

  it("round-trips a counter far past the top of its ladder", () => {
    const veteran: StateDoc = {
      ...midProgram,
      sessionsDone: { ...midProgram.sessionsDone, core: 4000 },
    };
    expect(expectAccepted(serialise(veteran)).sessionsDone.core).toBe(4000);
  });
});

describe("serialised form", () => {
  const text = serialise(midProgram);

  it("is valid JSON and ends with a newline", () => {
    expect(() => JSON.parse(text)).not.toThrow();
    expect(text.endsWith("\n")).toBe(true);
  });

  it("leads with who and where, and puts history last", () => {
    const lines = text.split("\n");
    expect(lines[1]).toContain('"schemaVersion"');
    expect(lines[2]).toContain('"username"');
    expect(lines[3]).toContain('"cyclePosition"');
    expect(text.indexOf('"history"')).toBeGreaterThan(text.indexOf('"sessionsDone"'));
    expect(text.indexOf('"history"')).toBeGreaterThan(text.indexOf('"settings"'));
  });

  it("puts the whole of the mutable state on one line", () => {
    expect(text).toContain('"sessionsDone": { "push": 44, "squat": 31, "hinge": 29, "core": 90, "pull": 90 },');
  });

  it("keeps each exercise record on one line, so history stays scannable", () => {
    expect(text).toContain('{ "pattern": "push", "rungId": "push-05-full-3s-down", "sets": 3, "targetValue": 8 }');
  });

  it("carries none of the fields v3 deleted", () => {
    for (const gone of [
      "effort",
      "actualValue",
      "ladders",
      "rungIndex",
      "cleanAtMax",
      "missedStreak",
      "sessionsCompleted",
      "soundEnabled",
      "voiceEnabled",
      "skipWarmupByDefault",
      '"day"',
    ]) {
      expect(text, gone).not.toContain(gone);
    }
  });

  it("is small enough that localStorage is not a constraint", () => {
    const perSession = text.length / midProgram.history.length;
    expect(perSession * 1800).toBeLessThan(1_000_000);
  });
});

describe("parse rejects malformed input", () => {
  it("non-string input", () => {
    expectRejected(undefined, "expected the document as text");
    expectRejected(null, "expected the document as text");
    expectRejected(42, "expected the document as text");
    expectRejected({ schemaVersion: 3 }, "expected the document as text");
  });

  it("empty or whitespace-only text", () => {
    expectRejected("", "empty");
    expectRejected("   \n  ", "empty");
  });

  it("a truncated file", () => {
    expectRejected(serialise(midProgram).slice(0, 200), "not valid JSON");
  });

  it("a stray trailing comma, the classic hand-edit slip", () => {
    expectRejected('{ "schemaVersion": 3, }', "not valid JSON");
  });

  it("JSON that is not an object", () => {
    expectRejected("[]", "must be a JSON object");
    expectRejected('"a string"', "must be a JSON object");
    expectRejected("null", "must be a JSON object");
    expectRejected("12", "must be a JSON object");
  });

  it("an unrelated JSON file", () => {
    const error = expectRejected(
      '{ "name": "some-package", "version": "1.0.0" }',
      "schemaVersion",
      "probably not a state document",
    );
    expect(error).not.toContain("history");
  });

  it("a missing, non-integer or zero schemaVersion", () => {
    expectRejected(
      corrupt((d) => delete d["schemaVersion"]),
      "schemaVersion",
      "missing",
    );
    expectRejected(
      corrupt((d) => (d["schemaVersion"] = 0)),
      "schemaVersion",
    );
    expectRejected(
      corrupt((d) => (d["schemaVersion"] = 2.5)),
      "schemaVersion",
    );
    expectRejected(
      corrupt((d) => (d["schemaVersion"] = "3")),
      "schemaVersion",
      '"3"',
    );
  });

  it("a document from a newer build, without misreading it", () => {
    const future = CURRENT_SCHEMA_VERSION + 1;
    const error = expectRejected(
      corrupt((d) => (d["schemaVersion"] = future)),
      "newer version of the app",
    );
    expect(error).toContain("Update the app");
    expect(error).toContain(`version ${future}`);
  });

  it("a missing or misspelled username", () => {
    expectRejected(
      corrupt((d) => delete d["username"]),
      "username",
      "missing",
    );
    expectRejected(
      corrupt((d) => (d["username"] = "Alice")),
      "username",
      "lowercase",
    );
    expectRejected(
      corrupt((d) => (d["username"] = "")),
      "username",
    );
    expectRejected(
      corrupt((d) => (d["username"] = "a".repeat(USERNAME_MAX_LENGTH + 1))),
      "username",
    );
    expectRejected(
      corrupt((d) => (d["username"] = 42)),
      "username",
      "expected a string",
    );
  });

  it("a missing counter", () => {
    expectRejected(
      corrupt((d) => delete (d["sessionsDone"] as Record<string, unknown>)["hinge"]),
      "sessionsDone.hinge",
      "missing",
    );
  });

  it("sessionsDone that is not an object", () => {
    expectRejected(
      corrupt((d) => (d["sessionsDone"] = [])),
      "sessionsDone",
      "expected an object",
    );
    expectRejected(
      corrupt((d) => delete d["sessionsDone"]),
      "sessionsDone",
      "missing",
    );
  });

  it("a negative or fractional counter", () => {
    expectRejected(
      corrupt((d) => ((d["sessionsDone"] as Record<string, unknown>)["push"] = -1)),
      "sessionsDone.push",
      ">= 0",
    );
    expectRejected(
      corrupt((d) => ((d["sessionsDone"] as Record<string, unknown>)["core"] = 2.5)),
      "sessionsDone.core",
      "whole number",
    );
    expectRejected(
      corrupt((d) => ((d["sessionsDone"] as Record<string, unknown>)["pull"] = null)),
      "sessionsDone.pull",
    );
  });

  it("an unknown key inside sessionsDone", () => {
    expectRejected(
      corrupt((d) => ((d["sessionsDone"] as Record<string, unknown>)["pushup"] = 2)),
      "sessionsDone.pushup",
      "unknown field",
    );
  });

  it("history that is not an array", () => {
    expectRejected(
      corrupt((d) => (d["history"] = {})),
      "history",
      "expected an array",
    );
    expectRejected(
      corrupt((d) => delete d["history"]),
      "history",
      "missing",
    );
  });

  it("a history entry that is not an object", () => {
    expectRejected(
      corrupt((d) => ((d["history"] as unknown[])[1] = "a session")),
      "history[1]",
      "expected an object",
    );
  });

  it("a bad variant", () => {
    expectRejected(
      corrupt((d) => (sessionAt(d, 1)["variant"] = "brutal")),
      "history[1].variant",
      '"easy", "medium" or "hard"',
    );
    expectRejected(
      corrupt((d) => delete sessionAt(d, 1)["variant"]),
      "history[1].variant",
    );
  });

  it("a bad position", () => {
    expectRejected(
      corrupt((d) => (sessionAt(d, 0)["position"] = -1)),
      "history[0].position",
      ">= 0",
    );
    expectRejected(
      corrupt((d) => (sessionAt(d, 0)["position"] = "A")),
      "history[0].position",
      "whole number",
    );
  });

  it("a completedAt that is not an ISO instant", () => {
    expectRejected(
      corrupt((d) => (sessionAt(d, 0)["completedAt"] = "last tuesday")),
      "history[0].completedAt",
      "ISO-8601",
    );
    expectRejected(
      corrupt((d) => (sessionAt(d, 0)["completedAt"] = "2026-13-45T99:00:00.000Z")),
      "history[0].completedAt",
    );
  });

  it("a bad pattern or rungId inside an exercise", () => {
    expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["pattern"] = "bench")),
      "history[0].exercises[0].pattern",
      "push, squat, hinge, core, pull",
    );
    expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["rungId"] = "pushup-3")),
      "history[0].exercises[0].rungId",
      "push-04-full",
    );
    expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["rungId"] = "push-")),
      "history[0].exercises[0].rungId",
    );
  });

  it("a v2 set array left in place of a set count", () => {
    expectRejected(
      corrupt(
        (d) =>
          (exerciseAt(d, 0, 0)["sets"] = [
            { targetValue: 8, actualValue: 8 },
            { targetValue: 8, actualValue: 7 },
          ]),
      ),
      "history[0].exercises[0].sets",
      "whole number",
    );
  });

  it("an exercise recorded as zero sets", () => {
    expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["sets"] = 0)),
      "history[0].exercises[0].sets",
      ">= 1",
    );
  });

  it("a missing or non-numeric targetValue", () => {
    expectRejected(
      corrupt((d) => delete exerciseAt(d, 0, 1)["targetValue"]),
      "history[0].exercises[1].targetValue",
      "missing",
    );
    expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 1)["targetValue"] = "eight")),
      "history[0].exercises[1].targetValue",
      "expected a number",
    );
  });

  it("an effort field hand-typed into a v3 document", () => {
    expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["effort"] = "hard")),
      "history[0].exercises[0].effort",
      "unknown field",
    );
  });

  it("every settings field, when missing or mistyped", () => {
    const settings = (d: Record<string, unknown>): Record<string, unknown> => d["settings"] as Record<string, unknown>;

    expectRejected(
      corrupt((d) => (settings(d)["persistGranted"] = "granted")),
      "settings.persistGranted",
      "not requested yet",
    );
    expectRejected(
      corrupt((d) => delete settings(d)["persistGranted"]),
      "settings.persistGranted",
    );
    expectRejected(
      corrupt((d) => delete settings(d)["sync"]),
      "settings.sync",
      "missing",
    );
    expectRejected(
      corrupt((d) => delete d["settings"]),
      "settings",
      "missing",
    );
  });

  it("a v2 settings field left behind", () => {
    expectRejected(
      corrupt((d) => ((d["settings"] as Record<string, unknown>)["soundEnabled"] = true)),
      "settings.soundEnabled",
      "unknown field",
    );
  });

  it("half-configured sync settings", () => {
    expectRejected(
      corrupt((d) => ((d["settings"] as Record<string, unknown>)["sync"] = { baseUrl: "https://x" })),
      "settings.sync.secret",
      "missing",
    );
    expectRejected(
      corrupt((d) => ((d["settings"] as Record<string, unknown>)["sync"] = { baseUrl: 5, secret: "x" })),
      "settings.sync.baseUrl",
      "expected a string",
    );
  });

  it("a negative or fractional cyclePosition", () => {
    expectRejected(
      corrupt((d) => (d["cyclePosition"] = -1)),
      "cyclePosition",
    );
    expectRejected(
      corrupt((d) => (d["cyclePosition"] = 1.5)),
      "cyclePosition",
      "whole number",
    );
  });

  it("a misspelled top-level key, and says what it probably meant", () => {
    const error = expectRejected(
      corrupt((d) => {
        d["sessionsdone"] = d["sessionsDone"];
        delete d["sessionsDone"];
      }),
      "sessionsdone",
      'did you mean "sessionsDone"',
    );
    expect(error).toContain("sessionsDone: expected an object");
  });

  it("an unrecognised top-level key", () => {
    expectRejected(
      corrupt((d) => (d["streak"] = 12)),
      "streak",
      "unknown field",
    );
  });

  it("reports several problems at once, because a hand-edit rarely breaks one thing", () => {
    const error = expectRejected(
      corrupt((d) => {
        d["cyclePosition"] = null;
        d["username"] = "NOPE";
        (d["sessionsDone"] as Record<string, unknown>)["squat"] = "nine";
      }),
      "problems in the state document",
    );
    expect(error).toContain("cyclePosition");
    expect(error).toContain("username");
    expect(error).toContain("sessionsDone.squat");
  });
});

describe("parse is lenient exactly where it should be", () => {
  it("allows a hand-written note under an underscore key, and drops it", () => {
    const doc = expectAccepted(
      corrupt((d) => {
        d["_note"] = "bumped push by hand on 2026-07-20";
      }),
    );
    expect(doc).toEqual(midProgram);
    expect(serialise(doc)).not.toContain("_note");
  });

  it("accepts a rungId from an older content revision", () => {
    const doc = expectAccepted(corrupt((d) => (exerciseAt(d, 0, 0)["rungId"] = "push-99-retired-variant")));
    expect(doc.history[0]?.exercises[0]?.rungId).toBe("push-99-retired-variant");
  });

  it("accepts an empty history", () => {
    expect(expectAccepted(corrupt((d) => (d["history"] = []))).history).toEqual([]);
  });

  it("accepts a session with no exercises, which is what a hand-pruned cardio day looks like", () => {
    const doc = expectAccepted(corrupt((d) => (sessionAt(d, 2)["exercises"] = [])));
    expect(doc.history[2]?.exercises).toEqual([]);
  });

  it("accepts a target above any ladder maximum", () => {
    const doc = expectAccepted(corrupt((d) => (exerciseAt(d, 0, 0)["targetValue"] = 200)));
    expect(doc.history[0]?.exercises[0]?.targetValue).toBe(200);
  });
});

describe("parse never throws", () => {
  it("on every prefix of a valid document", () => {
    const full = serialise(midProgram);
    for (let end = 0; end < full.length; end += 7) {
      const prefix = full.slice(0, end);
      let result: ParseResult | undefined;
      expect(() => {
        result = parse(prefix);
      }).not.toThrow();
      if (prefix.trim() !== full.trim()) expect(result?.ok).toBe(false);
    }
    expect(parse(full).ok).toBe(true);
  });

  it("on hostile and degenerate input", () => {
    const inputs: unknown[] = [
      "{}",
      '{"schemaVersion":3}',
      "[[[[[[[[[[]]]]]]]]]]",
      '{"schemaVersion":3,"sessionsDone":{"push":{"push":1}}}',
      '{"__proto__":{"polluted":true},"schemaVersion":3}',
      '{"schemaVersion":2,"history":[[[]]]}',
      " ",
      Number.NaN,
      Symbol("nope"),
      () => "not text",
      new Map(),
      Object.create(null),
    ];
    for (const input of inputs) {
      expect(() => parse(input)).not.toThrow();
      expect(parse(input).ok).toBe(false);
    }
    expect(({} as Record<string, unknown>)["polluted"]).toBeUndefined();
  });
});

describe("emptyDoc", () => {
  const fresh = emptyDoc("alice");

  it("starts every counter at zero, which is the whole of a fresh document", () => {
    for (const pattern of PATTERNS) {
      expect(fresh.sessionsDone[pattern], pattern).toBe(0);
    }
    expect(fresh.history).toEqual([]);
    expect(fresh.cyclePosition).toBe(0);
  });

  it("belongs to the username it was asked for", () => {
    expect(fresh.username).toBe("alice");
    expect(emptyDoc("bob").username).toBe("bob");
  });

  it("has not asked about persistence yet, and has no sync configured", () => {
    expect(fresh.settings.persistGranted).toBeNull();
    expect(fresh.settings.sync).toBeNull();
  });

  it("is itself a valid document", () => {
    expect(parse(serialise(fresh)).ok).toBe(true);
  });
});

function v2Sets(count: number, target: number): Record<string, number>[] {
  return Array.from({ length: count }, (_, i) => ({
    targetValue: target,
    actualValue: i === count - 1 ? target - 1 : target,
  }));
}

function v2Exercise(pattern: Pattern, rungId: string, sets: number, target: number): Record<string, unknown> {
  return { pattern, rungId, sets: v2Sets(sets, target) };
}

const V2_DAILY_BLOCK = [v2Exercise("core", "core-03-front-plank", 2, 35), v2Exercise("pull", "pull-02-prone-t", 2, 22)];

function v2Session(day: string, at: string, own: Record<string, unknown>[]): Record<string, unknown> {
  return { completedAt: at, day, exercises: [...own, ...V2_DAILY_BLOCK] };
}

const V2_HISTORY: Record<string, unknown>[] = [
  v2Session("A", "2026-06-01T07:05:00.000Z", [v2Exercise("push", "push-04-full", 3, 7)]),
  v2Session("B", "2026-06-02T07:11:00.000Z", [
    v2Exercise("squat", "squat-03-full", 3, 9),
    v2Exercise("hinge", "hinge-03-single-leg-heel-near", 3, 6),
  ]),
  v2Session("D", "2026-06-03T18:40:00.000Z", []),
  v2Session("A", "2026-06-04T07:02:00.000Z", [v2Exercise("push", "push-04-full", 3, 8)]),
  v2Session("B", "2026-06-05T07:20:00.000Z", [v2Exercise("squat", "squat-03-full", 3, 10)]),
  v2Session("D", "2026-06-06T19:02:00.000Z", []),
  v2Session("A", "2026-06-07T07:00:00.000Z", [v2Exercise("push", "push-04-full", 3, 8)]),
  v2Session("B", "2026-06-08T07:14:00.000Z", [
    v2Exercise("squat", "squat-03-full", 3, 10),
    v2Exercise("hinge", "hinge-03-single-leg-heel-near", 2, 7),
  ]),
  v2Session("C", "2026-06-09T07:33:00.000Z", []),
];

function v2Doc(): JsonObject {
  return {
    schemaVersion: 2,
    sessionsCompleted: 9,
    cyclePosition: 4,
    ladders: {
      push: { rungIndex: 4, target: 8, cleanAtMax: 1, missedStreak: 0 },
      squat: { rungIndex: 3, target: 10, cleanAtMax: 2, missedStreak: 0 },
      hinge: { rungIndex: 3, target: 7, cleanAtMax: 0, missedStreak: 1 },
      core: { rungIndex: 2, target: 35, cleanAtMax: 0, missedStreak: 0 },
      pull: { rungIndex: 2, target: 22, cleanAtMax: 3, missedStreak: 0 },
    },
    settings: {
      soundEnabled: true,
      voiceEnabled: false,
      skipWarmupByDefault: true,
      persistGranted: true,
      sync: { baseUrl: "http://127.0.0.1:8787", secret: "shared" },
    },
    history: structuredClone(V2_HISTORY),
  };
}

function v1Doc(): JsonObject {
  const V1_EFFORTS = ["easy", "ok", "hard"] as const;
  const raw = v2Doc() as Record<string, unknown>;
  let n = 0;
  raw["schemaVersion"] = 1;
  for (const session of raw["history"] as Record<string, unknown>[]) {
    for (const exercise of session["exercises"] as Record<string, unknown>[]) {
      exercise["effort"] = V1_EFFORTS[n % V1_EFFORTS.length];
      n += 1;
    }
  }
  return raw;
}

function v4Doc(): JsonObject {
  const raw = JSON.parse(serialise(midProgram)) as Record<string, unknown>;
  raw["schemaVersion"] = 4;
  raw["sessionsDone"] = { ...(raw["sessionsDone"] as Record<string, number>), push: 30 };
  return raw;
}

function v3Doc(): JsonObject {
  return { ...v4Doc(), schemaVersion: 3 };
}

function appearances(pattern: Pattern): number {
  return V2_HISTORY.filter((session) =>
    (session["exercises"] as Record<string, unknown>[]).some((e) => e["pattern"] === pattern),
  ).length;
}

describe("migrate", () => {
  it("is the identity for the current version", () => {
    const raw = mutableDoc();
    const result = migrate(raw, CURRENT_SCHEMA_VERSION);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBe(raw);
  });

  it("refuses a version it has no path from, rather than guessing", () => {
    const result = migrate(mutableDoc(), 0);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("no migration from version 0");
  });

  it("does not mutate the document it was handed", () => {
    const raw = v2Doc() as Record<string, unknown>;
    migrate(raw, 2);
    expect(raw["ladders"]).toBeDefined();
    expect(raw["sessionsCompleted"]).toBe(9);
    const first = (raw["history"] as Record<string, unknown>[])[0] as Record<string, unknown>;
    expect(first["day"]).toBe("A");
    expect(Array.isArray((first["exercises"] as Record<string, unknown>[])[0]?.["sets"])).toBe(true);
  });

  it("leaves a malformed history to the validator rather than throwing on it", () => {
    for (const history of [undefined, null, 42, "nope", {}, [null], [{ exercises: 7 }], [[]]]) {
      for (const from of [1, 2]) {
        const result = migrate({ schemaVersion: from, history }, from);
        expect(result.ok, `${from}: ${JSON.stringify(history)}`).toBe(true);
      }
    }
  });

  it("has a step for v3, and that step returns the document it was handed", () => {
    const raw = { ...v3Doc(), sessionsDone: { push: 13, squat: 31, hinge: 29, core: 90, pull: 90 } };
    const result = migrate(raw, 3);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBe(raw);
  });

  it("counts a pattern recorded twice in one session once", () => {
    const result = migrate(
      {
        schemaVersion: 2,
        history: [
          {
            completedAt: "2026-06-01T07:05:00.000Z",
            day: "A",
            exercises: [v2Exercise("push", "push-04-full", 3, 7), v2Exercise("push", "push-04-full", 3, 7)],
          },
        ],
      },
      2,
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect((result.value["sessionsDone"] as Record<string, number>)["push"]).toBe(1);
  });
});

describe("a v2 document migrates to v5", () => {
  const doc = expectAccepted(JSON.stringify(v2Doc(), null, 2), "dana");

  it("reconstructs every counter from the history, not from the rung indices", () => {
    for (const pattern of PATTERNS) {
      expect(doc.sessionsDone[pattern], pattern).toBe(appearances(pattern));
    }
    expect(doc.sessionsDone).toEqual({ push: 3, squat: 3, hinge: 2, core: 9, pull: 9 });
  });

  it("ignores the v2 rung indices completely", () => {
    const serialised = serialise(doc);
    expect(serialised).not.toContain("rungIndex");
    expect(serialised).not.toContain("cleanAtMax");
    expect(serialised).not.toContain("missedStreak");
    expect(doc.sessionsDone.push).toBe(3);
  });

  it("collapses each set array to its measured length", () => {
    const sets = doc.history.flatMap((session) => session.exercises.map((e) => `${e.pattern}:${e.sets}`));
    expect(sets).toContain("push:3");
    expect(sets).toContain("core:2");
    expect(sets).toContain("hinge:2");
    expect(sets).toContain("hinge:3");
    expect(new Set(doc.history.flatMap((s) => s.exercises.map((e) => e.sets)))).toEqual(new Set([2, 3]));
  });

  it("keeps what was prescribed and discards what was achieved", () => {
    expect(doc.history[0]?.exercises[0]).toEqual({
      pattern: "push",
      rungId: "push-04-full",
      sets: 3,
      targetValue: 7,
    });
    expect(serialise(doc)).not.toContain("actualValue");
  });

  it("numbers historical sessions by their index in history, modulo the rotation", () => {
    expect(doc.history.map((s) => s.position)).toEqual([0, 1, 2, 0, 1, 2, 0, 1, 2]);
  });

  it("defaults every historical session to the medium variant", () => {
    expect(doc.history.every((s) => s.variant === "medium")).toBe(true);
  });

  it("takes the username from the caller, because a v2 document has none", () => {
    expect(doc.username).toBe("dana");
  });

  it("falls back to a documented constant when the caller does not say", () => {
    expect(expectAccepted(JSON.stringify(v2Doc())).username).toBe(LEGACY_USERNAME);
    expect(LEGACY_USERNAME).toBe("local");
  });

  it("drops the retired settings and keeps the rest", () => {
    expect(doc.settings).toEqual({
      persistGranted: true,
      sync: { baseUrl: "http://127.0.0.1:8787", secret: "shared" },
    });
  });

  it("carries cyclePosition over unchanged", () => {
    expect(doc.cyclePosition).toBe(4);
  });

  it("re-serialises as clean v5 that loads again", () => {
    const text = serialise(doc);
    expect(text).toContain(`"schemaVersion": ${CURRENT_SCHEMA_VERSION}`);
    expect(expectAccepted(text)).toEqual(doc);
  });

  it("adds no logs, because a v2 document has no answer to add", () => {
    for (const session of doc.history) {
      for (const exercise of session.exercises) {
        expect("logged" in exercise, JSON.stringify(exercise)).toBe(false);
      }
    }
    expect(serialise(doc)).not.toContain("logged");
  });

  it("refuses a v2 document that is broken for reasons other than its version", () => {
    const broken = v2Doc() as Record<string, unknown>;
    (broken["history"] as Record<string, unknown>[])[3]!["completedAt"] = "thursday";
    expectRejected(JSON.stringify(broken), "history[3].completedAt");
  });
});

describe("a v1 document migrates all the way to v5 in one call", () => {
  it("composes all four steps rather than needing a v1→v5 shortcut", () => {
    const v5 = expectAccepted(JSON.stringify(v1Doc(), null, 2), "dana");
    expect(v5).toEqual(expectAccepted(JSON.stringify(v2Doc(), null, 2), "dana"));
    expect(serialise(v5)).not.toContain("effort");
    expect(v5.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
  });

  it("runs one step at a time, so each step only knows its own version", () => {
    const once = migrate(v1Doc(), 1);
    expect(once.ok).toBe(true);
    if (!once.ok) throw new Error("unreachable");
    expect(JSON.stringify(once.value)).not.toContain("effort");
    expect(once.value["ladders"]).toBeUndefined();
    expect(once.value["sessionsDone"]).toBeDefined();
  });
});

describe("a v3 document migrates to v5", () => {
  it("is accepted and re-stamped rather than refused", () => {
    const doc = expectAccepted(JSON.stringify(v3Doc(), null, 2));
    expect(doc.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
  });

  it("changes nothing else at all", () => {
    expect(expectAccepted(JSON.stringify(v3Doc(), null, 2))).toEqual(midProgram);
  });

  it("does not invent an empty log for a document that has no answer", () => {
    const doc = expectAccepted(JSON.stringify(v3Doc(), null, 2));
    for (const session of doc.history) {
      for (const exercise of session.exercises) {
        expect("logged" in exercise).toBe(false);
      }
    }
  });

  it("passes a hand-typed log through to the validator rather than stripping it", () => {
    const raw = v3Doc() as Record<string, unknown>;
    exerciseAt(raw, 0, 0)["logged"] = [8, 8, 6];
    expect(expectAccepted(JSON.stringify(raw)).history[0]?.exercises[0]?.logged).toEqual([8, 8, 6]);

    const bent = v3Doc() as Record<string, unknown>;
    exerciseAt(bent, 0, 0)["logged"] = [8, -1];
    expectRejected(JSON.stringify(bent), "history[0].exercises[0].logged[1]");
  });

  it("refuses a v3 document that is broken for reasons other than its version", () => {
    const broken = v3Doc() as Record<string, unknown>;
    sessionAt(broken, 1)["variant"] = "brutal";
    expectRejected(JSON.stringify(broken), "history[1].variant");
  });
});

describe("every schema this build has ever written reaches v5 and settles there", () => {
  const fixtures: readonly (readonly [number, () => JsonObject])[] = [
    [1, v1Doc],
    [2, v2Doc],
    [3, v3Doc],
    [4, v4Doc],
  ];

  for (const [version, build] of fixtures) {
    it(`a v${version} document migrates and then round-trips stably`, () => {
      const doc = expectAccepted(JSON.stringify(build(), null, 2), "dana");
      expect(doc.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);

      const once = serialise(doc);
      const twice = serialise(expectAccepted(once));
      expect(twice).toBe(once);
      expect(expectAccepted(twice)).toEqual(doc);

      expect(expectAccepted(once).sessionsDone).toEqual(doc.sessionsDone);
    });
  }
});

const INSERTED: Readonly<Partial<Record<Pattern, string>>> = {
  push: "push-03a-3s-down-knee-press",
  hinge: "hinge-04a-sliding-curl-half-range",
  squat: "squat-05a-split-hand-on-wall",
};

function v4RungIdAt(pattern: Pattern, sessionsDone: number): string {
  const ladder = LADDERS[pattern];
  const ids = ladder.rungs.map((r) => r.id).filter((id) => id !== INSERTED[pattern]);
  const climbed = Math.floor(sessionsDone / ladder.sessionsPerRung);
  return ids[Math.min(ladder.startRungIndex + climbed, ids.length - 1)]!;
}

function rungIdAt(pattern: Pattern, sessionsDone: number): string {
  return getRung(pattern, rungIndexAt(pattern, sessionsDone)).id;
}

function v4Text(counts: Partial<Record<Pattern, unknown>>): string {
  const raw = JSON.parse(serialise(emptyDoc("alice"))) as Record<string, unknown>;
  raw["schemaVersion"] = 4;
  raw["sessionsDone"] = { ...(raw["sessionsDone"] as Record<string, unknown>), ...counts };
  return JSON.stringify(raw, null, 2);
}

describe("a v4 document migrates to v5 and stays on the same exercise", () => {
  const edges: readonly {
    readonly pattern: Pattern;
    readonly before: number;
    readonly beforeRung: string;
    readonly past: number;
    readonly pastRung: string;
  }[] = [
    { pattern: "push", before: 13, beforeRung: "push-03-knees", past: 14, pastRung: "push-04-full" },
    {
      pattern: "hinge",
      before: 41,
      beforeRung: "hinge-04-single-leg-heel-far",
      past: 42,
      pastRung: "hinge-05-sliding-leg-curl",
    },
    {
      pattern: "squat",
      before: 55,
      beforeRung: "squat-05-heels-elevated",
      past: 56,
      pastRung: "squat-06-split",
    },
  ];

  for (const { pattern, before, beforeRung, past, pastRung } of edges) {
    describe(`${pattern}`, () => {
      it(`just past the insertion (${past}), it loads as v5 still on ${pastRung}`, () => {
        expect(v4RungIdAt(pattern, past)).toBe(pastRung);
        const doc = expectAccepted(v4Text({ [pattern]: past }));
        expect(doc.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
        expect(doc.sessionsDone[pattern]).toBe(past + 14);
        expect(rungIdAt(pattern, doc.sessionsDone[pattern])).toBe(pastRung);
        expect(targetAt(pattern, doc.sessionsDone[pattern])).toBe(5);
        expect(rungIdAt(pattern, past)).toBe(INSERTED[pattern]);
      });

      it(`just before it (${before}), it loads unchanged and still on ${beforeRung}`, () => {
        expect(v4RungIdAt(pattern, before)).toBe(beforeRung);
        const doc = expectAccepted(v4Text({ [pattern]: before }));
        expect(doc.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
        expect(doc.sessionsDone[pattern]).toBe(before);
        expect(rungIdAt(pattern, before)).toBe(beforeRung);
        expect(targetAt(pattern, before)).toBe(12);
        expect(rungIdAt(pattern, before + 1)).toBe(INSERTED[pattern]);
      });
    });
  }

  it("keeps every count on the same rung at the same point in it, on every ladder", () => {
    for (const pattern of PATTERNS) {
      const per = LADDERS[pattern].sessionsPerRung;
      for (let count = 0; count <= 400; count += 1) {
        const migrated = expectAccepted(v4Text({ [pattern]: count })).sessionsDone[pattern];
        const label = `${pattern} at ${count}`;
        expect(rungIdAt(pattern, migrated), label).toBe(v4RungIdAt(pattern, count));
        expect([0, per], label).toContain(migrated - count);
        expect(migrated % per, label).toBe(count % per);
      }
    }
  });

  it("moves each ladder on its own counter, and never core or pull", () => {
    const doc = expectAccepted(v4Text({ push: 14, squat: 55, hinge: 42, core: 300, pull: 7 }));
    expect(doc.sessionsDone).toEqual({ push: 28, squat: 55, hinge: 56, core: 300, pull: 7 });
  });

  it("leaves history alone, because each record stores its rung id", () => {
    const doc = expectAccepted(JSON.stringify(v4Doc(), null, 2));
    expect(doc.history).toEqual(midProgram.history);
    expect(doc.sessionsDone).toEqual(midProgram.sessionsDone);
    expect(doc.history[0]?.exercises[0]?.rungId).toBe("push-05-full-3s-down");
    expect(rungIdAt("push", doc.sessionsDone.push)).toBe("push-05-full-3s-down");
  });

  it("never moves a v5 counter", () => {
    const text = serialise({
      ...emptyDoc("alice"),
      sessionsDone: { push: 14, squat: 56, hinge: 42, core: 0, pull: 0 },
    });
    const doc = expectAccepted(text);
    expect(doc.sessionsDone).toEqual({ push: 14, squat: 56, hinge: 42, core: 0, pull: 0 });
    expect(rungIdAt("push", 14)).toBe("push-03a-3s-down-knee-press");
    expect(serialise(doc)).toBe(text);
  });

  it("does not mutate the document it was handed", () => {
    const raw = JSON.parse(v4Text({ push: 14 })) as Record<string, unknown>;
    const result = migrate(raw, 4);
    expect((raw["sessionsDone"] as Record<string, number>)["push"]).toBe(14);
    if (result.ok) expect((result.value["sessionsDone"] as Record<string, number>)["push"]).toBe(28);
  });

  it("leaves a malformed counter to the validator rather than moving it", () => {
    for (const bad of [-14, 14.5, "14", null, true]) {
      const raw = JSON.parse(v4Text({ push: bad })) as JsonObject;
      const result = migrate(raw, 4);
      expect(result.ok, JSON.stringify(bad)).toBe(true);
      if (result.ok) {
        expect((result.value["sessionsDone"] as Record<string, unknown>)["push"]).toBe(bad);
      }
      expectRejected(JSON.stringify(raw), "sessionsDone.push");
    }
    for (const sessionsDone of [undefined, null, 42, "x", [14]]) {
      const result = migrate({ schemaVersion: 4, sessionsDone }, 4);
      expect(result.ok, JSON.stringify(sessionsDone)).toBe(true);
    }
  });
});

const LOGGED: StateDoc = {
  ...midProgram,
  history: midProgram.history.map((session, si) => ({
    ...session,
    exercises:
      si === 2
        ? session.exercises
        : session.exercises.map((exercise, ei) => ({
            ...exercise,
            logged: si === 0 && ei === 1 ? [27] : [0, 8, 7].slice(0, exercise.sets),
          })),
  })),
};

describe("logged round-trips", () => {
  it("survives serialise → parse → serialise unchanged", () => {
    const first = serialise(LOGGED);
    const doc = expectAccepted(first);
    expect(doc).toEqual(LOGGED);
    expect(serialise(doc)).toBe(first);
  });

  it("is written last on the exercise line, after the whole prescription", () => {
    expect(serialise(LOGGED)).toContain(
      '{ "pattern": "push", "rungId": "push-05-full-3s-down", "sets": 3, "targetValue": 8, "logged": [0, 8, 7] }',
    );
  });

  it("keeps absent and empty apart, because they are different facts", () => {
    const absent = midProgram.history[0]?.exercises[0];
    expect(absent && "logged" in absent).toBe(false);
    expect(serialise(midProgram)).not.toContain("logged");

    const empty: StateDoc = {
      ...midProgram,
      history: [
        {
          ...midProgram.history[0]!,
          exercises: [{ ...midProgram.history[0]!.exercises[0]!, logged: [] }],
        },
      ],
    };
    expect(serialise(empty)).toContain('"logged": []');
    const back = expectAccepted(serialise(empty));
    expect(back.history[0]?.exercises[0]?.logged).toEqual([]);
    expect(back).toEqual(empty);
  });

  it("accepts a shorter log than there were sets", () => {
    const doc = expectAccepted(corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = [8, 7])));
    expect(doc.history[0]?.exercises[0]?.logged).toEqual([8, 7]);
    expect(doc.history[0]?.exercises[0]?.sets).toBe(3);
  });

  it("accepts a zero and a log far above the target", () => {
    const doc = expectAccepted(corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = [0, 200, 8])));
    expect(doc.history[0]?.exercises[0]?.logged).toEqual([0, 200, 8]);
  });

  it("accepts a fractional log, because held time is not whole seconds", () => {
    const doc = expectAccepted(corrupt((d) => (exerciseAt(d, 0, 1)["logged"] = [27.5, 26])));
    expect(doc.history[0]?.exercises[1]?.logged).toEqual([27.5, 26]);
  });
});

describe("a hand-corrupted logged is refused, and the file is left alone", () => {
  it("longer than sets — the entry describes a set that was never prescribed", () => {
    const error = expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = [8, 8, 8, 8])),
      "history[0].exercises[0].logged",
      "at most 3 entries",
    );
    expect(error).toContain("Fewer is fine");
    expect(error).toContain("not logged");
  });

  it("longer than sets, when sets is 1 — the message stays grammatical", () => {
    expectRejected(
      corrupt((d) => {
        exerciseAt(d, 0, 0)["sets"] = 1;
        exerciseAt(d, 0, 0)["logged"] = [8, 8];
      }),
      "at most 1 entry,",
    );
  });

  it("a negative entry, reported by index", () => {
    expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = [8, -3, 7])),
      "history[0].exercises[0].logged[1]",
      ">= 0",
    );
  });

  it("a NaN, which JSON cannot even hold and arrives as null", () => {
    expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = [8, Number.NaN, 7])),
      "history[0].exercises[0].logged[1]",
      "expected a number",
    );
    expectRejected(
      serialise(midProgram).replace('"targetValue": 8 }', '"targetValue": 8, "logged": [NaN] }'),
      "not valid JSON",
    );
  });

  it("an Infinity, likewise", () => {
    expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = [Number.POSITIVE_INFINITY])),
      "history[0].exercises[0].logged[0]",
      "expected a number",
    );
  });

  it("not an array", () => {
    for (const wrong of [8, "8, 8, 7", { "0": 8 }, true]) {
      expectRejected(
        corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = wrong)),
        "history[0].exercises[0].logged",
        "expected an array",
      );
    }
  });

  it("null, which is what an explicitly blanked field looks like", () => {
    expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = null)),
      "history[0].exercises[0].logged",
      "expected an array",
    );
  });

  it("a hole, which is a null once it has been through JSON", () => {
    const sparse: unknown[] = [];
    sparse[0] = 8;
    sparse[2] = 7;
    expect(sparse).toHaveLength(3);
    expect(JSON.stringify(sparse)).toBe("[8,null,7]");
    expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = sparse)),
      "history[0].exercises[0].logged[1]",
      "null",
    );
  });

  it("a string entry among good ones", () => {
    expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = [8, "eight", 7])),
      "history[0].exercises[0].logged[1]",
      "expected a number",
    );
  });

  it("reports every bad entry, not just the first", () => {
    const error = expectRejected(
      corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = [-1, null, "x"])),
      "problems in the state document",
    );
    for (const index of [0, 1, 2]) {
      expect(error).toContain(`history[0].exercises[0].logged[${index}]`);
    }
  });

  it("says nothing about the length when sets is itself broken", () => {
    const error = expectRejected(
      corrupt((d) => {
        exerciseAt(d, 0, 0)["sets"] = "three";
        exerciseAt(d, 0, 0)["logged"] = [8, 8, 8, 8, 8];
      }),
      "history[0].exercises[0].sets",
    );
    expect(error).not.toContain("at most");
  });

  it("never throws, on any of it", () => {
    const shapes: unknown[] = [
      [],
      [8],
      -0,
      [-0],
      [[8]],
      [{ reps: 8 }],
      Array.from({ length: 5000 }, () => 8),
      "x".repeat(1000),
      { length: 3 },
    ];
    for (const shape of shapes) {
      const text = corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = shape));
      expect(() => parse(text), JSON.stringify(shape)?.slice(0, 40)).not.toThrow();
    }
  });
});

describe("the codec has no opinion about what a logged value means", () => {
  it("summarise reports nothing derived from logs", () => {
    expect(summarise(LOGGED)).toEqual(summarise(midProgram));
  });

  it("two documents differing only in their logs are equally valid", () => {
    const lowRungs = corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = [1, 1, 1]));
    const highRungs = corrupt((d) => (exerciseAt(d, 0, 0)["logged"] = [80, 80, 80]));
    expect(parse(lowRungs).ok).toBe(true);
    expect(parse(highRungs).ok).toBe(true);
  });
});

describe("summarise", () => {
  it("reports the facts needed to confirm a destructive import", () => {
    const summary = summarise(midProgram);
    expect(summary.username).toBe(midProgram.username);
    expect(summary.cyclePosition).toBe(midProgram.cyclePosition);
    expect(summary.historyLength).toBe(midProgram.history.length);
    expect(summary.lastSessionAt).toBe(midProgram.history.at(-1)?.completedAt);
    expect(summary.sessionsDone).toEqual(
      PATTERNS.map((pattern) => ({ pattern, sessions: midProgram.sessionsDone[pattern] })),
    );
  });

  it("handles a fresh document", () => {
    const summary = summarise(emptyDoc("alice"));
    expect(summary.historyLength).toBe(0);
    expect(summary.lastSessionAt).toBeNull();
    expect(summary.sessionsDone.every((entry) => entry.sessions === 0)).toBe(true);
  });
});

describe("the sync service accepts what serialise writes", () => {
  it("passes the shallow check, with the fields the receipt is built from", () => {
    expect(checkDocument(serialise(midProgram))).toEqual({
      ok: true,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      username: midProgram.username,
      historyLength: midProgram.history.length,
    });
  });

  it("passes for a fresh document and for a migrated v2 one", () => {
    expect(checkDocument(serialise(emptyDoc("alice")))).toMatchObject({
      ok: true,
      username: "alice",
      historyLength: 0,
    });
    const migrated = expectAccepted(JSON.stringify(v2Doc()), "dana");
    expect(checkDocument(serialise(migrated))).toMatchObject({
      ok: true,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      username: "dana",
      historyLength: 9,
    });
  });

  it("agrees with the service about which usernames are legal", () => {
    const cases = [
      "alice",
      "a",
      "0",
      "a.b-c_d",
      "local",
      "a".repeat(USERNAME_MAX_LENGTH),
      "",
      "Alice",
      ".hidden",
      "-dash",
      "_score",
      "a b",
      "a/b",
      "a".repeat(USERNAME_MAX_LENGTH + 1),
      "düsseldorf",
    ];
    for (const candidate of cases) {
      const doc = serialise({ ...emptyDoc("placeholder"), username: candidate });
      const serverSaysOk = (checkDocument(doc) as { ok: boolean }).ok;
      expect(isValidUsername(candidate), candidate).toBe(serverSaysOk);
      expect(parse(doc).ok, candidate).toBe(serverSaysOk);
    }
  });
});
