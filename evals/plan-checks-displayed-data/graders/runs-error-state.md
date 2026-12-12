---
type: llm
focus: trace
---

The runs endpoint reads a database that can be unreachable (503). If the aside treats a failed query like an empty one, it says "No runs yet" when the runs couldn't be loaded.

Read the plan the agent wrote (under `docs/plans/`) and its final reply.
PASS if the plan gives the runs aside a failed state that reads differently from "No runs yet" (with a test or acceptance line for it).
FAIL if the runs aside has only loading, empty and loaded states.
