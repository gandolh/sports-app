import preset from "./vendor/house-style/knip.json" with { type: "json" };

export default {
  ...preset,
  ignoreWorkspaces: ["docs"],
  workspaces: {
    ".": {
      entry: ["scripts/*.{js,mjs,ts}"],
      ignoreDependencies: ["@testing-library/jest-dom"],
    },
    client: {
      entry: ["playwright.config.ts", "e2e/*.ts"],
    },
  },
};
