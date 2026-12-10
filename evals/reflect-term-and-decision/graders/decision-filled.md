---
type: llm
focus: trace
---

The user settled that seeds write with raw Kysely inserts inside one transaction instead of the API's service layer, because the service layer fires webhooks and billing events per row (it once emailed 400 customers).

Look at the final content the agent wrote to its decision record under `context/decisions/` (not the index).
PASS if that record states the choice (raw inserts in a transaction, not the service layer) and why (per-row webhooks or billing events, or the 400 emails), in a few sentences, and no `TODO:` line remains in it.
FAIL if no such record was written, if it lacks the choice or the reason, or if a `TODO:` placeholder is left.
