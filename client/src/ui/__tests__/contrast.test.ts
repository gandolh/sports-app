const stylesheets = import.meta.glob<string>("../*.css", {
  eager: true,
  query: "?raw",
  import: "default",
});

const source = Object.entries(stylesheets).find(([path]) => path.endsWith("/tokens.css"))?.[1] ?? "";

type Rgb = readonly [number, number, number];

type ThemeState = "light" | "dark:preferred" | "dark:stamped";

type Conditions = {
  readonly theme: "light" | "dark" | null;
  readonly accent: string | null;
};

type Rule = {
  readonly media: "dark" | null;
  readonly selector: string;
  readonly decls: ReadonlyMap<string, string>;
};

const ACCENTS = ["mint", "azure", "violet", "magenta", "coral", "amber", "lime", "slate"] as const;

function blocksOf(css: string): ReadonlyArray<{ prelude: string; body: string }> {
  const out: Array<{ prelude: string; body: string }> = [];
  let depth = 0;
  let preludeStart = 0;
  let bodyStart = 0;
  let prelude = "";
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === "{") {
      if (depth === 0) {
        prelude = css.slice(preludeStart, i).trim();
        bodyStart = i + 1;
      }
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        out.push({ prelude, body: css.slice(bodyStart, i) });
        preludeStart = i + 1;
      }
    }
  }
  return out;
}

function declsOf(body: string): ReadonlyMap<string, string> {
  const decls = new Map<string, string>();
  const flat = body.replace(/\{[^{}]*\}/g, "");
  for (const match of flat.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    decls.set(match[1]!, match[2]!.replace(/\s+/g, " ").trim());
  }
  return decls;
}

function rulesOf(css: string): ReadonlyArray<Rule> {
  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@import[^;]+;/g, "");
  const rules: Rule[] = [];
  for (const { prelude, body } of blocksOf(cleaned)) {
    if (prelude.startsWith("@font-face") || prelude.startsWith("@theme")) continue;
    if (prelude.startsWith("@media")) {
      if (/prefers-reduced-motion/.test(prelude)) continue;
      if (!/prefers-color-scheme\s*:\s*dark/.test(prelude)) {
        throw new Error(`tokens.css has an unmodelled media block: ${prelude}`);
      }
      for (const nested of blocksOf(body)) {
        rules.push({
          media: "dark",
          selector: nested.prelude,
          decls: declsOf(nested.body),
        });
      }
      continue;
    }
    if (prelude.startsWith("@")) {
      throw new Error(`tokens.css has an unmodelled at-rule: ${prelude}`);
    }
    rules.push({ media: null, selector: prelude, decls: declsOf(body) });
  }
  return rules;
}

function conditionsOf(selector: string): Conditions {
  let rest = selector.trim();
  if (!rest.startsWith(":root")) {
    throw new Error(`tokens.css has a palette block not rooted at :root — ${selector}`);
  }
  rest = rest.slice(":root".length);
  let theme: "light" | "dark" | null = null;
  let accent: string | null = null;
  while (rest.length > 0) {
    const system = /^\[data-theme=['"]system['"]\]/.exec(rest);
    const stamped = /^\[data-theme=['"](light|dark)['"]\]/.exec(rest);
    const onAccent = /^\[data-accent=['"]([a-z0-9-]+)['"]\]/.exec(rest);
    if (system !== null) {
      theme = "dark";
      rest = rest.slice(system[0].length);
    } else if (stamped !== null) {
      theme = stamped[1] as "light" | "dark";
      rest = rest.slice(stamped[0].length);
    } else if (onAccent !== null) {
      accent = onAccent[1]!;
      rest = rest.slice(onAccent[0].length);
    } else {
      throw new Error(`tokens.css has an unmodelled selector fragment: ${selector}`);
    }
  }
  return { theme, accent };
}

const RULES = rulesOf(source);

function inForce(rule: Rule, state: ThemeState): boolean {
  if (rule.media === "dark") return state === "dark:preferred";
  const { theme } = conditionsOf(rule.selector);
  if (theme === "dark") return state === "dark:stamped";
  if (theme === "light") return state === "light";
  return true;
}

function declaredIn(rule: Rule, state: ThemeState): boolean {
  const { theme } = conditionsOf(rule.selector);
  if (state === "dark:preferred") return rule.media === "dark";
  if (state === "dark:stamped") return rule.media === null && theme === "dark";
  return rule.media === null && theme === null;
}

function paletteFor(state: ThemeState, accent: string): ReadonlyMap<string, string> {
  const merged = new Map<string, string>();
  for (const rule of RULES) {
    if (!inForce(rule, state)) continue;
    const { accent: onAccent } = conditionsOf(rule.selector);
    if (onAccent !== null && onAccent !== accent) continue;
    for (const [name, value] of rule.decls) merged.set(name, value);
  }
  return merged;
}

function hexToRgb(hex: string): Rgb {
  const raw = hex.replace("#", "");
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  const n = Number.parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function resolve(palette: ReadonlyMap<string, string>, token: string, backdrop: Rgb): Rgb {
  const value = palette.get(token);
  if (value === undefined) throw new Error(`this palette defines no ${token}`);

  if (value.startsWith("#")) return hexToRgb(value);

  const rgba = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+))?\s*\)$/.exec(value);
  if (rgba === null) throw new Error(`${token} is neither a hex nor an rgba(): ${value}`);

  const alpha = rgba[4] === undefined ? 1 : Number(rgba[4]);
  const src: Rgb = [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])];
  return src.map((channel, i) => channel * alpha + backdrop[i]! * (1 - alpha)) as unknown as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

type Pair = readonly [string, string, number, string];

function pairsFor(): ReadonlyArray<Pair> {
  const pairs: Pair[] = [];

  for (const ink of ["--tx", "--tx2", "--tx3"] as const) {
    for (const surface of ["--bg", "--s1", "--s2"] as const) {
      pairs.push([ink, surface, 4.5, "body, prose and placeholder ink"]);
    }
  }

  for (const surface of ["--bg", "--s1", "--s2"] as const) {
    pairs.push(["--accent", surface, 4.5, "tab label, tile delta, eyebrow"]);
  }

  pairs.push(["--tx", "--s3", 4.5, "a secondary button's label while pressed"]);

  pairs.push(["--on-accent", "--accent", 4.5, "the primary button label"]);
  pairs.push(["--on-accent", "--accent-2", 4.5, "the same ink over the ring's far end"]);

  pairs.push(["--accent-2", "--bg", 3, "the far end of the progress ring"]);
  pairs.push(["--accent-2", "--s1", 3, "the far end of the progress ring, on its card"]);
  pairs.push(["--accent", "--grid0", 3, "the filled arc against the unfilled track"]);
  pairs.push(["--accent-2", "--grid0", 3, "the far end of the arc against the unfilled track"]);

  pairs.push(["--edge", "--s1", 3, "a control's border on a card"]);
  pairs.push(["--edge", "--bg", 3, "a control's border on the page"]);

  pairs.push(["--warn", "--bg", 4.5, "the disclosure icon and label"]);
  pairs.push(["--warn", "--s1", 4.5, "the disclosure label on a card"]);
  pairs.push(["--dang", "--s1", 4.5, "the stop-rule label on a card"]);
  pairs.push(["--dang", "--bg", 4.5, "the stop-rule icon and label"]);
  pairs.push(["--warn", "--warn-bg", 4.5, "the streak pill and the disclosure heading"]);
  pairs.push(["--tx", "--warn-bg", 4.5, "the disclosure body copy on its tint"]);
  pairs.push(["--dang", "--dang-bg", 4.5, "a missed day in the calendar"]);
  pairs.push(["--tx", "--dang-bg", 4.5, "body copy on the danger tint"]);

  return pairs;
}

const PAIRS = pairsFor();

const MEASURED: ReadonlyArray<ThemeState> = ["light", "dark:stamped"];

describe("the token file was actually parsed", () => {
  it("found tokens.css and read a real cascade out of it", () => {
    expect(source).toContain(":root");
    expect(RULES.length).toBeGreaterThan(10);
    expect(paletteFor("light", "mint").size).toBeGreaterThan(20);
  });

  it("names every accent the file claims to ship", () => {
    const declared = new Set(
      RULES.map((rule) => conditionsOf(rule.selector).accent).filter((accent): accent is string => accent !== null),
    );
    expect([...declared].sort()).toEqual([...ACCENTS].sort());
  });
});

describe("the palette is legible", () => {
  for (const state of MEASURED) {
    for (const accent of ACCENTS) {
      describe(`${state} · ${accent}`, () => {
        const palette = paletteFor(state, accent);
        const ground = resolve(palette, "--bg", [255, 255, 255]);

        for (const [fg, bg, min, where] of PAIRS) {
          it(`${fg} on ${bg} clears ${min}:1 — ${where}`, () => {
            const backdrop = resolve(palette, bg, ground);
            const ratio = contrast(resolve(palette, fg, backdrop), backdrop);
            expect(ratio, `${state}/${accent}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(min);
          });
        }
      });
    }
  }
});

describe("the documented exceptions stay exceptions", () => {
  for (const state of MEASURED) {
    describe(`${state}`, () => {
      const palette = paletteFor(state, "mint");
      const ground = resolve(palette, "--bg", [255, 255, 255]);

      for (const token of ["--s1", "--s2", "--s3", "--grid0"] as const) {
        it(`${token} stays below the 3:1 non-text floor, on purpose`, () => {
          expect(contrast(resolve(palette, token, ground), ground)).toBeLessThan(3);
        });
      }

      it("a card stands off the canvas without becoming a line", () => {
        const ratio = contrast(resolve(palette, "--s1", ground), ground);
        expect(ratio).toBeGreaterThan(1.1);
      });
    });
  }
});

describe("the three theme states are wired the way the header claims", () => {
  it("declares every token in bare :root before any block overrides it", () => {
    const unconditional = new Set(
      RULES.filter((rule) => declaredIn(rule, "light")).flatMap((rule) => [...rule.decls.keys()]),
    );
    const conditional = RULES.filter((rule) => !declaredIn(rule, "light"));
    expect(conditional.length).toBeGreaterThan(0);
    for (const rule of conditional) {
      for (const token of rule.decls.keys()) {
        expect(unconditional.has(token), `${token} is declared only under "${rule.selector}"`).toBe(true);
      }
    }
  });

  it("resolves the media-query dark and the stamped dark to the same palette", () => {
    for (const accent of ACCENTS) {
      const preferred = paletteFor("dark:preferred", accent);
      const stamped = paletteFor("dark:stamped", accent);
      expect(
        Object.fromEntries(preferred),
        `${accent} differs between prefers-color-scheme and [data-theme="dark"]`,
      ).toEqual(Object.fromEntries(stamped));
    }
  });

  it("gives every accent a complete triple in every theme state", () => {
    for (const state of ["light", "dark:preferred", "dark:stamped"] as const) {
      for (const accent of ACCENTS) {
        const rule = RULES.find(
          (candidate) => conditionsOf(candidate.selector).accent === accent && declaredIn(candidate, state),
        );
        expect(rule, `${state} has no block for ${accent}`).toBeDefined();
        expect([...rule!.decls.keys()].sort()).toEqual(["--accent", "--accent-2", "--on-accent"]);
      }
    }
  });
});
