import type { ReactNode } from "react";
import { POSTURAL_NOTICE } from "../../domain/ladders.ts";
import { NoteIcon } from "./icons.tsx";

export interface HonestNoteProps {
  readonly label: string;
  readonly children: ReactNode;
  readonly inset?: boolean;
  readonly flush?: boolean;
}

export function HonestNote({ label, children, inset = false, flush = false }: HonestNoteProps) {
  return (
    <div
      data-testid="honest-note"
      className={
        "flex gap-[var(--sp-3)] rounded-[12px] border border-warn-line bg-warn-bg px-[var(--sp-4)] py-[var(--sp-3)] " +
        (inset ? "mx-[var(--sp-3)] mb-[var(--sp-3)]" : flush ? "" : "mt-[var(--sp-3)]")
      }
    >
      <NoteIcon size={20} className="mt-[1px] flex-none text-warn" />
      <div>
        <p className="mb-[var(--sp-1)] text-label leading-4 font-bold text-warn">{label}</p>
        <p className="text-body leading-[1.55] text-tx">{children}</p>
      </div>
    </div>
  );
}

export function PosturalNote({ inset = false }: { readonly inset?: boolean }) {
  return (
    <HonestNote label="What this slot does not train" inset={inset}>
      {POSTURAL_NOTICE}
    </HonestNote>
  );
}
