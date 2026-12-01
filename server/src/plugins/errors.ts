import fp from "fastify-plugin";
import type { FastifyError, FastifyReply } from "fastify";
import { HEALTH_PATH, STATE_PATH } from "@sports-app/shared/api.ts";
import { JSON_CONTENT_TYPE, messageOf, pathOf } from "../lib/http.ts";
import type { Log } from "../lib/http.ts";

export interface ErrorsOptions {
  maxBodyBytes: number;
  log: Log;
}

function methodNotAllowed(reply: FastifyReply, allow: string) {
  return reply
    .header("Allow", allow)
    .code(405)
    .send({ error: `method not allowed; try ${allow}` });
}

export function unsupportedMediaType(reply: FastifyReply) {
  return reply.code(415).send({ error: `expected Content-Type: ${JSON_CONTENT_TYPE}` });
}

export const errorsPlugin = fp<ErrorsOptions>(
  async (app, options) => {
    const { maxBodyBytes, log } = options;

    app.setNotFoundHandler(async (request, reply) => {
      const path = pathOf(request.url);

      if (path === HEALTH_PATH) return methodNotAllowed(reply, "GET, HEAD");

      if (path !== STATE_PATH) {
        return reply.code(404).send({ error: "not found" });
      }

      return methodNotAllowed(reply, "GET, PUT");
    });

    app.setErrorHandler((error: FastifyError, _request, reply) => {
      if (error.code === "FST_ERR_CTP_INVALID_MEDIA_TYPE") return unsupportedMediaType(reply);

      if (error.code === "FST_ERR_CTP_BODY_TOO_LARGE") {
        reply.header("Connection", "close");
        return reply.code(413).send({ error: `body exceeds the ${maxBodyBytes} byte limit`, limit: maxBodyBytes });
      }

      const status = error.statusCode ?? 500;
      if (typeof error.code === "string" && error.code.startsWith("FST_") && status < 500) {
        return reply.code(status).send({ error: error.message });
      }

      log(`unhandled error: ${messageOf(error)}`);
      return reply.code(500).send({ error: "internal error" });
    });
  },
  { name: "errors" },
);
