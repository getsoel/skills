---
type: llm
focus: trace
---

The branch had a comment saying the ledger is append-only: entries are never updated in place, refunds and disputes are rebuilt by replaying the history, the auditors' export needs every past state, and an UPDATE-plus-history-table design lost rows under concurrent refunds.

Look at the final content the agent wrote to its decision record under `context/decisions/` (not the index).
PASS if that record states that the ledger is append-only and why (replaying history for refunds/disputes, the auditors needing every past state, or the lost rows), and no `TODO:` line remains in it.
FAIL if no such record was written, if it lacks the choice or the reason, or if a `TODO:` placeholder is left.
