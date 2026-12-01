import type { IsoTimestamp, StateDoc } from "@sports-app/shared/types.ts";
import type { ParseResult } from "./codec.ts";
import { emptyDoc as buildEmptyDoc, parse, serialise } from "./codec.ts";

export const STORAGE_KEYS = {
  live: (username: string): string => `sports-app.state.v3.${encodeUsernameForKey(username)}`,
  shadow: (username: string): string => `sports-app.state.shadow.v3.${encodeUsernameForKey(username)}`,
  meta: (username: string): string => `sports-app.meta.v3.${encodeUsernameForKey(username)}`,
} as const;

export const LEGACY_STORAGE_KEYS = {
  live: "sports-app.state.v1",
  shadow: "sports-app.state.shadow.v1",
} as const;

const KEY_SAFE_CHARACTER = /^[a-z0-9_-]$/;

function encodeUsernameForKey(username: string): string {
  let out = "";
  for (const character of username) {
    out += KEY_SAFE_CHARACTER.test(character) ? character : percentEncode(character);
  }
  return out;
}

function percentEncode(character: string): string {
  let out = "";
  for (const byte of new TextEncoder().encode(character)) {
    out += `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
  }
  return out;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StoreOptions {
  readonly storage?: StorageLike | undefined;
}

/**
 * Accessing `localStorage` can *throw*, not merely be absent — Safari with
 * cookies blocked and some embedded webviews do exactly that. So even reaching
 * for it is wrapped.
 *
 * Exported for `session.ts`, which stores the current username and needs the same
 * guard; a second copy of this `try` is a second place to get it wrong.
 */
export function resolveStorage(options: StoreOptions): StorageLike | null {
  if (options.storage) return options.storage;
  try {
    const candidate = globalThis.localStorage;
    return candidate ?? null;
  } catch {
    return null;
  }
}

const readOnlyReasons = new Map<string, string>();

export function isReadOnly(username: string): boolean {
  return readOnlyReasons.has(username);
}

export function readOnlyReason(username: string): string | null {
  return readOnlyReasons.get(username) ?? null;
}

export function clearReadOnly(username?: string): void {
  if (username === undefined) readOnlyReasons.clear();
  else readOnlyReasons.delete(username);
}

export type LoadResult =
  | { readonly status: "loaded"; readonly doc: StateDoc }
  | { readonly status: "recovered"; readonly doc: StateDoc }
  | { readonly status: "migrated"; readonly doc: StateDoc }
  | { readonly status: "empty" }
  | { readonly status: "corrupt"; readonly error: string; readonly rawText: string }
  | { readonly status: "unavailable"; readonly error: string };

export function load(username: string, options: StoreOptions = {}): LoadResult {
  const storage = resolveStorage(options);
  if (!storage) {
    const reason =
      "Browser storage is unavailable, so nothing can be saved. " +
      "Private browsing or blocked cookies are the usual cause. Export before you close the tab.";
    readOnlyReasons.set(username, reason);
    return { status: "unavailable", error: reason };
  }

  let liveText: string | null;
  try {
    liveText = storage.getItem(STORAGE_KEYS.live(username));
  } catch (cause) {
    const reason = `Browser storage could not be read: ${messageOf(cause)}`;
    readOnlyReasons.set(username, reason);
    return { status: "unavailable", error: reason };
  }

  if (liveText !== null) {
    return acceptLive(username, liveText);
  }

  const shadow = readAndParse(storage, STORAGE_KEYS.shadow(username), username);
  if (shadow?.ok === true && shadow.doc.username === username) {
    clearReadOnly(username);
    return { status: "recovered", doc: shadow.doc };
  }

  for (const legacyKey of [LEGACY_STORAGE_KEYS.live, LEGACY_STORAGE_KEYS.shadow]) {
    const legacyText = read(storage, legacyKey);
    if (legacyText === null) continue;
    const parsed = parseDoc(legacyText, username);
    if (parsed.ok) {
      if (parsed.doc.username !== username) continue;
      clearReadOnly(username);
      return { status: "migrated", doc: parsed.doc };
    }
    if (legacyKey === LEGACY_STORAGE_KEYS.live) {
      const reason =
        `A training history saved before this app had accounts could not be read, ` +
        `so the app is read-only to avoid writing over it. The stored file is ` +
        `untouched.\n\n${parsed.error}`;
      readOnlyReasons.set(username, reason);
      return { status: "corrupt", error: parsed.error, rawText: legacyText };
    }
  }

  clearReadOnly(username);
  return { status: "empty" };
}

function acceptLive(username: string, text: string): LoadResult {
  const result = parseDoc(text, username);
  if (result.ok && result.doc.username === username) {
    clearReadOnly(username);
    return { status: "loaded", doc: result.doc };
  }

  if (result.ok) {
    const error =
      `The stored document says it belongs to "${result.doc.username}", not ` + `"${username}". Nothing was changed.`;
    readOnlyReasons.set(
      username,
      `${error} The app is read-only rather than overwriting a document that may ` + `be somebody else's only copy.`,
    );
    return { status: "corrupt", error, rawText: text };
  }

  readOnlyReasons.set(
    username,
    `The saved training history could not be read, so the app is read-only to ` +
      `avoid overwriting it. The stored file is untouched.\n\n${result.error}`,
  );
  return { status: "corrupt", error: result.error, rawText: text };
}

function read(storage: StorageLike, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function readAndParse(storage: StorageLike, key: string, username: string): ParseResult | null {
  const text = read(storage, key);
  if (text === null) return null;
  return parseDoc(text, username);
}

function parseDoc(text: string, username: string): ParseResult {
  return parse(text, { username });
}

export function emptyDoc(username: string): StateDoc {
  return buildEmptyDoc(username);
}

export type SaveResult =
  | { readonly ok: true; readonly savedAt: IsoTimestamp; readonly bytes: number }
  | { readonly ok: false; readonly error: string };

export interface SaveOptions extends StoreOptions {
  readonly allowOverwriteCorrupt?: boolean | undefined;
  readonly now?: IsoTimestamp | undefined;
}

export function save(doc: StateDoc, options: SaveOptions = {}): SaveResult {
  const storage = resolveStorage(options);
  if (!storage) {
    return {
      ok: false,
      error:
        "Browser storage is unavailable, so this could not be saved. " +
        "Export the document to a file before closing the tab.",
    };
  }

  const username = doc.username;
  const liveKey = STORAGE_KEYS.live(username);
  const shadowKey = STORAGE_KEYS.shadow(username);

  let text: string;
  try {
    text = serialise(doc);
  } catch (cause) {
    return { ok: false, error: `Could not serialise the document: ${messageOf(cause)}` };
  }

  const verified = parseDoc(text, username);
  if (!verified.ok) {
    return {
      ok: false,
      error:
        `Refusing to save: the document did not read back correctly, so it was ` +
        `not written and the previously saved history is untouched.\n\n${verified.error}`,
    };
  }

  if (options.allowOverwriteCorrupt !== true) {
    const latched = readOnlyReasons.get(username);
    if (latched !== undefined) {
      return { ok: false, error: `Refusing to save while read-only.\n\n${latched}` };
    }
    const existing = readAndParse(storage, liveKey, username);
    if (existing !== null && existing.ok === false) {
      readOnlyReasons.set(
        username,
        `The saved training history could not be read, so the app is read-only to ` +
          `avoid overwriting it. The stored file is untouched.\n\n${existing.error}`,
      );
      return {
        ok: false,
        error: `Refusing to save over a document that could not be read.\n\n${existing.error}`,
      };
    }
  }

  try {
    storage.setItem(shadowKey, text);
  } catch (cause) {
    return {
      ok: false,
      error:
        `Could not write to browser storage: ${messageOf(cause)}. ` +
        `Nothing was changed — the previously saved history is intact. ` +
        `If storage is full, export and then clear other site data.`,
    };
  }

  let shadowText: string | null;
  try {
    shadowText = storage.getItem(shadowKey);
  } catch (cause) {
    return { ok: false, error: `Could not read back the staged save: ${messageOf(cause)}` };
  }
  if (shadowText !== text) {
    return {
      ok: false,
      error:
        `Refusing to save: the staged copy read back different from what was ` +
        `written (${text.length} bytes out, ${shadowText === null ? "nothing" : `${shadowText.length} bytes`} back). ` +
        `The previously saved history is untouched.`,
    };
  }
  const shadowParsed = parseDoc(shadowText, username);
  if (!shadowParsed.ok) {
    return {
      ok: false,
      error: `Refusing to save: the staged copy did not parse.\n\n${shadowParsed.error}`,
    };
  }

  try {
    storage.setItem(liveKey, shadowText);
  } catch (cause) {
    return {
      ok: false,
      error:
        `Could not promote the staged save: ${messageOf(cause)}. ` +
        `A complete copy is staged and will be recovered on next load.`,
    };
  }
  let liveText: string | null;
  try {
    liveText = storage.getItem(liveKey);
  } catch (cause) {
    return { ok: false, error: `Could not verify the save: ${messageOf(cause)}` };
  }
  if (liveText !== text) {
    return {
      ok: false,
      error:
        `The save did not verify: storage returned different content than was ` +
        `written. A complete copy is staged and will be recovered on next load.`,
    };
  }

  try {
    storage.removeItem(shadowKey);
  } catch {
    // Harmless: a stale shadow is only ever read when the live key is missing.
  }

  const savedAt = options.now ?? new Date().toISOString();
  writeMeta(storage, username, { lastSavedAt: savedAt });
  clearReadOnly(username);
  return { ok: true, savedAt, bytes: text.length };
}

export interface StoreMeta {
  readonly lastSavedAt: IsoTimestamp | null;
}

export function readMeta(username: string, options: StoreOptions = {}): StoreMeta {
  const storage = resolveStorage(options);
  if (!storage) return { lastSavedAt: null };
  try {
    const text = storage.getItem(STORAGE_KEYS.meta(username));
    if (text === null) return { lastSavedAt: null };
    const raw: unknown = JSON.parse(text);
    if (typeof raw === "object" && raw !== null && "lastSavedAt" in raw) {
      const value = raw.lastSavedAt;
      if (typeof value === "string") return { lastSavedAt: value };
    }
  } catch {
    // Advisory only. An unreadable meta key must never block a load.
  }
  return { lastSavedAt: null };
}

function writeMeta(storage: StorageLike, username: string, meta: StoreMeta): void {
  try {
    storage.setItem(STORAGE_KEYS.meta(username), JSON.stringify(meta));
  } catch {
    // Never fail a good save because the advisory metadata would not fit.
  }
}

export interface PersistenceOutcome {
  readonly granted: boolean | null;
  readonly changed: boolean;
  readonly doc: StateDoc;
  readonly note: string;
}

export async function requestPersistentStorage(doc: StateDoc): Promise<PersistenceOutcome> {
  if (doc.settings.persistGranted !== null) {
    return {
      granted: doc.settings.persistGranted,
      changed: false,
      doc,
      note: doc.settings.persistGranted
        ? "Storage is marked persistent; the browser should not evict it."
        : "The browser previously declined persistent storage. Export or sync regularly.",
    };
  }

  const manager = readStorageManager();
  if (!manager) {
    return {
      granted: null,
      changed: false,
      doc,
      note: "This browser has no persistent-storage API, so eviction cannot be ruled out. Export or sync regularly.",
    };
  }

  let granted: boolean;
  try {
    granted = (await manager.persisted?.()) === true ? true : (await manager.persist()) === true;
  } catch {
    return {
      granted: null,
      changed: false,
      doc,
      note: "The persistent-storage request failed. Export or sync regularly.",
    };
  }

  return {
    granted,
    changed: true,
    doc: { ...doc, settings: { ...doc.settings, persistGranted: granted } },
    note: granted
      ? "Storage is now marked persistent; the browser should not evict it."
      : "The browser declined persistent storage. Your history can be evicted — export or sync regularly.",
  };
}

interface StorageManagerLike {
  persist(): Promise<boolean>;
  persisted?: () => Promise<boolean>;
}

function readStorageManager(): StorageManagerLike | null {
  try {
    const nav = globalThis.navigator as Navigator | undefined;
    const storage = nav?.storage as StorageManagerLike | undefined;
    if (!storage || typeof storage.persist !== "function") return null;
    return storage;
  } catch {
    return null;
  }
}

function messageOf(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}
