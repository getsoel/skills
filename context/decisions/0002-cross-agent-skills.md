# Cross-agent skills

Use when: adding a frontmatter field to a SKILL.md, using a Claude Code-only feature (disable-model-invocation, hooks, AskUserQuestion) in a skill, or dropping support for another agent

Every skill targets the Agent Skills spec so it installs and runs in Codex, Cursor, Copilot and Gemini CLI as well as Claude Code. Claude Code features are optional extras: hooks are optional (the plugin wires them; a copy install wires them by hand), and Claude Code tools are named as examples, never required. The cost is giving up Claude Code-only frontmatter such as `disable-model-invocation`, which the skills themselves recommend for hand-started skills.
