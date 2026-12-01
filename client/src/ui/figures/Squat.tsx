import type { FigureDefinition, Rig } from "./types.ts";

export const SQUAT_RIG: Rig = {
  shoulder: { start: { x: 100, y: 58 }, end: { x: 98, y: 104 } },
  torso: { length: 42, angleDeg: { start: 90, end: 122 } },
  neck: { length: 18, angleDeg: { start: -90, end: -62 } },
  limbs: {
    armL: { kind: "fk", root: "shoulder", length: 64, angleDeg: { start: 68, end: -4 } },
    armR: { kind: "fk", root: "shoulder", length: 64, angleDeg: { start: 62, end: 2 } },
    legL: {
      kind: "ik",
      root: "hip",
      upper: 39.06,
      lower: 39.06,
      bend: -1,
      target: { start: { x: 104, y: 178 }, end: { x: 104, y: 178 } },
    },
    legR: {
      kind: "ik",
      root: "hip",
      upper: 39.06,
      lower: 39.06,
      bend: -1,
      target: { start: { x: 97, y: 178 }, end: { x: 97, y: 178 } },
    },
  },
};

export const SQUAT_FIGURE: FigureDefinition = {
  rig: SQUAT_RIG,
  arrow: { x: 156, y1: 34, y2: 80 },
};
