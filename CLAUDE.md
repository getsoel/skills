# getsoel/skills

Public Agent Skills repo. Each skill lives in `skills/<name>/` and MUST satisfy the Agent Skills spec (agentskills.io/specification) - `src/skills.test.ts` enforces it.

## Commands

- `bun test` - unit tests, spec checks, and bundle tests under Node
- `bun test src/<file>.test.ts` - a single test file
- `bun run build` - rebuild `skills/soel-context/scripts/soel-context.mjs` from `src/`
- `bun run check` - typecheck + test + build + fail on a stale bundle (what CI runs)
- `evals/run.sh [<git ref>] [-- <plugin eval args>]` - behavioral evals via `claude plugin eval` (paid agent runs; pass a ref such as `main` to score an older skill). Results land in `evals/results/` (gitignored)

## Architecture

- `skills/<name>/` - the shipped skills; `SKILL.md` plus `references/`, `scripts/`, `hooks/`
- `src/` - TypeScript source of the soel-context checker, bundled into `skills/soel-context/scripts/`
- `evals/` - behavioral eval suites, one directory per scenario
- `.claude-plugin/marketplace.json` - Claude Code plugin listing

## Constraints

- Commit the rebuilt bundle with every `src/` change.
- Keep the bundle dependency-free and runnable on Node 18 (why: `context/decisions/0001-committed-node-bundle.md`).
- SKILL.md frontmatter: only spec fields (`name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`), plus `disable-model-invocation: true` on skills people start by hand (why: `context/decisions/0003-cross-agent-skills-hidden-in-claude-code.md`).
- Never reference a specific agent's tools as required; name them as examples (e.g. Claude Code's `AskUserQuestion`).
- Adding a skill: add it to `.claude-plugin/marketplace.json` and the README table.

@context/index.md
