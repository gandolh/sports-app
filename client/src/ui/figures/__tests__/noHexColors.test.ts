const sources = import.meta.glob<string>(["../*.ts", "../*.tsx"], {
  eager: true,
  query: "?raw",
  import: "default",
});

const HEX_COLOR = /#[0-9a-fA-F]{3,8}\b/;

describe("figure sources never hardcode a colour", () => {
  it("found figure source files to check (guards against an empty/misconfigured glob)", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(0);
    expect(Object.keys(sources).some((path) => path.endsWith("/index.ts"))).toBe(true);
  });

  for (const [path, source] of Object.entries(sources)) {
    it(`${path} contains no hex colour literal`, () => {
      expect(source).not.toMatch(HEX_COLOR);
    });
  }
});
