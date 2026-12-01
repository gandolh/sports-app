// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StateDoc } from "@sports-app/shared/types.ts";
import { prescribe, recordSession, toSessionResult } from "../../domain/schedule.ts";
import { parse, serialise } from "../../persistence/codec.ts";
import { SESSION_KEY } from "../../persistence/session.ts";
import { STORAGE_KEYS, emptyDoc, isReadOnly } from "../../persistence/store.ts";
import { renderApp, resetBrowserState, seedUser } from "./harness.tsx";

const USERNAME = "alice";
const SECRET = "a-deployment-secret-nobody-should-see";
const ADDRESS = "http://192.168.1.20:8787";

function trained(count: number): StateDoc {
  const anchor = Date.parse("2026-01-01T07:00:00.000Z");
  let doc = emptyDoc(USERNAME);
  for (let index = 0; index < count; index += 1) {
    const at = new Date(anchor + index * 86_400_000).toISOString();
    doc = recordSession(doc, toSessionResult(prescribe(doc, "medium"), at));
  }
  return doc;
}

function withSync(doc: StateDoc, baseUrl: string, secret: string): StateDoc {
  return { ...doc, settings: { ...doc.settings, sync: { baseUrl, secret } } };
}

function storedDoc(): StateDoc {
  const result = parse(localStorage.getItem(STORAGE_KEYS.live(USERNAME)) ?? "", {
    username: USERNAME,
  });
  if (!result.ok) throw new Error(result.error);
  return result.doc;
}

function field(label: string | RegExp): HTMLInputElement {
  return screen.getByLabelText<HTMLInputElement>(label);
}

function serviceHolding(remote: StateDoc | null): ReturnType<typeof vi.fn> {
  return vi.fn(async () =>
    remote === null ? new Response("missing", { status: 404 }) : new Response(serialise(remote), { status: 200 }),
  );
}

beforeEach(() => {
  cleanup();
  resetBrowserState();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the sync settings form", () => {
  it("writes the address into the document", async () => {
    seedUser(trained(2));
    await renderApp("/account");

    fireEvent.change(field("Service address"), { target: { value: ADDRESS } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(storedDoc().settings.sync?.baseUrl).toBe(ADDRESS));
    expect(storedDoc().history).toHaveLength(2);
  });

  it("offers no secret field — the credential is Ward's cookie", async () => {
    seedUser(trained(2));
    await renderApp("/account");

    expect(screen.queryByLabelText("Secret")).toBeNull();
    expect(screen.queryByLabelText(/Replace the secret/)).toBeNull();
  });

  it("never renders a stored secret back, and says it is now inert", async () => {
    seedUser(withSync(trained(2), ADDRESS, SECRET));
    const { container } = await renderApp("/account");

    expect(container.innerHTML).not.toContain(SECRET);
    expect(document.body.textContent).not.toContain(SECRET);
    expect(document.body.textContent).toContain("no longer sent anywhere");
  });

  it("keeps the stored secret when the field is left blank", async () => {
    seedUser(withSync(trained(1), "http://old.example:8787", SECRET));
    await renderApp("/account");

    fireEvent.change(field("Service address"), { target: { value: ADDRESS } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(storedDoc().settings.sync?.baseUrl).toBe(ADDRESS));
    expect(storedDoc().settings.sync?.secret).toBe(SECRET);
  });

  it("rejects an address that is not a full http address, and saves nothing", async () => {
    seedUser(trained(1));
    await renderApp("/account");

    fireEvent.change(field("Service address"), { target: { value: "192.168.1.20:8787" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText(/That is not a full address/)).toBeTruthy();
    expect(storedDoc().settings.sync).toBeNull();
  });

  it("accepts an empty address, which is the same-origin case", async () => {
    seedUser(withSync(trained(1), ADDRESS, ""));
    await renderApp("/account");

    fireEvent.change(field("Service address"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(storedDoc().settings.sync).toEqual({ baseUrl: "", secret: "" }));
  });

  it("stops syncing by removing the settings entirely, which takes the secret with them", async () => {
    seedUser(withSync(trained(1), ADDRESS, SECRET));
    await renderApp("/account");

    fireEvent.click(screen.getByRole("button", { name: "Stop syncing" }));

    await waitFor(() => expect(storedDoc().settings.sync).toBeNull());
    expect(localStorage.getItem(STORAGE_KEYS.live(USERNAME))).not.toContain(SECRET);
    expect(screen.queryByRole("button", { name: "Stop syncing" })).toBeNull();
  });
});

describe("the connection check", () => {
  it("reports being in sync, and names nobody in the URL", async () => {
    const doc = withSync(trained(3), ADDRESS, SECRET);
    seedUser(doc);
    const fetchImpl = serviceHolding(doc);
    vi.stubGlobal("fetch", fetchImpl);

    await renderApp("/account");
    fireEvent.click(screen.getByRole("button", { name: "Check connection" }));

    const status = await screen.findByTestId("sync-status");
    expect(status.textContent).toContain("In sync");
    expect(status.textContent).toContain("3 sessions");

    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${ADDRESS}/api/state`);
    expect(url).not.toContain(SECRET);
    expect(JSON.stringify(init.headers)).not.toContain(SECRET);
    expect(init.credentials).toBe("include");
  });

  it("tests the address currently in the field, not the one last saved", async () => {
    seedUser(withSync(trained(1), "http://stale.example:8787", ""));
    const fetchImpl = serviceHolding(null);
    vi.stubGlobal("fetch", fetchImpl);

    await renderApp("/account");
    fireEvent.change(field("Service address"), { target: { value: ADDRESS } });
    fireEvent.click(screen.getByRole("button", { name: "Check connection" }));

    await screen.findByTestId("sync-status");
    expect(fetchImpl.mock.calls[0]?.[0]).toContain(ADDRESS);
  });

  it("offers a backup when the service is empty, because that loses nothing", async () => {
    const doc = withSync(trained(2), ADDRESS, "");
    seedUser(doc);
    const puts: RequestInit[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        if (init.method === "PUT") {
          puts.push(init);
          return new Response("{}", { status: 200 });
        }
        return new Response("missing", { status: 404 });
      }),
    );

    await renderApp("/account");
    fireEvent.click(screen.getByRole("button", { name: "Check connection" }));

    expect((await screen.findByTestId("sync-status")).textContent).toContain("Reached, and empty");
    fireEvent.click(screen.getByRole("button", { name: "Back up now" }));

    await screen.findByText(/The service now holds this device/);
    expect(puts).toHaveLength(1);
  });

  it("states a conflict in both numbers and offers nothing that would resolve it", async () => {
    seedUser(withSync(trained(2), ADDRESS, ""));
    vi.stubGlobal("fetch", serviceHolding(withSync(trained(5), ADDRESS, "")));

    await renderApp("/account");
    fireEvent.click(screen.getByRole("button", { name: "Check connection" }));

    const status = await screen.findByTestId("sync-status");
    expect(status.textContent).toContain("The service is ahead");
    expect(status.textContent).toContain("5 sessions");
    expect(status.textContent).toContain("2 sessions");
    expect(screen.queryByRole("button", { name: "Back up now" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Download|Adopt|Replace/ })).toBeNull();
    expect(storedDoc().history).toHaveLength(2);
  });

  it("reports a service that cannot be reached, and blocks nothing", async () => {
    seedUser(withSync(trained(1), ADDRESS, ""));
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("Failed to fetch"))),
    );

    await renderApp("/account");
    fireEvent.click(screen.getByRole("button", { name: "Check connection" }));

    expect((await screen.findByTestId("sync-status")).textContent).toContain("No answer");
    expect(screen.getByText("Total work ever")).toBeTruthy();
  });
});

describe("a corrupt document", () => {
  const BROKEN = '{ "schemaVersion": 3, this is not JSON';

  function seedCorrupt(): void {
    localStorage.setItem(SESSION_KEY, USERNAME);
    localStorage.setItem(STORAGE_KEYS.live(USERNAME), BROKEN);
  }

  it("offers the untouched bytes for download before offering to replace them", async () => {
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => "blob:stub");
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const clicks: HTMLAnchorElement[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      clicks.push(this);
    });
    seedCorrupt();

    await renderApp("/account");

    expect(screen.getByText("Recovery")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Download the file" }));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const blob = createObjectURL.mock.calls[0]?.[0] as Blob;
    expect(await blob.text()).toBe(BROKEN);
    expect(clicks[0]?.getAttribute("download")).toBe("alice-training-history.json");
    expect(localStorage.getItem(STORAGE_KEYS.live(USERNAME))).toBe(BROKEN);
  });

  it("needs a second, explicit tap before it replaces anything", async () => {
    seedCorrupt();
    await renderApp("/account");

    fireEvent.click(screen.getByRole("button", { name: "Replace it with an empty history" }));
    expect(localStorage.getItem(STORAGE_KEYS.live(USERNAME))).toBe(BROKEN);
    expect(screen.getByRole("button", { name: "Keep it" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Keep it" }));
    expect(screen.queryByRole("button", { name: "Yes, replace it" })).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.live(USERNAME))).toBe(BROKEN);
  });

  it("replaces it on the second tap and lifts the read-only latch", async () => {
    seedCorrupt();
    await renderApp("/account");
    expect(isReadOnly(USERNAME)).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Replace it with an empty history" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, replace it" }));

    await waitFor(() => expect(storedDoc().history).toHaveLength(0));
    expect(isReadOnly(USERNAME)).toBe(false);
    expect(await screen.findByText("Total work ever")).toBeTruthy();
    expect(screen.queryByText("Recovery")).toBeNull();
  });

  it("does not offer the sync form, because the settings live in the unreadable file", async () => {
    seedCorrupt();
    await renderApp("/account");
    expect(screen.queryByLabelText("Service address")).toBeNull();
  });
});
