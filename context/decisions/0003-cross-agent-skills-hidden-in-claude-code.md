# Cross-agent skills, hidden from the model where Claude Code allows

Use when: adding a frontmatter field to a SKILL.md, using a Claude Code-only feature (disable-model-invocation, hooks, AskUserQuestion) in a skill, deciding whether a skill may start on its own, or dropping support for another agent

Every skill targets the Agent Skills spec so it installs and runs in Codex, Cursor, Copilot and Gemini CLI as well as Claude Code. Claude Code features are optional extras: hooks are optional (the plugin wires them; a copy install wires them by hand), and Claude Code tools are named as examples, never required. The one Claude Code-only frontmatter field we allow is `disable-model-invocation: true`, on skills a person starts by hand (`soel-handoff`, `soel-no-comments`): it keeps their descriptions out of every Claude Code session and stops the model from starting them on its own. Other agents ignore the field, so those skills' descriptions still say "use when the user asks" as a fallback. A hidden skill can't be started by the model, so its evals and any skill that hands off to it start it with a `/` command, which also works headless (`claude -p "/soel-no-comments"`).

`soel-ui-copy` was hidden too until 2026-12-14. A repo can make it a step in finishing a change that touches text a reader sees (uidex's `context/build.md` does), and a hidden skill can't take that step: the agent stops and asks a person to type it. It is visible now, and its description names that trigger beside "when the user asks".

## Considered options

- Spec fields only (our rule until this record): every skill installed everywhere unchanged, but hand-started skills cost listing tokens in every Claude Code session and could fire unasked. We dropped it because soel-context itself tells users to hide hand-started skills, and our own skills didn't.
- Claude Code-only copies of the hand-started skills: two copies that drift apart.
