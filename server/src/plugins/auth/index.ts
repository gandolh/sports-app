import fp from "fastify-plugin";
import { HEALTH_PATH } from "@sports-app/shared/api.ts";
import { wardAuth } from "../../../vendor/ward/ward-auth.js";
import type { Accounts, WardClient } from "../../../vendor/ward/ward-auth.js";
import type { AuthConfig } from "../../config.ts";
import { requireSupportedUsername } from "./accounts.ts";
import { ALLOW_RENAME, ROUTE_PREFIX } from "./constants.ts";

export interface AuthOptions {
  accounts: Accounts;
  auth: AuthConfig;
  wardClient?: WardClient | undefined;
}

export const authPlugin = fp<AuthOptions>(
  async (app, options) => {
    const { accounts, auth, wardClient } = options;

    app.register(wardAuth, {
      accounts,
      cookieName: auth.cookieName,
      cookiePath: auth.cookiePath,
      publicOrigin: auth.publicOrigin,
      routePrefix: ROUTE_PREFIX,
      allowRename: ALLOW_RENAME,
      publicRoutes: [`GET ${HEALTH_PATH}`],
      validateSession: requireSupportedUsername,
      ...(wardClient === undefined
        ? {}
        : {
            ward: {
              client: wardClient,
              loginPath: auth.loginPath,
              settingsPath: auth.settingsPath,
              afterSignInPath: auth.afterSignInPath,
            },
          }),
    });
  },
  { name: "auth" },
);
