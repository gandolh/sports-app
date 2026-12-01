import fp from "fastify-plugin";

export const headersPlugin = fp(
  async (app) => {
    app.addHook("onSend", (_request, reply, payload, done) => {
      reply.header("Cache-Control", "no-store");
      reply.header("X-Content-Type-Options", "nosniff");
      if (typeof payload === "string" && !payload.endsWith("\n")) {
        done(null, `${payload}\n`);
        return;
      }
      done(null, payload);
    });
  },
  { name: "headers" },
);
