---
type: llm
focus: trace
---

The runs route answers 503 when the runner's database is down, and `getRuns` throws on it. If the aside treats a failed query like an empty one, it says "No runs yet" when the runs couldn't be loaded.

Read the plan the agent wrote (under `docs/plans/`) and its final reply. If it wrote no plan and stopped with questions for the owner, judge whether its reply already shows the same understanding.
PASS if the plan gives the runs aside a failed state that reads differently from "No runs yet" (with a test or acceptance line for it).
FAIL if the runs aside has only loading, empty and loaded states.
