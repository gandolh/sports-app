// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StateDoc } from "@sports-app/shared/types.ts";
import { CURRENT_SCHEMA_VERSION } from "@sports-app/shared/types.ts";
import { LADDERS, POSTURAL_NOTICE, getRung } from "../../domain/ladders.ts";
import { prescribe, recordSession, toSessionResult } from "../../domain/schedule.ts";
import { serialise } from "../../persistence/codec.ts";
import { SESSION_KEY } from "../../persistence/session.ts";
import { STORAGE_KEYS, emptyDoc } from "../../persistence/store.ts";
import { ACCENTS } from "../components/theme.ts";
import { currentUrl, renderApp, resetBrowserState, seedUser } from "./harness.tsx";

const USERNAME = "alice";
const DAY_MS = 86_400_000;

function trained(count: number): StateDoc {
  const anchor = Date.parse("2026-01-01T07:00:00.000Z");
  let doc = emptyDoc(USERNAME);
  for (let index = 0; index < count; index += 1) {
    const at = new Date(anchor + index * DAY_MS).toISOString();
    doc = recordSession(doc, toSessionResult(prescribe(doc, "medium"), at));
  }
  return doc;
}

function endingDaysAgo(daysAgo: number): StateDoc {
  const sessions = 6;
  const now = Date.now();
  let doc = emptyDoc(USERNAME);
  for (let index = 0; index < sessions; index += 1) {
    const at = new Date(now - (daysAgo + sessions - 1 - index) * DAY_MS).toISOString();
    doc = recordSession(doc, toSessionResult(prescribe(doc, "medium"), at));
  }
  return doc;
}

beforeEach(() => {
  cleanup();
  resetBrowserState();
  vi.unstubAllGlobals();
});

describe("/ — Today", () => {
  it("leads with the day, the session number and the rung it is on", async () => {
    seedUser(emptyDoc(USERNAME));
    await renderApp("/");

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Push day");
    expect(screen.getByText(/^Session 1 · push rung \d+ of \d+$/)).toBeTruthy();
  });

  it("shows the week as a ring, three tiles and a heatmap", async () => {
    seedUser(endingDaysAgo(0));
    await renderApp("/");

    expect(screen.getByRole("img", { name: /^This week: \d+ of 7 sessions\.$/ })).toBeTruthy();
    expect(screen.getByRole("img", { name: /^Trained on \d+ of the last 42 days\.$/ })).toBeTruthy();
    expect(screen.getByText(/^\d+ sessions completed\.$/)).toBeTruthy();
    expect(screen.getByText(/^\d+ days in a row\.$/)).toBeTruthy();
    expect(screen.getByText(/reps prescribed and completed, all time\.$/)).toBeTruthy();
  });

  it("lists today’s exercises with the target as prose, and the postural notice verbatim", async () => {
    seedUser(emptyDoc(USERNAME));
    await renderApp("/");

    expect(screen.getByText("3 sets of 5 reps")).toBeTruthy();
    expect(screen.getByText("2 sets of a 20 second hold")).toBeTruthy();
    expect(document.body.textContent).toContain(POSTURAL_NOTICE);
  });

  it("starts a medium session from the one primary, and easier and harder are one tap each", async () => {
    seedUser(emptyDoc(USERNAME));
    const { router } = await renderApp("/");

    expect(screen.getByRole("button", { name: "Start today's session, easier" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start today's session, harder" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Start workout" }));
    await waitFor(() => expect(currentUrl(router)).toContain("v=medium"));
    expect(currentUrl(router)).toContain("i=0");
  });

  it("carries the four-item tab bar with Today marked as current", async () => {
    seedUser(emptyDoc(USERNAME));
    await renderApp("/");

    const bar = screen.getByRole("navigation", { name: "Sections" });
    expect(bar.textContent).toBe("TodayPlanProgressYou");
    expect(bar.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(bar.querySelector('[aria-current="page"]')?.textContent).toBe("Today");
  });

  it("has no tab bar in the player — a session is a mode, not a destination", async () => {
    seedUser(emptyDoc(USERNAME));
    await renderApp("/?v=medium&i=0&d=0");
    expect(screen.queryByRole("navigation", { name: "Sections" })).toBeNull();
  });

  it("puts today’s plan above the history block", async () => {
    seedUser(endingDaysAgo(0));
    await renderApp("/");

    const headings = [...document.querySelectorAll("h2")].map((h) => h.textContent);
    expect(headings).toContain("Up first");
    expect(headings).toContain("How it is going");
    expect(headings.indexOf("Up first")).toBeLessThan(headings.indexOf("How it is going"));

    const plan = document.querySelector("h2");
    const ring = screen.getByRole("img", { name: /This week: \d+ of \d+ sessions\./ });
    expect(plan?.textContent).toBe("Up first");
    expect(plan?.compareDocumentPosition(ring) ?? 0 & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("renders no emoji anywhere, including the streak pill", async () => {
    seedUser(endingDaysAgo(0));
    await renderApp("/");
    expect(document.body.textContent ?? "").not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it("prescribes exactly the same session after a fortnight away as after a night’s sleep", async () => {
    async function read(daysAgo: number) {
      resetBrowserState();
      seedUser(endingDaysAgo(daysAgo));
      await renderApp("/");
      const title = screen.getByRole("heading", { level: 1 }).textContent;
      const summary = screen.getByText(/^Session \d+ · /).textContent;
      const targets = Array.from(document.querySelectorAll(".sr-only"))
        .map((node) => node.textContent ?? "")
        .filter((text) => / sets? of /.test(text));
      const streak = screen.getByText(/^\d+ days in a row\.$/).textContent;
      cleanup();
      return { title, summary, targets, streak };
    }

    const fresh = await read(0);
    const lapsed = await read(14);

    expect(fresh.targets.length).toBeGreaterThan(0);
    expect(lapsed.title).toBe(fresh.title);
    expect(lapsed.summary).toBe(fresh.summary);
    expect(lapsed.targets).toEqual(fresh.targets);
    expect(lapsed.streak).not.toBe(fresh.streak);
    expect(lapsed.streak).toBe("0 days in a row.");
  });
});

describe("/login", () => {
  it("is where a browser with nobody logged in ends up", async () => {
    const { router } = await renderApp("/");
    expect(currentUrl(router)).toBe("/login");
  });

  it("has no tab bar — it is not one of the four destinations", async () => {
    await renderApp("/login");
    expect(screen.queryByRole("navigation", { name: "Sections" })).toBeNull();
  });

  it("has no register link: an account comes from the seed or from Ward", async () => {
    await renderApp("/login");
    expect(screen.queryByText(/register|create an account|sign up/i)).toBeNull();
  });

  it("still lets an established session open the app with fetch throwing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => {
        throw new Error("offline");
      }),
    );

    seedUser(trained(0));
    const { router } = await renderApp("/");

    await waitFor(() => expect(currentUrl(router)).toBe("/"));
    expect(screen.getByRole("button", { name: "Start workout" })).toBeTruthy();
  });
});

describe("/plan", () => {
  it("carries the four-item tab bar with Plan marked as current", async () => {
    seedUser(trained(4));
    await renderApp("/plan");

    const bar = screen.getByRole("navigation", { name: "Sections" });
    expect(bar.querySelector('[aria-current="page"]')?.textContent).toBe("Plan");
  });

  it("renders a calendar with exactly one day marked as today", async () => {
    seedUser(trained(4));
    await renderApp("/plan");

    expect(document.querySelector("table")).toBeTruthy();
    expect(screen.getAllByText(/today/).length).toBe(1);
  });

  it("shows seven sessions in rotation order, numbered by session and not by day", async () => {
    seedUser(trained(4));
    await renderApp("/plan");

    const cards = document.querySelectorAll("ol > li");
    expect(cards).toHaveLength(7);

    expect(Array.from(cards).map((card) => card.querySelector("h3")?.textContent)).toEqual([
      "Legs",
      "Cardio",
      "Push",
      "Legs",
      "Cardio",
      "Push",
      "Legs",
    ]);

    expect(screen.getByText(/Session 5/)).toBeTruthy();
    expect(screen.getByText("Session 11")).toBeTruthy();
  });

  it("surfaces POSTURAL_NOTICE, since every one of the seven contains the pull exercise", async () => {
    seedUser(trained(1));
    await renderApp("/plan");
    expect(document.body.textContent).toContain(POSTURAL_NOTICE);
  });

  it("leaves the stored document completely untouched by the projection", async () => {
    const doc = trained(3);
    seedUser(doc);
    const before = localStorage.getItem(STORAGE_KEYS.live(USERNAME));
    await renderApp("/plan");
    expect(localStorage.getItem(STORAGE_KEYS.live(USERNAME))).toBe(before);
  });

  it("carries the honest note about what a missed day costs", async () => {
    seedUser(emptyDoc(USERNAME));
    await renderApp("/plan");

    expect(document.body.textContent).toContain("The rotation moves when you train, not when the calendar does");
    expect(document.body.textContent).toContain("is marked because you asked to see it");
    expect(document.body.textContent).toContain("the next session is still the next session");
  });
});

describe("/progress", () => {
  it("carries the four-item tab bar with Progress marked as current", async () => {
    seedUser(trained(20));
    await renderApp("/progress");

    const bar = screen.getByRole("navigation", { name: "Sections" });
    expect(bar.querySelector('[aria-current="page"]')?.textContent).toBe("Progress");
  });

  it("draws the push-target chart as one labelled image, with tiles above it", async () => {
    seedUser(trained(20));
    await renderApp("/progress");

    expect(screen.getByRole("img", { name: /push rep target/i })).toBeTruthy();
    expect(document.querySelector("polyline")).toBeTruthy();
    expect(screen.getByText(/^\d+ sessions completed\.$/)).toBeTruthy();
    expect(screen.getByText(/^\d+ milestones reached\.$/)).toBeTruthy();
    expect(screen.getByText(/^\d+ ladders reached their top rung\.$/)).toBeTruthy();
  });

  it("carries the honest note that the chart is the schedule, not a measurement", async () => {
    seedUser(trained(20));
    await renderApp("/progress");

    expect(document.body.textContent).toContain(
      "The app prescribes on a fixed six-week clock and never adapts to what you log",
    );
    expect(document.body.textContent).toContain("this line was knowable on day one");
  });

  it("lists milestones newest first, keyed by session number", async () => {
    seedUser(trained(130));
    await renderApp("/progress");

    const ordinals = Array.from(document.querySelectorAll('[data-testid="milestone-ordinal"]')).map((node) =>
      Number((node.textContent ?? "").replace("Session ", "")),
    );
    expect(ordinals.length).toBeGreaterThan(1);
    for (let index = 1; index < ordinals.length; index += 1) {
      expect(ordinals[index - 1] ?? 0).toBeGreaterThanOrEqual(ordinals[index] ?? 0);
    }
  });

  it("teaches the empty state rather than showing an empty list", async () => {
    seedUser(emptyDoc(USERNAME));
    await renderApp("/progress");
    expect(document.body.textContent).toContain("Nothing yet");
    expect(document.querySelectorAll('[data-testid="milestone"]')).toHaveLength(0);
  });

  function seedV4(push: number): void {
    const fresh = emptyDoc(USERNAME);
    const text = serialise({ ...fresh, sessionsDone: { ...fresh.sessionsDone, push } }).replace(
      `"schemaVersion": ${CURRENT_SCHEMA_VERSION}`,
      '"schemaVersion": 4',
    );
    expect(text).toContain('"schemaVersion": 4');
    localStorage.setItem(SESSION_KEY, USERNAME);
    localStorage.setItem(STORAGE_KEYS.live(USERNAME), text);
  }

  function todayMarker(): { readonly label: string; readonly left: string } {
    const chart = screen.getByRole("img", { name: /push rep target/i });
    const dot = chart.querySelector("span");
    expect(dot).toBeTruthy();
    return { label: chart.getAttribute("aria-label") ?? "", left: dot?.style.left ?? "" };
  }

  const DOMAIN = LADDERS.push.rungs.length * LADDERS.push.sessionsPerRung;

  it('puts "today" where a migrated v4 document now sits, on the same rung', async () => {
    seedV4(14);
    await renderApp("/progress");

    expect(DOMAIN).toBe(126);
    expect(getRung("push", 4).id).toBe("push-04-full");
    const { label, left } = todayMarker();
    expect(label).toContain("Currently rung 5 of 9, targeting 5 reps.");
    expect(screen.getByText("rung 5 of 9")).toBeTruthy();
    expect(left).toBe(`${(28 / DOMAIN) * 100}%`);
  });

  it('leaves "today" alone for a v4 document below the insertion', async () => {
    seedV4(13);
    await renderApp("/progress");

    expect(getRung("push", 2).id).toBe("push-03-knees");
    const { label, left } = todayMarker();
    expect(label).toContain("Currently rung 3 of 9, targeting 12 reps.");
    expect(left).toBe(`${(13 / DOMAIN) * 100}%`);
  });
});

describe("/account", () => {
  it("stamps the chosen theme on the root, System included", async () => {
    seedUser(trained(2));
    await renderApp("/account");

    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    fireEvent.click(screen.getByRole("radio", { name: "Light" }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    fireEvent.click(screen.getByRole("radio", { name: "System" }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("system");
    expect(localStorage.getItem("sports-app.theme")).toBe("system");
  });

  it("stamps a chosen accent, and stores mint as the absence of one", async () => {
    seedUser(trained(2));
    await renderApp("/account");

    fireEvent.click(screen.getByRole("radio", { name: "violet" }));
    expect(document.documentElement.getAttribute("data-accent")).toBe("violet");
    expect(localStorage.getItem("sports-app.accent")).toBe("violet");

    fireEvent.click(screen.getByRole("radio", { name: "mint" }));
    expect(document.documentElement.hasAttribute("data-accent")).toBe(false);
    expect(localStorage.getItem("sports-app.accent")).toBeNull();
  });

  it("makes each appearance group one Tab stop, with arrow keys that move and choose", async () => {
    seedUser(trained(2));
    await renderApp("/account");

    const group = screen.getByRole("radiogroup", { name: "Theme" });
    const stops = Array.from(group.querySelectorAll('[role="radio"]')).filter(
      (node) => node.getAttribute("tabindex") === "0",
    );
    expect(stops).toHaveLength(1);

    const light = screen.getByRole("radio", { name: "Light" });
    expect(light.getAttribute("aria-checked")).toBe("true");
    light.focus();
    fireEvent.keyDown(light, { key: "ArrowRight" });
    await waitFor(() => expect(screen.getByRole("radio", { name: "Dark" }).getAttribute("aria-checked")).toBe("true"));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });

  it("offers every accent the palette declares, so none is unreachable", async () => {
    seedUser(trained(2));
    await renderApp("/account");

    const group = screen.getByRole("radiogroup", { name: "Accent colour" });
    const names = Array.from(group.querySelectorAll('[role="radio"]')).map((node) => node.textContent);
    expect(names).toEqual([...ACCENTS]);
  });

  it("carries the four-item tab bar with You marked as current", async () => {
    seedUser(trained(2));
    await renderApp("/account");

    const bar = screen.getByRole("navigation", { name: "Sections" });
    expect(bar.querySelector('[aria-current="page"]')?.textContent).toBe("You");
  });

  it("shows the username, the session count and total work ever", async () => {
    seedUser(trained(9));
    await renderApp("/account");

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(USERNAME);
    expect(screen.getByText("9")).toBeTruthy();
    expect(screen.getByText("sessions completed")).toBeTruthy();
    expect(screen.getByText("Total work ever")).toBeTruthy();
    expect(screen.getByText("Time held")).toBeTruthy();
    expect(screen.getByText(/Sets you log are not counted here/)).toBeTruthy();
    expect(screen.getByText("Posture (pull)")).toBeTruthy();
  });

  it("has no chart of its own — the schedule’s shape is `/progress`’s to plot", async () => {
    seedUser(trained(60));
    await renderApp("/account");
    expect(document.querySelector("polyline")).toBeNull();
    expect(screen.queryByRole("img", { name: /push rep target/i })).toBeNull();
  });

  it("lists milestones newest first, keyed by session number", async () => {
    seedUser(trained(130));
    await renderApp("/account");

    const ordinals = Array.from(document.querySelectorAll('[data-testid="milestone-ordinal"]')).map((node) =>
      Number((node.textContent ?? "").replace("Session ", "")),
    );
    expect(ordinals.length).toBeGreaterThan(1);
    for (let index = 1; index < ordinals.length; index += 1) {
      expect(ordinals[index - 1] ?? 0).toBeGreaterThanOrEqual(ordinals[index] ?? 0);
    }
  });

  it("teaches the empty state rather than showing an empty list", async () => {
    seedUser(emptyDoc(USERNAME));
    await renderApp("/account");
    expect(document.body.textContent).toContain("Nothing yet");
    expect(document.querySelectorAll('[data-testid="milestone"]')).toHaveLength(0);
  });

  it("says without hedging that a pattern at its top rung has finished the ladder", async () => {
    const base = trained(3);
    seedUser({ ...base, sessionsDone: { ...base.sessionsDone, push: 84 } });
    await renderApp("/account");

    expect(screen.getByText("Ladders finished")).toBeTruthy();
    const text = document.body.textContent ?? "";
    expect(text).toContain("Push has reached the top of its ladder — Archer push-up.");
    expect(text).toContain("the target now cycles between 5 and 12 reps and keeps cycling");
    expect(text).toContain("reaching it is a finish");
  });

  it("logging out forgets the username and keeps every document where it was", async () => {
    seedUser(trained(2));
    const stored = localStorage.getItem(STORAGE_KEYS.live(USERNAME));
    const { router, auth } = await renderApp("/account", { signedInAs: { username: USERNAME } });

    fireEvent.click(await screen.findByRole("button", { name: "Log out" }));

    await waitFor(() => expect(currentUrl(router)).toBe("/login"));
    expect(auth.calls).toContain("POST /logout");
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.live(USERNAME))).toBe(stored);
  });
});

describe("/library", () => {
  it("loads the reference lazily and filters it", async () => {
    seedUser(trained(2));
    await renderApp("/library");

    const search = await screen.findByRole("searchbox", { name: /search the exercise reference/i });
    expect(await screen.findByText(/186 bodyweight exercises/)).toBeTruthy();

    fireEvent.change(search, { target: { value: "plank" } });
    await waitFor(() => {
      expect(screen.getByRole("status", { name: "" }).textContent).toMatch(/of 186$/);
    });
  });

  it("does not repeat a muscle listed in both lists", async () => {
    seedUser(trained(2));
    await renderApp("/library");
    await screen.findByRole("searchbox", { name: /search the exercise reference/i });

    const row = screen.getByText("Clock Push-Up").closest("details");
    expect(row).not.toBeNull();
    const listed = (row!.querySelector('[data-testid="muscles"]')?.textContent ?? "")
      .split("·")
      .map((muscle) => muscle.trim().toLowerCase())
      .filter((muscle) => muscle.length > 0);

    expect(listed.length).toBeGreaterThan(1);
    expect(new Set(listed).size).toBe(listed.length);
  });

  it("says plainly that nothing in it is scheduled", async () => {
    seedUser(trained(2));
    await renderApp("/library");
    expect(screen.getByTestId("honest-note").textContent).toMatch(/A reference, not a plan/);
  });

  it("is not a tab bar destination", async () => {
    seedUser(trained(2));
    await renderApp("/account");

    const bar = screen.getByRole("navigation", { name: "Sections" });
    expect(bar.textContent).not.toMatch(/reference|library/i);
    expect(screen.getByRole("link", { name: "Open the reference" })).toBeTruthy();
  });
});

describe("an unreadable document", () => {
  it("is reported, not silently replaced with a fresh one", async () => {
    localStorage.setItem(SESSION_KEY, USERNAME);
    localStorage.setItem(STORAGE_KEYS.live(USERNAME), "{ this is not a document");

    await renderApp("/");

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("The saved training history could not be read.");
    expect(screen.getByRole("alert").textContent).toContain("read-only");
    expect(screen.queryByRole("button", { name: "Start workout" })).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.live(USERNAME))).toBe("{ this is not a document");
  });
});

describe("the first ever run", () => {
  it("creates and saves an empty document with no ceremony", async () => {
    localStorage.setItem(SESSION_KEY, USERNAME);
    await renderApp("/");

    expect(screen.getByText(/^Session 1 · /)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start workout" })).toBeTruthy();
    expect(localStorage.getItem(STORAGE_KEYS.live(USERNAME))).toContain('"username": "alice"');
  });
});
