// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { POSTURAL_NOTICE, getRung } from "../../domain/ladders.ts";
import type { Pattern, StateDoc } from "@sports-app/shared/types.ts";
import { prescribe, recordSession, toSessionResult } from "../../domain/schedule.ts";
import { parse } from "../../persistence/codec.ts";
import { STORAGE_KEYS, emptyDoc } from "../../persistence/store.ts";
import { currentUrl, renderApp, resetBrowserState, seedUser } from "./harness.tsx";

const USERNAME = "alice";

function docWith(sessionsDone: Partial<Record<Pattern, number>> = {}): StateDoc {
  const base = emptyDoc(USERNAME);
  return { ...base, sessionsDone: { ...base.sessionsDone, ...sessionsDone } };
}

function docWithHistory(): StateDoc {
  const base = docWith();
  const result = toSessionResult(prescribe(base, "medium"), "2026-09-01T07:00:00.000Z");
  return withCyclePosition(recordSession(base, result), base.cyclePosition);
}

function withCyclePosition(doc: StateDoc, cyclePosition: number): StateDoc {
  return { ...doc, cyclePosition };
}

function nextButton(): HTMLButtonElement {
  return screen.getByTestId<HTMLButtonElement>("next");
}

function expectLive(button: HTMLButtonElement): void {
  expect(button.disabled).toBe(false);
  expect(button.hasAttribute("disabled")).toBe(false);
  expect(button.getAttribute("aria-disabled")).toBeNull();
  expect(getComputedStyle(button).pointerEvents).not.toBe("none");
}

type Router = Awaited<ReturnType<typeof renderApp>>["router"];

async function tapNext(router: Router): Promise<void> {
  const before = currentUrl(router);
  fireEvent.click(nextButton());
  await waitFor(() => expect(currentUrl(router)).not.toBe(before));
}

function precedes(a: Element, b: Element): boolean {
  return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

function storedDoc(): StateDoc {
  const stored = parse(localStorage.getItem(STORAGE_KEYS.live(USERNAME)) ?? "", {
    username: USERNAME,
  });
  if (!stored.ok) throw new Error(stored.error);
  return stored.doc;
}

beforeEach(() => {
  cleanup();
  resetBrowserState();
});

describe("Next is never gated", () => {
  it("is live before the countdown is started, while it runs, and after it is abandoned", async () => {
    seedUser(docWith());
    await renderApp(`/?v=medium&i=1&d=0`);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Front plank");

    expectLive(nextButton());

    fireEvent.click(screen.getByRole("button", { name: /^Start \d+s$/ }));
    expect(screen.getByRole("button", { name: "Stop the clock" })).toBeTruthy();
    expectLive(nextButton());

    fireEvent.click(screen.getByRole("button", { name: "Stop the clock" }));
    expect(screen.getByRole("button", { name: /^Start \d+s$/ })).toBeTruthy();
    expectLive(nextButton());
  });

  it("actually advances when tapped mid-countdown, not merely looks enabled", async () => {
    seedUser(docWith());
    const { router } = await renderApp(`/?v=medium&i=1&d=0`);
    fireEvent.click(screen.getByRole("button", { name: /^Start \d+s$/ }));
    await tapNext(router);
    expect(currentUrl(router)).toContain("d=1");
  });

  it("has no countdown at all on a rep exercise", async () => {
    seedUser(docWith());
    await renderApp(`/?v=medium&i=0&d=0`);
    expect(screen.queryByRole("timer")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Start/ })).toBeNull();
    expectLive(nextButton());
  });
});

describe("the stop rule", () => {
  it("renders above the cue list, and not inside it", async () => {
    seedUser(docWith());
    await renderApp(`/?v=medium&i=0&d=0`);

    const stop = screen.getByTestId("stop-rule");
    const cues = screen.getByTestId("cue-list");

    expect(cues.contains(stop)).toBe(false);
    expect(stop.contains(cues)).toBe(false);
    expect(precedes(stop, cues)).toBe(true);
  });

  it("is the rung’s own `stopRule`, verbatim", async () => {
    seedUser(docWith());
    await renderApp(`/?v=medium&i=0&d=0`);
    const rung = getRung("push", 2);
    expect(screen.getByTestId("stop-rule").textContent).toContain(rung.stopRule);
    expect(screen.getByTestId("cue-list").textContent).not.toContain(rung.stopRule);
  });

  it("follows the set card, with the comparison inside it, and comes before the cues", async () => {
    seedUser(docWithHistory());
    await renderApp("/?v=medium&i=0&d=0");

    const stop = screen.getByTestId("stop-rule");
    const card = screen.getByRole("region", { name: "This set" });
    const cues = screen.getByTestId("cue-list");

    expect(card.contains(screen.getByTestId("comparison"))).toBe(true);
    expect(card.contains(stop)).toBe(false);
    expect(card.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(stop.compareDocumentPosition(cues) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("is absent on the cardio slot, which has no rung and no stop rule", async () => {
    seedUser(withCyclePosition(docWith(), 2));
    await renderApp(`/?v=medium&i=0&d=0`);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Cardio");
    expect(screen.queryByTestId("stop-rule")).toBeNull();
  });
});

describe("a safetyCritical rung", () => {
  const AT_ARCHER = 84;
  const ARCHER = getRung("push", 8);

  it("renders its first cue in a separate element from the remaining cues", async () => {
    seedUser(docWith({ push: AT_ARCHER }));
    await renderApp(`/?v=medium&i=0&d=0`);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Archer push-up");
    expect(ARCHER.safetyCritical).toBe(true);

    const safety = screen.getByTestId("safety-cue");
    const list = screen.getByTestId("cue-list");

    expect(safety).not.toBe(list);
    expect(safety.contains(list)).toBe(false);
    expect(list.contains(safety)).toBe(false);

    expect(safety.textContent).toContain("Safety check first:");
    expect(list.textContent).not.toContain("Safety check first:");
    expect(list.querySelectorAll("li")).toHaveLength(ARCHER.cues.length - 1);

    const hero = screen.getByText(ARCHER.name);
    expect(precedes(hero, safety)).toBe(true);
    expect(precedes(safety, screen.getByTestId("stop-rule"))).toBe(true);
    expect(precedes(safety, list)).toBe(true);
  });

  it("is the only case that gets a separate block — an ordinary rung has none", async () => {
    seedUser(docWith());
    await renderApp(`/?v=medium&i=0&d=0`);
    expect(screen.queryByTestId("safety-cue")).toBeNull();
    expect(screen.getByTestId("cue-list").querySelectorAll("li")).toHaveLength(getRung("push", 2).cues.length);
  });
});

describe("POSTURAL_NOTICE", () => {
  it("appears verbatim on the pull exercise page", async () => {
    seedUser(docWith());
    await renderApp(`/?v=medium&i=2&d=0`);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Prone T raise");
    expect(document.body.textContent).toContain(POSTURAL_NOTICE);
  });

  it("appears verbatim on the home screen, where the pull exercise is listed", async () => {
    seedUser(docWith());
    await renderApp("/");
    expect(document.body.textContent).toContain(POSTURAL_NOTICE);
  });

  it("is a warning that never turns red and never offers to go away", async () => {
    seedUser(docWith());
    await renderApp(`/?v=medium&i=2&d=0`);
    const note = screen.getByTestId("honest-note");
    expect(note.querySelectorAll("button")).toHaveLength(0);
    expect(note.className).toContain("warn");
    expect(note.className).not.toContain("dang");
  });
});

describe("the countdown is not announced sixty times a minute", () => {
  it("is a role=timer whose numeral is hidden and is in no live region", async () => {
    seedUser(docWith());
    await renderApp(`/?v=medium&i=1&d=0`);

    const timer = screen.getByRole("timer");
    expect(timer.querySelector("[aria-live]")).toBeNull();
    expect(timer.getAttribute("aria-live")).toBeNull();
    const numeral = timer.querySelector('[aria-hidden="true"]');
    expect(numeral).not.toBeNull();
    expect(timer.getAttribute("aria-label")).toMatch(/^\d+ second hold$/);
  });

  it("announces the set transition once, politely, and on rep exercises too", async () => {
    seedUser(docWith());
    const { router } = await renderApp(`/?v=medium&i=0&d=0`);

    const region = screen.getByTestId("set-announcement");
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.textContent).toContain("Set 1 of 3");

    await tapNext(router);
    expect(screen.getByTestId("set-announcement").textContent).toContain("Set 2 of 3");
    expect(screen.getByTestId("set-announcement").textContent).toContain("sets of");
  });
});

describe("the position lives in the URL", () => {
  it("resumes on the same exercise after a reload", async () => {
    seedUser(docWith());
    const first = await renderApp(`/?v=medium&i=0&d=0`);

    await tapNext(first.router);
    await tapNext(first.router);
    await tapNext(first.router);

    const url = currentUrl(first.router);
    expect(url).toContain("i=1");
    const heading = screen.getByRole("heading", { level: 1 }).textContent;
    const rail = screen.getByText("2 of 3").textContent;

    cleanup();
    await renderApp(url);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(heading);
    expect(screen.getByText("2 of 3").textContent).toBe(rail);
  });

  it("clamps a position that no longer exists rather than breaking the screen", async () => {
    seedUser(docWith());
    await renderApp(`/?v=medium&i=99&d=99`);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Prone T raise");
    expectLive(nextButton());
  });
});

describe("logging is offered and never demanded", () => {
  async function playToTheEnd(router: Router, taps: number): Promise<void> {
    for (let tap = 0; tap < taps; tap += 1) await tapNext(router);
    await screen.findByText("Session complete.");
  }

  it("records nothing at all when the log buttons are never touched", async () => {
    seedUser(docWith({ push: 4 }));
    const { router } = await renderApp(`/?v=medium&i=0&d=0`);
    await playToTheEnd(router, 7);

    const text = localStorage.getItem(STORAGE_KEYS.live(USERNAME)) ?? "";
    expect(text).not.toContain("logged");
    for (const exercise of storedDoc().history[0]?.exercises ?? []) {
      expect("logged" in exercise).toBe(false);
    }
  });

  it("records the target when Log is tapped, and it survives the codec", async () => {
    seedUser(docWith({ push: 4 }));
    const { router } = await renderApp(`/?v=medium&i=0&d=0`);

    const log = screen.getByRole("button", { name: /^Log \d+ reps? for this set/ });
    const target = Number(/\d+/.exec(log.textContent ?? "")?.[0]);
    expect(Number.isFinite(target)).toBe(true);
    fireEvent.click(log);

    expect(screen.getByRole("button", { name: /^Logged \d+ reps?\. Tap to remove\./ })).toBeTruthy();

    await playToTheEnd(router, 7);

    const push = storedDoc().history[0]?.exercises.find((e) => e.pattern === "push");
    expect(push?.logged).toEqual([target]);
    expect(push?.sets).toBe(3);
  });

  it("takes a different number through Log other", async () => {
    seedUser(docWith({ push: 4 }));
    const { router } = await renderApp(`/?v=medium&i=0&d=0`);

    fireEvent.click(screen.getByRole("button", { name: "Log a different number for this set" }));
    fireEvent.change(screen.getByLabelText("Reps"), { target: { value: "11" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await playToTheEnd(router, 7);
    expect(storedDoc().history[0]?.exercises.find((e) => e.pattern === "push")?.logged).toEqual([11]);
  });

  it("does not change what comes next — the schedule is fixed either way", async () => {
    seedUser(docWith({ push: 4 }));
    const logged = await (async () => {
      const { router } = await renderApp(`/?v=medium&i=0&d=0`);
      fireEvent.click(screen.getByRole("button", { name: /^Log \d+ reps? for this set/ }));
      await playToTheEnd(router, 7);
      const doc = storedDoc();
      cleanup();
      return doc;
    })();

    resetBrowserState();
    seedUser(docWith({ push: 4 }));
    const skipped = await (async () => {
      const { router } = await renderApp(`/?v=medium&i=0&d=0`);
      await playToTheEnd(router, 7);
      const doc = storedDoc();
      cleanup();
      return doc;
    })();

    expect(logged.sessionsDone).toEqual(skipped.sessionsDone);
    expect(logged.cyclePosition).toBe(skipped.cyclePosition);
    expect(logged.history[0]?.exercises[0]?.logged).toBeDefined();
    expect(skipped.history[0]?.exercises[0]?.logged).toBeUndefined();
  });

  it("offers nothing to log on the cardio slot, which is prescribed by breathlessness", async () => {
    seedUser(withCyclePosition(docWith(), 2));
    await renderApp(`/?v=medium&i=0&d=0`);
    expect(screen.queryByRole("button", { name: /^Log/ })).toBeNull();
    expect(document.body.textContent).toContain("There is nothing to log.");
  });
});

describe("the variant is a load dial, never a signal", () => {
  async function playFullSession(variant: string): Promise<StateDoc> {
    resetBrowserState();
    seedUser(docWith({ push: 4 }));
    const { router } = await renderApp(`/?v=${variant}&i=0&d=0`);
    for (let tap = 0; tap < 7; tap += 1) await tapNext(router);
    await screen.findByText("Session complete.");

    const doc = storedDoc();
    cleanup();
    return doc;
  }

  it("advances sessionsDone exactly as medium would when easy is chosen", async () => {
    const easy = await playFullSession("easy");
    const medium = await playFullSession("medium");

    expect(easy.sessionsDone).toEqual(medium.sessionsDone);
    expect(easy.cyclePosition).toBe(medium.cyclePosition);
    expect(easy.history).toHaveLength(1);
    expect(medium.history).toHaveLength(1);

    expect(easy.history[0]?.variant).toBe("easy");
    expect(medium.history[0]?.variant).toBe("medium");
    const easyTarget = easy.history[0]?.exercises[0]?.targetValue ?? 0;
    const mediumTarget = medium.history[0]?.exercises[0]?.targetValue ?? 0;
    expect(easyTarget).toBeLessThan(mediumTarget);
  });
});

describe("the cardio slot", () => {
  it("is one page with five rounds and a sixty-second clock", async () => {
    seedUser(withCyclePosition(docWith(), 2));
    await renderApp(`/?v=medium&i=0&d=0`);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Cardio");
    expect(screen.getByRole("img", { name: "0 of 5 rounds marked" })).toBeTruthy();
    expect(screen.getByRole("timer", { name: "60 second hard round" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start 60s" })).toBeTruthy();
    expectLive(nextButton());
  });

  it("records no exercise of its own, only the daily block", async () => {
    seedUser(withCyclePosition(docWith(), 2));
    const { router } = await renderApp(`/?v=medium&i=0&d=0`);
    for (let tap = 0; tap < 9; tap += 1) await tapNext(router);
    await screen.findByText("Session complete.");

    expect(storedDoc().history[0]?.exercises.map((e) => e.pattern)).toEqual(["core", "pull"]);
  });
});
