import { useId, useState } from "react";
import { motion } from "motion/react";
import type { TargetUnit } from "@sports-app/shared/types.ts";
import { SecondaryButton } from "./Buttons.tsx";
import { CheckIcon, PencilIcon } from "./icons.tsx";
import { unitWord } from "./format.ts";

export interface LogControlsProps {
  readonly target: number;
  readonly unit: TargetUnit;
  readonly logged: number | null;
  readonly onLog: (value: number | null) => void;
}

export function LogControls({ target, unit, logged, onLog }: LogControlsProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const fieldId = useId();

  function submit(): void {
    const parsed = Number(draft.trim());
    if (draft.trim() !== "" && Number.isFinite(parsed) && parsed >= 0) {
      onLog(Math.round(parsed));
    }
    setDraft("");
    setOpen(false);
  }

  return (
    <div className="grid gap-[var(--sp-2)]">
      <div className="flex gap-[var(--sp-2)]">
        <SecondaryButton
          onClick={() => onLog(logged === target ? null : target)}
          aria-pressed={logged === target}
          aria-label={
            logged === target
              ? `Logged ${target} ${unitWord(unit, target)}. Tap to remove.`
              : `Log ${target} ${unitWord(unit, target)} for this set.`
          }
          className={logged === target ? "border-accent text-accent" : ""}
        >
          {logged === target ? <CheckIcon size={18} /> : null}
          {logged === target ? `Logged ${target}` : `Log ${target}`}
        </SecondaryButton>

        <SecondaryButton
          onClick={() => setOpen((was) => !was)}
          aria-expanded={open}
          aria-label="Log a different number for this set"
          className={logged !== null && logged !== target ? "border-accent text-accent" : ""}
        >
          <PencilIcon size={18} />
          {logged !== null && logged !== target ? `Logged ${logged}` : "Log other"}
        </SecondaryButton>
      </div>

      {open ? (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
          className="flex items-center gap-[var(--sp-2)]"
        >
          <label htmlFor={fieldId} className="text-meta text-tx2">
            {unit === "reps" ? "Reps" : "Seconds"}
          </label>
          <input
            id={fieldId}
            type="number"
            inputMode="numeric"
            min={0}
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") submit();
              if (event.key === "Escape") setOpen(false);
            }}
            className="h-[var(--tap-row)] min-w-0 flex-1 rounded-[10px] border-[1.5px] border-edge bg-s1 px-[var(--sp-3)] text-body text-tx tabular-nums"
          />
          <SecondaryButton className="w-auto px-[var(--sp-4)]" onClick={submit}>
            Save
          </SecondaryButton>
        </motion.div>
      ) : null}
    </div>
  );
}
