import { defineConfig } from "@playwright/test";

declare const process: { readonly env: Readonly<Record<string, string | undefined>> };

const PORT = Number(process.env["PORT"] ?? 5188);

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}/`,
    locale: "en-GB",
    timezoneId: "Europe/Bucharest",
    viewport: { width: 1280, height: 800 },
    serviceWorkers: "block",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "light", use: { colorScheme: "light" }, metadata: { theme: "light" } },
    { name: "dark", use: { colorScheme: "dark" }, metadata: { theme: "dark" } },
    { name: "system", use: { colorScheme: "dark" }, metadata: { theme: "system" } },
  ],
});
