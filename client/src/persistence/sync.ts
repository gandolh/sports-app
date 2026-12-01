import type { StateDoc, SyncSettings } from "@sports-app/shared/types.ts";
import { API_PREFIX } from "./auth.ts";
import { parse, serialise } from "./codec.ts";
import type { SaveResult, StoreOptions } from "./store.ts";
import { isReadOnly, save } from "./store.ts";

export const STATE_PATH = "/api/state";
export const HEALTH_PATH = "/api/health";

export const DEFAULT_TIMEOUT_MS = 10_000;

export interface SyncOptions {
  readonly fetchImpl?: typeof fetch | undefined;
  readonly timeoutMs?: number | undefined;
  readonly log?: ((message: string, cause?: unknown) => void) | undefined;
}

export function endpoint(baseUrl: string, path: string): string {
  return `${baseUrl.trim().replace(/\/+$/, "")}${path}`;
}

export function stateEndpoint(baseUrl: string, apiPrefix: string = API_PREFIX): string {
  const own = endpoint(baseUrl, "") === "";
  return endpoint(baseUrl, own ? `${apiPrefix}${STATE_PATH}` : STATE_PATH);
}

export type PushFailure = "not-configured" | "read-only" | "serialise-failed" | "network" | "rejected";

export type PushOutcome =
  | { readonly ok: true; readonly status: number; readonly bytes: number }
  | { readonly ok: false; readonly reason: PushFailure; readonly error: string };

export async function push(doc: StateDoc, options: SyncOptions = {}): Promise<PushOutcome> {
  const log = options.log ?? warn;
  const target = doc.settings.sync;

  if (target === null) {
    return { ok: false, reason: "not-configured", error: "Sync is not configured." };
  }

  if (isReadOnly(doc.username)) {
    log(
      "Sync push skipped: the app is read-only because the stored document could not be read. " +
        "Refusing to upload a document that was never validated.",
    );
    return {
      ok: false,
      reason: "read-only",
      error: "The app is read-only because the saved document could not be read, so nothing was uploaded.",
    };
  }

  let text: string;
  try {
    text = serialise(doc);
  } catch (cause) {
    log("Sync push skipped: the document could not be serialised.", cause);
    return { ok: false, reason: "serialise-failed", error: messageOf(cause) };
  }

  let response: Response;
  try {
    response = await send(target, stateEndpoint(target.baseUrl), options, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: text,
    });
  } catch (cause) {
    log("Sync push failed; the session is saved locally and will sync later.", cause);
    return { ok: false, reason: "network", error: messageOf(cause) };
  }

  if (!response.ok) {
    log(`Sync push refused by the service with status ${response.status}.`);
    return {
      ok: false,
      reason: "rejected",
      error: describeStatus(response.status),
    };
  }

  return { ok: true, status: response.status, bytes: text.length };
}

export type PullFailure = "empty" | "unauthorized" | "network" | "invalid" | "rejected";

export type PullOutcome =
  | { readonly ok: true; readonly doc: StateDoc; readonly text: string }
  | { readonly ok: false; readonly reason: PullFailure; readonly error: string };

export async function pull(target: SyncSettings, username: string, options: SyncOptions = {}): Promise<PullOutcome> {
  const log = options.log ?? warn;

  let response: Response;
  try {
    response = await send(target, stateEndpoint(target.baseUrl), options, {
      method: "GET",
    });
  } catch (cause) {
    log("Sync pull failed.", cause);
    return { ok: false, reason: "network", error: messageOf(cause) };
  }

  if (response.status === 404) {
    return {
      ok: false,
      reason: "empty",
      error: "The sync service has no document stored yet for this user.",
    };
  }
  if (response.status === 401 || response.status === 403) {
    return {
      ok: false,
      reason: "unauthorized",
      error: "You are not signed in to the sync service. Sign in again to sync.",
    };
  }
  if (!response.ok) {
    return { ok: false, reason: "rejected", error: describeStatus(response.status) };
  }

  let text: string;
  try {
    text = await response.text();
  } catch (cause) {
    log("Sync pull failed while reading the response body.", cause);
    return { ok: false, reason: "network", error: messageOf(cause) };
  }

  const parsed = parse(text, { username });
  if (!parsed.ok) {
    return {
      ok: false,
      reason: "invalid",
      error: `The document from the sync service could not be read, so nothing was changed.\n\n${parsed.error}`,
    };
  }
  if (parsed.doc.username !== username) {
    return {
      ok: false,
      reason: "invalid",
      error:
        `The sync service returned a document belonging to "${parsed.doc.username}" ` +
        `when "${username}" was requested, so nothing was changed.`,
    };
  }

  return { ok: true, doc: parsed.doc, text };
}

export type SessionCheckOutcome =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly reason: "not-configured" | "network" | "unauthorized" | "rejected";
      readonly error: string;
    };

export async function checkSession(
  target: SyncSettings | null,
  options: SyncOptions = {},
): Promise<SessionCheckOutcome> {
  if (target === null) {
    return { ok: false, reason: "not-configured", error: "Sync is not configured." };
  }

  let response: Response;
  try {
    response = await send(target, stateEndpoint(target.baseUrl), options, { method: "GET" });
  } catch (cause) {
    (options.log ?? warn)("Session check failed; the app works offline regardless.", cause);
    return { ok: false, reason: "network", error: messageOf(cause) };
  }

  if (response.status === 401 || response.status === 403) {
    return { ok: false, reason: "unauthorized", error: describeStatus(response.status) };
  }

  if (response.status === 404 || response.ok) return { ok: true };

  return { ok: false, reason: "rejected", error: describeStatus(response.status) };
}

export type Comparison = "local-ahead" | "equal" | "remote-ahead";

export function compareSessions(localSessions: number, remoteSessions: number): Comparison {
  if (localSessions > remoteSessions) return "local-ahead";
  if (localSessions < remoteSessions) return "remote-ahead";
  return "equal";
}

export type SyncStatus =
  | { readonly kind: "not-configured" }
  | { readonly kind: "failed"; readonly reason: PullFailure; readonly error: string }
  | { readonly kind: "remote-empty"; readonly localSessions: number | null }
  | { readonly kind: "adopt-remote"; readonly remote: StateDoc; readonly remoteSessions: number }
  | { readonly kind: "in-sync"; readonly sessions: number }
  | {
      readonly kind: "local-ahead";
      readonly localSessions: number;
      readonly remoteSessions: number;
    }
  | {
      readonly kind: "conflict";
      readonly localSessions: number;
      readonly remoteSessions: number;
      readonly remote: StateDoc;
    };

export async function checkSync(
  username: string,
  local: StateDoc | null,
  target: SyncSettings | null,
  options: SyncOptions = {},
): Promise<SyncStatus> {
  if (target === null) return { kind: "not-configured" };

  const remote = await pull(target, username, options);

  if (!remote.ok) {
    if (remote.reason === "empty") {
      return { kind: "remote-empty", localSessions: local?.history.length ?? null };
    }
    return { kind: "failed", reason: remote.reason, error: remote.error };
  }

  const remoteSessions = remote.doc.history.length;

  if (local === null) {
    return { kind: "adopt-remote", remote: remote.doc, remoteSessions };
  }

  const localSessions = local.history.length;
  switch (compareSessions(localSessions, remoteSessions)) {
    case "equal":
      return { kind: "in-sync", sessions: localSessions };
    case "local-ahead":
      return { kind: "local-ahead", localSessions, remoteSessions };
    case "remote-ahead":
      return { kind: "conflict", localSessions, remoteSessions, remote: remote.doc };
  }
}

export interface ApplyOptions extends StoreOptions {
  readonly allowOverwriteCorrupt?: boolean | undefined;
  readonly preserveSync?: SyncSettings | null | undefined;
}

export function applyRemote(doc: StateDoc, options: ApplyOptions = {}): SaveResult {
  const outgoing =
    options.preserveSync === undefined ? doc : { ...doc, settings: { ...doc.settings, sync: options.preserveSync } };
  return save(outgoing, options);
}

export function saveAndPush(doc: StateDoc, options: ApplyOptions & SyncOptions = {}): SaveResult {
  const result = save(doc, options);
  if (result.ok) void push(doc, options);
  return result;
}

interface SendInit {
  readonly method: "GET" | "PUT" | "POST";
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: string;
}

async function send(_target: SyncSettings, url: string, options: SyncOptions, init: SendInit): Promise<Response> {
  const doFetch = options.fetchImpl ?? globalThis.fetch;
  if (typeof doFetch !== "function") {
    throw new Error("This environment has no fetch(), so sync is unavailable.");
  }

  const signal = timeoutSignal(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  const request: RequestInit = {
    method: init.method,
    headers: { ...init.headers },
    cache: "no-store",
    credentials: "include",
    ...(init.body === undefined ? {} : { body: init.body }),
    ...(signal === null ? {} : { signal }),
  };

  return doFetch(url, request);
}

function timeoutSignal(timeoutMs: number): AbortSignal | null {
  try {
    const factory = AbortSignal as { timeout?: (ms: number) => AbortSignal };
    return typeof factory.timeout === "function" ? factory.timeout(timeoutMs) : null;
  } catch {
    return null;
  }
}

function describeStatus(status: number): string {
  if (status === 401) {
    return "You are not signed in, or your session has ended. Sign in again to sync.";
  }
  if (status === 403) {
    return "The service refused this request (403).";
  }
  if (status === 503) {
    return "The service is temporarily unavailable. Sync will retry.";
  }
  if (status === 413) {
    return `The sync service refused the document as too large (${status}).`;
  }
  if (status === 415) {
    return `The sync service refused the request's content type (${status}).`;
  }
  if (status === 400) {
    return `The sync service rejected the document (${status}).`;
  }
  return `The sync service answered with status ${status}.`;
}

function messageOf(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

function warn(message: string, cause?: unknown): void {
  /* eslint-disable no-console */
  if (cause === undefined) console.warn(message);
  else console.warn(message, cause);
  /* eslint-enable no-console */
}
