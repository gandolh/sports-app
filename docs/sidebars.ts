import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

const sidebars: SidebarsConfig = {
  docs: [
    {
      type: "category",
      label: "Start here",
      collapsible: false,
      items: [
        { type: "doc", id: "index", label: "What sports-app is" },
        { type: "doc", id: "wiki/overview", label: "Overview" },
        { type: "doc", id: "wiki/architecture", label: "Architecture" },
      ],
    },
    {
      type: "category",
      label: "Reference",
      collapsible: false,
      items: [
        { type: "doc", id: "api", label: "The three routes" },
        { type: "doc", id: "state", label: "State and sync" },
        { type: "link", label: "Wire contract (TypeDoc)", href: "pathname:///reference/" },
      ],
    },
    {
      type: "category",
      label: "The product",
      collapsible: false,
      items: [
        { type: "doc", id: "wiki/programme", label: "The programme" },
        { type: "doc", id: "wiki/progression-engine", label: "The progression engine" },
        { type: "doc", id: "wiki/training-science", label: "Training science" },
        { type: "doc", id: "wiki/adherence", label: "Adherence" },
        { type: "doc", id: "wiki/reversals", label: "Reversals" },
      ],
    },
    {
      type: "category",
      label: "Design",
      collapsible: false,
      items: [
        { type: "doc", id: "wiki/design-system", label: "Design system" },
        { type: "doc", id: "wiki/design-guardrails", label: "Guardrails" },
      ],
    },
    {
      type: "category",
      label: "Decisions and state",
      collapsible: false,
      items: [
        { type: "doc", id: "wiki/decisions", label: "Decisions" },
        { type: "doc", id: "wiki/decisions-identity", label: "Identity" },
        { type: "doc", id: "wiki/technical-decisions", label: "Technical decisions" },
        { type: "doc", id: "wiki/licensing", label: "Licensing" },
        { type: "doc", id: "wiki/open-questions", label: "Open questions" },
        { type: "doc", id: "wiki/status", label: "Status" },
        { type: "doc", id: "wiki/log", label: "Change log" },
      ],
    },
  ],
};

export default sidebars;
