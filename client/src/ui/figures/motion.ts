import type { Modifier } from "../../domain/types.ts";
import type { RigPartId } from "./primitives.tsx";
import { boneEntries, localAngles, resolvePhasePose, sampleTimeline } from "./rig.ts";
import type { RigPose } from "./rig.ts";
import type { FigurePhase, Rig } from "./types.ts";

export const LOWERED_PHASE: Readonly<Record<string, FigurePhase>> = {
  push: "end",
  squat: "end",
  hinge: "start",
  prone: "start",
  plank: "start",
};

export const BASE_PHASE_SECONDS = 1;

export const MOTION_SCALE = 0.6;

export type MotionSegmentPhase = "eccentric" | "concentric" | "hold";

export interface MotionSegment {
  readonly phase: MotionSegmentPhase;
  readonly durationMs: number;
  readonly from: number;
  readonly to: number;
}

export interface MotionTimeline {
  readonly segments: readonly MotionSegment[];
  readonly totalMs: number;
  readonly loweredPhase: FigurePhase;
  readonly holdAt: number | undefined;
}

function scaledMs(seconds: number): number {
  return Math.max(1, Math.round(Math.max(0, seconds) * 1000 * MOTION_SCALE));
}

function holdPosition(pauseAt: NonNullable<Modifier["pauseAt"]>, loweredPhase: FigurePhase): number {
  if (pauseAt === "mid") return 0.5;
  const loweredPosition = loweredPhase === "end" ? 1 : 0;
  return pauseAt === "bottom" ? loweredPosition : 1 - loweredPosition;
}

export function buildTimeline(figureId: string | undefined, modifier: Modifier | undefined): MotionTimeline {
  const loweredPhase = (figureId ? LOWERED_PHASE[figureId] : undefined) ?? "end";
  const eccentricMs = scaledMs(modifier?.eccentricSeconds ?? BASE_PHASE_SECONDS);
  const concentricMs = scaledMs(BASE_PHASE_SECONDS);

  const outboundIsEccentric = loweredPhase === "end";
  const outbound: MotionSegment = {
    phase: outboundIsEccentric ? "eccentric" : "concentric",
    durationMs: outboundIsEccentric ? eccentricMs : concentricMs,
    from: 0,
    to: 1,
  };
  const inbound: MotionSegment = {
    phase: outboundIsEccentric ? "concentric" : "eccentric",
    durationMs: outboundIsEccentric ? concentricMs : eccentricMs,
    from: 1,
    to: 0,
  };

  const segments: MotionSegment[] = [];
  let holdAt: number | undefined;

  if (modifier?.pauseSeconds) {
    holdAt = holdPosition(modifier.pauseAt ?? "bottom", loweredPhase);
    const hold: MotionSegment = {
      phase: "hold",
      durationMs: scaledMs(modifier.pauseSeconds),
      from: holdAt,
      to: holdAt,
    };

    if (holdAt === 0) {
      segments.push(hold, outbound, inbound);
    } else if (holdAt === 1) {
      segments.push(outbound, hold, inbound);
    } else {
      const eccentric = outboundIsEccentric ? outbound : inbound;
      const firstHalfMs = Math.max(1, Math.round(eccentric.durationMs / 2));
      const secondHalfMs = Math.max(1, eccentric.durationMs - firstHalfMs);
      const descend = [
        { ...eccentric, to: holdAt, durationMs: firstHalfMs },
        hold,
        { ...eccentric, from: holdAt, durationMs: secondHalfMs },
      ];
      if (outboundIsEccentric) segments.push(...descend, inbound);
      else segments.push(outbound, ...descend);
    }
  } else {
    segments.push(outbound, inbound);
  }

  return {
    segments,
    totalMs: segments.reduce((sum, segment) => sum + segment.durationMs, 0),
    loweredPhase,
    holdAt,
  };
}

function timelineSlug(timeline: MotionTimeline): string {
  return timeline.segments
    .map((s) => `${s.phase.slice(0, 1)}${Math.round(s.from * 100)}-${Math.round(s.to * 100)}-${s.durationMs}`)
    .join("_");
}

function rigSlug(rig: Rig): string {
  let hash = 0x811c9dc5;
  for (const char of JSON.stringify(rig)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

export function motionClassNames(timeline: MotionTimeline, rig: Rig): ReadonlyMap<RigPartId, string> {
  const base = `exercise-figure-clock-${timelineSlug(timeline)}-${rigSlug(rig)}`;
  const names = new Map<RigPartId, string>([["anchor", `${base}-anchor`]]);
  for (const [id] of boneEntries(resolvePhasePose(rig, "start"))) names.set(id, `${base}-${id}`);
  return names;
}

function trim(value: number, digits: number): string {
  return value.toFixed(digits).replace(/\.?0+$/, "") || "0";
}

function partTransform(pose: RigPose, local: ReadonlyMap<RigPartId, number>, part: RigPartId): string {
  if (part === "anchor") {
    return `translate(${trim(pose.shoulder.x, 3)}px, ${trim(pose.shoulder.y, 3)}px)`;
  }
  return `rotate(${trim(local.get(part) ?? 0, 3)}deg)`;
}

export function motionStyles(timeline: MotionTimeline, rig: Rig): string {
  const names = motionClassNames(timeline, rig);
  const samples = sampleTimeline(rig, timeline).map((sample) => ({
    percent: trim(sample.percent, 4),
    pose: sample.pose,
    local: localAngles(sample.pose),
  }));
  const duration = `${timeline.totalMs}ms`;
  const keyframes: string[] = [];
  const rules: string[] = [];
  for (const [part, name] of names) {
    const stops = samples.map(
      (sample) => `  ${sample.percent}% { transform: ${partTransform(sample.pose, sample.local, part)}; }`,
    );
    keyframes.push(`@keyframes ${name} {\n${stops.join("\n")}\n}`);
    rules.push(`.${name} { animation: ${name} ${duration} linear infinite; }`);
  }
  return [
    ...keyframes,
    ...rules,
    "@media (prefers-reduced-motion: reduce) {",
    `  ${[...names.values()].map((name) => `.${name}`).join(", ")} { animation: none; }`,
    "}",
  ].join("\n");
}
