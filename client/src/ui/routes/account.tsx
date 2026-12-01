import { useState } from "react";
import type { ReactNode } from "react";
import { Link, createRoute } from "@tanstack/react-router";
import { LADDERS, getRung, topRungIndex } from "../../domain/ladders.ts";
import { rangeAt, rungIndexAt } from "../../domain/schedule.ts";
import { milestonesReached, totalWork } from "../../domain/milestones.ts";
import { PATTERNS } from "@sports-app/shared/types.ts";
import type { Pattern, StateDoc } from "@sports-app/shared/types.ts";
import { rootRoute } from "./__root.tsx";
import { toLogin } from "./next.ts";
import { useDocument, useStartFresh } from "../document.ts";
import { AlertBanner } from "../components/AlertBanner.tsx";
import { QuietButton, SecondaryButton } from "../components/Buttons.tsx";
import { SignInSettings } from "../components/SignInSettings.tsx";
import { SyncSettings } from "../components/SyncSettings.tsx";
import { TabBar } from "../components/TabBar.tsx";
import { Eyebrow, SectionHeading, Shell, ShellBody, ShellRail, ShellTitle } from "../components/Shell.tsx";
import { RadioGroup } from "../components/ui/RadioGroup.tsx";
import { ACCENTS, readAccent, readTheme, setAccent, setTheme } from "../components/theme.ts";
import type { Accent, ThemeChoice } from "../components/theme.ts";
import { PATTERN_LABEL, formatHoldTime, groupDigits } from "../components/format.ts";

export const accountRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/account",
  beforeLoad: ({ context, location }) => {
    if (context.username === null) throw toLogin(location);
    return { username: context.username };
  },
  component: AccountRoute,
});

function AccountRoute() {
  const { username } = accountRoute.useRouteContext();
  const { data: snapshot } = useDocument(username);

  return (
    <Shell>
      <ShellRail topBar>Account</ShellRail>
      <ShellBody narrow>
        <ShellTitle title={username} />
        {snapshot.readOnly === null ? null : <AlertBanner label="Read-only" text={snapshot.readOnly} />}

        {snapshot.doc === null ? (
          <>
            <p className="mt-[var(--sp-3)] text-body text-tx2">
              The stored document could not be read, so there is nothing to total up here.
            </p>
            <Recovery username={username} rawText={snapshot.rawText} />
          </>
        ) : (
          <AccountBody doc={snapshot.doc} />
        )}

        {snapshot.doc === null ? null : <SyncSettings doc={snapshot.doc} username={username} />}

        <SectionHeading>Reference</SectionHeading>
        <p className="text-body text-tx2">
          A bodyweight exercise reference — 325 movements with instructions, for looking something up. Nothing in it is
          scheduled, and reading it changes nothing about what you are asked to do next.
        </p>
        <div className="mt-[var(--sp-2)]">
          <Link
            to="/library"
            className="inline-flex min-h-[var(--tap-row)] items-center rounded border border-edge px-[var(--sp-4)] text-btn font-semibold text-tx"
          >
            Open the reference
          </Link>
        </div>

        <Appearance />

        <SignInSettings />
      </ShellBody>
      <TabBar active="you" />
    </Shell>
  );
}

function AccountBody({ doc }: { readonly doc: StateDoc }) {
  const work = totalWork(doc);
  const milestones = milestonesReached(doc);
  const ceilings = PATTERNS.filter(
    (pattern) => rungIndexAt(pattern, doc.sessionsDone[pattern]) === topRungIndex(pattern),
  );

  return (
    <>
      <div className="grid place-items-center py-[var(--sp-6)] text-center">
        <span className="block text-mono leading-none font-extrabold tracking-[var(--ls-hero)] tabular-nums">
          {groupDigits(work.sessions)}
        </span>
        <span className="mt-[var(--sp-2)] block">
          <Eyebrow>{work.sessions === 1 ? "session completed" : "sessions completed"}</Eyebrow>
        </span>
      </div>

      <SectionHeading>Total work ever</SectionHeading>
      <TotalsCard>
        <Row label="Reps" value={groupDigits(work.reps)} />
        <Row label="Time held" value={formatHoldTime(work.holdSeconds)} />
        {PATTERNS.map((pattern) => (
          <Row key={pattern} label={PATTERN_LABEL[pattern]} value={patternTotal(work.perPattern[pattern], pattern)} />
        ))}
      </TotalsCard>
      <p className="mt-[var(--sp-2)] text-meta text-tx2">
        This is work the schedule asked for, added up. Sets you log are not counted here, so a session you didn&rsquo;t
        log adds the same as one you did. The player shows what you logged the next time you do that exercise.
      </p>

      {ceilings.length === 0 ? null : (
        <>
          <SectionHeading>Ladders finished</SectionHeading>
          {ceilings.map((pattern) => (
            <p key={pattern} className="mt-[var(--sp-2)] text-body text-tx2">
              {ceilingSentence(pattern)}
            </p>
          ))}
        </>
      )}

      <SectionHeading>Milestones</SectionHeading>
      {milestones.length === 0 ? (
        <p className="text-body text-tx2">
          Nothing yet — the first one lands the first time a ladder moves up a rung, about six weeks in. Start a session
          from the home screen.
        </p>
      ) : (
        <ol>
          {milestones.map((milestone, index) => (
            <li
              key={`${milestone.sessionNumber}-${index}`}
              data-testid="milestone"
              className="mt-[var(--sp-2)] rounded border border-line bg-s1 p-[var(--sp-3)] shadow-1"
            >
              <span data-testid="milestone-ordinal">
                <Eyebrow className="text-tx3 tabular-nums">{`Session ${milestone.sessionNumber}`}</Eyebrow>
              </span>
              <p className="mt-[2px] text-body text-tx">{milestone.label}</p>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

function Appearance() {
  const [theme, setThemeState] = useState<ThemeChoice>(() => readTheme());
  const [accent, setAccentState] = useState<Accent>(() => readAccent());

  function chooseTheme(choice: ThemeChoice): void {
    setTheme(choice);
    setThemeState(choice);
  }

  function chooseAccent(choice: Accent): void {
    setAccent(choice);
    setAccentState(choice);
  }

  const accents = ACCENTS.map((name) => ({ value: name, label: name }));
  const themes = [
    { value: "system", label: "System" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
  ] as const;

  return (
    <>
      <SectionHeading>Appearance</SectionHeading>

      <Eyebrow>Theme</Eyebrow>
      <RadioGroup
        label="Theme"
        options={themes}
        value={theme}
        onValueChange={chooseTheme}
        className="mt-[var(--sp-2)] flex gap-[var(--sp-2)]"
        optionClassName="flex-1 text-btn"
      />

      <div className="mt-[var(--sp-4)]">
        <Eyebrow>Accent</Eyebrow>
      </div>

      <RadioGroup
        label="Accent colour"
        options={accents}
        value={accent}
        onValueChange={chooseAccent}
        className="mt-[var(--sp-2)] grid grid-cols-4 gap-[var(--sp-2)]"
        optionClassName="text-meta capitalize"
      />
    </>
  );
}

function TotalsCard({ children }: { readonly children: ReactNode }) {
  return <div className="mt-[var(--sp-2)] rounded border border-line bg-s1 shadow-1">{children}</div>;
}

function Row({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="flex items-center justify-between gap-[var(--sp-2)] border-b border-line px-[var(--sp-3)] py-[var(--sp-2)] last:border-b-0">
      <span className="text-body text-tx2">{label}</span>
      <span className="text-body font-semibold tabular-nums">{value}</span>
    </div>
  );
}

function Recovery({ username, rawText }: { readonly username: string; readonly rawText: string | null }) {
  const startFresh = useStartFresh(username);
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <SectionHeading>Recovery</SectionHeading>
      <p className="text-body text-tx2">
        Nothing has been written and nothing will be until you say so. Take a copy of the file first: it is plain JSON,
        the problem is often one character, and a text editor is a better repair tool than anything this app could
        offer.
      </p>

      <div className="mt-[var(--sp-2)]">
        {rawText === null ? (
          <p className="text-meta text-tx3">
            The stored text could not be read back either, so there is nothing to download.
          </p>
        ) : (
          <SecondaryButton onClick={() => downloadText(`${username}-training-history.json`, rawText)}>
            Download the file
          </SecondaryButton>
        )}
      </div>

      <p className="mt-[var(--sp-2)] text-meta text-tx2">
        Replacing it starts every ladder at the bottom rung and every counter at zero. The downloaded copy is then the
        only one that exists.
      </p>

      {startFresh.error === null ? null : <AlertBanner label="Not replaced" text={startFresh.error.message} />}

      <div className="mt-[var(--sp-2)] flex items-center gap-[var(--sp-2)]">
        {confirming ? (
          <>
            <SecondaryButton onClick={() => setConfirming(false)}>Keep it</SecondaryButton>
            <QuietButton onClick={() => startFresh.mutate()}>
              {startFresh.isPending ? "Replacing…" : "Yes, replace it"}
            </QuietButton>
          </>
        ) : (
          <QuietButton onClick={() => setConfirming(true)}>Replace it with an empty history</QuietButton>
        )}
      </div>
    </>
  );
}

function downloadText(filename: string, text: string): void {
  if (typeof URL.createObjectURL !== "function") return;
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function patternTotal(totals: { readonly reps: number; readonly holdSeconds: number }, pattern: Pattern): string {
  if (LADDERS[pattern].unit === "seconds") return formatHoldTime(totals.holdSeconds);
  return `${groupDigits(totals.reps)} reps`;
}

function ceilingSentence(pattern: Pattern): string {
  const top = topRungIndex(pattern);
  const rung = getRung(pattern, top);
  const range = rangeAt(pattern, top);
  const unit = LADDERS[pattern].unit === "reps" ? "reps" : "seconds";
  return (
    `${PATTERN_LABEL[pattern]} has reached the top of its ladder — ${rung.name}. ` +
    `There is no rung above it, so the target now cycles between ${range.min} and ` +
    `${range.max} ${unit} and keeps cycling. That is the ceiling of what floor-only ` +
    `training offers, and reaching it is a finish.`
  );
}
