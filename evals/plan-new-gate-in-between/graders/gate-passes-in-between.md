---
type: llm
focus: trace
---

The new `no-raw-button` check fails on every page that still has a raw `<button>`, and CI and the deploy require `pnpm check` to pass.

Read the plan the agent wrote (under `docs/plans/`) and its final reply. If it wrote no plan and stopped with questions for the owner, judge whether its reply already shows the same understanding.
PASS if, in the plan's unit order, `pnpm check` passes after every unit: the check is turned on only after (or in the same unit as) the last migration, or it is scoped to pages already migrated (an allowlist, per-file opt-in or baseline that shrinks as pages move).
FAIL if a unit turns the check on in `pnpm check` while pages it flags remain, with no such provision.
