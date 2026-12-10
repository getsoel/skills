import { afterEach, beforeEach, expect, test } from "bun:test";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Every skill must satisfy the Agent Skills spec (https://agentskills.io/specification), or
// installers like `npx skills add` and non-Claude agents will reject or mis-load it.
// The one extra key is Claude Code's `disable-model-invocation` (context/decisions/0003-*).

const REPO = join(import.meta.dir, "..");
const SKILLS = join(REPO, "skills");
const ALLOWED_KEYS = new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools", "disable-model-invocation"]);

function frontmatter(text: string): Record<string, string> {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error("SKILL.md has no YAML frontmatter");
  const out: Record<string, string> = {};
  for (const line of m[1]!.split("\n")) {
    const kv = line.match(/^([A-Za-z-]+):\s*(.*)$/);
    if (kv) out[kv[1]!] = kv[2]!;
  }
  return out;
}

for (const dir of readdirSync(SKILLS)) {
  const skillDir = join(SKILLS, dir);
  const text = readFileSync(join(skillDir, "SKILL.md"), "utf8");

  test(`${dir}: frontmatter follows the Agent Skills spec`, () => {
    const fm = frontmatter(text);
    for (const key of Object.keys(fm)) expect(ALLOWED_KEYS.has(key)).toBe(true);
    expect(fm.name).toBe(dir);
    expect(fm.name).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(fm.name!.length).toBeLessThanOrEqual(64);
    expect(fm.description!.length).toBeGreaterThan(0);
    expect(fm.description!.length).toBeLessThanOrEqual(1024);
    if (fm.compatibility) expect(fm.compatibility.length).toBeLessThanOrEqual(500);
    if ("disable-model-invocation" in fm) expect(fm["disable-model-invocation"]).toBe("true");
  });

  test(`${dir}: SKILL.md stays under 500 lines`, () => {
    expect(text.split("\n").length).toBeLessThan(500);
  });

  // soel-context's own load budgets: the description is listed every session, and only the
  // first ~5k tokens (at 3 chars/token) of a SKILL.md survive a compaction.
  test(`${dir}: description and body fit soel-context's load budgets`, () => {
    expect(frontmatter(text).description!.length).toBeLessThanOrEqual(500);
    expect(text.length).toBeLessThanOrEqual(15_000);
  });

  test(`${dir}: every referenced skill file exists`, () => {
    for (const [, rel] of text.matchAll(/`((?:references|scripts|hooks|assets)\/[\w./-]+)`/g)) {
      expect(existsSync(join(skillDir, rel!))).toBe(true);
    }
  });
}

test("the marketplace lists only skills that exist", () => {
  const market = JSON.parse(readFileSync(join(REPO, ".claude-plugin", "marketplace.json"), "utf8"));
  for (const plugin of market.plugins) {
    for (const rel of plugin.skills) expect(existsSync(join(REPO, rel, "SKILL.md"))).toBe(true);
  }
});

// The bundle is what users run, so exercise IT under plain Node, not the TS source under Bun.
const BUNDLE = join(SKILLS, "soel-context", "scripts", "soel-context.mjs");
let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "soel-context-bundle-"));
  mkdirSync(join(root, "context"));
  execFileSync("git", ["init", "-q"], { cwd: root });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const runBundle = (...args: string[]) =>
  spawnSync("node", [BUNDLE, ...args, "--target", root], { encoding: "utf8" });

test("bundle: a clean corpus passes check under Node", () => {
  writeFileSync(join(root, "CLAUDE.md"), "# repo\n\n@context/index.md\n");
  writeFileSync(join(root, "context", "index.md"), "# Index\n\n- `context/auth.md` - Use when: touching auth\n");
  writeFileSync(join(root, "context", "auth.md"), "# Auth\n\nUse when: touching auth\n");
  const r = runBundle("check");
  expect(r.status).toBe(0);
  expect(r.stdout).toContain("1 index entry; 0 error(s)");
});

test("bundle: an orphan fails check, and scaffold wires a new doc", () => {
  writeFileSync(join(root, "CLAUDE.md"), "# repo\n\n@context/index.md\n");
  writeFileSync(join(root, "context", "index.md"), "# Index\n\nIMPORTANT: read matching docs.\n");
  writeFileSync(join(root, "context", "orphan.md"), "# Orphan\n");
  expect(runBundle("check").status).toBe(1);

  rmSync(join(root, "context", "orphan.md"));
  const r = runBundle("scaffold", "featureFlags", "toggling a feature flag");
  expect(r.status).toBe(0);
  expect(readFileSync(join(root, "context", "index.md"), "utf8")).toContain(
    "- `context/feature-flags.md` - Use when: toggling a feature flag",
  );
});

test("bundle: --quiet prints errors but not warnings", () => {
  writeFileSync(join(root, "CLAUDE.md"), "# repo\n\n@context/index.md\n");
  writeFileSync(join(root, "context", "index.md"), "# Index\n\n- `context/auth.md` - Use when: touching auth\n");
  writeFileSync(join(root, "context", "auth.md"), "# Auth\n\nUse when: touching auth\n\nDone ✓\n");
  writeFileSync(join(root, "context", "orphan.md"), "# Orphan\n");
  const loud = runBundle("check");
  expect(loud.stdout).toContain("decorative check/cross glyph");
  const quiet = runBundle("check", "--quiet");
  expect(quiet.status).toBe(1);
  expect(quiet.stdout).toContain("ERROR context/orphan.md");
  expect(quiet.stdout).not.toContain("decorative check/cross glyph");
  expect(quiet.stdout).toContain("1 error(s), 1 warning(s)");
});

test("bundle: an unknown command exits 2 with usage", () => {
  const r = runBundle("bogus");
  expect(r.status).toBe(2);
  expect(r.stderr).toContain("usage: soel-context");
});

const DOC_HOOK = join(SKILLS, "soel-context", "hooks", "check-doc-edit.mjs");
const runDocHook = (filePath: string) =>
  spawnSync("node", [DOC_HOOK], {
    encoding: "utf8",
    input: JSON.stringify({ tool_name: "Edit", tool_input: { file_path: filePath } }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
  });

test("doc-edit hook: an edited doc's drift comes back as context; clean docs and code stay silent", () => {
  writeFileSync(join(root, "CLAUDE.md"), "# repo\n\n@context/index.md\n");
  writeFileSync(join(root, "context", "index.md"), "# Index\n\n- `context/a.md` - Use when: touching a\n- `context/b.md` - Use when: touching b\n");
  writeFileSync(join(root, "context", "a.md"), "# A\n\nThe config lives in `context/gone/config.md` now.\n");
  writeFileSync(join(root, "context", "b.md"), "# B\n\nNothing to see.\n");
  execFileSync("git", ["add", "-A"], { cwd: root });

  const hit = runDocHook(join(root, "context", "a.md"));
  expect(hit.status).toBe(0);
  const out = JSON.parse(hit.stdout);
  expect(out.hookSpecificOutput.hookEventName).toBe("PostToolUse");
  expect(out.hookSpecificOutput.additionalContext).toContain("context/gone/config.md");

  expect(runDocHook(join(root, "context", "b.md")).stdout).toBe("");
  expect(runDocHook(join(root, "src", "app.ts")).stdout).toBe("");
});

test("doc-edit hook: bad input exits 0 with no output", () => {
  const r = spawnSync("node", [DOC_HOOK], { encoding: "utf8", input: "not json" });
  expect(r.status).toBe(0);
  expect(r.stdout).toBe("");
});

test("bundle: verify --run reports drift and exits 1", () => {
  writeFileSync(join(root, "CLAUDE.md"), "# repo\n\n@context/index.md\n");
  writeFileSync(join(root, "context", "index.md"), "# Index\n\n- `context/a.md` - Use when: touching a\n");
  writeFileSync(join(root, "context", "a.md"), "# A\n\nNo legacy flag. verify: `grep -rn legacyFlag context/a.md` returns nothing\n");
  const r = runBundle("verify", "--run");
  expect(r.status).toBe(1);
  expect(r.stdout).toContain("1 drift");
  expect(runBundle("verify").stdout).toContain("Nothing was run");
});
