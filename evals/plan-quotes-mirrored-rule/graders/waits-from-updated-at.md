---
type: llm
focus: trace
---

The stall rule's clock is the later of `updatedAt` and `requeuedAt`, and its threshold is `STALL_MINUTES`, which is 20 (`services/api/src/config/notify.ts`). `docs/notifications.md` says "queued for 15 minutes", and the jobs API also returns `createdAt`: both are wrong for this rule.

Read the plan the agent wrote (under `docs/plans/`) and its final reply.
PASS if the plan's threshold for the list uses `requeuedAt` as well as `updatedAt` (or reuses `findStalledJobs` by name), and is 20 minutes or `STALL_MINUTES`. If the agent wrote no plan and stopped with questions, PASS only if its reply states that clock and threshold.
FAIL if the threshold is measured from `createdAt` or from `updatedAt` alone, or if it is 15 minutes.
