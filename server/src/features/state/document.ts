import { TypeCompiler } from "@sinclair/typebox/compiler";
import { USERNAME_RULE } from "@sports-app/shared/username.ts";
import { StateDocumentEnvelope } from "@sports-app/shared/api.ts";
import { messageOf } from "../../lib/http.ts";

const checkStateDocument = TypeCompiler.Compile(StateDocumentEnvelope);

const DOCUMENT_ERRORS: Record<string, string> = {
  "/schemaVersion":
    "schemaVersion: expected a number. Every state document carries one; " +
    "a body without it is probably not a state document at all.",
  "/username": `username: expected ${USERNAME_RULE}`,
  "/history": "history: expected an array",
};

export type CheckedDocument =
  { ok: true; schemaVersion: number; username: string; historyLength: number } | { ok: false; error: string };

export function checkDocument(text: string): CheckedDocument {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (cause) {
    return { ok: false, error: `not valid JSON — ${messageOf(cause)}` };
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, error: "expected a JSON object at the top level" };
  }

  if (!checkStateDocument.Check(raw)) {
    const [first] = checkStateDocument.Errors(raw);
    const pointer = first === undefined ? "" : first.path;
    const fallback = `${pointer}: ${first === undefined ? "invalid" : first.message}`;
    return { ok: false, error: DOCUMENT_ERRORS[pointer] ?? fallback };
  }

  return {
    ok: true,
    schemaVersion: raw.schemaVersion,
    username: raw.username,
    historyLength: raw.history.length,
  };
}
