import type { FastifyPluginAsync } from "fastify";
import { HEALTH_PATH, HealthResponse } from "@sports-app/shared/api.ts";

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.route({
    method: ["GET", "HEAD"],
    url: HEALTH_PATH,
    schema: { response: { 200: HealthResponse } },
    handler: () => ({ status: "ok" }),
  });
};
