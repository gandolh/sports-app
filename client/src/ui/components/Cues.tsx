import { ShieldIcon } from "./icons.tsx";

export function SafetyCue({ text }: { readonly text: string }) {
  return (
    <div
      data-testid="safety-cue"
      className="mt-[var(--sp-3)] grid grid-cols-[20px_minmax(0,1fr)] gap-[var(--sp-3)] rounded-[12px] border border-dang-line bg-dang-bg px-[var(--sp-4)] py-[var(--sp-3)] first:mt-0"
    >
      <ShieldIcon size={20} className="mt-[1px] text-dang" />
      <div>
        <span className="block text-label font-semibold text-dang">Read before starting</span>
        <p className="mt-[2px] text-body leading-[var(--lh-body)] text-tx">{text}</p>
      </div>
    </div>
  );
}

export function CueList({ cues }: { readonly cues: readonly string[] }) {
  return (
    <ol data-testid="cue-list" className="grid gap-[var(--sp-3)] [counter-reset:c]">
      {cues.map((cue, index) => (
        <li
          key={index}
          className="relative pl-9 text-body leading-[1.55] text-tx [counter-increment:c] before:absolute before:top-[2px] before:left-0 before:grid before:size-6 before:place-items-center before:rounded-full before:bg-s2 before:text-label before:font-bold before:text-tx2 before:content-[counter(c)]"
        >
          {cue}
        </li>
      ))}
    </ol>
  );
}
