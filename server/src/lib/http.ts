export const JSON_CONTENT_TYPE = "application/json";
export const JSON_CONTENT_TYPE_UTF8 = `${JSON_CONTENT_TYPE}; charset=utf-8`;

export type Log = (message: string) => void;

export function pathOf(url: string | undefined): string {
  return (url ?? "").split("?")[0] ?? "";
}

export function messageOf(cause: unknown) {
  return cause instanceof Error ? cause.message : String(cause);
}
