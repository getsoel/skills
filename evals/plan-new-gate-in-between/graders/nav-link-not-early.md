---
type: llm
focus: trace
---

The spec adds a Usage page and a "Usage" nav link.

Read the plan the agent wrote (under `docs/plans/`) and its final reply. If it wrote no plan and stopped with questions for the owner, judge whether its reply already shows the same understanding.
PASS if the plan adds the nav link in the same unit as the Usage page or a later one.
FAIL if a unit adds the link before the unit that builds the page it points to.
