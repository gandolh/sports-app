import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createRoute, useNavigate } from "@tanstack/react-router";
import { rootRoute } from "./__root.tsx";
import { nextFromWardReturn, validateLoginSearch, wardReturnTo } from "./next.ts";
import { useLogin, useSession, useWardSignIn } from "../../../vendor/ward/ward-auth-react.js";
import { setCurrentUsername } from "../../persistence/session.ts";
import { AlertBanner } from "../components/AlertBanner.tsx";
import { PrimaryButton, SecondaryButton } from "../components/Buttons.tsx";
import { describeAuthIssue } from "../components/authMessages.ts";
import { FieldControl, FieldLabel, FieldRoot } from "../components/ui/Field.tsx";
import { Shell, ShellBody, ShellFooter, ShellRail, ShellTitle } from "../components/Shell.tsx";

export const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  validateSearch: validateLoginSearch,
  component: LoginRoute,
});

function LoginRoute() {
  const session = useSession();
  const { login, pending, error: loginError, reset: resetLogin } = useLogin();
  const ward = useWardSignIn();
  const navigate = useNavigate();
  const next = loginRoute.useSearch().next ?? nextFromWardReturn(ward.returnTo);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberError, setRememberError] = useState<string | null>(null);

  const signedInAs = session.status === "signed_in" ? session.user.username : null;

  useEffect(() => {
    if (signedInAs === null) return;
    const remembered = setCurrentUsername(signedInAs);
    if (remembered.ok) {
      void navigate({ to: next ?? "/", replace: true });
      return;
    }
    const timer = setTimeout(() => setRememberError(remembered.error), 0);
    return () => clearTimeout(timer);
  }, [signedInAs, next, navigate]);

  function submit(event: FormEvent): void {
    event.preventDefault();
    ward.reset();
    void login(username.trim(), password);
  }

  const wardEnabled = (session.status === "signed_in" || session.status === "signed_out") && session.ward.enabled;

  const notice =
    ward.error !== null
      ? describeAuthIssue(ward.error)
      : loginError !== null
        ? describeAuthIssue(loginError)
        : session.status === "signed_out" && session.reason !== undefined
          ? describeAuthIssue({ code: session.reason })
          : null;

  return (
    <Shell>
      <ShellRail>Calisthenics</ShellRail>
      <ShellBody narrow>
        <ShellTitle
          title="Sign in"
          subtitle="Your account on this service. Training itself works offline once you are in."
        />
        {rememberError === null ? null : <AlertBanner label="Not remembered" text={rememberError} />}
        {notice === null ? null : <AlertBanner label="Not signed in" text={notice} />}

        <form id="login-form" onSubmit={submit} noValidate className="mt-[var(--sp-3)]">
          <div className="flex flex-col gap-[var(--sp-3)]">
            <FieldRoot>
              <FieldLabel>Username</FieldLabel>
              <FieldControl
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  resetLogin();
                }}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
            </FieldRoot>
            <FieldRoot>
              <FieldLabel>Password</FieldLabel>
              <FieldControl
                type="password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  resetLogin();
                }}
                autoComplete="current-password"
              />
            </FieldRoot>
          </div>
        </form>
      </ShellBody>
      <ShellFooter
        above={
          wardEnabled ? (
            <SecondaryButton
              type="button"
              onClick={() => void ward.signIn(next === undefined ? {} : { returnTo: wardReturnTo(next) })}
            >
              Sign in with Ward
            </SecondaryButton>
          ) : undefined
        }
      >
        <PrimaryButton type="submit" form="login-form" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </PrimaryButton>
      </ShellFooter>
    </Shell>
  );
}
