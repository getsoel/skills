import { describe, it, expect } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { GatherResult } from "./gather";
import { addPending, ledgerPath, normalizeRemote, pendingFixes, recordFriction, resolvePending, signatureOf } from "./ledger";

function session(id: string, errors: string[]): GatherResult {
  return {
    transcript: `/x/${id}.jsonl`,
    sessionId: id,
    missing: false,
    rows: errors.map((text) => ({ kind: "error" as const, text })),
    stats: { lines: 0, extracted: 0, deduped: 0, rawBytes: 0, digestBytes: 0 },
  };
}

describe("signatureOf", () => {
  it("keys on the line that names the error, not `Exit code N` or stack framing", () => {
    expect(
      signatureOf('Exit code 1\nTraceback (most recent call last):\n  File "<stdin>", line 1, in <module>\nModuleNotFoundError: No module named \'yaml\''),
    ).toBe("modulenotfounderror: no module named <q>");
  });

  it("collapses the same failure across checkouts, paths and quoted values", () => {
    const a = signatureOf("Exit code 128\nfatal: pathspec 'notes/HANDOFF-a.local.md' is beyond a symbolic link");
    const b = signatureOf("Exit code 128\nfatal: pathspec 'notes/other.md' is beyond a symbolic link");
    expect(a).toBe(b);
    expect(signatureOf("(eval):1: no such file or directory: /Users/a/repo-alpha/apps/mobile")).toBe(
      signatureOf("(eval):3: no such file or directory: /Users/a/repo-bravo/apps/web"),
    );
  });

  it("keys an MCP error on its message, not its `### Error` header", () => {
    expect(signatureOf("### Error\nTimeoutError: browserBackend.callTool: Timeout 5000ms exceeded.")).toBe(
      "timeouterror: browserbackend.calltool: timeout nms exceeded.",
    );
  });

  it("normalizes relative repo paths, so cwd drift is one signature", () => {
    expect(signatureOf("(eval):cd:1: no such file or directory: services/api")).toBe(
      signatureOf("(eval):cd:1: no such file or directory: apps/platform-admin"),
    );
    expect(signatureOf("(eval):cd:1: no such file or directory: services/api/src/jobs")).toBe(
      "(eval):cd:n: no such file or directory: <path>",
    );
  });

  it("keeps apostrophes inside words", () => {
    expect(signatureOf("Error: can't find module 'yaml'")).toBe("error: can't find module <q>");
  });

  it("strips tokens and ids so no secret becomes a key", () => {
    expect(signatureOf("401 unauthorized for token ghp_abcdefghijklmnopqrstuvwxyz0123")).not.toContain("ghp_");
  });

  it("skips rejections and agent-harness preconditions", () => {
    expect(signatureOf("The user doesn't want to proceed with this tool use. The tool use was rejected.")).toBeNull();
    expect(signatureOf("<tool_use_error>File has not been read yet. Read it first before writing to it.</tool_use_error>")).toBeNull();
    expect(signatureOf("<tool_use_error>String to replace not found in file.\nString: foo</tool_use_error>")).toBeNull();
  });

  it("returns null for an error with nothing to key on", () => {
    expect(signatureOf("Exit code 1\n\n")).toBeNull();
  });
});

describe("recordFriction", () => {
  const ledger = () => join(mkdtempSync(join(tmpdir(), "ledger-")), "soel-context", "friction.jsonl");
  const err = "Exit code 1\nzsh: no matches found: --include=*.ts";

  it("counts distinct earlier sessions, not repeats within one", () => {
    const path = ledger();
    expect(recordFriction(session("s1", [err, err]), path).get(0)?.seenBefore).toBe(0);
    expect(recordFriction(session("s2", [err]), path).get(0)?.seenBefore).toBe(1);
    expect(recordFriction(session("s3", [err]), path).get(0)?.seenBefore).toBe(2);
  });

  it("is idempotent when the same session is gathered twice", () => {
    const path = ledger();
    recordFriction(session("s1", [err]), path);
    recordFriction(session("s1", [err]), path);
    expect(readFileSync(path, "utf8").trim().split("\n")).toHaveLength(1);
    expect(recordFriction(session("s2", [err]), path).get(0)?.seenBefore).toBe(1);
  });

  it("does not count the current session as an earlier sighting", () => {
    const path = ledger();
    recordFriction(session("s1", [err]), path);
    expect(recordFriction(session("s1", [err]), path).get(0)?.seenBefore).toBe(0);
  });
});

describe("normalizeRemote", () => {
  it("keys every spelling of one remote the same", () => {
    const want = "github.com/getsoel/skills";
    for (const url of [
      "git@github.com:getsoel/skills.git",
      "https://github.com/getsoel/skills",
      "https://user@github.com/GetSoel/skills.git/",
      "ssh://git@github.com/getsoel/skills.git",
    ])
      expect(normalizeRemote(url)).toBe(want);
  });

  it("keeps an explicit port", () => {
    expect(normalizeRemote("ssh://git@git.example.com:2222/org/repo.git")).toBe("git.example.com:2222/org/repo");
  });
});

describe("pending source fixes", () => {
  const ledger = () => join(mkdtempSync(join(tmpdir(), "ledger-")), "soel-context", "friction.jsonl");
  const err = "Exit code 1\nModuleNotFoundError: No module named 'yaml'";

  it("marks a recurring failure whose source fix has not landed", () => {
    const path = ledger();
    recordFriction(session("s1", [err]), path);
    addPending(path, err, "install PyYAML (machine)");
    const s = recordFriction(session("s2", [err]), path).get(0);
    expect(s?.seenBefore).toBe(1);
    expect(s?.pending).toBe("install PyYAML (machine)");
  });

  it("keys a pasted error and its signature the same way", () => {
    const path = ledger();
    addPending(path, signatureOf(err)!, "fix A");
    expect(pendingFixes(path).get(signatureOf(err)!)).toBe("fix A");
    expect(resolvePending(path, err)).toBe(true);
  });

  it("stops marking once resolved, and pending lines never count as sightings", () => {
    const path = ledger();
    addPending(path, err, "install PyYAML");
    resolvePending(path, err);
    const s = recordFriction(session("s1", [err]), path).get(0);
    expect(s?.pending).toBeUndefined();
    expect(s?.seenBefore).toBe(0);
    expect(resolvePending(path, err)).toBe(false);
  });
});

describe("ledgerPath", () => {
  it("moves a ledger from the pre-rename context-index dir", () => {
    const repo = realpathSync(mkdtempSync(join(tmpdir(), "ledger-repo-")));
    execFileSync("git", ["init", "-q", repo]);
    const legacy = join(repo, ".git", "context-index", "friction.jsonl");
    mkdirSync(join(repo, ".git", "context-index"));
    writeFileSync(legacy, '{"sig":"x","session":"s1"}\n');
    const path = ledgerPath(repo)!;
    expect(path).toBe(join(repo, ".git", "soel-context", "friction.jsonl"));
    expect(readFileSync(path, "utf8")).toContain('"session":"s1"');
    expect(existsSync(legacy)).toBe(false);
  });
});
