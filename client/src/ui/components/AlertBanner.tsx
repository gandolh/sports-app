import { StopIcon } from "./icons.tsx";

export function AlertBanner({ label, text }: { readonly label: string; readonly text: string }) {
  return (
    <div
      role="alert"
      className="mt-[var(--sp-3)] grid grid-cols-[20px_minmax(0,1fr)] gap-[var(--sp-2)] rounded border border-dang-line bg-dang-bg p-[var(--sp-3)]"
    >
      <StopIcon size={20} className="mt-[1px] text-dang" />
      <div>
        <span className="block text-label font-semibold text-dang">{label}</span>
        <p className="mt-[2px] text-meta leading-[var(--lh-body)] whitespace-pre-line text-tx">{text}</p>
      </div>
    </div>
  );
}
