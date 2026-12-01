import { USERNAME_RULE, isValidUsername } from "@sports-app/shared/username.ts";
import type { StoreOptions } from "./store.ts";
import { resolveStorage } from "./store.ts";

export const SESSION_KEY = "sports-app.session.v3";

export type SetUsernameResult =
  { readonly ok: true; readonly username: string } | { readonly ok: false; readonly error: string };

export function currentUsername(options: StoreOptions = {}): string | null {
  const storage = resolveStorage(options);
  if (!storage) return null;
  let text: string | null;
  try {
    text = storage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
  return isValidUsername(text) ? text : null;
}

export function setCurrentUsername(username: string, options: StoreOptions = {}): SetUsernameResult {
  const trimmed = typeof username === "string" ? username.trim() : "";
  if (!isValidUsername(trimmed)) {
    return { ok: false, error: `That username will not work: expected ${USERNAME_RULE}.` };
  }

  const storage = resolveStorage(options);
  if (!storage) {
    return {
      ok: false,
      error:
        "Browser storage is unavailable, so this browser cannot remember who you are. " +
        "Private browsing or blocked cookies are the usual cause.",
    };
  }

  try {
    storage.setItem(SESSION_KEY, trimmed);
  } catch (cause) {
    return {
      ok: false,
      error: `Could not remember the username: ${cause instanceof Error ? cause.message : String(cause)}`,
    };
  }
  return { ok: true, username: trimmed };
}

export function clearCurrentUsername(options: StoreOptions = {}): void {
  const storage = resolveStorage(options);
  if (!storage) return;
  try {
    storage.removeItem(SESSION_KEY);
  } catch {
    // Nothing to do and nothing worth reporting: the caller is on its way to the
    // login screen either way, and the next successful write replaces this value.
  }
}
