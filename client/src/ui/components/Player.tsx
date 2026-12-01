import { useCallback, useRef, useState } from "react";
import type { PrescribedExercise, Prescription } from "../../domain/schedule.ts";
import type { StateDoc } from "@sports-app/shared/types.ts";
import { useCountdown } from "../../session/timer.ts";
import { useSession } from "../../session/useSession.ts";
import type { PlayerPosition, SessionView } from "../../session/useSession.ts";
import { ExerciseFigure } from "../ExerciseFigure.tsx";
import { useCompleteSession } from "../document.ts";
import type { SessionLogs } from "../document.ts";
import { AlertBanner } from "./AlertBanner.tsx";
import { PrimaryButton, SecondaryButton } from "./Buttons.tsx";
import { Comparison } from "./Comparison.tsx";
import { CountdownRing } from "./CountdownRing.tsx";
import { CueList, SafetyCue } from "./Cues.tsx";
import { Dots } from "./Dots.tsx";
import { HonestNote, PosturalNote } from "./HonestNote.tsx";
import { LogControls } from "./LogControls.tsx";
import { Eyebrow, Shell, ShellBody, ShellFooter, ShellRail } from "./Shell.tsx";
import { SessionBar } from "./SessionBar.tsx";
import { useWide } from "./useMedia.ts";
import { StopRule } from "./StopRule.tsx";
import { PatternIcon } from "./icons.tsx";
import { LADDERS } from "../../domain/ladders.ts";
import { lastRecordFor, sanitiseLog } from "./history.ts";
import { rungSummary, targetLabel, unitWord } from "./format.ts";

export interface PlayerProps {
  readonly doc: StateDoc;
  readonly username: string;
  readonly prescription: Prescription;
  readonly rawPosition: Partial<PlayerPosition>;
  readonly readOnly: string | null;
  readonly onMove: (position: PlayerPosition) => void;
  readonly onFinished: () => void;
  readonly onStop: () => void;
}

export function Player(props: PlayerProps) {
  const view = useSession(props.prescription, props.rawPosition);
  if (view === null) {
    return (
      <Shell>
        <ShellRail>Session</ShellRail>
        <ShellBody>
          <p className="text-body text-tx2">This session has nothing in it. Go back and start again.</p>
        </ShellBody>
        <ShellFooter>
          <PrimaryButton onClick={props.onStop}>Back</PrimaryButton>
        </ShellFooter>
      </Shell>
    );
  }
  return <PlayerPage {...props} view={view} />;
}

type ItemLogs = ReadonlyMap<number, readonly (number | null)[]>;

function finishLogs(logs: ItemLogs, prescription: Prescription): SessionLogs {
  const out = new Map<number, readonly number[]>();
  for (const [itemIndex, sets] of logs) {
    const item = prescription.items[itemIndex];
    if (item === undefined || item.type !== "exercise") continue;
    const values = sets.filter((value): value is number => value !== null);
    if (values.length === 0) continue;
    out.set(itemIndex, sanitiseLog(values, item.sets));
  }
  return out;
}

function PlayerPage({
  doc,
  username,
  prescription,
  view,
  readOnly,
  onMove,
  onFinished,
  onStop,
}: PlayerProps & { readonly view: SessionView }) {
  const complete = useCompleteSession(username);
  const recorded = useRef(false);
  const [logs, setLogs] = useState<ItemLogs>(() => new Map());

  const { item, position, dotCount, secondsOnTheClock } = view;
  const countdown = useCountdown(secondsOnTheClock ?? 0, `${position.itemIndex}:${position.dotsFilled}`);

  const finishing = view.nextPosition === "finished";
  const cardio = item.type === "cardio";

  const setLog = useCallback(
    (value: number | null) => {
      setLogs((previous) => {
        const next = new Map(previous);
        const sets = [...(next.get(position.itemIndex) ?? [])];
        while (sets.length <= position.dotsFilled) sets.push(null);
        sets[position.dotsFilled] = value;
        next.set(position.itemIndex, sets);
        return next;
      });
    },
    [position.itemIndex, position.dotsFilled],
  );

  function next(): void {
    if (view.nextPosition !== "finished") {
      onMove(view.nextPosition);
      return;
    }
    if (recorded.current) return;
    recorded.current = true;
    complete.mutate(
      { doc, prescription, logs: finishLogs(logs, prescription) },
      {
        onSuccess: onFinished,
        onError: () => {
          recorded.current = false;
        },
      },
    );
  }

  const cues = cardio ? item.protocol.cues : item.rung.cues;
  const safety = !cardio && item.rung.safetyCritical === true ? cues[0] : undefined;
  const listedCues = safety === undefined ? cues : cues.slice(1);

  const loggedHere = logs.get(position.itemIndex)?.[position.dotsFilled] ?? null;
  const previous = cardio ? null : lastRecordFor(doc.history, item.pattern);

  const wide = useWide();
  const name = cardio ? item.protocol.label : item.rung.name;
  const setWord = cardio ? "Round" : "Set";

  const ladder = cardio ? null : (
    <div aria-hidden="true" className="mt-[var(--sp-2)] flex max-w-[200px] gap-[var(--sp-1)]">
      {Array.from({ length: LADDERS[item.pattern].rungs.length }, (_, index) => (
        <i
          key={index}
          className={`block h-2 flex-1 rounded-[3px] ${index === item.rungIndex ? "bg-accent" : "bg-line2"}`}
        />
      ))}
    </div>
  );

  const figure = (
    <div
      className={
        "grid place-items-center rounded-[12px] bg-s2 text-tx " +
        (cardio
          ? "h-[116px] min-[840px]:h-[176px]"
          : "h-[116px] max-[389px]:h-[96px] min-[840px]:h-auto min-[840px]:min-h-[300px] min-[840px]:flex-1")
      }
    >
      {cardio ? (
        <span className="text-accent">
          <PatternIcon pattern={null} size={wide ? 96 : 56} />
        </span>
      ) : (
        <ExerciseFigure rung={item.rung} size={wide ? 320 : 96} />
      )}
    </div>
  );

  const heading = (
    <div className="min-w-0">
      <h1 className="text-title leading-[var(--lh-title)] font-extrabold tracking-[var(--ls-title)] text-balance max-[389px]:text-[1.5rem] min-[840px]:text-[2rem]">
        {name}
      </h1>
      <p className="mt-[2px] flex flex-wrap gap-x-3 text-meta text-tx2 tabular-nums min-[840px]:text-body">
        {cardio ? (
          <>
            <span>{item.rounds} rounds</span>
            <span>{item.protocol.hardSeconds}s hard</span>
            <span>no ladder</span>
          </>
        ) : (
          <>
            <span>{rungSummary(item)}</span>
            <span>{item.pattern} ladder</span>
          </>
        )}
      </p>
      {ladder}
    </div>
  );

  const cueList = <CueList cues={listedCues} />;
  const notes = (
    <>
      {!cardio && item.ladderKind === "postural" ? <PosturalNote /> : null}
      {cardio ? <HonestNote label="What this dose reaches">{item.protocol.notice}</HonestNote> : null}
    </>
  );

  const setCard = (
    <section
      aria-label="This set"
      className="rounded-lg border border-line bg-s1 px-[var(--sp-4)] py-[var(--sp-3)] shadow-1 max-[389px]:px-[var(--sp-3)] max-[389px]:py-[var(--sp-2)] min-[840px]:px-6 min-[840px]:pt-5 min-[840px]:pb-6"
    >
      <div className="flex items-center justify-between gap-[var(--sp-3)]">
        <h2 className="text-body leading-[1.3] font-bold tabular-nums min-[840px]:text-h">
          {`${setWord} ${position.dotsFilled + 1} of ${dotCount}`}
        </h2>
        <Dots filled={position.dotsFilled} total={dotCount} noun={cardio ? "rounds" : "sets"} />
      </div>

      {item.type === "exercise" && item.unit === "reps" ? (
        <RepTarget item={item} />
      ) : (
        <>
          <CountdownRing
            total={secondsOnTheClock ?? 0}
            remaining={countdown.remaining}
            started={countdown.running || countdown.finished}
            label={cardio ? `${secondsOnTheClock} second hard round` : `${secondsOnTheClock} second hold`}
          >
            <span className="block text-mono leading-none font-extrabold tracking-[var(--ls-hero)] tabular-nums">
              {countdown.remaining}
            </span>
            <Eyebrow>{unitWord("seconds", countdown.remaining)}</Eyebrow>
          </CountdownRing>
          <div className="mt-[var(--sp-3)]">
            <SecondaryButton onClick={countdown.running ? countdown.reset : countdown.start}>
              {countdown.running
                ? "Stop the clock"
                : countdown.finished
                  ? `Run ${secondsOnTheClock}s again`
                  : `Start ${secondsOnTheClock}s`}
            </SecondaryButton>
            <p className="mt-[var(--sp-2)] text-center text-label text-tx2">
              The countdown is a guide. Next is live whether or not you run it.
            </p>
          </div>
        </>
      )}

      {cardio || item.type !== "exercise" ? null : (
        <Comparison
          unit={item.unit}
          lastTarget={previous?.targetValue ?? null}
          todayTarget={item.targetValue}
          lastLogged={previous?.logged ?? null}
        />
      )}
    </section>
  );

  const actions = (
    <>
      {cardio ? (
        <p className="text-center text-meta text-tx2">
          Judged by your breathing, not by a count. There is nothing to log.
        </p>
      ) : (
        <>
          <p className="text-center text-meta text-tx2 max-[389px]:text-label">
            Log the set, or just tap next — nothing here is required.
          </p>
          <LogControls target={item.targetValue} unit={item.unit} logged={loggedHere} onLog={setLog} />
        </>
      )}
      <PrimaryButton data-testid="next" onClick={next}>
        {finishing ? "Finish" : cardio ? "Next round" : "Next set"}
      </PrimaryButton>
    </>
  );

  return (
    <Shell>
      <SessionBar label={prescription.label} number={view.itemNumber} count={view.itemCount} onStop={onStop} />

      <p data-testid="set-announcement" className="sr-only" aria-live="polite">
        {cardio
          ? `Round ${position.dotsFilled + 1} of ${dotCount}. ${item.protocol.label}.`
          : `Set ${position.dotsFilled + 1} of ${dotCount}. ${item.rung.name}, ${targetLabel(item)}.`}
      </p>

      <ShellBody>
        <div className="grid gap-[var(--sp-3)] pt-[var(--sp-3)] max-[389px]:gap-[var(--sp-2)] min-[840px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] min-[840px]:items-stretch min-[840px]:gap-[var(--sp-4)] min-[840px]:pt-[var(--sp-4)]">
          <div className="grid content-start gap-[var(--sp-3)] max-[389px]:gap-[var(--sp-2)] min-[840px]:gap-[var(--sp-4)]">
            {readOnly === null ? null : <AlertBanner label="Read-only" text={readOnly} />}
            {complete.error === null ? null : <AlertBanner label="Not saved" text={complete.error.message} />}

            <section className="flex flex-col rounded-lg border border-line bg-s1 p-[var(--sp-3)] shadow-1 max-[389px]:p-[var(--sp-2)] min-[840px]:min-h-0 min-[840px]:p-6">
              <div className="grid grid-cols-[116px_minmax(0,1fr)] items-center gap-x-4 max-[389px]:grid-cols-[96px_minmax(0,1fr)] max-[389px]:gap-x-3 min-[840px]:flex min-[840px]:flex-col-reverse min-[840px]:items-stretch min-[840px]:gap-4">
                {figure}
                {heading}
              </div>
              {wide ? <div className="mt-[var(--sp-4)]">{cueList}</div> : null}
            </section>

            {safety === undefined ? null : <SafetyCue text={safety} />}
          </div>

          <div className="grid content-start gap-[var(--sp-3)] max-[389px]:gap-[var(--sp-2)] min-[840px]:gap-[var(--sp-4)]">
            {setCard}

            {cardio ? null : <StopRule text={item.rung.stopRule} />}

            {wide ? (
              <section className="grid gap-[var(--sp-2)] rounded-lg border border-line bg-s1 px-6 pt-5 pb-6 shadow-1">
                {actions}
              </section>
            ) : (
              <>
                <div>{cueList}</div>
                <div>{notes}</div>
              </>
            )}
          </div>
        </div>
        {wide ? notes : null}
      </ShellBody>

      {wide ? null : <ShellFooter>{actions}</ShellFooter>}
    </Shell>
  );
}

function RepTarget({ item }: { readonly item: PrescribedExercise }) {
  return (
    <div className="grid justify-items-center text-center">
      <span
        aria-hidden="true"
        className="block pt-[var(--sp-2)] text-hero leading-[var(--lh-hero)] font-extrabold tracking-[var(--ls-hero)] tabular-nums max-[389px]:pt-[var(--sp-1)] max-[389px]:text-[4.5rem] min-[840px]:text-[8.25rem]"
      >
        {item.targetValue}
      </span>
      <span aria-hidden="true" className="mt-[var(--sp-1)]">
        <Eyebrow>{unitWord(item.unit, item.targetValue)} this set</Eyebrow>
      </span>
      <span className="sr-only">{targetLabel(item)}</span>
    </div>
  );
}
