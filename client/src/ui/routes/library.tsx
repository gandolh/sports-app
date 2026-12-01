import { Suspense, lazy, useDeferredValue, useMemo, useState } from "react";
import { Link, createRoute } from "@tanstack/react-router";
import { rootRoute } from "./__root.tsx";
import { toLogin } from "./next.ts";
import { Eyebrow, Shell, ShellBody, ShellRail, ShellTitle } from "../components/Shell.tsx";
import { HonestNote } from "../components/HonestNote.tsx";

const LibraryList = lazy(async () => {
  const { LIBRARY } = await import("../../domain/library.ts");
  return { default: () => <List exercises={LIBRARY} /> };
});

export const libraryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/library",
  beforeLoad: ({ context, location }) => {
    if (context.username === null) throw toLogin(location);
    return { username: context.username };
  },
  component: LibraryRoute,
});

function LibraryRoute() {
  return (
    <Shell>
      <ShellRail
        trailing={
          <Link to="/account" className="text-meta font-semibold text-accent">
            Account
          </Link>
        }
      >
        Reference
      </ShellRail>
      <ShellBody narrow>
        <ShellTitle title="Exercise reference" subtitle="Bodyweight movements, for looking things up" />
        <HonestNote label="What this list is not">
          A reference, not a plan. Nothing here is scheduled, and opening this page changes nothing about what you are
          asked to do next — the programme is still the five ladders, on the same fixed clock.
        </HonestNote>

        <Suspense
          fallback={
            <p className="mt-[var(--sp-4)] text-body text-tx2" role="status">
              Loading the reference…
            </p>
          }
        >
          <LibraryList />
        </Suspense>
      </ShellBody>
    </Shell>
  );
}

interface Entry {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly force: "push" | "pull" | "static" | null;
  readonly level: string;
  readonly mechanic: string | null;
  readonly primaryMuscles: readonly string[];
  readonly secondaryMuscles: readonly string[];
  readonly instructions: readonly string[];
}

function List({ exercises }: { readonly exercises: readonly Entry[] }) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);

  const matches = useMemo(() => {
    const needle = deferred.trim().toLowerCase();
    if (needle === "") return exercises;
    return exercises.filter(
      (e) =>
        e.name.toLowerCase().includes(needle) ||
        e.category.toLowerCase().includes(needle) ||
        e.level.toLowerCase().includes(needle) ||
        (e.force ?? "").toLowerCase().includes(needle) ||
        e.primaryMuscles.some((muscle) => muscle.toLowerCase().includes(needle)) ||
        e.secondaryMuscles.some((muscle) => muscle.toLowerCase().includes(needle)),
    );
  }, [exercises, deferred]);

  return (
    <>
      <label className="mt-[var(--sp-5)] block">
        <span className="sr-only">Search the exercise reference</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name, muscle, force or level"
          className="min-h-[var(--tap-row)] w-full rounded border border-edge bg-s1 px-[var(--sp-3)] text-body text-tx placeholder:text-tx3"
        />
      </label>

      <p className="mt-[var(--sp-2)] text-label text-tx3" role="status" aria-live="polite">
        {matches.length === exercises.length
          ? `${exercises.length} bodyweight exercises`
          : `${matches.length} of ${exercises.length}`}
      </p>

      {matches.length === 0 ? (
        <p className="mt-[var(--sp-5)] text-body text-tx2">
          Nothing matches “{deferred.trim()}”. This reference is bodyweight only, so anything needing a bar, a bench or
          a machine is deliberately absent.
        </p>
      ) : (
        <ul className="mt-[var(--sp-3)] grid gap-[var(--sp-2)]">
          {matches.map((exercise) => (
            <Row key={exercise.id} exercise={exercise} />
          ))}
        </ul>
      )}
    </>
  );
}

function Row({ exercise }: { readonly exercise: Entry }) {
  const muscles = [...new Set([...exercise.primaryMuscles, ...exercise.secondaryMuscles])].filter(
    (muscle) => muscle.length > 0,
  );

  const meta = [exercise.category, exercise.force, exercise.level].filter(
    (part): part is string => part !== null && part.length > 0,
  );
  return (
    <li>
      <details className="rounded border border-line bg-s1">
        <summary className="flex min-h-[var(--tap-row)] cursor-pointer items-center justify-between gap-[var(--sp-3)] px-[var(--sp-3)] py-[var(--sp-2)]">
          <span>
            <span className="block text-body font-semibold capitalize">{exercise.name}</span>
            <span className="block text-label text-tx3 capitalize">{meta.join(" · ")}</span>
          </span>
        </summary>
        <div className="border-t border-line px-[var(--sp-3)] py-[var(--sp-3)]">
          {muscles.length === 0 ? null : (
            <>
              <Eyebrow>Muscles</Eyebrow>
              <p data-testid="muscles" className="mt-[var(--sp-1)] text-meta text-tx2 capitalize">
                {muscles.join(" · ")}
              </p>
            </>
          )}
          <ol className="mt-[var(--sp-3)] grid gap-[var(--sp-2)]">
            {exercise.instructions.map((step, index) => (
              <li key={index} className="grid grid-cols-[1.3rem_minmax(0,1fr)] gap-[var(--sp-1)] text-meta text-tx2">
                <span className="font-bold text-tx3 tabular-nums">{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </details>
    </li>
  );
}
