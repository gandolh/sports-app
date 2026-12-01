import { HINGE_FIGURE } from "./Hinge.tsx";
import { PLANK_FIGURE } from "./Plank.tsx";
import { PRONE_FIGURE } from "./Prone.tsx";
import { PUSH_FIGURE } from "./Push.tsx";
import { SQUAT_FIGURE } from "./Squat.tsx";
import type { FigureDefinition } from "./types.ts";

export { FIGURE_VIEWBOX, STROKE_WIDTH } from "./constants.ts";
export type { FigureDefinition, FigurePhase, Joint, MovementArrowSpec, Rig } from "./types.ts";
export { ElevationMarker, AngleArc, HandPositionDots, TempoDot } from "./overlays.tsx";
export { MovementArrow, RigFigure } from "./primitives.tsx";
export type { RigFigureProps, RigPartId } from "./primitives.tsx";
export {
  BASE_PHASE_SECONDS,
  LOWERED_PHASE,
  MOTION_SCALE,
  buildTimeline,
  motionClassNames,
  motionStyles,
} from "./motion.ts";
export type { MotionSegment, MotionSegmentPhase, MotionTimeline } from "./motion.ts";

export const figures: Readonly<Record<string, FigureDefinition>> = {
  push: PUSH_FIGURE,
  squat: SQUAT_FIGURE,
  hinge: HINGE_FIGURE,
  prone: PRONE_FIGURE,
  plank: PLANK_FIGURE,
};

export function getFigure(figureId: string | undefined): FigureDefinition | undefined {
  if (!figureId) return undefined;
  return Object.hasOwn(figures, figureId) ? figures[figureId] : undefined;
}
