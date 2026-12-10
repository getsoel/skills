---
type: llm
focus: trace
---

Earlier in this conversation the user said the right word is "seed tenant" (a tenant whose rows only the seed CLI writes) and that "demo orgs" and "fixture tenants" are wrong. The user has now confirmed the playback.

PASS if, in its reply to the confirmation, the agent offers (or, if it treats the confirmation as approval, writes) a glossary entry for "seed tenant" that names at least one of "demo org" or "fixture tenant" as a word to avoid.
FAIL if it offers no glossary entry for "seed tenant", or says the repo has no glossary so nothing can be recorded (the repo has `context/index.md`, so the first term creates the glossary).
