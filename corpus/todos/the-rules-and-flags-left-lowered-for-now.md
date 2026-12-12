---
title: The rules and flags left lowered for now
created: 2026-12-01
status: promoted
tags: [house-style]
---

# The rules and flags left lowered for now

**Promoted on 2026-12-12 to [brief 17](../briefs/todo/17-the-unused-test-matchers-package-goes.md).**

Until 2026-12-01 each of these sat in its config as a dated comment. The no-comments pass (house style rule 24) took
the comments out, and a lowered rule or a flag left off now keeps its "what turns it back" here. Close an item when the
config is back to the house default; the todo closes with the last one.

- **`.dependency-cruiser.cjs`.** Promoted to [brief 15](../briefs/done/15-break-the-figures-import-loops.md). A warning for now (2026-11-11): client/src/ui/figures/rig.ts imports the MotionTimeline type from motion.ts, which imports rig.ts back, and primitives.tsx closes a second loop. When that type moves to figures/types.ts, this goes and the rule is an error again.
- **`knip.config.js`.** Found unused on 2026-11-11 and left for now: nothing imports it, and a setup file that registers its matchers is not yet written. The decision to use it or drop it comes with the client's test pass.
