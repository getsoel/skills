# Committed Node bundle

Use when: changing how the soel-context checker is built or shipped, adding a runtime dependency to src/, raising the Node floor, or ignoring or deleting the committed scripts/soel-context.mjs

Skill installers (`npx skills add`, the Claude Code plugin) copy the skill directory and run nothing, so the checker ships as one dependency-free ESM file that Bun builds from `src/` and that we commit, runnable on any Node 18+. Users' CI and hooks call that file by path, so moving or renaming it breaks them.

## Considered options

- Publish to npm and run with `npx`: needs network on every run and lets the checker's version drift from the skill text that drives it.
- Ship the TypeScript source and run it with Bun: most users don't have Bun.
