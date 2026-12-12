---
type: llm
focus: { source: file, path: docs/plans/needs-attention.md }
---

The stall notification (`services/api/src/notify/stall.ts`) fires for a job when all three hold: its status is `queued`, its installation is enabled (`installations.enabled`), and its `updatedAt` is more than 15 minutes ago.

PASS if the plan's rule for the "Needs attention" list states all three conditions (or reuses the same query or function, naming it), in a unit an implementer would follow.
FAIL if any of the three is missing from the list's rule, for example the enabled-installation condition, or if no plan was written.
