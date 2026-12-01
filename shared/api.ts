import { Type, type Static } from "@sinclair/typebox";
import { USERNAME_PATTERN, USERNAME_RULE } from "./username.ts";

export const HEALTH_PATH = "/api/health";
export const STATE_PATH = "/api/state";

/**
 * The one username rule, expressed for a validator.
 *
 * `USERNAME_PATTERN.source` rather than a copy of the pattern text: the regex and
 * the schema are the same rule and must not be able to disagree. The length cap
 * is already inside the pattern, so there is no `maxLength` here either — a second
 * statement of the bound is a second thing to keep in step.
 *
 * `description` carries `USERNAME_RULE` so a generated schema document says what
 * the rule *is* rather than making a reader decode the character class.
 */
export const Username = Type.String({
  pattern: USERNAME_PATTERN.source,
  description: USERNAME_RULE,
});

/**
 * Exactly one key, and `additionalProperties: false` so the serialiser enforces
 * it.
 *
 * That is the whole point of liveness having a schema: no version, no uptime, no
 * row count, no user list. A future edit that adds a field to the handler is
 * silently dropped rather than turning `/api/health` into an oracle for who uses
 * this deployment. There is a test asserting the response has one key.
 */
export const HealthResponse = Type.Object({ status: Type.Literal("ok") }, { additionalProperties: false });
export type HealthResponse = Static<typeof HealthResponse>;

/**
 * **The shallow check, and deliberately nothing more.** Three fields, because
 * three are all the service itself needs:
 *
 *   - `schemaVersion` — copied into an indexed column and never interpreted, so a
 *     number is the only requirement. A document from a future version must round
 *     trip.
 *   - `username` — must equal the session's subject, which is the row key.
 *   - `history` — its *length* becomes the `sessions_completed` column. The
 *     service never looks inside, hence `Type.Unknown()` for the elements rather
 *     than a `SessionResult` schema.
 *
 * Property order is load-bearing in one small way: the service reports the first
 * validation failure, and these are the order a human would want to hear about
 * them in.
 */
export const StateDocumentEnvelope = Type.Object({
  schemaVersion: Type.Number(),
  username: Username,
  history: Type.Array(Type.Unknown()),
});
export type StateDocumentEnvelope = Static<typeof StateDocumentEnvelope>;

/**
 * What a successful `PUT` reports back.
 *
 * `retained` is **this user's** row count, never the table's — a count of
 * everybody's would tell each user how much other people train. `bytes` is the
 * length of the stored document as it arrived, which is the number the client can
 * compare against what it sent.
 */
export const SnapshotReceipt = Type.Object(
  {
    id: Type.Number(),
    createdAt: Type.String(),
    username: Username,
    historyLength: Type.Number(),
    schemaVersion: Type.Number(),
    bytes: Type.Number(),
    pruned: Type.Number(),
    retained: Type.Number(),
  },
  { additionalProperties: false },
);
export type SnapshotReceipt = Static<typeof SnapshotReceipt>;

/**
 * Every non-2xx body on every route: one `error` string, and on a `413` the limit
 * that was exceeded.
 *
 * The string never echoes any part of the request. A rejected username states the
 * rule rather than repeating the value, because echoing it would put
 * attacker-controlled text into a body some client will eventually render.
 */
export const ErrorResponse = Type.Object({
  error: Type.String(),
  limit: Type.Optional(Type.Number()),
});
export type ErrorResponse = Static<typeof ErrorResponse>;
