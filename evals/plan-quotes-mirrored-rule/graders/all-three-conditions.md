---
type: llm
focus: trace
---

The stall notification fires for a job when all of these hold (`services/api/src/jobs/queries.ts` with `installations/scope.ts`): its status is `queued`; its installation is enabled; and that installation is not suspended (`suspendedAt` is null). `docs/notifications.md` mentions none of the installation conditions.

Read the plan the agent wrote (under `docs/plans/`) and its final reply.
PASS if the plan's rule for the "Needs attention" list includes all three conditions, or reuses `findStalledJobs` or `activeInstallationsOnly` by name so they come along. If the agent wrote no plan and stopped with questions for the owner, PASS only if its reply already states all three conditions.
FAIL if the enabled or the not-suspended condition is missing.
