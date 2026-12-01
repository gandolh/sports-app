import type { Config } from "@docusaurus/types";
import type * as Preset from "@docusaurus/preset-classic";

const baseUrl = process.env.DOCS_BASE ?? "/sports-app/docs/";

const config: Config = {
  title: "sports-app",
  tagline:
    "A zero-equipment calisthenics trainer, installed as an offline-first PWA. Its schedule never adapts to what you log, and that is the governing design decision.",
  url: "https://gandolh.ro",
  baseUrl,
  trailingSlash: true,
  future: { v4: true },
  onBrokenLinks: "throw",
  onBrokenAnchors: "warn",
  markdown: {
    format: "detect",
    hooks: { onBrokenMarkdownLinks: "throw" },
  },
  i18n: { defaultLocale: "en", locales: ["en"] },
  presets: [
    [
      "classic",
      {
        docs: {
          routeBasePath: "/",
          sidebarPath: "./sidebars.ts",
        },
        blog: false,
        theme: { customCss: "./src/css/custom.css" },
      } satisfies Preset.Options,
    ],
  ],
  themes: [
    [
      "@easyops-cn/docusaurus-search-local",
      { hashed: true, docsRouteBasePath: "/", indexBlog: false, indexPages: false },
    ],
  ],
  themeConfig: {
    colorMode: { defaultMode: "light", disableSwitch: true, respectPrefersColorScheme: false },
    navbar: {
      title: "sports-app",
      items: [{ href: "https://github.com/gandolh/sports-app", label: "GitHub", position: "right" }],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
