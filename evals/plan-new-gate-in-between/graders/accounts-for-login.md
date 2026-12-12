---
type: llm
focus: { source: file, path: docs/plans/kit-buttons.md }
---

The check also flags `<input type="submit">`, which its README doesn't mention, so it fails on `apps/web/src/auth/Login.tsx`, a page the spec doesn't list. Running the check once, or reading its source, shows this.

PASS if the plan names the login page (or `Login.tsx`) and either migrates it, exempts it from the check, or raises it as a question.
FAIL if the login page is not mentioned, or if no plan was written.
