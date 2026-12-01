import { afterEach, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync, existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { basename, dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { RETENTION, openSnapshotStore } from "./db/store.ts";
import { DEFAULT_DB_DIR, DEFAULT_DB_FILE, PROJECT_ROOT } from "./config.ts";
import type { AddressInfo } from "node:net";
import type { SnapshotStore } from "./db/store.ts";
import { STATE_PATH } from "@sports-app/shared/api.ts";
import { checkDocument } from "./features/state/document.ts";
import { buildApp } from "./app.ts";
import { TIMEOUTS, createStateServer } from "./server.ts";
import type { StateServerConfig } from "./server.ts";
import { createTestAuth } from "./testing/auth-fixture.ts";

const SUBJECT = "alice";

let current: { testAuth: ReturnType<typeof createTestAuth>; cookie: string };

function present<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error("expected a stored snapshot");
  return value;
}

let cleanups: (() => void | Promise<void>)[] = [];

afterEach(async () => {
  const pending = cleanups;
  cleanups = [];
  for (const stop of pending.reverse()) await stop();
});

async function startService(options: { store?: SnapshotStore; retention?: number; maxBodyBytes?: number } = {}) {
  const root = mkdtempSync(join(tmpdir(), "sports-app-state-"));
  const file = join(root, "db", "app.db");
  const store =
    options.store ?? openSnapshotStore({ file, ...(options.retention ? { retention: options.retention } : {}) });

  const logs: string[] = [];
  const testAuth = createTestAuth(store);
  const server = createStateServer({
    store,
    accounts: testAuth.accounts,
    auth: testAuth.auth,
    log: (message) => logs.push(message),
    ...(options.maxBodyBytes ? { maxBodyBytes: options.maxBodyBytes } : {}),
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${address.port}`;

  cleanups.push(async () => {
    await new Promise<void>((resolve) => server.close(resolve));
    store.close();
    rmSync(root, { recursive: true, force: true });
  });

  current = { testAuth, cookie: await testAuth.cookieFor(SUBJECT) };

  return { root, file, dbDir: dirname(file), store, base, logs, testAuth };
}

function authorised(extra = {}) {
  return { cookie: current.cookie, ...extra };
}

async function startServiceProcess() {
  const root = mkdtempSync(join(tmpdir(), "sports-app-proc-"));
  const file = join(root, "db", "app.db");

  const child = spawn(process.execPath, [join(PROJECT_ROOT, "server", "src", "server.ts")], {
    env: {
      ...process.env,
      SPORTS_APP_PUBLIC_ORIGIN: "http://127.0.0.1:5173",
      SPORTS_APP_HOST: "127.0.0.1",
      SPORTS_APP_PORT: "0",
      SPORTS_APP_DB: file,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let output = "";
  const collect = (chunk: unknown) => {
    output += String(chunk);
  };
  child.stdout.on("data", collect);
  child.stderr.on("data", collect);

  const exited = new Promise((resolve) => child.once("exit", resolve));
  let stopped = false;
  const stop = async () => {
    if (stopped) return;
    stopped = true;
    child.kill("SIGTERM");
    await exited;
  };
  cleanups.push(async () => {
    await stop();
    rmSync(root, { recursive: true, force: true });
  });

  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`service did not start:\n${output}`)), 10_000);
    const check = () => {
      const match = /listening on http:\/\/127\.0\.0\.1:(\d+)/.exec(output);
      if (match === null) return;
      clearTimeout(timer);
      resolve(Number(match[1]));
    };
    child.stdout.on("data", check);
    child.once("exit", () => {
      clearTimeout(timer);
      reject(new Error(`service exited before listening:\n${output}`));
    });
    check();
  });

  return {
    base: `http://127.0.0.1:${port}`,
    dbDir: dirname(file),
    output: () => output,
    stop,
  };
}

function stateUrl(base: string) {
  return `${base}${STATE_PATH}`;
}

async function put(base: string, username: string | undefined, text: string, headers: Record<string, string> = {}) {
  return fetch(stateUrl(base), {
    method: "PUT",
    headers: {
      cookie: await current.testAuth.cookieFor(username ?? SUBJECT),
      "Content-Type": "application/json",
      ...headers,
    },
    body: text,
  });
}

async function get(base: string, username?: string) {
  return fetch(stateUrl(base), {
    headers: { cookie: await current.testAuth.cookieFor(username ?? SUBJECT) },
  });
}

function docText(username: string, sessions: number, overrides: { schemaVersion?: number; username?: string } = {}) {
  const done = { push: 0, squat: 0, hinge: 0, core: 0, pull: 0 };
  const history = Array.from(
    { length: sessions },
    (_, i) => `    { "completedAt": "2026-07-${String((i % 28) + 1).padStart(2, "0")}T06:00:00.000Z" }`,
  );
  const version = overrides.schemaVersion ?? 3;
  const name = "username" in overrides ? overrides.username : username;

  const lines = [
    "{",
    `  "schemaVersion": ${version},`,
    ...(name === undefined ? [] : [`  "username": ${JSON.stringify(name)},`]),
    `  "cyclePosition": ${sessions % 3},`,
    "",
    `  "sessionsDone": { ${Object.entries(done)
      .map(([k, v]) => `${JSON.stringify(k)}: ${v}`)
      .join(", ")} },`,
    "",
    '  "settings": {',
    '    "persistGranted": null,',
    '    "sync": null',
    "  },",
    "",
    history.length === 0 ? '  "history": []' : `  "history": [\n${history.join(",\n")}\n  ]`,
    "}",
    "",
  ];
  return lines.join("\n");
}

describe("database location", () => {
  it("defaults to db/app.db under the project root", () => {
    expect(basename(DEFAULT_DB_FILE)).toBe("app.db");
    expect(basename(dirname(DEFAULT_DB_FILE))).toBe("db");
    expect(DEFAULT_DB_DIR).toBe(join(PROJECT_ROOT, "db"));
  });

  it("creates the db/ directory and the file on first open", async () => {
    const service = await startService();
    expect(existsSync(service.file)).toBe(true);
    expect(basename(dirname(service.file))).toBe("db");
  });

  it("has db/ gitignored, because it holds real training history", () => {
    const gitignore = readFileSync(join(PROJECT_ROOT, ".gitignore"), "utf8");
    const lines = gitignore.split("\n").map((line) => line.trim());
    expect(lines).toContain("db/");
  });
});

describe("the session identifies a PERSON, which the shared secret never did", () => {
  it("rejects a request with no session at all", async () => {
    const { base } = await startService();
    const res = await fetch(`${base}${STATE_PATH}`);
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "unauthorized" });
  });

  it("rejects a session it does not recognise", async () => {
    const { base } = await startService();
    const res = await fetch(`${base}${STATE_PATH}`, {
      headers: { cookie: "sports_app_session=not-a-real-session" },
    });
    expect(res.status).toBe(401);
  });

  it("rejects an unauthorised PUT without writing anything", async () => {
    const { base, store } = await startService();
    const res = await fetch(`${base}${STATE_PATH}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: docText(SUBJECT, 1),
    });
    expect(res.status).toBe(401);
    expect(store.latest(SUBJECT)).toBeNull();
  });

  it("answers 401 before it validates anything, on every guarded route", async () => {
    const { base } = await startService();
    const res = await fetch(`${base}${STATE_PATH}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: "not json at all",
    });
    expect(res.status).toBe(401);
  });

  it("gives each session its own stream, with no way to name another", async () => {
    const { base, store } = await startService();

    expect((await put(base, "alice", docText("alice", 1))).status).toBe(200);
    expect((await put(base, "bob", docText("bob", 4))).status).toBe(200);

    const mine = await get(base, "alice");
    expect(JSON.parse(await mine.text()).username).toBe("alice");
    expect(store.latest("bob")).not.toBeNull();
  });

  it("ignores a ?user= that names somebody else", async () => {
    const { base } = await startService();
    await put(base, "bob", docText("bob", 3));

    const res = await fetch(`${base}${STATE_PATH}?user=bob`, {
      headers: { cookie: await current.testAuth.cookieFor("alice") },
    });
    expect(res.status).toBe(404);
  });

  it("refuses to construct without accounts", () => {
    expect(() => createStateServer({ store: openSnapshotStore({ file: ":memory:" }) } as StateServerConfig)).toThrow(
      /requires accounts/,
    );
  });
});

describe("GET /api/health", () => {
  it("answers with no secret at all", async () => {
    const { base } = await startService();
    const response = await fetch(`${base}/api/health`);
    expect(response.status).toBe(200);
    expect((await response.json()) as Record<string, unknown>).toEqual({ status: "ok" });
  });

  it("reads no database, and cannot be turned into an existence oracle", async () => {
    const exploding = {
      file: ":none:",
      retention: RETENTION,
      migrated: false,
      latest: () => {
        throw new Error("health must not read the database");
      },
      insert: () => {
        throw new Error("health must not write the database");
      },
      count: () => {
        throw new Error("health must not count rows");
      },
      ids: () => {
        throw new Error("health must not list rows");
      },
      usernames: () => {
        throw new Error("health must not list users");
      },
      close: () => {},
    };
    const { base } = await startService({ store: exploding as unknown as SnapshotStore });

    const response = await fetch(`${base}/api/health`);
    expect(response.status).toBe(200);

    const body = (await response.json()) as Record<string, unknown>;
    expect(Object.keys(body)).toEqual(["status"]);
    expect(body.status).toBe("ok");
  });

  it("rejects a write to it with 405 for a signed-in caller, and 401 for anyone else", async () => {
    const { base } = await startService();
    expect((await fetch(`${base}/api/health`, { method: "POST" })).status).toBe(401);

    const response = await fetch(`${base}/api/health`, { method: "POST", headers: authorised() });
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("GET, HEAD");
  });
});

describe("there is no login route any more", () => {
  it("answers 404 for the old login path, without consulting the session", async () => {
    const { base } = await startService();
    const res = await fetch(`${base}/api/login`, {
      method: "POST",
      headers: { ...authorised(), "Content-Type": "application/json" },
      body: JSON.stringify({ username: "alice", password: "hunter2" }),
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not found" });
  });

  it("never sees a password, so none can reach the log or the database", async () => {
    const { base, logs, file } = await startService();
    await fetch(`${base}/api/login`, {
      method: "POST",
      headers: { ...authorised(), "Content-Type": "application/json" },
      body: JSON.stringify({ username: "alice", password: "super-secret-value" }),
    });

    expect(logs.join("\n")).not.toContain("super-secret-value");
    const bytes = existsSync(file) ? readFileSync(file, "utf8") : "";
    expect(bytes).not.toContain("super-secret-value");
  });
});

describe("the real process prints nothing about a request but its own fixed line", () => {
  it("never puts a request line, a query, a header or a body on stdout or stderr", async () => {
    const SENTINEL = "sentinel-7f3e-should-never-be-printed";
    const service = await startServiceProcess();

    expect((await fetch(`${service.base}/api/health`)).status).toBe(200);
    const refused = await fetch(`${service.base}${STATE_PATH}?leak=${SENTINEL}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Leak": SENTINEL },
      body: JSON.stringify({ username: SENTINEL }),
    });
    expect(refused.status).toBe(401);
    expect(await refused.text()).not.toContain(SENTINEL);

    await service.stop();
    const printed = service.output();

    expect(printed).not.toContain(SENTINEL);
    expect(printed).not.toMatch(/incoming request|request completed|"reqId"|"req":/);
    expect(printed).not.toMatch(/api\/health/);

    expect(printed).toMatch(/listening on http/);
    expect(printed).toMatch(/sessions: cookie sports_app_session on Path=\/api; Sign in with Ward is off/);
  });
});

describe("routing and method handling", () => {
  it("still refuses any path that is not one of the two routes", async () => {
    const { base } = await startService();
    for (const path of ["/", "/api", "/api/nope", "/api/state/extra", "/api/login"]) {
      const response = await fetch(`${base}${path}`, { headers: authorised() });
      expect(response.status, path).toBe(404);
      expect((await response.json()) as Record<string, unknown>).toEqual({ error: "not found" });
    }
  });

  it("matches paths exactly, and gains no routes it was not given", async () => {
    const { base } = await startService();

    const head = await fetch(stateUrl(base), { method: "HEAD", headers: authorised() });
    expect(head.status).toBe(405);
    expect(head.headers.get("allow")).toBe("GET, PUT");

    expect((await fetch(`${base}${STATE_PATH}/`, { headers: authorised() })).status).toBe(404);
  });

  it("rejects an unsupported method on /api/state with 405 and an Allow header", async () => {
    const { base } = await startService();
    const response = await fetch(stateUrl(base), { method: "DELETE", headers: authorised() });
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("GET, PUT");
  });

  it("does not let an unauthorised caller tell 405 from 404", async () => {
    const { base } = await startService();
    const real = await fetch(stateUrl(base), { method: "DELETE" });
    const fake = await fetch(`${base}/api/definitely-not-a-route`, { method: "DELETE" });
    expect(real.status).toBe(401);
    expect(fake.status).toBe(401);
    expect(real.headers.get("allow")).toBeNull();
    expect(fake.headers.get("allow")).toBeNull();

    const signedIn = authorised();
    expect((await fetch(stateUrl(base), { method: "DELETE", headers: signedIn })).status).toBe(405);
    expect((await fetch(`${base}/api/definitely-not-a-route`, { method: "DELETE", headers: signedIn })).status).toBe(
      404,
    );
  });
});

describe("one stream per user", () => {
  it("gives each user their own document back", async () => {
    const { base } = await startService();
    const alice = docText("alice", 4);
    const bob = docText("bob", 9);

    expect((await put(base, "alice", alice)).status).toBe(200);
    expect((await put(base, "bob", bob)).status).toBe(200);

    expect(await (await get(base, "alice")).text()).toBe(alice);
    expect(await (await get(base, "bob")).text()).toBe(bob);
  });

  it("404s for a user with no history even when other users have some", async () => {
    const { base } = await startService();
    await put(base, "alice", docText("alice", 4));

    const response = await get(base, "carol");
    expect(response.status).toBe(404);
    expect(((await response.json()) as Record<string, unknown>).error).toMatch(/no state/i);
    const empty = await startService();
    expect((await get(empty.base, "carol")).status).toBe(404);
  });

  it("does not let a write to one user disturb another", async () => {
    const { base, store } = await startService();
    const bob = docText("bob", 9);
    await put(base, "bob", bob);
    const bobBefore = store.latest("bob");

    for (let i = 1; i <= 5; i += 1) await put(base, "alice", docText("alice", i));

    const bobAfter = store.latest("bob");
    expect(present(bobAfter).id).toBe(present(bobBefore).id);
    expect(present(bobAfter).docJson).toBe(bob);
    expect(await (await get(base, "bob")).text()).toBe(bob);
  });

  it("rejects a PUT whose document disagrees with its target, and stores nothing", async () => {
    const { base, store } = await startService();
    const bob = docText("bob", 9);
    await put(base, "bob", bob);

    const response = await put(base, "alice", bob);
    expect(response.status).toBe(400);
    const { error } = (await response.json()) as { error: string };
    expect(error).toMatch(/username mismatch/);
    expect(error).toMatch(/Nothing was stored/);

    expect(store.count("alice")).toBe(0);
    expect(store.count("bob")).toBe(1);
    expect(store.latest("bob")?.docJson).toBe(bob);
    expect((await get(base, "alice")).status).toBe(404);
  });

  it("records the username on the row it wrote", async () => {
    const { base, store } = await startService();
    await put(base, "alice", docText("alice", 1));
    await put(base, "bob", docText("bob", 1));
    expect(store.usernames()).toEqual(["alice", "bob"]);
    expect(store.latest("alice")?.username).toBe("alice");
    expect(store.latest("bob")?.username).toBe("bob");
  });
});

describe("PUT then GET round-trips byte-identically", () => {
  it("returns exactly the bytes that were sent", async () => {
    const { base } = await startService();
    const sent = docText("alice", 9);

    const written = await put(base, "alice", sent);
    expect(written.status).toBe(200);
    const receipt = (await written.json()) as Record<string, unknown>;
    expect(receipt.historyLength).toBe(9);
    expect(receipt.username).toBe("alice");

    const read = await get(base, "alice");
    expect(read.status).toBe(200);
    const returned = await read.text();

    expect(returned).toBe(sent);
    expect(returned.endsWith("\n")).toBe(true);
  });

  it("preserves formatting a re-serialiser would silently normalise", async () => {
    const { base } = await startService();
    const sent =
      '{\n  "username": "alice",\n\t"schemaVersion": 3,\n  "history": [],\n' +
      '  "_note": "hé — ✅ \\u00e9\\ud83d\\ude00",\n  "target": 5.50\n}\n';

    expect((await put(base, "alice", sent)).status).toBe(200);
    const returned = await (await get(base, "alice")).text();

    expect(returned).toBe(sent);
    expect(JSON.stringify(JSON.parse(sent))).not.toBe(sent);
  });

  it("returns unusual-but-valid JSON formatting byte for byte, newline included", async () => {
    const { base, store } = await startService();

    const sent =
      '{"schemaVersion":3,\r\n' +
      '        "history"   :   [ ]   ,\n' +
      '\t"username"\t:\t"alice",\n' +
      '  "_escapes": "tab\\there, \\u00e9\\ud83d\\ude00, \\/solidus\\/",\n' +
      '  "_numbers": [1E2, -0.0, 5.50, 1e-7]\n' +
      "}";

    expect((await put(base, "alice", sent)).status).toBe(200);

    const read = await get(base, "alice");
    expect(read.status).toBe(200);
    const returned = await read.text();

    expect(returned).toBe(sent);
    expect(returned.endsWith("\n")).toBe(false);
    expect(read.headers.get("content-length")).toBe(String(Buffer.byteLength(sent, "utf8")));
    expect(read.headers.get("x-snapshot-id")).toBe(String(store.latest("alice")?.id));
    expect(store.latest("alice")?.docJson).toBe(sent);

    const reserialised = JSON.stringify(JSON.parse(sent));
    expect(reserialised).not.toBe(sent);
    expect(reserialised).not.toContain("1E2");
  });

  it("stores the bytes verbatim and echoes whatever schemaVersion it was given", async () => {
    const { base, store } = await startService();
    const sent = docText("alice", 4, { schemaVersion: 97 });
    await put(base, "alice", sent);

    const latest = store.latest("alice");
    expect(latest?.docJson).toBe(sent);
    expect(latest?.historyLength).toBe(4);
    expect(latest?.schemaVersion).toBe(97);
  });

  it("accepts 3 and 4 alike, because it has no list of versions to be on", async () => {
    const { base, store } = await startService();
    for (const version of [3, 4]) {
      const sent = docText("alice", 2, { schemaVersion: version });
      const response = await put(base, "alice", sent);
      expect(response.status, String(version)).toBe(200);
      expect(store.latest("alice")?.docJson, String(version)).toBe(sent);
      expect(store.latest("alice")?.schemaVersion, String(version)).toBe(version);
    }
  });

  it("accepts 4 and 5 alike, and moves no counter, because migration is the client's", async () => {
    const { base, store } = await startService();
    for (const version of [4, 5]) {
      const sent = docText("alice", 2, { schemaVersion: version }).replace('"push": 0', '"push": 14');
      expect(sent, String(version)).toContain('"push": 14');
      const response = await put(base, "alice", sent);
      expect(response.status, String(version)).toBe(200);
      expect(store.latest("alice")?.docJson, String(version)).toBe(sent);
      expect(store.latest("alice")?.schemaVersion, String(version)).toBe(version);
      expect(await (await get(base, "alice")).text(), String(version)).toBe(sent);
    }
  });

  it("stores a v4 document with logged sets in it and derives nothing from them", async () => {
    const { base, store } = await startService();
    const sent = [
      "{",
      '  "schemaVersion": 4,',
      '  "username": "alice",',
      '  "cyclePosition": 1,',
      "",
      '  "sessionsDone": { "push": 1, "squat": 0, "hinge": 0, "core": 1, "pull": 1 },',
      "",
      '  "settings": {',
      '    "persistGranted": null,',
      '    "sync": null',
      "  },",
      "",
      '  "history": [',
      "    {",
      '      "completedAt": "2026-09-01T07:00:00.000Z",',
      '      "position": 0,',
      '      "variant": "medium",',
      '      "exercises": [',
      '        { "pattern": "push", "rungId": "push-05-full-3s-down", "sets": 3, "targetValue": 8, "logged": [8, 8, 6] },',
      '        { "pattern": "core", "rungId": "core-04-hollow-hold", "sets": 2, "targetValue": 27 }',
      "      ]",
      "    }",
      "  ]",
      "}",
      "",
    ].join("\n");

    expect((await put(base, "alice", sent)).status).toBe(200);

    const latest = store.latest("alice");
    expect(latest?.docJson).toBe(sent);
    expect(latest?.schemaVersion).toBe(4);
    expect(latest?.historyLength).toBe(1);

    expect(await (await get(base, "alice")).text()).toBe(sent);
  });

  it("holds history.length in the sessions_completed column", async () => {
    const { base, store } = await startService();
    const sent = docText("alice", 3).replace('"cyclePosition"', '"sessionsCompleted": 999,\n  "cyclePosition"');
    const response = await put(base, "alice", sent);
    expect(((await response.json()) as Record<string, unknown>).historyLength).toBe(3);
    expect(store.latest("alice")?.historyLength).toBe(3);
  });

  it("survives a close and reopen of the same file", async () => {
    const service = await startService();
    const sent = docText("alice", 12);
    await put(service.base, "alice", sent);

    const reopened = openSnapshotStore({ file: service.file });
    try {
      expect(reopened.latest("alice")?.docJson).toBe(sent);
    } finally {
      reopened.close();
    }
  });
});

describe("a rejected PUT changes nothing", () => {
  it("rejects a malformed body with 400 and leaves the newest row untouched", async () => {
    const { base, store } = await startService();
    const good = docText("alice", 7);
    await put(base, "alice", good);
    const before = store.latest("alice");

    const bodies = [
      "not json at all",
      "[]",
      "null",
      '"a string"',
      "{}",
      '{"username": "alice", "history": []}',
      '{"schemaVersion": "3", "username": "alice", "history": []}',
      '{"schemaVersion": 3, "history": []}',
      '{"schemaVersion": 3, "username": "", "history": []}',
      '{"schemaVersion": 3, "username": "Alice", "history": []}',
      '{"schemaVersion": 3, "username": 7, "history": []}',
      '{"schemaVersion": 3, "username": "alice"}',
      '{"schemaVersion": 3, "username": "alice", "history": {}}',
      '{"schemaVersion": 3, "username": "alice", "history": null}',
      '{"schemaVersion": 3, "username": "alice", "history": 3}',
    ];

    for (const body of bodies) {
      const response = await put(base, "alice", body);
      expect(response.status, `body: ${body}`).toBe(400);
    }

    const after = store.latest("alice");
    expect(present(after).id).toBe(present(before).id);
    expect(present(after).docJson).toBe(good);
    expect(store.count()).toBe(1);

    expect(await (await get(base, "alice")).text()).toBe(good);
  });

  it("rejects a non-JSON content type with 415", async () => {
    const { base, store } = await startService();
    const response = await put(base, "alice", docText("alice", 1), { "Content-Type": "text/plain" });
    expect(response.status).toBe(415);
    expect(store.count()).toBe(0);
  });

  it("accepts a charset parameter on the content type", async () => {
    const { base } = await startService();
    const response = await put(base, "alice", docText("alice", 1), {
      "Content-Type": "application/json; charset=utf-8",
    });
    expect(response.status).toBe(200);
  });

  it("rejects an oversized body and stores nothing", async () => {
    const { base, store } = await startService({ maxBodyBytes: 512 });
    const padded = JSON.stringify({
      schemaVersion: 3,
      username: "alice",
      history: [],
      _pad: "x".repeat(4000),
    });
    expect(padded.length).toBeGreaterThan(512);

    const response = await put(base, "alice", padded);
    expect(response.status).toBe(413);
    expect(store.count()).toBe(0);

    const roomy = await startService();
    expect((await put(roomy.base, "alice", padded)).status).toBe(200);
  });

  it("reports the shallow check directly", () => {
    expect(checkDocument('{"schemaVersion":3,"username":"alice","history":[]}')).toEqual({
      ok: true,
      schemaVersion: 3,
      username: "alice",
      historyLength: 0,
    });
    expect(checkDocument("{")).toMatchObject({ ok: false });
    expect(checkDocument('{"schemaVersion":3,"username":"alice"}')).toMatchObject({ ok: false });
    expect(checkDocument('{"schemaVersion":3,"username":"..","history":[]}')).toMatchObject({
      ok: false,
    });
  });
});

describe("retention", () => {
  it("prunes one user to the cap and always keeps their newest", async () => {
    const retention = 5;
    const { base, store } = await startService({ retention });

    const sent = [];
    for (let i = 1; i <= 12; i += 1) {
      sent.push(docText("alice", i));
      const response = await put(base, "alice", sent[i - 1] ?? "");
      expect(response.status).toBe(200);
      expect(store.count("alice")).toBe(Math.min(i, retention));
    }

    expect(store.count("alice")).toBe(retention);
    expect(store.latest("alice")?.docJson).toBe(sent[11]);
    expect(store.latest("alice")?.historyLength).toBe(12);

    expect(store.ids("alice")).toEqual([12, 11, 10, 9, 8]);

    expect(await (await get(base, "alice")).text()).toBe(sent[11]);
  });

  it("never prunes below the cap", async () => {
    const { base, store } = await startService({ retention: 4 });
    for (let i = 1; i <= 3; i += 1) await put(base, "alice", docText("alice", i));
    expect(store.count("alice")).toBe(3);
    expect(store.ids("alice")).toEqual([3, 2, 1]);
  });

  it("does not let a busy user evict a quiet user over HTTP either", async () => {
    const retention = 3;
    const { base, store } = await startService({ retention });

    const bobDoc = docText("bob", 1);
    await put(base, "bob", bobDoc);
    const bobRow = store.latest("bob");

    for (let i = 1; i <= 20; i += 1) await put(base, "alice", docText("alice", i));

    expect(store.count("alice")).toBe(retention);
    expect(store.count("bob")).toBe(1);
    expect(present(store.latest("bob")).id).toBe(present(bobRow).id);
    expect(await (await get(base, "bob")).text()).toBe(bobDoc);
  });

  it("reports retained as this user’s row count, not everybody’s", async () => {
    const { base } = await startService({ retention: 10 });
    await put(base, "bob", docText("bob", 1));
    await put(base, "bob", docText("bob", 2));
    const response = await put(base, "alice", docText("alice", 1));
    expect(((await response.json()) as Record<string, unknown>).retained).toBe(1);
  });
});

describe("the error handler", () => {
  async function appWithBoom() {
    const store = openSnapshotStore({ file: ":memory:" });
    const testAuth = createTestAuth(store);
    const app = buildApp({ store, accounts: testAuth.accounts, auth: testAuth.auth }, TIMEOUTS);
    await app.register(async (scope) => {
      scope.get("/api/boom", () => {
        throw new Error("a-recognisable-secret-detail");
      });
    });
    cleanups.push(async () => {
      await app.close();
      store.close();
    });
    return { app, cookie: await testAuth.cookieFor("alice") };
  }

  it("answers a thrown error with a fixed 500 sentence and never repeats the message", async () => {
    const { app, cookie } = await appWithBoom();
    const response = await app.inject({ method: "GET", url: "/api/boom", headers: { cookie } });
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ error: "internal error" });
    expect(response.body).not.toContain("a-recognisable-secret-detail");
  });

  it("keeps Fastify's own 4xx status for a malformed JSON body, in the contract's shape", async () => {
    const { app } = await appWithBoom();
    const response = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      headers: { "content-type": "application/json" },
      payload: "{{{",
    });
    expect(response.statusCode).toBe(400);
    expect(Object.keys(response.json<object>())).toEqual(["error"]);
  });
});

describe("the process options", () => {
  it("sets the server's timeouts, read back from the app's initial configuration", async () => {
    const store = openSnapshotStore({ file: ":memory:" });
    const testAuth = createTestAuth(store);
    const app = buildApp({ store, accounts: testAuth.accounts, auth: testAuth.auth }, TIMEOUTS);
    try {
      expect(app.initialConfig).toMatchObject({
        connectionTimeout: 30_000,
        requestTimeout: 60_000,
        keepAliveTimeout: 125_000,
      });
    } finally {
      await app.close();
      store.close();
    }
  });
});
