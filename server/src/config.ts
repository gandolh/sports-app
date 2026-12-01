import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { wardClientOptionsFromEnv } from "../vendor/ward/ward-auth.js";
import { SESSION_COOKIE_NAME } from "./plugins/auth/constants.ts";

const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_PORT = 8787;

export const DEFAULT_MAX_BODY_BYTES = 4 * 1024 * 1024;

const SERVICE_DIR = dirname(fileURLToPath(import.meta.url));

export const PROJECT_ROOT = resolve(SERVICE_DIR, "..", "..");

export const DEFAULT_DB_DIR = resolve(PROJECT_ROOT, "db");

export const DEFAULT_DB_FILE = resolve(DEFAULT_DB_DIR, "app.db");

const DEFAULT_BASE = "/sports-app/";

export type AuthConfig = ReturnType<typeof readAuthConfig>;

function normaliseApiPrefix(value: string | undefined) {
  const prefix = (value ?? "").trim();
  if (prefix === "") return "";
  if (!/^\/[A-Za-z0-9._~/-]*[A-Za-z0-9._~-]$/.test(prefix)) {
    throw new Error(
      `SPORTS_APP_API_PREFIX must be empty or a path like /sports-app-api (a leading slash, no trailing one), got "${prefix}"`,
    );
  }
  return prefix;
}

function normaliseBase(value: string | undefined) {
  const segment = (value ?? "").replace(/^\/+|\/+$/g, "");
  return segment === "" ? "/" : `/${segment}/`;
}

export function readAuthConfig(env: Record<string, string | undefined>) {
  const wardOptions = wardClientOptionsFromEnv(env);

  const explicit = (env.SPORTS_APP_PUBLIC_ORIGIN ?? "").trim();
  let publicOrigin = explicit;
  if (publicOrigin === "" && wardOptions !== undefined) {
    publicOrigin = new URL(wardOptions.redirectUri).origin;
  }
  if (publicOrigin === "") {
    throw new Error(
      "SPORTS_APP_PUBLIC_ORIGIN is not set, so the service cannot tell whether cookies may be marked Secure.\n" +
        "Set it to the address the browser uses for the app, without a path, e.g. https://example.com\n" +
        "(http://localhost:5173 in development).",
    );
  }
  publicOrigin = new URL(publicOrigin).origin;

  const apiPrefix = normaliseApiPrefix(env.SPORTS_APP_API_PREFIX);
  const base = normaliseBase(env.SPORTS_APP_BASE ?? DEFAULT_BASE);

  return {
    publicOrigin,
    apiPrefix,
    cookiePath: `${apiPrefix}/api`,
    cookieName: SESSION_COOKIE_NAME,
    loginPath: `${base}login`,
    settingsPath: `${base}account`,
    afterSignInPath: `${base}login`,
    wardOptions,
  };
}

export class ConfigError extends Error {}

export interface Config {
  host: string;
  port: number;
  dbFile: string;
  maxBodyBytes: number;
  quiet: boolean;
  auth: AuthConfig;
}

export function readConfig(env: Record<string, string | undefined>) {
  const rawPort = env.SPORTS_APP_PORT;
  const port = rawPort === undefined || rawPort === "" ? DEFAULT_PORT : Number(rawPort);
  const rawMax = env.SPORTS_APP_MAX_BODY_BYTES;
  const maxBodyBytes = rawMax === undefined || rawMax === "" ? DEFAULT_MAX_BODY_BYTES : Number(rawMax);

  return {
    host: env.SPORTS_APP_HOST ?? DEFAULT_HOST,
    port,
    dbFile: env.SPORTS_APP_DB ?? DEFAULT_DB_FILE,
    maxBodyBytes,
    quiet: env.SPORTS_APP_QUIET === "1",
  };
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const settings = readConfig(env);

  if (!Number.isInteger(settings.port) || settings.port < 0 || settings.port > 65535) {
    throw new ConfigError(`SPORTS_APP_PORT must be a port number, got ${String(settings.port)}`);
  }

  let auth: AuthConfig;
  try {
    auth = readAuthConfig(env);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ConfigError(`${message}\n\nSee server/README.md, "Configuration".`, { cause: error });
  }

  return { ...settings, auth };
}

export interface SeedConfig {
  dbFile: string;
  username: string;
  password: string;
}

export function loadSeedConfig(env: Record<string, string | undefined> = process.env): SeedConfig {
  return {
    dbFile: env.SPORTS_APP_DB ?? DEFAULT_DB_FILE,
    username: env.SPORTS_APP_SEED_USERNAME ?? "",
    password: env.SPORTS_APP_SEED_PASSWORD ?? "",
  };
}
