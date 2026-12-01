import { DatabaseSync } from "node:sqlite";
import { openAccounts } from "../plugins/auth/accounts.ts";
import { SESSION_COOKIE_NAME, DEFAULT_ROLE } from "../plugins/auth/constants.ts";
import type { AuthConfig } from "../config.ts";

export function testAuthConfig(overrides: Partial<AuthConfig> = {}): AuthConfig {
  return {
    publicOrigin: "http://localhost:5173",
    apiPrefix: "",
    cookiePath: "/api",
    cookieName: SESSION_COOKIE_NAME,
    loginPath: "/sports-app/login",
    settingsPath: "/sports-app/account",
    afterSignInPath: "/sports-app/login",
    wardOptions: undefined,
    ...overrides,
  };
}

export function createTestAuth(store: { db?: DatabaseSync }) {
  const accounts = openAccounts(store.db ?? new DatabaseSync(":memory:"));
  const cookies = new Map<string, string>();

  return {
    accounts,
    auth: testAuthConfig(),

    async ensureUser(
      username: string,
      { password = null, role = DEFAULT_ROLE }: { password?: string | null; role?: string } = {},
    ) {
      const existing = await accounts.findUserByUsername(username);
      if (existing !== undefined) return existing;
      return accounts.createUser({ username, password, role });
    },

    async cookieFor(username: string) {
      const known = cookies.get(username);
      if (known !== undefined) return known;
      const user = await this.ensureUser(username);
      const { token } = await accounts.startSession(user.id);
      const header = `${SESSION_COOKIE_NAME}=${token}`;
      cookies.set(username, header);
      return header;
    },
  };
}
