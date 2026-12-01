import { createInterface } from "node:readline/promises";
import { pathToFileURL } from "node:url";
import { Writable } from "node:stream";
import { openSnapshotStore } from "./db/store.ts";
import { loadSeedConfig } from "./config.ts";
import type { SeedConfig } from "./config.ts";
import type { SnapshotStore } from "./db/store.ts";
import { DEFAULT_ROLE } from "./plugins/auth/constants.ts";
import { openAccounts } from "./plugins/auth/accounts.ts";
import { linkWardStreams, orphanStreamNames } from "./plugins/auth/streams.ts";
import { USERNAME_RULE, isValidUsername } from "@sports-app/shared/username.ts";
import { seedUsers } from "../vendor/ward/ward-auth.js";
import type { Accounts } from "../vendor/ward/ward-auth.js";

async function ask(question: string, { hidden = false }: { hidden?: boolean } = {}) {
  let muted = false;
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!muted) process.stdout.write(chunk);
      done();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  try {
    const pending = rl.question(question);
    muted = hidden;
    const answer = await pending;
    if (hidden) process.stdout.write("\n");
    return answer;
  } finally {
    rl.close();
  }
}

export async function seedAccount({
  username,
  password,
  role = DEFAULT_ROLE,
  store,
  accounts,
}: {
  username: string;
  password: string;
  role?: string;
  store: SnapshotStore;
  accounts?: Accounts | undefined;
}): Promise<{ created: boolean; hadHistory: boolean; orphans: string[] }> {
  const name = String(username ?? "").trim();
  if (!isValidUsername(name)) {
    throw new Error(`That username will not work: expected ${USERNAME_RULE}.`);
  }
  if (typeof password !== "string" || password === "") {
    throw new Error("A password is required.");
  }

  const owner = accounts ?? openAccounts(store.db);
  const result = await seedUsers(owner, [{ username: name, password, role }]);
  await linkWardStreams(store, owner);

  return {
    created: result.created.includes(name),
    hadHistory: store.count(name) > 0,
    orphans: await orphanStreamNames(store, owner),
  };
}

async function main({ dbFile, username: seedUsername, password: seedPassword }: SeedConfig) {
  const interactive = process.stdin.isTTY === true;

  let username = seedUsername;
  let password = seedPassword;
  if (username === "") {
    if (!interactive) throw new Error("Set SPORTS_APP_SEED_USERNAME, or run this in a terminal.");
    username = await ask("Username: ");
  }
  if (password === "") {
    if (!interactive) throw new Error("Set SPORTS_APP_SEED_PASSWORD, or run this in a terminal.");
    password = await ask("Password: ", { hidden: true });
  }

  const store = openSnapshotStore({ file: dbFile });
  try {
    const result = await seedAccount({ username, password, store });
    const name = username.trim();
    console.log(
      result.created
        ? `created: ${name}`
        : `exists: ${name} (left exactly as it was; its password and role are not touched)`,
    );
    if (result.hadHistory) {
      console.log(`${name} has saved training history on this service, and it is theirs again.`);
    }
    if (result.orphans.length > 0) {
      console.log(
        `snapshot streams with no account: ${result.orphans.join(", ")}. ` +
          "Create an account with the same username to read one again.",
      );
    }
  } finally {
    store.close();
  }
}

const invokedDirectly = process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url;

if (invokedDirectly) {
  main(loadSeedConfig()).catch((cause) => {
    console.error(cause instanceof Error ? cause.message : String(cause));
    process.exitCode = 1;
  });
}
