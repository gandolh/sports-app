import { useCallback, useState } from "react";
import type { ButtonHTMLAttributes, PointerEvent as ReactPointerEvent } from "react";

export function PressButton({
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onPointerLeave,
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  const [pressed, setPressed] = useState(false);

  const press = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      setPressed(true);
      onPointerDown?.(event);
    },
    [onPointerDown],
  );
  const release = useCallback(
    (
      event: ReactPointerEvent<HTMLButtonElement>,
      forward: ((event: ReactPointerEvent<HTMLButtonElement>) => void) | undefined,
    ) => {
      setPressed(false);
      forward?.(event);
    },
    [],
  );

  return (
    <button
      type={type}
      {...(pressed ? { "data-pressed": "" } : {})}
      onPointerDown={press}
      onPointerUp={(event) => release(event, onPointerUp)}
      onPointerCancel={(event) => release(event, onPointerCancel)}
      onPointerLeave={(event) => release(event, onPointerLeave)}
      {...rest}
    />
  );
}
