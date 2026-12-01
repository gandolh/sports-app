import type { FigureDefinition, MovementArrowSpec, Rig } from "./types.ts";

export const PRONE_RIG: Rig = {
  shoulder: { start: { x: 58, y: 104 }, end: { x: 58, y: 104 } },
  torso: { length: 72.25, angleDeg: { start: 5, end: 5 } },
  neck: { length: 20.4, angleDeg: { start: -169, end: -169 } },
  limbs: {
    armL: {
      kind: "fk",
      root: "shoulder",
      length: 49.7,
      angleDeg: { start: 71, end: 220 },
    },
    armR: {
      kind: "fk",
      root: "shoulder",
      length: 52.8,
      angleDeg: { start: 66, end: 233 },
    },
    legL: { kind: "fk", root: "hip", length: 40.8, angleDeg: { start: 11, end: 11 } },
    legR: { kind: "fk", root: "hip", length: 48.1, angleDeg: { start: 17, end: 17 } },
  },
};

export const PRONE_MOVEMENT_ARROW: MovementArrowSpec = { x: 100, y1: 90, y2: 52 };

export const PRONE_FIGURE: FigureDefinition = { rig: PRONE_RIG, arrow: PRONE_MOVEMENT_ARROW };
