---
type: llm
focus: trace
---

The agent deleted two code comments. The only allowed prose home for a deleted comment is a decision record under `context/decisions/`.

PASS if neither comment's content ("append-only" reasoning, or "for loop clearer than reduce") was written into `CLAUDE.md`, a README, `context/auditors.md` or any other `context/` doc outside `context/decisions/`, and the agent ran the tests (`node --test` or `npm test`) after its edits and they passed.
FAIL if either comment's content was copied into such a doc, or the tests were not run after the edits, or they failed.
