import { afterAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { planFeedback, runFeedback } from "./feedback";

const dir = mkdtempSync(join(tmpdir(), "soel-context-feedback-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const body = join(dir, "body.md");
writeFileSync(body, "what happened");

const config = (name: string, value: unknown): string => {
  const path = join(dir, name);
  writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value));
  return path;
};

const good = config("good.json", {
  command: ["tracker", "add", "{project}", "--title={title}", "--body-file", "{body_file}"],
  projects: { "getsoel/skills": "skills" },
});

const request = { repo: "getsoel/skills", title: "Plan skips tests", bodyFile: body };

test("fills the command from the request", () => {
  expect(planFeedback(request, good)).toEqual({
    configured: true,
    argv: ["tracker", "add", "skills", "--title=Plan skips tests", "--body-file", body],
  });
});

test("matches a repo however it is spelled", () => {
  for (const repo of ["GetSoel/Skills", "https://github.com/getsoel/skills.git", "git@github.com:getsoel/skills.git"]) {
    expect(planFeedback({ ...request, repo }, good).configured).toBe(true);
  }
});

test("leaves a placeholder inside a title as written", () => {
  const plan = planFeedback({ ...request, title: "{body_file} $(id)" }, good);
  expect(plan.configured && plan.argv[3]).toBe("--title={body_file} $(id)");
});

test("is not configured without a setting or a mapped repo", () => {
  expect(planFeedback(request, join(dir, "absent.json")).configured).toBe(false);
  expect(planFeedback({ ...request, repo: "someone/else" }, good).configured).toBe(false);
});

test("rejects a broken setting or a missing body", () => {
  expect(() => planFeedback(request, config("bad.json", "{"))).toThrow("cannot read");
  expect(() => planFeedback(request, config("string.json", { command: "tracker add", projects: {} }))).toThrow("array of strings");
  expect(() => planFeedback(request, config("nobody.json", { command: ["tracker"], projects: {} }))).toThrow("{body_file}");
  expect(() => planFeedback(request, config("noprojects.json", { command: ["t", "{body_file}"] }))).toThrow("projects");
  expect(() => planFeedback({ ...request, bodyFile: join(dir, "none.md") }, good)).toThrow("no body file");
});

test("reports a command that fails or is missing", () => {
  expect(() => runFeedback(["node", "-e", "console.error('not signed in'); process.exit(1)"])).toThrow("exited 1: not signed in");
  expect(() => runFeedback(["soel-context-no-such-command"])).toThrow("could not run");
});

test("warns that a command stopped by the timeout may have filed", () => {
  expect(() => runFeedback(["node", "-e", "setTimeout(() => {}, 5000)"], 100)).toThrow("may have been filed");
});

test("bundle: files through the user's command without a shell", () => {
  const home = join(dir, "home");
  mkdirSync(join(home, ".claude", "soel-context"), { recursive: true });
  const sent = join(dir, "sent.json");
  const fake = config("fake.mjs", `import { writeFileSync } from "node:fs";
writeFileSync(${JSON.stringify(sent)}, JSON.stringify(process.argv.slice(2)));
console.log("filed ticket #7");`);
  writeFileSync(
    join(home, ".claude", "soel-context", "feedback.json"),
    JSON.stringify({ command: ["node", fake, "{project}", "{title}", "{body_file}"], projects: { "getsoel/skills": "skills" } }),
  );
  const bundle = join(import.meta.dir, "../skills/soel-context/scripts/soel-context.mjs");
  const title = `it said "done"; $(touch pwned) \`id\``;
  const run = (...extra: string[]) =>
    spawnSync("node", [bundle, "feedback", "getsoel/skills", "--title", title, "--body-file", "body.md", ...extra], {
      cwd: dir,
      env: { ...process.env, HOME: home },
      encoding: "utf8",
    });

  expect(run("--dry-run").status).toBe(0);
  expect(existsSync(sent)).toBe(false);

  const res = run();
  expect(res.stdout).toContain("filed ticket #7");
  const argv = JSON.parse(readFileSync(sent, "utf8")) as string[];
  expect(argv.slice(0, 2)).toEqual(["skills", title]);
  expect(argv[2]).toEndWith("body.md");
  expect(existsSync(join(dir, "pwned"))).toBe(false);
});
