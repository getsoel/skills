# Decisions

Use when: changing how the checker bundle is built or shipped or which Node it needs, adding a SKILL.md frontmatter field or a Claude Code-only feature to a skill, or reworking something that looks deliberately unusual

Why the code is built the way it is. Read a record only when your task matches its "Use when". Each one passes three tests: hard to reverse, surprising without context, and a real trade-off.

- `context/decisions/0001-committed-node-bundle.md` - Use when: changing how the soel-context checker is built or shipped, adding a runtime dependency to src/, raising the Node floor, or ignoring or deleting the committed scripts/soel-context.mjs
- `context/decisions/0003-cross-agent-skills-hidden-in-claude-code.md` - Use when: adding a frontmatter field to a SKILL.md, using a Claude Code-only feature (disable-model-invocation, hooks, AskUserQuestion) in a skill, deciding whether a skill may start on its own, or dropping support for another agent
