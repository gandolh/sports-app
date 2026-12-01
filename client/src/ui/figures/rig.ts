import type { MotionTimeline } from "./motion.ts";
import type {
  BendSign,
  FigurePhase,
  IkLimb,
  Joint,
  LimbRoot,
  Rig,
  RigBone,
  RigBoneId,
  RigLimb,
  RigLimbId,
} from "./types.ts";

const EPSILON = 1e-9;

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export const LIMB_IDS: readonly RigLimbId[] = ["armL", "armR", "legL", "legR"];

function finite(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpJoint(a: Joint, b: Joint, t: number): Joint {
  return {
    x: lerp(finite(a.x), finite(b.x), t),
    y: lerp(finite(a.y), finite(b.y), t),
  };
}

function boneLength(value: number): number {
  return Math.max(0, finite(value));
}

export function solveFk(root: Joint, angleDeg: number, length: number): Joint {
  const radians = finite(angleDeg) * DEG_TO_RAD;
  const reach = boneLength(length);
  return {
    x: finite(root.x) + Math.cos(radians) * reach,
    y: finite(root.y) + Math.sin(radians) * reach,
  };
}

export function angleBetween(from: Joint, to: Joint): number {
  const dx = finite(to.x) - finite(from.x);
  const dy = finite(to.y) - finite(from.y);
  if (Math.abs(dx) < EPSILON && Math.abs(dy) < EPSILON) return 0;
  return Math.atan2(dy, dx) * RAD_TO_DEG;
}

export interface IkSolution {
  readonly mid: Joint;
  readonly tip: Joint;
  readonly upperAngleDeg: number;
  readonly lowerAngleDeg: number;
  readonly clamped: boolean;
}

export function solveIk(root: Joint, target: Joint, upper: number, lower: number, bend: BendSign): IkSolution {
  const rootX = finite(root.x);
  const rootY = finite(root.y);
  const upperLength = boneLength(upper);
  const lowerLength = boneLength(lower);
  const dx = finite(target.x) - rootX;
  const dy = finite(target.y) - rootY;
  const distance = Math.hypot(dx, dy);

  const dirX = distance > EPSILON ? dx / distance : 0;
  const dirY = distance > EPSILON ? dy / distance : 1;

  const reach = upperLength + lowerLength;
  const fold = Math.abs(upperLength - lowerLength);
  const clamped = distance > reach + EPSILON || distance < fold - EPSILON;
  const solvable = clamp(distance, fold, reach);

  if (upperLength < EPSILON) {
    const tip = { x: rootX + dirX * lowerLength, y: rootY + dirY * lowerLength };
    const angle = Math.atan2(dirY, dirX) * RAD_TO_DEG;
    return { mid: { x: rootX, y: rootY }, tip, upperAngleDeg: angle, lowerAngleDeg: angle, clamped };
  }

  const numerator = solvable * solvable + upperLength * upperLength - lowerLength * lowerLength;
  const denominator = 2 * solvable * upperLength;
  const interior = denominator > EPSILON ? Math.acos(clamp(numerator / denominator, -1, 1)) : Math.PI / 2;

  const baseAngle = Math.atan2(dirY, dirX);
  const upperAngle = baseAngle + bend * interior;
  const mid = {
    x: rootX + Math.cos(upperAngle) * upperLength,
    y: rootY + Math.sin(upperAngle) * upperLength,
  };
  const reachable = { x: rootX + dirX * solvable, y: rootY + dirY * solvable };
  const lowerAngle =
    Math.hypot(reachable.x - mid.x, reachable.y - mid.y) > EPSILON
      ? Math.atan2(reachable.y - mid.y, reachable.x - mid.x)
      : Math.atan2(rootY - mid.y, rootX - mid.x);
  const tip = {
    x: mid.x + Math.cos(lowerAngle) * lowerLength,
    y: mid.y + Math.sin(lowerAngle) * lowerLength,
  };

  return {
    mid,
    tip,
    upperAngleDeg: upperAngle * RAD_TO_DEG,
    lowerAngleDeg: lowerAngle * RAD_TO_DEG,
    clamped,
  };
}

export interface ResolvedBone {
  readonly from: Joint;
  readonly to: Joint;
  readonly angleDeg: number;
  readonly length: number;
}

export interface ResolvedLimb {
  readonly rootId: LimbRoot;
  readonly bones: readonly ResolvedBone[];
  readonly root: Joint;
  readonly mid: Joint | undefined;
  readonly tip: Joint;
  readonly target: Joint | undefined;
  readonly clamped: boolean;
}

export interface RigPose {
  readonly position: number;
  readonly shoulder: Joint;
  readonly hip: Joint;
  readonly head: Joint;
  readonly neck: ResolvedBone;
  readonly torso: ResolvedBone;
  readonly limbs: Readonly<Record<RigLimbId, ResolvedLimb>>;
}

function resolveBone(from: Joint, bone: RigBone, position: number): ResolvedBone {
  const length = boneLength(bone.length);
  const angleDeg = lerp(finite(bone.angleDeg.start), finite(bone.angleDeg.end), position);
  return { from, to: solveFk(from, angleDeg, length), angleDeg, length };
}

function resolveLimb(limb: RigLimb, root: Joint, position: number): ResolvedLimb {
  if (limb.kind === "fk") {
    const bone = resolveBone(root, limb, position);
    return {
      rootId: limb.root,
      bones: [bone],
      root,
      mid: undefined,
      tip: bone.to,
      target: undefined,
      clamped: false,
    };
  }

  const upper = boneLength(limb.upper);
  const lower = boneLength(limb.lower);
  const target = lerpJoint(limb.target.start, limb.target.end, position);
  const solution = solveIk(root, target, upper, lower, limb.bend);
  return {
    rootId: limb.root,
    bones: [
      {
        from: root,
        to: solution.mid,
        angleDeg: solution.upperAngleDeg,
        length: upper,
      },
      {
        from: solution.mid,
        to: solution.tip,
        angleDeg: solution.lowerAngleDeg,
        length: lower,
      },
    ],
    root,
    mid: solution.mid,
    tip: solution.tip,
    target,
    clamped: solution.clamped,
  };
}

export function resolvePose(rig: Rig, position: number): RigPose {
  const t = clamp(finite(position), 0, 1);
  const shoulder = lerpJoint(rig.shoulder.start, rig.shoulder.end, t);
  const torso = resolveBone(shoulder, rig.torso, t);
  const neck = resolveBone(shoulder, rig.neck, t);
  const hip = torso.to;

  const limbs = {} as Record<RigLimbId, ResolvedLimb>;
  for (const id of LIMB_IDS) {
    const limb = rig.limbs[id];
    limbs[id] = resolveLimb(limb, limb.root === "shoulder" ? shoulder : hip, t);
  }

  return { position: t, shoulder, hip, head: neck.to, neck, torso, limbs };
}

export function resolvePhasePose(rig: Rig, phase: FigurePhase): RigPose {
  return resolvePose(rig, phase === "start" ? 0 : 1);
}

export function boneEntries(pose: RigPose): readonly (readonly [RigBoneId, ResolvedBone])[] {
  const entries: (readonly [RigBoneId, ResolvedBone])[] = [
    ["neck", pose.neck],
    ["torso", pose.torso],
  ];
  for (const id of LIMB_IDS) {
    const bones = pose.limbs[id].bones;
    if (bones.length === 1 && bones[0]) entries.push([id, bones[0]]);
    else {
      if (bones[0]) entries.push([`${id}-upper`, bones[0]]);
      if (bones[1]) entries.push([`${id}-lower`, bones[1]]);
    }
  }
  return entries;
}

export function localAngles(pose: RigPose): ReadonlyMap<RigBoneId, number> {
  const absolute = new Map(boneEntries(pose).map(([id, bone]) => [id, bone.angleDeg]));
  const local = new Map<RigBoneId, number>();
  for (const [id, angle] of absolute) {
    const parent = boneParent(pose, id);
    local.set(id, parent === undefined ? angle : angle - (absolute.get(parent) ?? 0));
  }
  return local;
}

export function boneParent(pose: RigPose, id: RigBoneId): RigBoneId | undefined {
  if (id === "neck" || id === "torso") return undefined;
  const [limbId, part] = id.split("-") as [RigLimbId, "upper" | "lower" | undefined];
  if (part === "lower") return `${limbId}-upper`;
  return pose.limbs[limbId].rootId === "hip" ? "torso" : undefined;
}

export function isPlantedLimb(limb: RigLimb): limb is IkLimb {
  if (limb.kind !== "ik") return false;
  return (
    Math.abs(limb.target.start.x - limb.target.end.x) < EPSILON &&
    Math.abs(limb.target.start.y - limb.target.end.y) < EPSILON
  );
}

export const SAMPLES_PER_MOVING_SEGMENT = 12;

export interface RigSample {
  readonly percent: number;
  readonly position: number;
  readonly pose: RigPose;
}

function unwrapAngle(reference: number, degrees: number): number {
  return degrees + Math.round((reference - degrees) / 360) * 360;
}

function unwrapBone(reference: ResolvedBone, bone: ResolvedBone): ResolvedBone {
  const angleDeg = unwrapAngle(reference.angleDeg, bone.angleDeg);
  return angleDeg === bone.angleDeg ? bone : { ...bone, angleDeg };
}

function unwrapPose(reference: RigPose, pose: RigPose): RigPose {
  const limbs = {} as Record<RigLimbId, ResolvedLimb>;
  for (const id of LIMB_IDS) {
    const limb = pose.limbs[id];
    const previous = reference.limbs[id];
    limbs[id] = {
      ...limb,
      bones: limb.bones.map((bone, index) => {
        const before = previous.bones[index];
        return before ? unwrapBone(before, bone) : bone;
      }),
    };
  }
  return {
    ...pose,
    neck: unwrapBone(reference.neck, pose.neck),
    torso: unwrapBone(reference.torso, pose.torso),
    limbs,
  };
}

export function sampleTimeline(
  rig: Rig,
  timeline: MotionTimeline,
  samplesPerMovingSegment: number = SAMPLES_PER_MOVING_SEGMENT,
): readonly RigSample[] {
  const subdivisions = Math.max(1, Math.floor(finite(samplesPerMovingSegment)));
  const totalMs = Math.max(1, finite(timeline.totalMs));
  const first = timeline.segments[0];
  if (!first) return [{ percent: 0, position: 0, pose: resolvePose(rig, 0) }];

  const stops: { percent: number; position: number }[] = [{ percent: 0, position: clamp(finite(first.from), 0, 1) }];
  let elapsedMs = 0;
  for (const segment of timeline.segments) {
    const from = clamp(finite(segment.from), 0, 1);
    const to = clamp(finite(segment.to), 0, 1);
    const duration = Math.max(0, finite(segment.durationMs));
    const steps = segment.phase === "hold" || from === to ? 1 : subdivisions;
    for (let step = 1; step <= steps; step += 1) {
      const fraction = step / steps;
      stops.push({
        percent: ((elapsedMs + duration * fraction) / totalMs) * 100,
        position: lerp(from, to, fraction),
      });
    }
    elapsedMs += duration;
  }

  const samples: RigSample[] = [];
  for (const stop of stops) {
    const pose = resolvePose(rig, stop.position);
    const previous = samples.at(-1);
    samples.push({
      percent: clamp(stop.percent, 0, 100),
      position: stop.position,
      pose: previous ? unwrapPose(previous.pose, pose) : pose,
    });
  }
  return samples;
}

export function blendPoses(a: RigPose, b: RigPose, t: number): RigPose {
  const blendBone = (from: Joint, first: ResolvedBone, second: ResolvedBone | undefined) => {
    const other = second ?? first;
    const angleDeg = lerp(first.angleDeg, other.angleDeg, t);
    const length = lerp(first.length, other.length, t);
    return {
      from,
      to: solveFk(from, angleDeg, length),
      angleDeg,
      length,
    };
  };

  const shoulder = lerpJoint(a.shoulder, b.shoulder, t);
  const torso = blendBone(shoulder, a.torso, b.torso);
  const neck = blendBone(shoulder, a.neck, b.neck);
  const hip = torso.to;

  const limbs = {} as Record<RigLimbId, ResolvedLimb>;
  for (const id of LIMB_IDS) {
    const limb = a.limbs[id];
    const other = b.limbs[id];
    const root = limb.rootId === "shoulder" ? shoulder : hip;
    const bones: ResolvedBone[] = [];
    let cursor = root;
    for (const [index, bone] of limb.bones.entries()) {
      const blended = blendBone(cursor, bone, other.bones[index]);
      bones.push(blended);
      cursor = blended.to;
    }
    limbs[id] = {
      rootId: limb.rootId,
      bones,
      root,
      mid: bones.length > 1 ? bones[0]?.to : undefined,
      tip: cursor,
      target: limb.target && other.target ? lerpJoint(limb.target, other.target, t) : limb.target,
      clamped: limb.clamped || other.clamped,
    };
  }

  return {
    position: lerp(a.position, b.position, t),
    shoulder,
    hip,
    head: neck.to,
    neck,
    torso,
    limbs,
  };
}

export function worstTipDrift(
  rig: Rig,
  timeline: MotionTimeline,
  samplesPerMovingSegment: number = SAMPLES_PER_MOVING_SEGMENT,
): number {
  const samples = sampleTimeline(rig, timeline, samplesPerMovingSegment);
  let worst = 0;
  for (const [index, sample] of samples.entries()) {
    const next = samples[index + 1];
    if (!next) break;
    const drawn = blendPoses(sample.pose, next.pose, 0.5);
    const truth = resolvePose(rig, (sample.position + next.position) / 2);
    for (const id of LIMB_IDS) {
      const a = drawn.limbs[id].tip;
      const b = truth.limbs[id].tip;
      worst = Math.max(worst, Math.hypot(a.x - b.x, a.y - b.y));
    }
  }
  return worst;
}
