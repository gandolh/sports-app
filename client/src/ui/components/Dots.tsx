export interface DotsProps {
  readonly filled: number;
  readonly total: number;
  readonly noun: string;
}

export function Dots({ filled, total, noun }: DotsProps) {
  return (
    <div className="flex gap-[var(--sp-2)]" role="img" aria-label={`${filled} of ${total} ${noun} marked`}>
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          data-filled={index < filled}
          className={
            "block h-2 w-7 rounded-full transition-colors " +
            "duration-[var(--dur-base)] ease-[var(--ease-spring)] " +
            (index < filled ? "bg-accent" : "bg-line2")
          }
        />
      ))}
    </div>
  );
}
