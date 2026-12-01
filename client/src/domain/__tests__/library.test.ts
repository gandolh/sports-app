import { LIBRARY } from "../library.ts";

const sources = import.meta.glob<string>(["../*.ts", "!../library.ts"], {
  eager: true,
  query: "?raw",
  import: "default",
});

describe("the exercise reference library", () => {
  it("imported the bodyweight subset and nothing else", () => {
    expect(LIBRARY.length).toBe(186);
  });

  it("gives every entry a name, a category and at least one instruction", () => {
    for (const exercise of LIBRARY) {
      expect(exercise.name.length).toBeGreaterThan(0);
      expect(exercise.category.length).toBeGreaterThan(0);
      expect(exercise.level.length).toBeGreaterThan(0);
      expect(exercise.instructions.length).toBeGreaterThan(0);
    }
  });

  it("keeps force as push, pull, static or nothing at all", () => {
    const seen = new Set(LIBRARY.map((exercise) => exercise.force));
    for (const force of seen) {
      expect(["push", "pull", "static", null]).toContain(force);
    }
    expect(seen.has("push")).toBe(true);
    expect(seen.has("pull")).toBe(true);
    expect(seen.has("static")).toBe(true);
  });

  it("keeps every id unique, so a re-import can be diffed against this one", () => {
    const ids = new Set(LIBRARY.map((exercise) => exercise.id));
    expect(ids.size).toBe(LIBRARY.length);
  });

  it("carries no image or animation reference", () => {
    const serialised = JSON.stringify(LIBRARY);
    expect(serialised).not.toMatch(/\.(?:jpg|jpeg|png|gif|webp|svg)\b/i);
    expect(serialised).not.toMatch(/"(?:img|gif|image|thumbnail)"\s*:/i);
  });

  it("is imported by nothing in the domain layer", () => {
    const importers = Object.entries(sources)
      .filter(([, source]) => /from\s+'\.\/library\.ts'/.test(source))
      .map(([path]) => path);
    expect(importers).toEqual([]);
  });

  it("found the domain sources it claims to have checked", () => {
    const paths = Object.keys(sources);
    expect(paths.length).toBeGreaterThan(2);
    expect(paths.some((path) => path.endsWith("/schedule.ts"))).toBe(true);
    expect(paths.some((path) => path.endsWith("/library.ts"))).toBe(false);
  });
});
