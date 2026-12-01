import type { DatabaseSync } from "node:sqlite";
import { isValidUsername } from "@sports-app/shared/username.ts";
import { createAccounts, createSqliteStore } from "../../../vendor/ward/ward-auth.js";
import type { ResolvedSession, SessionVerdict } from "../../../vendor/ward/ward-auth.js";
import { UNSUPPORTED_USERNAME } from "./constants.ts";

export function openAccounts(db: DatabaseSync) {
  return createAccounts({ store: createSqliteStore(db) });
}

export function requireSupportedUsername(resolved: ResolvedSession): SessionVerdict {
  if (isValidUsername(resolved.user.username)) return { ok: true };
  return { ok: false, reason: UNSUPPORTED_USERNAME };
}
