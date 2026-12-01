// @vitest-environment jsdom
import { act, render } from "@testing-library/react";
import { createMemoryHistory } from "@tanstack/react-router";
import type { StateDoc } from "@sports-app/shared/types.ts";
import { configureAuth } from "../../../vendor/ward/ward-auth-react.js";
import { AUTH_BASE_PATH } from "../../persistence/auth.ts";
import { serialise } from "../../persistence/codec.ts";
import { SESSION_KEY } from "../../persistence/session.ts";
import { STORAGE_KEYS, clearReadOnly } from "../../persistence/store.ts";
import { AppRoot, createAppQueryClient, createAppRouter } from "../App.tsx";

if (typeof window !== "undefined") {
  window.scrollTo = () => {};
}

export function seedUser(doc: StateDoc): void {
  localStorage.setItem(SESSION_KEY, doc.username);
  localStorage.setItem(STORAGE_KEYS.live(doc.username), serialise(doc));
}

export function resetBrowserState(): void {
  localStorage.clear();
  clearReadOnly();
}

export interface FakeSessionUser {
  readonly username: string;
  readonly hasPassword?: boolean;
  readonly role?: string;
}

export interface FakeAuthOptions {
  readonly signedInAs?: FakeSessionUser | null;
  readonly origin?: "local" | "ward";
  readonly ward?: { readonly enabled: boolean; readonly linked?: boolean };
  readonly reason?: string;
  readonly accounts?: Readonly<Record<string, string>>;
  readonly href?: string;
  readonly down?: boolean;
  readonly setPasswordError?: string;
  readonly localPassword?: string;
  readonly tooManyAttempts?: { readonly retryAfterSeconds: number };
}

export interface FakeAuth {
  readonly calls: string[];
  readonly navigations: string[];
  readonly bodies: Record<string, unknown>;
  setDown(down: boolean): void;
}

export function installAuth(options: FakeAuthOptions = {}): FakeAuth {
  const calls: string[] = [];
  const navigations: string[] = [];
  const bodies: Record<string, unknown> = {};
  let user: FakeSessionUser | null = options.signedInAs ?? null;
  let linked = options.ward?.linked ?? false;
  let down = options.down ?? false;
  const origin = options.origin ?? "local";
  const wardEnabled = options.ward?.enabled ?? false;

  const json = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    });

  function sessionBody() {
    if (user === null) {
      return {
        user: null,
        session: null,
        ward: { enabled: wardEnabled, linked: false },
        ...(options.reason === undefined ? {} : { reason: options.reason }),
      };
    }
    return {
      user: { id: `id-${user.username}`, role: "user", hasPassword: true, ...user },
      session: { origin, expiresAt: Date.now() + 3_600_000 },
      ward: { enabled: wardEnabled, linked },
    };
  }

  const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).slice(AUTH_BASE_PATH.length);
    const method = init?.method ?? "GET";
    calls.push(`${method} ${path}`);
    if (typeof init?.body === "string") bodies[`${method} ${path}`] = JSON.parse(init.body);
    if (down) throw new TypeError("fetch failed");

    switch (`${method} ${path}`) {
      case "GET /session":
        return json(200, sessionBody());
      case "POST /login": {
        const { username, password } = JSON.parse(String(init?.body)) as {
          username: string;
          password: string;
        };
        if (options.accounts?.[username] !== password) {
          return json(401, { error: "invalid_credentials" });
        }
        user = { username };
        return json(200, sessionBody());
      }
      case "POST /logout":
        user = null;
        return new Response(null, { status: 204 });
      case "POST /ward/link":
      case "POST /ward/unlink": {
        if (method === "POST" && path === "/ward/unlink" && user !== null && user.hasPassword === false) {
          return json(409, { error: "no_local_password" });
        }
        if (options.tooManyAttempts !== undefined) {
          return json(429, {
            error: "too_many_attempts",
            retryAfterSeconds: options.tooManyAttempts.retryAfterSeconds,
          });
        }
        const { currentPassword } = JSON.parse(String(init?.body ?? "{}")) as { currentPassword?: unknown };
        if (typeof currentPassword !== "string") return json(400, { error: "invalid_request" });
        if (currentPassword !== (options.localPassword ?? "correct-horse-battery")) {
          return json(401, { error: "invalid_credentials" });
        }
        if (path === "/ward/link") return json(200, { url: "https://ward.example/oidc/auth?client_id=sports-app" });
        linked = false;
        return json(200, { signedOut: false });
      }
      case "POST /ward/start":
      case "POST /ward/reauthenticate":
        return json(200, { url: "https://ward.example/oidc/auth?client_id=sports-app" });
      case "POST /ward/set-password":
        return options.setPasswordError === undefined
          ? new Response(null, { status: 204 })
          : json(409, { error: options.setPasswordError });
      case "POST /password":
        return new Response(null, { status: 204 });
      case "POST /ward/logout":
        return json(200, { url: "https://ward.example/oidc/session/end" });
      default:
        return json(404, { error: "not_found" });
    }
  };

  const href = options.href ?? "http://localhost/sports-app/";
  configureAuth({
    basePath: AUTH_BASE_PATH,
    fetch: fetchImpl,
    navigate: (url: string) => {
      navigations.push(url);
    },
    location: { href, replace: () => {} },
  });

  return {
    calls,
    navigations,
    bodies,
    setDown: (value) => {
      down = value;
    },
  };
}

export async function renderApp(initialPath: string, auth: FakeAuthOptions | FakeAuth = {}) {
  const fake = "calls" in auth ? auth : installAuth(auth);
  const router = createAppRouter(createMemoryHistory({ initialEntries: [initialPath] }));
  const queryClient = createAppQueryClient();
  await router.load();
  let view!: ReturnType<typeof render>;
  await act(async () => {
    view = render(<AppRoot router={router} queryClient={queryClient} />);
  });
  return { ...view, router, queryClient, auth: fake };
}

export function currentUrl(router: Awaited<ReturnType<typeof renderApp>>["router"]): string {
  return `${router.state.location.pathname}${router.state.location.searchStr}`;
}
