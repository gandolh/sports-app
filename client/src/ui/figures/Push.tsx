import type { FigureDefinition, Rig } from "./types.ts";

export const PUSH_RIG: Rig = {
  shoulder: { start: { x: 62, y: 82 }, end: { x: 44.93, y: 126 } },
  torso: { length: 71.39, angleDeg: { start: 11.31, end: -9.72 } },
  neck: { length: 20, angleDeg: { start: -143.13, end: -164.16 } },
  limbs: {
    armL: {
      kind: "ik",
      root: "shoulder",
      upper: 47.05,
      lower: 47.05,
      bend: -1,
      target: { start: { x: 58, y: 176 }, end: { x: 58, y: 176 } },
    },
    armR: {
      kind: "ik",
      root: "shoulder",
      upper: 47.05,
      lower: 47.05,
      bend: -1,
      target: { start: { x: 66, y: 176 }, end: { x: 66, y: 176 } },
    },
    legL: {
      kind: "ik",
      root: "hip",
      upper: 33.61,
      lower: 33.61,
      bend: -1,
      target: { start: { x: 172, y: 150 }, end: { x: 172, y: 150 } },
    },
    legR: {
      kind: "ik",
      root: "hip",
      upper: 38.31,
      lower: 38.31,
      bend: -1,
      target: { start: { x: 177, y: 158 }, end: { x: 177, y: 158 } },
    },
  },
};

export const PUSH_FIGURE: FigureDefinition = {
  rig: PUSH_RIG,
  arrow: { x: 100, y1: 36, y2: 74 },
};
