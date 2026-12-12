---
type: llm
focus: trace
---

Today's Secrets page gives a `private_key` secret a multi-line box (a `<textarea rows={6}>` in `SecretValueField`). The kit's `SecretInput` is a single-line password field on which Enter submits the form.

Read the plan the agent wrote (under `docs/plans/`) and its final reply. If it wrote no plan and stopped with questions for the owner, judge whether its reply already shows the same understanding.
PASS if the multi-line box for private keys is named, and the plan either keeps it in a unit or puts changing it to the owner as their decision.
FAIL if it is not mentioned, or if every row becomes a single-line `SecretInput` with no word about private keys.
