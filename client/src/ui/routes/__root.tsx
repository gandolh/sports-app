import { Link, Outlet, createRootRoute } from "@tanstack/react-router";
import { currentUsername } from "../../persistence/session.ts";
import { Shell, ShellBody, ShellRail, ShellTitle } from "../components/Shell.tsx";

export const rootRoute = createRootRoute({
  beforeLoad: () => ({ username: currentUsername() }),
  component: () => <Outlet />,
  notFoundComponent: () => (
    <Shell>
      <ShellRail topBar>Not found</ShellRail>
      <ShellBody narrow>
        <ShellTitle title="There is no page at that address." size="movement" />
        <p className="text-body text-tx2">
          <Link to="/" className="text-accent underline">
            Go to today&rsquo;s session.
          </Link>
        </p>
      </ShellBody>
    </Shell>
  ),
});
