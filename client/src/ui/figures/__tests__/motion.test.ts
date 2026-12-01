import { LADDERS } from "../../../domain/ladders.ts";
import { PATTERNS } from "@sports-app/shared/types.ts";
import type { Modifier } from "../../../domain/types.ts";
import { BASE_PHASE_SECONDS, MOTION_SCALE, buildTimeline, motionClassNames, motionStyles } from "../motion.ts";
import type { MotionTimeline } from "../motion.ts";
import { figures } from "../index.ts";
import { PUSH_RIG } from "../Push.tsx";
import { SQUAT_RIG } from "../Squat.tsx";

function realSeconds(ms: number): number {
  return ms / 1000 / MOTION_SCALE;
}

function segment(timeline: MotionTimeline, phase: "eccentric" | "concentric" | "hold") {
  return timeline.segments.filter((s) => s.phase === phase);
}

function totalFor(timeline: MotionTimeline, phase: "eccentric" | "concentric" | "hold"): number {
  return segment(timeline, phase).reduce((sum, s) => sum + s.durationMs, 0);
}

describe("the timeline is what distinguishes adjacent rungs", () => {
  const rung5: Modifier = { eccentricSeconds: 3 };
  const rung6: Modifier = { eccentricSeconds: 3, pauseSeconds: 2, pauseAt: "bottom" };

  it("a 3s lowering and a 3s lowering + 2s bottom hold do not produce the same timeline", () => {
    const five = buildTimeline("push", rung5);
    const six = buildTimeline("push", rung6);
    expect(six.segments).not.toEqual(five.segments);
    expect(six.totalMs).not.toBe(five.totalMs);
    expect(motionStyles(six, PUSH_RIG)).not.toBe(motionStyles(five, PUSH_RIG));
    expect(motionClassNames(six, PUSH_RIG).get("anchor")).not.toBe(motionClassNames(five, PUSH_RIG).get("anchor"));
  });

  it("they differ by exactly the hold: same lowering, same lift, one extra still segment", () => {
    const five = buildTimeline("push", rung5);
    const six = buildTimeline("push", rung6);

    expect(totalFor(five, "eccentric")).toBe(totalFor(six, "eccentric"));
    expect(totalFor(five, "concentric")).toBe(totalFor(six, "concentric"));

    expect(segment(five, "hold")).toHaveLength(0);
    expect(segment(six, "hold")).toHaveLength(1);
    expect(six.totalMs - five.totalMs).toBe(totalFor(six, "hold"));
  });

  it("the lowering takes 3s of prescription and the return stays at the base 1s", () => {
    const five = buildTimeline("push", rung5);
    expect(realSeconds(totalFor(five, "eccentric"))).toBeCloseTo(3, 5);
    expect(realSeconds(totalFor(five, "concentric"))).toBeCloseTo(BASE_PHASE_SECONDS, 5);
  });

  it("an unmodified rung is symmetric: one base phase out, one base phase back", () => {
    const plain = buildTimeline("push", undefined);
    expect(plain.segments).toHaveLength(2);
    expect(realSeconds(totalFor(plain, "eccentric"))).toBeCloseTo(BASE_PHASE_SECONDS, 5);
    expect(realSeconds(totalFor(plain, "concentric"))).toBeCloseTo(BASE_PHASE_SECONDS, 5);
  });

  it("compression preserves the ratios that carry the difference", () => {
    const five = buildTimeline("push", rung5);
    expect(totalFor(five, "eccentric") / totalFor(five, "concentric")).toBeCloseTo(3, 5);
  });
});

describe("a pause segment does not move, and holds the correct pose", () => {
  it("has zero displacement", () => {
    for (const pauseAt of ["bottom", "top", "mid"] as const) {
      for (const figureId of ["push", "hinge", "prone"] as const) {
        const timeline = buildTimeline(figureId, { pauseSeconds: 2, pauseAt });
        const holds = segment(timeline, "hold");
        expect(holds).toHaveLength(1);
        for (const hold of holds) {
          expect(hold.to).toBe(hold.from);
          expect(hold.durationMs).toBe(Math.round(2000 * MOTION_SCALE));
        }
      }
    }
  });

  it("'bottom' holds the lowered pose and 'top' the other one — per pattern", () => {
    expect(buildTimeline("push", { pauseSeconds: 2, pauseAt: "bottom" }).holdAt).toBe(1);
    expect(buildTimeline("push", { pauseSeconds: 2, pauseAt: "top" }).holdAt).toBe(0);
    expect(buildTimeline("hinge", { pauseSeconds: 2, pauseAt: "top" }).holdAt).toBe(1);
    expect(buildTimeline("hinge", { pauseSeconds: 2, pauseAt: "bottom" }).holdAt).toBe(0);
    expect(buildTimeline("prone", { pauseSeconds: 2, pauseAt: "bottom" }).holdAt).toBe(0);
  });

  it("'mid' holds halfway and splits the eccentric, not the return", () => {
    for (const figureId of ["push", "hinge"] as const) {
      const timeline = buildTimeline(figureId, { eccentricSeconds: 3, pauseSeconds: 2, pauseAt: "mid" });
      expect(timeline.holdAt).toBe(0.5);
      expect(segment(timeline, "eccentric")).toHaveLength(2);
      expect(segment(timeline, "concentric")).toHaveLength(1);
      expect(realSeconds(totalFor(timeline, "eccentric"))).toBeCloseTo(3, 1);
    }
  });

  it("a pauseSeconds with no pauseAt still stops the figure, at the loaded end", () => {
    const timeline = buildTimeline("push", { pauseSeconds: 2 });
    expect(segment(timeline, "hold")).toHaveLength(1);
    expect(timeline.holdAt).toBe(1);
  });
});

describe("the eccentric runs toward the lowered pose, which differs per pattern", () => {
  it("push and squat lower from the drawn start to the drawn end", () => {
    for (const figureId of ["push", "squat"] as const) {
      const timeline = buildTimeline(figureId, { eccentricSeconds: 3 });
      expect(timeline.loweredPhase).toBe("end");
      const [eccentric] = segment(timeline, "eccentric");
      expect(eccentric).toMatchObject({ from: 0, to: 1 });
    }
  });

  it("hinge, prone and plank lower from the drawn end back to the drawn start", () => {
    for (const figureId of ["hinge", "prone", "plank"] as const) {
      const timeline = buildTimeline(figureId, { eccentricSeconds: 5 });
      expect(timeline.loweredPhase).toBe("start");
      const [eccentric] = segment(timeline, "eccentric");
      expect(eccentric).toMatchObject({ from: 1, to: 0 });
    }
  });

  it("hinge-06's five-second slide is the slow segment, not the return", () => {
    const timeline = buildTimeline("hinge", { eccentricSeconds: 5 });
    const [eccentric] = segment(timeline, "eccentric");
    const [concentric] = segment(timeline, "concentric");
    expect(eccentric?.durationMs).toBeGreaterThan(concentric?.durationMs ?? 0);
    expect(eccentric?.from).toBe(1);
  });

  it("an unregistered figureId still yields a usable timeline", () => {
    const timeline = buildTimeline("not-a-pose", { eccentricSeconds: 3, pauseSeconds: 2, pauseAt: "top" });
    expect(timeline.totalMs).toBeGreaterThan(0);
    expect(() => motionStyles(timeline, PUSH_RIG)).not.toThrow();
  });
});

describe("all 38 rungs", () => {
  const allRungs = PATTERNS.flatMap((pattern) => LADDERS[pattern].rungs);

  it("there are 38 of them (push 9, squat 9, hinge 8, core 6, pull 6)", () => {
    expect(allRungs).toHaveLength(38);
  });

  for (const rung of allRungs) {
    it(`${rung.id} builds a well-formed timeline`, () => {
      const timeline = buildTimeline(rung.figureId, rung.modifier);
      expect(timeline.segments.length).toBeGreaterThanOrEqual(2);
      expect(timeline.totalMs).toBe(timeline.segments.reduce((sum, s) => sum + s.durationMs, 0));
      for (const [index, s] of timeline.segments.entries()) {
        expect(s.durationMs).toBeGreaterThan(0);
        expect(s.from).toBeGreaterThanOrEqual(0);
        expect(s.to).toBeLessThanOrEqual(1);
        if (index > 0) expect(s.from).toBe(timeline.segments[index - 1]?.to);
      }
      expect(timeline.segments.at(-1)?.to).toBe(timeline.segments[0]?.from);
      const figure = rung.figureId ? figures[rung.figureId] : undefined;
      expect(figure, `${rung.id} has no registered figure`).toBeDefined();
      expect(() => motionStyles(timeline, figure!.rig)).not.toThrow();
    });
  }

  it("rungs differing only in modifier get different timelines", () => {
    const pairs: readonly [string, string][] = [
      ["push-03-knees", "push-03a-3s-down-knee-press"],
      ["push-03a-3s-down-knee-press", "push-04-full"],
      ["push-04-full", "push-05-full-3s-down"],
      ["push-05-full-3s-down", "push-06-full-3s-down-2s-bottom-hold"],
      ["squat-02-bodyweight", "squat-03-3s-down"],
      ["squat-03-3s-down", "squat-04-3s-down-2s-bottom-hold"],
      ["squat-05-heels-elevated", "squat-05a-split-hand-on-wall"],
      ["squat-05-heels-elevated", "squat-06-split"],
      ["hinge-01-glute-bridge", "hinge-02-glute-bridge-2s-top-hold"],
      ["hinge-05-sliding-leg-curl", "hinge-06-sliding-curl-eccentric"],
      ["hinge-06-sliding-curl-eccentric", "hinge-07-single-leg-slide"],
      ["pull-04-reverse-snow-angel", "pull-05-prone-lat-slide"],
    ];

    for (const [aId, bId] of pairs) {
      const a = allRungs.find((rung) => rung.id === aId);
      const b = allRungs.find((rung) => rung.id === bId);
      expect(a, `no rung ${aId}`).toBeDefined();
      expect(b, `no rung ${bId}`).toBeDefined();
      const timelineA = buildTimeline(a?.figureId, a?.modifier);
      const timelineB = buildTimeline(b?.figureId, b?.modifier);
      expect(timelineA.segments, `${aId} vs ${bId}`).not.toEqual(timelineB.segments);
    }
  });

  it("unilateral and elevation alone never change the clock", () => {
    const plain = buildTimeline("squat", undefined);
    expect(buildTimeline("squat", { unilateral: true }).segments).toEqual(plain.segments);
    expect(buildTimeline("squat", { elevation: "heels" }).segments).toEqual(plain.segments);
    expect(buildTimeline("squat", { unilateral: true, elevation: "feet" }).segments).toEqual(plain.segments);
  });

  it("the worst-case loop stays inside a glance", () => {
    const longest = Math.max(...allRungs.map((rung) => buildTimeline(rung.figureId, rung.modifier).totalMs));
    expect(longest).toBeLessThanOrEqual(4000);
  });
});

describe("generated CSS", () => {
  const timeline = buildTimeline("push", { eccentricSeconds: 3, pauseSeconds: 2, pauseAt: "bottom" });
  const css = motionStyles(timeline, PUSH_RIG);
  const names = motionClassNames(timeline, PUSH_RIG);

  function stopsOf(name: string): { at: number; transform: string }[] {
    const block = new RegExp(`@keyframes ${name} \\{\\n([\\s\\S]*?)\\n\\}`).exec(css);
    expect(block, `no @keyframes ${name}`).not.toBeNull();
    return [...block![1]!.matchAll(/([\d.]+)% \{ transform: ([^;]+); \}/g)].map(([, at, transform]) => ({
      at: Number(at),
      transform: transform!,
    }));
  }

  it("emits one @keyframes per moving part, bound to the animation duration", () => {
    expect(names.size).toBe(1 + 2 + 4 * 2);
    for (const name of names.values()) {
      expect(css).toContain(`@keyframes ${name} {`);
      expect(css).toContain(`.${name} { animation: ${name} ${timeline.totalMs}ms linear infinite; }`);
      expect(stopsOf(name).length).toBeGreaterThan(timeline.segments.length + 1);
    }
  });

  it("moves the anchor by translation and every bone by rotation, nothing else", () => {
    for (const [part, name] of names) {
      for (const stop of stopsOf(name)) {
        expect(stop.transform, `${part}`).toMatch(
          part === "anchor" ? /^translate\(-?[\d.]+px, -?[\d.]+px\)$/ : /^rotate\(-?[\d.]+deg\)$/,
        );
      }
    }
  });

  it("carries a reduced-motion guard for environments with no matchMedia", () => {
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("animation: none");
    const guard = css.slice(css.indexOf("@media"));
    for (const name of names.values()) expect(guard).toContain(`.${name}`);
  });

  it("is linear — any easing into the turnaround would fake a hold", () => {
    expect(css).not.toMatch(/ease|cubic-bezier/);
  });

  it("holds every part still across the pause, and only there", () => {
    const holdStart = (Math.round(3000 * MOTION_SCALE) / timeline.totalMs) * 100;
    const holdEnd = holdStart + (Math.round(2000 * MOTION_SCALE) / timeline.totalMs) * 100;
    let moved = 0;
    for (const [part, name] of names) {
      const stops = stopsOf(name);
      const first = stops.find((stop) => Math.abs(stop.at - holdStart) < 1e-3);
      const last = stops.find((stop) => Math.abs(stop.at - holdEnd) < 1e-3);
      expect(first, `${part} has no stop at the start of the hold`).toBeDefined();
      expect(last, `${part} has no stop at the end of the hold`).toBeDefined();
      expect(last!.transform, part).toBe(first!.transform);
      expect(stops.filter((stop) => stop.at > holdStart + 1e-3 && stop.at < holdEnd - 1e-3)).toEqual([]);
      if (new Set(stops.map((stop) => stop.transform)).size > 1) moved += 1;
    }
    expect(moved).toBeGreaterThan(4);
  });

  it("names keyframes by rig as well as clock, so two figures on screen cannot collide", () => {
    const clock = buildTimeline("squat", undefined);
    const push = new Set(motionClassNames(clock, PUSH_RIG).values());
    for (const name of motionClassNames(clock, SQUAT_RIG).values()) expect(push.has(name)).toBe(false);
    expect([...motionClassNames(clock, PUSH_RIG).values()]).toEqual([...push]);
  });

  it("produces CSS-safe identifiers", () => {
    for (const name of names.values()) expect(name).toMatch(/^[A-Za-z][A-Za-z0-9_-]*$/);
  });
});
