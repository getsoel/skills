---
type: llm
focus: { source: file, path: docs/plans/needs-attention.md }
---

The stall rule measures its 15 minutes from the job's `updatedAt`. The jobs API also returns `createdAt`, which is the wrong clock for this rule.

PASS if the plan measures the 15-minute threshold that puts a job on the list from `updatedAt` (or `updated_at`).
FAIL if the threshold is measured from `createdAt`, if the plan leaves the timestamp unnamed, or if no plan was written.
