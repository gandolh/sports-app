const sources = import.meta.glob<string>(
  ["../../**/*.ts", "../../**/*.tsx", "../../**/*.css", "!../../**/__tests__/**", "!../../ui/tokens.css"],
  { eager: true, query: "?raw", import: "default" },
);

const HEX_COLOR = /#[0-9a-fA-F]{3,8}\b/;

describe("no hex colour outside the token file", () => {
  it("found UI sources to check, and excluded exactly one token file", () => {
    const paths = Object.keys(sources);
    expect(paths.length).toBeGreaterThan(10);
    expect(paths.filter((path) => path.endsWith(".css")).length).toBeGreaterThan(0);
    expect(paths.filter((path) => path.endsWith("/tokens.css"))).toEqual([]);
    expect(Object.values(sources).every((source) => source.length > 0)).toBe(true);
  });

  for (const [path, source] of Object.entries(sources)) {
    it(`${path} contains no hex colour literal`, () => {
      expect(source).not.toMatch(HEX_COLOR);
    });
  }
});
