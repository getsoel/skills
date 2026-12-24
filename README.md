# getsoel/skills

Agent skills from getsoel. Every skill follows the [Agent Skills spec](https://agentskills.io/specification), so it works in Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, and any other agent that reads `SKILL.md`.

| Skill | What it does |
| --- | --- |
| [`soel-context`](skills/soel-context/SKILL.md) | Keeps a repo's lazy-loaded `CLAUDE.md` + `context/index.md` knowledge anchored and honest: topic docs, a glossary of domain terms and decision records. Captures session learnings, files feedback with the repo that owns the fix, refactors a bloated `CLAUDE.md`, audits documented footguns, and validates the result with a bundled checker. |
| [`soel-explore`](skills/soel-explore/SKILL.md) | Thinks a change through before planning it. Reads the code first, then interviews you in rounds about the decisions only you can make, each with a recommended answer, and plays back a shared understanding, then offers to record the domain terms it settled. Changes no code. |
| [`soel-plan`](skills/soel-plan/SKILL.md) | Turns an agreed change into a decision-complete implementation plan: small testable units with exact files, interfaces, tests and verification, checked against the requirements before anyone builds. Plans only. |
| [`soel-no-comments`](skills/soel-no-comments/SKILL.md) | Strips comments from a change that the code should be saying instead, fixes the code each one covered for, turns "do not remove" warnings into checks, and moves deliberate design choices into decision records. A fresh reviewer hunts; the agent judges and fixes. Adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack)'s `no-comments`. |
| [`soel-ui-copy`](skills/soel-ui-copy/SKILL.md) | Rewrites the text an interface shows (labels, errors, empty states, dialogs, docs and marketing copy) so users know what happened and what to do next, without AI-sounding filler. Grounds every claim in the product, keeps one term per concept across screens, and moves tests and build checks along with the wording it changes. Adapted from [Impeccable](https://github.com/pbakaus/impeccable)'s `clarify`. |
| [`soel-handoff`](skills/soel-handoff/SKILL.md) | Writes a dated handoff document so a fresh agent, a colleague or a forked side task can pick up the work cold. Checks the current state first and marks every claim verified or assumed, keeps the decisions and why, and links specs, issues and diffs instead of copying them. Adapted from [Matt Pocock's skills](https://github.com/mattpocock/skills)' `handoff`. |

`soel-handoff` and `soel-no-comments` run only when you ask. In Claude Code they are hidden from the model, so start them yourself, e.g. `/soel-handoff for the prototype session`.

## Install

### Any agent

```bash
npx skills add getsoel/skills --skill soel-context
```

This installs into the current project (for example `.claude/skills/` or `.agents/skills/`). Commit the result so everyone who clones the repo gets the skill. Add `-g` to install for yourself across all projects instead.

### Claude Code plugin

```
/plugin marketplace add getsoel/skills
/plugin install soel-context@getsoel
```

The plugin also wires the optional `check-doc-edit` and `inject-context` hooks ([details](skills/soel-context/hooks/README.md)).

To give everyone on a repo the plugin, commit this to its `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "getsoel": { "source": { "source": "github", "repo": "getsoel/skills" } }
  },
  "enabledPlugins": { "soel-context@getsoel": true }
}
```

## soel-context

Three subcommands:

- `reflect` (default): distill the current session's learnings into `context/` docs or `CLAUDE.md`
- `setup`: refactor an existing `CLAUDE.md` into a minimal root, one eager index, and on-demand topic docs
- `audit`: re-triage the existing corpus: documented footguns that should become fixes or checks, what loads every session, and docs that drifted from the code

Every deterministic step runs through `skills/soel-context/scripts/soel-context.mjs`, a dependency-free Node script (Node 18+). You can run it yourself, for example in CI or a pre-commit hook:

```bash
node .claude/skills/soel-context/scripts/soel-context.mjs check --quiet
```

| Command | Does |
| --- | --- |
| `check` | Validates the corpus: orphans, dangling pointers, eager `@` imports, missing "Use when:" triggers, line and token budgets, trigger overlap and drift, glossary and decision-record format, and words a glossary says to avoid. Also flags load cost: read-ahead directives, broad triggers, stacked nested `CLAUDE.md` files, oversized project skill and workflow descriptions, the size of the skill/workflow listing, and oversized skill bodies. Exits 1 on errors. |
| `ls` | Lists the index tree |
| `scaffold <name> "<trigger>"` | Creates a topic doc and wires its index entry |
| `term "<Term>" "<definition>"` | Adds a term to `context/glossary.md`, creating it and its index entry on the first term (`--avoid`, `--trigger`) |
| `decision "<title>" "<trigger>"` | Creates the next numbered decision record in `context/decisions/` and wires its entry (`--slug`, `--index-trigger`) |
| `footguns` | Lists documented footguns, ranked |
| `gather` | Digests the current Claude Code session transcript for `reflect`, marking failures seen in earlier sessions (`--backfill` seeds that ledger) |
| `ledger pending\|resolve\|list` | Tracks fixes asked of other repos that haven't landed |
| `feedback <owner/repo> --title <t> --body-file <f>` | Files a change request with your own command (`--dry-run` prints it) |

### Filing feedback

`reflect` can file feedback about another repo's skill or library straight into your tracker, after you approve it. Set the command in `~/.claude/soel-context/feedback.json`. It runs without a shell, with `{project}`, `{title}` and `{body_file}` filled in:

```json
{
  "command": ["gh", "issue", "create", "--repo={project}", "--title={title}", "--body-file={body_file}"],
  "projects": { "getsoel/skills": "getsoel/skills" }
}
```

Pass the title as `--title={title}`, in one argument. As an argument of its own, a title starting with `-` can be read as an option.

`projects` maps the repo that owns a fix to whatever your command calls it. Without a setting, `reflect` records the request as pending on your machine.

Exclude foreign instruction files (vendored or legacy `CLAUDE.md`) by listing literal paths in a `.contextignore` at the repo root.

## Development

The checker's source lives in `src/` and is bundled into the skill with Bun.

```bash
bun install
bun test           # unit tests + the Agent Skills spec checks + bundle tests under Node
bun run build      # rebuild skills/soel-context/scripts/soel-context.mjs
bun run check      # typecheck, test, build, and fail if the committed bundle is stale
```

Commit the rebuilt bundle with any change to `src/`. CI fails when it is stale.

## License

MIT
