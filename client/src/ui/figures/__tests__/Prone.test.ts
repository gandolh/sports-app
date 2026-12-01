import { STROKE_WIDTH } from "../constants.ts";
import { PRONE_MOVEMENT_ARROW, PRONE_RIG } from "../Prone.tsx";
import { buildTimeline } from "../motion.ts";
import { LIMB_IDS, boneEntries, resolvePhasePose, resolvePose, sampleTimeline, worstTipDrift } from "../rig.ts";
import type { Joint, Rig } from "../types.ts";

function distance(a: Joint, b: Joint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function distanceToSegment(point: Joint, from: Joint, to: Joint): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  const along =
    lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared));
  return distance(point, { x: from.x + dx * along, y: from.y + dy * along });
}

const SWEEP_STEPS = 200;
const sweepPositions = Array.from({ length: SWEEP_STEPS + 1 }, (_, i) => i / SWEEP_STEPS);

const HALF_STROKE = STROKE_WIDTH / 2;

describe("PRONE_RIG shape", () => {
  it("declares all four limbs as free-swinging FK, never IK", () => {
    for (const id of LIMB_IDS) {
      expect(PRONE_RIG.limbs[id].kind, id).toBe("fk");
    }
  });

  it("declares the neck bone (correction 5) rather than omitting it", () => {
    expect(PRONE_RIG.neck.length).toBeGreaterThan(0);
    expect(Number.isFinite(PRONE_RIG.neck.angleDeg.start)).toBe(true);
    expect(Number.isFinite(PRONE_RIG.neck.angleDeg.end)).toBe(true);
  });

  it("torso, hip and legs are identical in both phases — only the arms move", () => {
    expect(PRONE_RIG.shoulder.start).toEqual(PRONE_RIG.shoulder.end);
    expect(PRONE_RIG.torso.angleDeg.start).toBe(PRONE_RIG.torso.angleDeg.end);
    expect(PRONE_RIG.neck.angleDeg.start).toBe(PRONE_RIG.neck.angleDeg.end);
    for (const id of ["legL", "legR"] as const) {
      const limb = PRONE_RIG.limbs[id];
      expect(limb.kind, id).toBe("fk");
      if (limb.kind === "fk") expect(limb.angleDeg.start, id).toBe(limb.angleDeg.end);
    }
    for (const id of ["armL", "armR"] as const) {
      const limb = PRONE_RIG.limbs[id];
      expect(limb.kind, id).toBe("fk");
      if (limb.kind === "fk") expect(limb.angleDeg.start, id).not.toBe(limb.angleDeg.end);
    }
  });

  it("the arms sweep close to the brief-measured 150°/167°, and forward — not backward", () => {
    for (const [id, expectedSweep] of [
      ["armL", 149],
      ["armR", 167],
    ] as const) {
      const limb = PRONE_RIG.limbs[id];
      if (limb.kind !== "fk") throw new Error(`${id} is not FK`);
      const sweep = limb.angleDeg.end - limb.angleDeg.start;
      expect(sweep, id).toBeGreaterThan(0);
      expect(sweep, id).toBeCloseTo(expectedSweep, 0);
    }
  });
});

describe("bone length is invariant across the whole sweep", () => {
  it("every bone is exactly canonical length at 200 positions, not just the two phases", () => {
    const canonical: Record<string, number> = {
      torso: PRONE_RIG.torso.length,
      neck: PRONE_RIG.neck.length,
      armL: 49.7,
      armR: 52.8,
      legL: 40.8,
      legR: 48.1,
    };
    let checked = 0;
    for (const position of sweepPositions) {
      const pose = resolvePose(PRONE_RIG, position);
      for (const [id, bone] of boneEntries(pose)) {
        expect(bone.length, `${id}@${position.toFixed(3)}`).toBeCloseTo(canonical[id]!, 6);
        expect(distance(bone.from, bone.to), `${id}@${position.toFixed(3)}`).toBeCloseTo(canonical[id]!, 6);
        checked += 1;
      }
    }
    expect(checked).toBe(sweepPositions.length * 6);
  });

  it("holds between emitted stops too, under a couple of representative timelines", () => {
    for (const modifier of [
      undefined,
      { eccentricSeconds: 3 },
      { pauseSeconds: 2, pauseAt: "bottom" as const },
      { pauseSeconds: 1, pauseAt: "top" as const },
    ]) {
      const timeline = buildTimeline("prone", modifier);
      const samples = sampleTimeline(PRONE_RIG, timeline);
      expect(samples.length).toBeGreaterThan(2);
      for (const sample of samples) {
        for (const [id, bone] of boneEntries(sample.pose)) {
          expect(distance(bone.from, bone.to), `${id}@${sample.percent.toFixed(1)}%`).toBeCloseTo(bone.length, 6);
        }
      }
    }
  });
});

describe("worstTipDrift", () => {
  it("is under the 1-unit budget — and should be ~0, since an all-FK figure has nothing to drift", () => {
    for (const modifier of [{ eccentricSeconds: 3 }, { pauseSeconds: 2, pauseAt: "bottom" as const }]) {
      const timeline = buildTimeline("prone", modifier);
      const drift = worstTipDrift(PRONE_RIG, timeline);
      expect(drift).toBeLessThan(1);
      expect(drift).toBeCloseTo(0, 6);
    }
  });
});

describe("no hand comes within 12 units of the torso segment", () => {
  it("holds at every one of 200 positions across the sweep", () => {
    let worst = Infinity;
    let worstAt = "";
    for (const position of sweepPositions) {
      const pose = resolvePose(PRONE_RIG, position);
      for (const id of LIMB_IDS) {
        const clearance = distanceToSegment(pose.limbs[id].tip, pose.shoulder, pose.hip);
        if (clearance < worst) {
          worst = clearance;
          worstAt = `${id}@${position.toFixed(3)}`;
        }
      }
    }
    expect(worstAt).not.toBe("");
    expect(worst, `worst at ${worstAt}`).toBeGreaterThan(12);
  });

  it("fails this exact assertion if the trap is un-fixed — armL/armR at -140/-127", () => {
    const { armL, armR } = PRONE_RIG.limbs;
    if (armL.kind !== "fk" || armR.kind !== "fk") {
      throw new Error("prone arms are authored as fk limbs; this test assumes it");
    }
    const trapped: Rig = {
      ...PRONE_RIG,
      limbs: {
        ...PRONE_RIG.limbs,
        armL: { ...armL, angleDeg: { start: 71, end: -140 } },
        armR: { ...armR, angleDeg: { start: 66, end: -127 } },
      },
    };
    let worst = Infinity;
    for (const position of sweepPositions) {
      const pose = resolvePose(trapped, position);
      for (const id of ["armL", "armR"] as const) {
        const clearance = distanceToSegment(pose.limbs[id].tip, pose.shoulder, pose.hip);
        worst = Math.min(worst, clearance);
      }
    }
    expect(worst).toBeLessThan(6);
  });
});

describe("nothing in the sweep leaves the 200×200 viewBox", () => {
  it("every drawn point stays clear of the edge by at least half a stroke width", () => {
    let worstMargin = Infinity;
    let worstAt = "";
    for (const position of sweepPositions) {
      const pose = resolvePose(PRONE_RIG, position);
      const points: readonly [string, Joint][] = [
        ["shoulder", pose.shoulder],
        ["hip", pose.hip],
        ["head", pose.head],
        ...LIMB_IDS.map((id): [string, Joint] => [id, pose.limbs[id].tip]),
      ];
      for (const [label, point] of points) {
        const margin = Math.min(
          point.x - HALF_STROKE,
          200 - point.x - HALF_STROKE,
          point.y - HALF_STROKE,
          200 - point.y - HALF_STROKE,
        );
        if (margin < worstMargin) {
          worstMargin = margin;
          worstAt = `${label}@${position.toFixed(3)}`;
        }
      }
    }
    expect(worstAt).not.toBe("");
    expect(worstMargin, `worst margin at ${worstAt}`).toBeGreaterThan(0);
    expect(worstMargin, `worst margin at ${worstAt}`).toBeLessThan(5);
  });
});

describe("nothing resolves to NaN or Infinity", () => {
  it("holds across the sweep and at both blended midpoints of a real timeline", () => {
    for (const position of sweepPositions) {
      const pose = resolvePose(PRONE_RIG, position);
      for (const [id, bone] of boneEntries(pose)) {
        expect(Number.isFinite(bone.angleDeg), id).toBe(true);
        expect(Number.isFinite(bone.length), id).toBe(true);
        expect(Number.isFinite(bone.to.x) && Number.isFinite(bone.to.y), id).toBe(true);
      }
    }
    const timeline = buildTimeline("prone", { eccentricSeconds: 3, pauseSeconds: 2 });
    const samples = sampleTimeline(PRONE_RIG, timeline);
    expect(samples.length).toBeGreaterThan(2);
    for (const sample of samples) {
      for (const [id, bone] of boneEntries(sample.pose)) {
        expect(Number.isFinite(bone.angleDeg), id).toBe(true);
      }
    }
  });
});

describe("the two authored phases match the drawing this replaces", () => {
  it("start is arms-by-the-hips, end is arms-overhead — not the reverse", () => {
    const start = resolvePhasePose(PRONE_RIG, "start");
    const end = resolvePhasePose(PRONE_RIG, "end");
    expect(start.limbs.armL.tip.y).toBeGreaterThan(start.shoulder.y);
    expect(start.limbs.armR.tip.y).toBeGreaterThan(start.shoulder.y);
    expect(end.limbs.armL.tip.y).toBeLessThan(end.head.y);
    expect(end.limbs.armR.tip.y).toBeLessThan(end.head.y);
    expect(end.limbs.armL.tip.x).toBeLessThan(end.shoulder.x);
    expect(end.limbs.armR.tip.x).toBeLessThan(end.shoulder.x);
  });
});

describe("PRONE_MOVEMENT_ARROW", () => {
  it("points up (end above start), matching the arm sweeping toward overhead", () => {
    expect(PRONE_MOVEMENT_ARROW.y2).toBeLessThan(PRONE_MOVEMENT_ARROW.y1);
  });

  it("is a plain finite spec — nothing derived that could come back NaN", () => {
    for (const value of [PRONE_MOVEMENT_ARROW.x, PRONE_MOVEMENT_ARROW.y1, PRONE_MOVEMENT_ARROW.y2]) {
      expect(Number.isFinite(value)).toBe(true);
    }
  });
});
