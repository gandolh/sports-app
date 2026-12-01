import type { FastifyPluginAsync, FastifyRequest } from "fastify";
import { STATE_PATH, ErrorResponse, SnapshotReceipt } from "@sports-app/shared/api.ts";
import type { SnapshotStore } from "../../db/store.ts";
import { JSON_CONTENT_TYPE, JSON_CONTENT_TYPE_UTF8 } from "../../lib/http.ts";
import type { Log } from "../../lib/http.ts";
import { unsupportedMediaType } from "../../plugins/errors.ts";
import { checkDocument } from "./document.ts";

export interface StateRoutesOptions {
  store: SnapshotStore;
  maxBodyBytes: number;
  log: Log;
}

function signedInUsername(request: FastifyRequest): string {
  if (request.auth === null) throw new Error("a state route ran without a session");
  return request.auth.user.username;
}

export const stateRoutes: FastifyPluginAsync<StateRoutesOptions> = async (scope, options) => {
  const { store, maxBodyBytes, log } = options;

  scope.removeAllContentTypeParsers();
  scope.addContentTypeParser(
    JSON_CONTENT_TYPE,
    { parseAs: "string", bodyLimit: maxBodyBytes },
    (_request, body, done) => {
      done(null, body);
    },
  );

  scope.route({
    method: "GET",
    url: STATE_PATH,
    handler: (request, reply) => {
      const username = signedInUsername(request);

      const snapshot = store.latest(username);
      if (snapshot === null) {
        return reply.code(404).send({ error: "no state has been stored yet for this user" });
      }

      return reply
        .code(200)
        .header("Content-Type", JSON_CONTENT_TYPE_UTF8)
        .header("X-Snapshot-Id", String(snapshot.id))
        .header("X-Snapshot-Created-At", snapshot.createdAt)
        .send(Buffer.from(snapshot.docJson, "utf8"));
    },
  });

  scope.route<{ Body: string | undefined }>({
    method: "PUT",
    url: STATE_PATH,
    schema: { response: { 200: SnapshotReceipt, 400: ErrorResponse, 415: ErrorResponse } },
    handler: (request, reply) => {
      const username = signedInUsername(request);

      const text = request.body;
      if (text === undefined) return unsupportedMediaType(reply);

      const checked = checkDocument(text);
      if (!checked.ok) {
        log(`400 PUT ${STATE_PATH}: ${checked.error}`);
        return reply.code(400).send({ error: checked.error });
      }

      if (checked.username !== username) {
        const error =
          `username mismatch: the session is ${username} but the document says ` +
          `${checked.username}. Nothing was stored.`;
        log(`400 PUT ${STATE_PATH}: ${error}`);
        return reply.code(400).send({ error });
      }

      const written = store.insert({
        username,
        docJson: text,
        historyLength: checked.historyLength,
        schemaVersion: checked.schemaVersion,
      });

      log(
        `stored snapshot ${written.id} for ${username} (${checked.historyLength} sessions, ` +
          `${text.length} bytes, pruned ${written.pruned})`,
      );

      return reply.code(200).send({
        id: written.id,
        createdAt: written.createdAt,
        username,
        historyLength: checked.historyLength,
        schemaVersion: checked.schemaVersion,
        bytes: text.length,
        pruned: written.pruned,
        retained: store.count(username),
      });
    },
  });
};
