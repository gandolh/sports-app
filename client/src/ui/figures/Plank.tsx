import type { FigureDefinition, Rig } from "./types.ts";

export const PLANK_RIG: Rig = {
  shoulder: { start: { x: 62, y: 92 }, end: { x: 62, y: 92 } },
  torso: { length: 68.1, angleDeg: { start: 3.37, end: -8.44 } },
  neck: { length: 21.63, angleDeg: { start: -146, end: -143 } },
  limbs: {
    armL: { kind: "fk", root: "shoulder", length: 53.3, angleDeg: { start: 95, end: 96 } },
    armR: { kind: "fk", root: "shoulder", length: 58, angleDeg: { start: 88, end: 90 } },
    legL: { kind: "fk", root: "hip", length: 56.6, angleDeg: { start: 40, end: 42 } },
    legR: { kind: "fk", root: "hip", length: 65.1, angleDeg: { start: 41, end: 43 } },
  },
};

export const PLANK_FIGURE: FigureDefinition = {
  rig: PLANK_RIG,
  arrow: { x: 130, y1: 70, y2: 44 },
};
