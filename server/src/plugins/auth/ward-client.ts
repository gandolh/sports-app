import { createWardClient } from "../../../vendor/ward/ward-auth.js";
import type { WardClient } from "../../../vendor/ward/ward-auth.js";
import type { AuthConfig } from "../../config.ts";

export async function openWardClient(
  config: AuthConfig,
  overrides: { fetch?: typeof fetch } = {},
): Promise<WardClient | undefined> {
  if (config.wardOptions === undefined) return undefined;
  return createWardClient({ ...config.wardOptions, ...overrides });
}
