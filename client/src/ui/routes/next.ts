import { redirect } from "@tanstack/react-router";

export interface LoginSearch {
  readonly next?: string | undefined;
}

export function toLogin(location: { readonly pathname: string }) {
  const search: LoginSearch = location.pathname === "/" ? {} : { next: location.pathname };
  return redirect({ to: "/login", search });
}

export function appPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.length === 0 || value.length > 512) return null;
  if (!value.startsWith("/") || value.includes("//") || value.includes("\\")) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  if (value.includes("?") || value.includes("#")) return null;
  if (value === "/login" || value === "/login/") return null;
  return value;
}

export function validateLoginSearch(raw: Record<string, unknown>): LoginSearch {
  return { next: appPath(raw["next"]) ?? undefined };
}

export function wardReturnTo(next: string): string {
  return `${import.meta.env.BASE_URL}login?next=${encodeURIComponent(next)}`;
}

export function nextFromWardReturn(returnTo: string | null): string | undefined {
  const page = `${import.meta.env.BASE_URL}login?`;
  if (returnTo === null || !returnTo.startsWith(page)) return undefined;
  return appPath(new URLSearchParams(returnTo.slice(page.length)).get("next")) ?? undefined;
}
