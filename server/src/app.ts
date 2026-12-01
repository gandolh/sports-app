import Fastify from "fastify";
import type { FastifyInstance } from "fastify";
import type { SnapshotStore } from "./db/store.ts";
import { DEFAULT_MAX_BODY_BYTES } from "./config.ts";
import type { AuthConfig } from "./config.ts";
import type { Log } from "./lib/http.ts";
import type { Accounts, WardClient } from "../vendor/ward/ward-auth.js";
import { errorsPlugin } from "./plugins/errors.ts";
import { headersPlugin } from "./plugins/headers.ts";
import { authPlugin } from "./plugins/auth/index.ts";
import { healthRoutes } from "./features/health/index.ts";
import { stateRoutes } from "./features/state/index.ts";

export interface AppOptions {
  connectionTimeout?: number;
  requestTimeout?: number;
  keepAliveTimeout?: number;
}

export interface AppDeps {
  store: SnapshotStore;
  accounts: Accounts;
  auth: AuthConfig;
  wardClient?: WardClient | undefined;
  maxBodyBytes?: number;
  log?: Log;
}

export function buildApp(deps: AppDeps, options: AppOptions = {}): FastifyInstance {
  const { store, accounts, auth, wardClient } = deps;
  const maxBodyBytes = deps.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES;
  const log = deps.log ?? (() => {});

  if (accounts === undefined || auth === undefined) {
    throw new Error("createStateServer requires accounts and an auth config");
  }

  const app = Fastify({
    logger: false,
    exposeHeadRoutes: false,
    bodyLimit: maxBodyBytes,
    ...options,
  });

  app.register(errorsPlugin, { maxBodyBytes, log });
  app.register(headersPlugin);
  app.register(authPlugin, { accounts, auth, wardClient });

  app.register(healthRoutes);
  app.register(stateRoutes, { store, maxBodyBytes, log });

  return app;
}
