import type { ButtonHTMLAttributes } from "react";
import { PressButton } from "./PressButton.tsx";

type NativeButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

const PRIMARY_BASE =
  "flex w-full items-center justify-center gap-[var(--sp-2)] rounded-[14px] bg-accent text-btn " +
  "font-bold tracking-[-0.01em] text-on-accent shadow-btn h-[var(--tap-primary)]";

export function PrimaryButton({ className, ...rest }: NativeButtonProps) {
  return <PressButton className={`${PRIMARY_BASE} ${className ?? ""}`} {...rest} />;
}

export function SecondaryButton({ className, ...rest }: NativeButtonProps) {
  return (
    <PressButton
      className={
        "flex w-full items-center justify-center gap-[var(--sp-2)] rounded-[14px] border-[1.5px] " +
        "border-edge bg-s1 text-[1rem] font-semibold text-tx data-[pressed]:bg-s3 h-[var(--tap-row)] " +
        (className ?? "")
      }
      {...rest}
    />
  );
}

export function QuietButton({ className, ...rest }: NativeButtonProps) {
  return (
    <PressButton
      className={
        "inline-flex items-center gap-[var(--sp-1)] rounded-sm px-[var(--sp-2)] " +
        "text-meta font-semibold text-tx2 min-h-[var(--tap-min)] " +
        (className ?? "")
      }
      {...rest}
    />
  );
}
