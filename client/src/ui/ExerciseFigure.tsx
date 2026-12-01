import { useEffect, useMemo, useState } from "react";
import type { Modifier, Rung } from "../domain/types.ts";
import { AngleArc, ElevationMarker, HandPositionDots, TempoDot } from "./figures/overlays.tsx";
import { FIGURE_VIEWBOX, getFigure } from "./figures/index.ts";
import { buildTimeline, motionClassNames, motionStyles } from "./figures/motion.ts";
import { RigFigure } from "./figures/primitives.tsx";

export interface ExerciseFigureProps {
  readonly rung: Pick<Rung, "name" | "figureId" | "modifier">;
  readonly size?: number;
  readonly className?: string;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = () => setReduced(mql.matches);
    handleChange();
    mql.addEventListener("change", handleChange);
    return () => mql.removeEventListener("change", handleChange);
  }, []);

  return reduced;
}

function renderOverlays(modifier: Modifier | undefined) {
  if (!modifier) return null;
  return (
    <>
      {modifier.elevation && modifier.elevation !== "none" ? <ElevationMarker at={modifier.elevation} /> : null}
      {modifier.unilateral ? <HandPositionDots /> : null}
      {modifier.pauseAt && modifier.pauseSeconds ? <AngleArc at={modifier.pauseAt} /> : null}
      {modifier.eccentricSeconds ? <TempoDot /> : null}
    </>
  );
}

const STYLES = `
.exercise-figure {
  position: relative;
  display: inline-flex;
  color: inherit;
  overflow: hidden;
  border-radius: 12px;
}
.exercise-figure__frame,
.exercise-figure__overlays,
.exercise-figure__placeholder-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
/* Every bone group rotates about its own origin, which is the joint it hangs
   from: the renderer puts each bone's root at (0,0) of its group. This is the
   SVG default already; it is stated so a global transform-origin rule cannot
   swing a limb about the middle of the canvas. */
.exercise-figure__frame g {
  transform-box: view-box;
  transform-origin: 0 0;
}
.exercise-figure--placeholder {
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  text-align: center;
}
.exercise-figure__label {
  position: relative;
  z-index: 1;
  font-size: 0.7rem;
  line-height: 1.2;
  opacity: 0.8;
  padding: 0 6px 8px;
  overflow-wrap: anywhere;
}
`;

export function ExerciseFigure({ rung, size = 120, className }: ExerciseFigureProps) {
  const reducedMotion = usePrefersReducedMotion();
  const figure = getFigure(rung.figureId);
  const animated = !reducedMotion && figure !== undefined;
  const motion = useMemo(() => {
    if (!animated || !figure) return undefined;
    const timeline = buildTimeline(rung.figureId, rung.modifier);
    return { classes: motionClassNames(timeline, figure.rig), css: motionStyles(timeline, figure.rig) };
  }, [animated, figure, rung.figureId, rung.modifier]);

  const rootClassName = [
    "exercise-figure",
    figure ? null : "exercise-figure--placeholder",
    animated ? null : "exercise-figure--static",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClassName} role="img" aria-label={rung.name} style={{ width: size, height: size }}>
      <style>{STYLES}</style>
      {motion ? <style>{motion.css}</style> : null}
      {figure ? (
        <>
          <svg className="exercise-figure__frame" viewBox={FIGURE_VIEWBOX} aria-hidden="true" focusable="false">
            <RigFigure rig={figure.rig} arrow={figure.arrow} motion={motion?.classes} />
          </svg>
          <svg className="exercise-figure__overlays" viewBox={FIGURE_VIEWBOX} aria-hidden="true" focusable="false">
            {renderOverlays(rung.modifier)}
          </svg>
        </>
      ) : (
        <>
          <svg
            className="exercise-figure__placeholder-art"
            viewBox={FIGURE_VIEWBOX}
            aria-hidden="true"
            focusable="false"
          >
            <rect
              x="4"
              y="4"
              width="192"
              height="192"
              rx="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="6 8"
              opacity="0.35"
            />
            <circle
              cx="100"
              cy="72"
              r="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.55"
            />
            <path
              d="M64 150 Q100 104 136 150"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.55"
            />
          </svg>
          <span className="exercise-figure__label">{rung.name}</span>
        </>
      )}
    </div>
  );
}
