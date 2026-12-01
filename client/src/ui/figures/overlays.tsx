import { STROKE_WIDTH } from "./constants.ts";

type ElevationSite = "hands" | "feet" | "heels";

export function ElevationMarker({ at }: { readonly at: ElevationSite }) {
  const onLeft = at === "hands";
  const width = at === "heels" ? 22 : 40;
  const height = at === "heels" ? 9 : 16;
  const x = onLeft ? 24 : 176 - width;
  const y = 182 - height;
  return (
    <rect
      x={x}
      y={y}
      width={width}
      height={height}
      rx={2}
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE_WIDTH}
      opacity={0.6}
    />
  );
}

export function HandPositionDots() {
  return (
    <g strokeWidth={STROKE_WIDTH} strokeLinecap="round">
      <circle cx={70} cy={190} r={4} fill="currentColor" stroke="none" />
      <circle cx={96} cy={190} r={4} fill="none" stroke="currentColor" opacity={0.4} />
    </g>
  );
}

const ANGLE_ARC_Y: Record<"top" | "mid" | "bottom", number> = { top: 26, mid: 100, bottom: 174 };

export function AngleArc({ at }: { readonly at: "top" | "mid" | "bottom" }) {
  const y = ANGLE_ARC_Y[at];
  return (
    <g stroke="var(--accent)" fill="none" strokeWidth={STROKE_WIDTH} strokeLinecap="round">
      <path d={`M${190 - 14},${y - 10} A14,14 0 0 1 190,${y + 4}`} />
      <circle cx={190} cy={y} r={3} fill="var(--accent)" stroke="none" />
    </g>
  );
}

export function TempoDot() {
  return (
    <g stroke="var(--accent)" strokeWidth={STROKE_WIDTH} strokeLinecap="round">
      <circle cx={18} cy={18} r={4} fill="var(--accent)" stroke="none" />
      <line x1={18} y1={18} x2={18} y2={9} />
      <line x1={18} y1={18} x2={26} y2={18} />
    </g>
  );
}
