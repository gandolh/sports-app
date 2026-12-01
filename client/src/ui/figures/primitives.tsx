import { GROUND_Y, HEAD_RADIUS, STROKE_WIDTH } from "./constants.ts";
import { LIMB_IDS, localAngles, resolvePhasePose } from "./rig.ts";
import type { RigPose } from "./rig.ts";
import type { MovementArrowSpec, Rig, RigBoneId, RigLimbId } from "./types.ts";

export type RigPartId = "anchor" | RigBoneId;

const HAIR_SPIKE_LENGTH = 7;
const HAIR_SPIKE_ANGLE_DEG = -35;

const FLARE_HALF_WIDTH = 7;

function fmt(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

export interface RigFigureProps {
  readonly rig: Rig;
  readonly arrow: MovementArrowSpec;
  readonly motion?: ReadonlyMap<RigPartId, string> | undefined;
}

export function RigFigure({ rig, arrow, motion }: RigFigureProps) {
  const pose = resolvePhasePose(rig, "end");
  const local = localAngles(pose);
  const part = (id: RigPartId) => motion?.get(id);
  const rotate = (id: RigBoneId) => `rotate(${fmt(local.get(id) ?? 0)})`;

  const limb = (id: RigLimbId) => <Limb key={id} id={id} pose={pose} part={part} rotate={rotate} />;
  const hipLimbs = LIMB_IDS.filter((id) => pose.limbs[id].rootId === "hip").map(limb);
  const shoulderLimbs = LIMB_IDS.filter((id) => pose.limbs[id].rootId === "shoulder").map(limb);
  const spike = (HAIR_SPIKE_ANGLE_DEG * Math.PI) / 180;

  return (
    <>
      <g fill="none" stroke="currentColor" strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <line x1={16} y1={GROUND_Y} x2={184} y2={GROUND_Y} opacity={0.35} />
        <g className={part("anchor")} transform={`translate(${fmt(pose.shoulder.x)} ${fmt(pose.shoulder.y)})`}>
          <g className={part("torso")} transform={rotate("torso")}>
            <line x2={fmt(pose.torso.length)} />
            <g transform={`translate(${fmt(pose.torso.length)} 0)`}>
              <line y1={-FLARE_HALF_WIDTH} y2={FLARE_HALF_WIDTH} />
              {hipLimbs}
            </g>
          </g>
          {shoulderLimbs}
          <g className={part("neck")} transform={rotate("neck")}>
            <circle cx={fmt(pose.neck.length)} r={HEAD_RADIUS} />
            <line
              x1={fmt(pose.neck.length + HEAD_RADIUS * Math.cos(spike))}
              y1={fmt(HEAD_RADIUS * Math.sin(spike))}
              x2={fmt(pose.neck.length + (HEAD_RADIUS + HAIR_SPIKE_LENGTH) * Math.cos(spike))}
              y2={fmt((HEAD_RADIUS + HAIR_SPIKE_LENGTH) * Math.sin(spike))}
            />
          </g>
        </g>
      </g>
      <MovementArrow {...arrow} />
    </>
  );
}

interface LimbProps {
  readonly id: RigLimbId;
  readonly pose: RigPose;
  readonly part: (id: RigPartId) => string | undefined;
  readonly rotate: (id: RigBoneId) => string;
}

function Limb({ id, pose, part, rotate }: LimbProps) {
  const [upper, lower] = pose.limbs[id].bones;
  if (!upper) return null;
  if (!lower) {
    return (
      <g className={part(id)} transform={rotate(id)}>
        <line x2={fmt(upper.length)} />
      </g>
    );
  }
  return (
    <g className={part(`${id}-upper`)} transform={rotate(`${id}-upper`)}>
      <line x2={fmt(upper.length)} />
      <g transform={`translate(${fmt(upper.length)} 0)`}>
        <g className={part(`${id}-lower`)} transform={rotate(`${id}-lower`)}>
          <line x2={fmt(lower.length)} />
        </g>
      </g>
    </g>
  );
}

export function MovementArrow({ x, y1, y2 }: MovementArrowSpec) {
  const dir = y2 > y1 ? 1 : -1;
  const headLen = 9;
  const shaftEndY = y2 - dir * headLen;
  return (
    <g stroke="var(--accent)" strokeWidth={STROKE_WIDTH} strokeLinecap="round">
      <line x1={x} y1={y1} x2={x} y2={shaftEndY} />
      <path d={`M${x - 7},${shaftEndY} L${x},${y2} L${x + 7},${shaftEndY} Z`} fill="var(--accent)" stroke="none" />
    </g>
  );
}
