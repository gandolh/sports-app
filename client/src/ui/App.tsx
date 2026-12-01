import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import type { RouterHistory } from "@tanstack/react-router";
import { rootRoute } from "./routes/__root.tsx";
import { indexRoute } from "./routes/index.tsx";
import { planRoute } from "./routes/plan.tsx";
import { progressRoute } from "./routes/progress.tsx";
import { accountRoute } from "./routes/account.tsx";
import { libraryRoute } from "./routes/library.tsx";
import { loginRoute } from "./routes/login.tsx";
import { configureSessionAuth } from "../persistence/auth.ts";

configureSessionAuth();

const routeTree = rootRoute.addChildren([indexRoute, planRoute, progressRoute, accountRoute, libraryRoute, loginRoute]);

const basepath = import.meta.env.BASE_URL.replace(/\/+$/, "") || undefined;

export function createAppRouter(history?: RouterHistory) {
  return createRouter({
    routeTree,
    ...(basepath === undefined ? {} : { basepath }),
    ...(history === undefined ? {} : { history }),
    defaultPreload: false,
  });
}

export const router = createAppRouter();

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: Infinity,
        gcTime: Infinity,
        retry: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
      mutations: { retry: false },
    },
  });
}

export function AppRoot({
  router: appRouter,
  queryClient,
}: {
  readonly router: ReturnType<typeof createAppRouter>;
  readonly queryClient: QueryClient;
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={appRouter} />
    </QueryClientProvider>
  );
}

const queryClient = createAppQueryClient();

export function App() {
  return <AppRoot router={router} queryClient={queryClient} />;
}
