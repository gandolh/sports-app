import { configureAuth } from "../../vendor/ward/ward-auth-react.js";

export const API_PREFIX: string = __SPORTS_APP_API_PREFIX__;

export const AUTH_BASE_PATH = `${API_PREFIX}/api/auth`;

export function configureSessionAuth(): void {
  configureAuth({ basePath: AUTH_BASE_PATH });
}
