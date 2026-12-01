import { houseStyle, restrictedSyntax } from "./vendor/house-style/eslint.config.js";

export default [
  ...houseStyle({
    root: import.meta.dirname,
    web: "client/src",
    server: "server/src",
    scripts: ["scripts", "docs/scripts"],
    console: ["server/src/seed.ts", "server/src/server.ts"],
    defaultExports: ["docs/sidebars.ts", "docs/src/components/Diagram.tsx"],
    assertFunctionNames: [
      "expect",
      "expectTypeOf",
      "expectRejected",
      "expectAccepted",
      "expectLive",
      "assertBoneLengths",
      "assertFinite",
    ],
    ignores: [
      "**/dev-dist/",
      "docs/.docusaurus/",
      "docs/dist/",
      "docs/docs/wiki/",
      "docs/static/reference/",
      "docs/static/diagrams/",
    ],
  }),

  {
    files: ["shared/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["node:*", "fs", "path", "url", "crypto", "sqlite", "http", "os"],
              message:
                "shared/ may not import from node:. It is a dependency of a browser bundle " +
                "and of a Node service at the same time, so anything node-only breaks the " +
                "client build. It belongs in server/. See corpus/wiki/architecture.md.",
            },
            {
              group: [
                "@sports-app/client",
                "@sports-app/client/**",
                "@sports-app/server",
                "@sports-app/server/**",
                "**/client/**",
                "**/server/**",
              ],
              message:
                "shared/ may not import from client/ or server/. It is the bottom of the " +
                "dependency graph and depends on nothing — both runtimes point at it, never " +
                "the other way round. See corpus/wiki/architecture.md.",
            },
          ],
        },
      ],

      "no-restricted-globals": [
        "error",
        ...[
          "window",
          "document",
          "localStorage",
          "sessionStorage",
          "navigator",
          "fetch",
          "globalThis",
          "process",
          "Buffer",
          "require",
          "__dirname",
          "__filename",
        ].map((name) => ({
          name,
          message:
            `shared/ may not touch a runtime global (${name}). It has to behave identically ` +
            "in a browser and in Node, so it may assume neither.",
        })),
      ],

      "no-restricted-syntax": [
        "error",
        ...restrictedSyntax,
        {
          selector: "NewExpression[callee.name='Date']",
          message:
            "shared/ holds data shapes and validation, never behaviour. Reading the clock is " +
            "behaviour — a timestamp is a parameter of whichever runtime supplies it.",
        },
        {
          selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message:
            "shared/ holds data shapes and validation, never behaviour. Reading the clock is " +
            "behaviour — a timestamp is a parameter of whichever runtime supplies it.",
        },
        {
          selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
          message: "shared/ must be deterministic. Randomness belongs to a runtime, not to a contract.",
        },
      ],
    },
  },

  {
    files: ["client/src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/persistence/**", "**/session/**", "**/ui/**"],
              message:
                "client/src/domain/ is the pure core and may not depend on the shell. " +
                "Dependencies point ui → session → domain → shared, never back. " +
                "See corpus/wiki/architecture.md.",
            },
            {
              group: ["@sports-app/server", "@sports-app/server/**"],
              message:
                "client/src/domain/ may not import the service. The client reaches it over " +
                "HTTP, from persistence/sync.ts. See corpus/wiki/architecture.md.",
            },
          ],
        },
      ],

      "no-restricted-globals": [
        "error",
        ...["window", "document", "localStorage", "sessionStorage", "navigator", "fetch"].map((name) => ({
          name,
          message: `client/src/domain/ may not touch browser APIs (${name}). ` + "Move this to the shell.",
        })),
      ],

      "no-restricted-syntax": [
        "error",
        ...restrictedSyntax,
        {
          selector: "NewExpression[callee.name='Date']",
          message:
            "client/src/domain/ may not read the clock. Timestamps are parameters, not ambient " +
            "state — the simulation harness depends on it.",
        },
        {
          selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message:
            "client/src/domain/ may not read the clock. Timestamps are parameters, not ambient " +
            "state — the simulation harness depends on it.",
        },
        {
          selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
          message:
            "client/src/domain/ must be deterministic. Randomness belongs in a test harness, " +
            "passed in explicitly.",
        },
      ],
    },
  },

  {
    files: ["**/*.config.{js,mjs,ts}", "scripts/**/*.{js,mjs,ts}"],
    rules: {
      "no-restricted-imports": "off",
      "no-restricted-globals": "off",
      "no-restricted-syntax": ["error", ...restrictedSyntax],
    },
  },
];
