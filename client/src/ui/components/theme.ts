export type ThemeChoice = "light" | "dark" | "system";

export const ACCENTS = ["mint", "azure", "violet", "magenta", "coral", "amber", "lime", "slate"] as const;

export type Accent = (typeof ACCENTS)[number];

export const DEFAULT_ACCENT: Accent = "mint";

export const THEME_KEY = "sports-app.theme";
export const ACCENT_KEY = "sports-app.accent";

export function isTheme(value: unknown): value is ThemeChoice {
  return value === "light" || value === "dark" || value === "system";
}

export function isAccent(value: unknown): value is Accent {
  return typeof value === "string" && (ACCENTS as readonly string[]).includes(value);
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* Unstorable. The stamp below still applies for this session. */
  }
}

export function readTheme(): ThemeChoice {
  const stored = read(THEME_KEY);
  return isTheme(stored) ? stored : "light";
}

export function readAccent(): Accent {
  const stored = read(ACCENT_KEY);
  return isAccent(stored) ? stored : DEFAULT_ACCENT;
}

export function syncThemeColor(): void {
  const meta = document.querySelector('meta[name="theme-color"]');
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  if (meta !== null && bg !== "") meta.setAttribute("content", bg);
}

export function followSystemThemeColor(): () => void {
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = (): void => {
    if (document.documentElement.getAttribute("data-theme") === "system") syncThemeColor();
  };
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function setTheme(choice: ThemeChoice): void {
  document.documentElement.setAttribute("data-theme", choice);
  syncThemeColor();
  write(THEME_KEY, choice);
}

export function setAccent(accent: Accent): void {
  const root = document.documentElement;
  if (accent === DEFAULT_ACCENT) root.removeAttribute("data-accent");
  else root.setAttribute("data-accent", accent);
  write(ACCENT_KEY, accent === DEFAULT_ACCENT ? null : accent);
}
