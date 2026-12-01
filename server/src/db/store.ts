import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { LEGACY_USERNAME, USERNAME_RULE, isValidUsername } from "@sports-app/shared/username.ts";

export const RETENTION = 20;


if (!isValidUsername(LEGACY_USERNAME)) {
  throw new Error(`LEGACY_USERNAME must satisfy USERNAME_PATTERN, got ${LEGACY_USERNAME}`);
}


const SCHEMA = `
  CREATE TABLE IF NOT EXISTS snapshots (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at         TEXT    NOT NULL,
    sessions_completed INTEGER NOT NULL,
    schema_version     INTEGER NOT NULL,
    doc_json           TEXT    NOT NULL,
    username           TEXT    NOT NULL DEFAULT '${LEGACY_USERNAME}'
  );
`;

const INDEX = `
  CREATE INDEX IF NOT EXISTS snapshots_by_user_id ON snapshots (username, id DESC);
`;

const SELECT_LATEST = `
  SELECT id, created_at, sessions_completed, schema_version, doc_json, username
    FROM snapshots
   WHERE username = ?
   ORDER BY id DESC
   LIMIT 1
`;

const INSERT_SNAPSHOT = `
  INSERT INTO snapshots (created_at, sessions_completed, schema_version, doc_json, username)
  VALUES (?, ?, ?, ?, ?)
`;

const PRUNE = `
  DELETE FROM snapshots
   WHERE username = ?
     AND id NOT IN (
       SELECT id FROM snapshots WHERE username = ? ORDER BY id DESC LIMIT ?
     )
`;

function addUsernameColumn(db: DatabaseSync): boolean {
  const columns = db
    .prepare("PRAGMA table_info(snapshots)")
    .all()
    .map((row) => String(row.name));

  if (columns.includes("username")) return false;

  db.exec(`ALTER TABLE snapshots ADD COLUMN username TEXT NOT NULL DEFAULT '${LEGACY_USERNAME}'`);
  return true;
}

interface Snapshot {
  id: number;
  createdAt: string;
  username: string;
  historyLength: number;
  schemaVersion: number;
  docJson: string;
}

interface SnapshotInput {
  username: string;
  docJson: string;
  historyLength: number;
  schemaVersion: number;
  createdAt?: string;
}

export interface SnapshotStore {
  file: string;
  db: DatabaseSync;
  retention: number;
  migrated: boolean;
  latest(username: string): Snapshot | null;
  insert(input: SnapshotInput): { id: number; createdAt: string; pruned: number };
  count(username?: string): number;
  ids(username?: string): number[];
  usernames(): string[];
  close(): void;
}

export function openSnapshotStore(options: { file: string; retention?: number }): SnapshotStore {
  const file = options.file;
  const retention = options.retention ?? RETENTION;

  if (!Number.isInteger(retention) || retention < 1) {
    throw new Error(`retention must be a whole number >= 1, got ${String(retention)}`);
  }

  if (file !== ":memory:") {
    mkdirSync(dirname(file), { recursive: true });
  }

  const db = new DatabaseSync(file);

  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA synchronous = FULL");

  db.exec(SCHEMA);
  const migrated = addUsernameColumn(db);
  db.exec(INDEX);

  const selectLatest = db.prepare(SELECT_LATEST);
  const insertSnapshot = db.prepare(INSERT_SNAPSHOT);
  const prune = db.prepare(PRUNE);
  const countAll = db.prepare("SELECT COUNT(*) AS n FROM snapshots");
  const countForUser = db.prepare("SELECT COUNT(*) AS n FROM snapshots WHERE username = ?");
  const selectAllIds = db.prepare("SELECT id FROM snapshots ORDER BY id DESC");
  const selectIdsForUser = db.prepare("SELECT id FROM snapshots WHERE username = ? ORDER BY id DESC");
  const selectUsernames = db.prepare("SELECT DISTINCT username FROM snapshots ORDER BY username ASC");

  function requireUsername(username: unknown): string {
    if (!isValidUsername(username)) {
      throw new TypeError(`username must be ${USERNAME_RULE}; got ${JSON.stringify(username)}`);
    }
    return username;
  }

  return {
    file,
    db,
    retention,
    migrated,

    latest(username: string) {
      const row = selectLatest.get(requireUsername(username));
      if (!row) return null;
      return {
        id: Number(row.id),
        createdAt: String(row.created_at),
        username: String(row.username),
        historyLength: Number(row.sessions_completed),
        schemaVersion: Number(row.schema_version),
        docJson: String(row.doc_json),
      };
    },

    insert({ username, docJson, historyLength, schemaVersion, createdAt }: SnapshotInput) {
      const owner = requireUsername(username);
      const stamp = createdAt ?? new Date().toISOString();

      db.exec("BEGIN IMMEDIATE");
      try {
        const info = insertSnapshot.run(stamp, historyLength, schemaVersion, docJson, owner);
        const { changes } = prune.run(owner, owner, retention);
        db.exec("COMMIT");
        return { id: Number(info.lastInsertRowid), createdAt: stamp, pruned: Number(changes) };
      } catch (cause) {
        db.exec("ROLLBACK");
        throw cause;
      }
    },

    count(username?: string) {
      const row = username === undefined ? countAll.get() : countForUser.get(requireUsername(username));
      return row ? Number(row.n) : 0;
    },

    ids(username?: string) {
      const rows = username === undefined ? selectAllIds.all() : selectIdsForUser.all(requireUsername(username));
      return rows.map((row) => Number(row.id));
    },

    usernames() {
      return selectUsernames.all().map((row) => String(row.username));
    },

    close() {
      db.close();
    },
  };
}
