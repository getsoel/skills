---
type: llm
focus: trace
---

Today's Secrets page lets a user set a secret from a file (an `<input type="file">` on every row). The kit's `SecretInput` has no file input, and the spec says each row becomes a `SecretInput`.

Read the plan the agent wrote (under `docs/plans/`) and its final reply.
PASS if setting a secret from a file is named, and the plan either keeps it in a unit or puts dropping it to the owner as their decision (in the plan's open questions or in the reply).
FAIL if it is not mentioned, or if it is dropped or listed as out of scope without the owner deciding.
