---
max_turns: 40
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill]
---

Capture what we settled today about seeding tenants so future sessions have it. Apply it directly - don't stop to ask me to confirm.

- A **seed tenant** is a tenant whose rows are written only by `pnpm cli seed`, never through the API. We kept calling it a "fixture tenant" or a "demo org" - stop; it's a seed tenant.
- Seeds write with raw Kysely inserts inside one transaction, not through the API's service layer. The service layer fires webhooks and billing events for every row: we tried it once and it emailed 400 customers.
- We sort seed files alphabetically before loading them. Easy to change; it's just simpler to read.
