import { afterEach, beforeEach, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkContext } from "./check";
import { parseGlossary } from "./domain";
import { addTerm, scaffoldDecision, scaffoldTopic } from "./scaffold";

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "domain-"));
  mkdirSync(join(root, "context"));
  writeFileSync(join(root, "CLAUDE.md"), "# repo\n\n@context/index.md\n");
  writeFileSync(join(root, "context", "index.md"), "# Index\n\nIMPORTANT: Read an entry only when your task matches its Use when.\n");
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const read = (rel: string): string => readFileSync(join(root, rel), "utf8");
const findings = (sev: "error" | "warn") => checkContext(root).findings.filter((f) => f.sev === sev);

test("parseGlossary reads terms, multi-line definitions and avoided synonyms", () => {
  const terms = parseGlossary(`# Glossary

**Order**:
A request to buy one or more items.
_Avoid_: Purchase, transaction

**Invoice**: A request for payment
for an **Order**.

\`\`\`
**NotATerm**: inside a fence
\`\`\`
`);
  expect(terms.map((t) => t.term)).toEqual(["Order", "Invoice"]);
  expect(terms[0].avoid).toEqual(["Purchase", "transaction"]);
  expect(terms[1].definition).toBe("A request for payment for an **Order**.");
  expect(terms[0].line).toBe(3);
});

test("addTerm creates the glossary and its index entry on the first term, then appends", () => {
  const first = addTerm(root, "Order", "A request to buy one or more items.", { avoid: ["purchase"] });
  expect(first).toEqual({ glossaryRel: "context/glossary.md", created: true });
  expect(read("context/index.md")).toContain("- `context/glossary.md` - Use when: naming a domain concept");
  const second = addTerm(root, "Customer", "A person or organization that places an **Order**.");
  expect(second.created).toBe(false);
  expect(parseGlossary(read("context/glossary.md")).map((t) => t.term)).toEqual(["Order", "Customer"]);
  expect(read("context/index.md").match(/glossary\.md/g)).toHaveLength(1);
  expect(findings("error")).toHaveLength(0);
});

test("addTerm refuses a defined term, an avoided word, and avoiding a term", () => {
  addTerm(root, "Order", "A request to buy items.", { avoid: ["purchase"] });
  expect(() => addTerm(root, "order", "Again.")).toThrow(/already defines "Order"/);
  expect(() => addTerm(root, "Purchase", "Something.")).toThrow(/word to avoid for "Order"/);
  expect(() => addTerm(root, "Invoice", "A bill.", { avoid: ["Order"] })).toThrow(/already a term/);
});

test("addTerm --in an area writes that area's glossary into its index", () => {
  mkdirSync(join(root, "context", "billing"));
  writeFileSync(join(root, "context", "billing", "index.md"), "# Billing\n");
  writeFileSync(join(root, "context", "index.md"), "# Index\n\n- `context/billing/index.md` - Use when: invoices, payments\n");
  const res = addTerm(root, "Invoice", "A request for payment.", { area: "billing" });
  expect(res.glossaryRel).toBe("context/billing/glossary.md");
  expect(read("context/billing/index.md")).toContain("`context/billing/glossary.md` - Use when: naming a billing concept");
  expect(findings("error")).toHaveLength(0);
});

test("scaffoldDecision creates and wires the decisions index once, then numbers records in order", () => {
  const a = scaffoldDecision(root, "Postgres for the write model", "changing order storage or the database");
  expect(a.createdIndex).toBe("context/decisions/index.md");
  expect(a.fileRel).toBe("context/decisions/0001-postgres-for-the-write-model.md");
  expect(read("context/index.md")).toContain("- `context/decisions/index.md` - Use when: changing architecture");
  const b = scaffoldDecision(root, "Events between ordering and billing", "wiring ordering to billing");
  expect(b.createdIndex).toBeUndefined();
  expect(b.fileRel).toBe("context/decisions/0002-events-between-ordering-and-billing.md");
  expect(read("context/decisions/index.md")).toContain("`context/decisions/0002-events-between-ordering-and-billing.md` - Use when: wiring ordering to billing");
  expect(findings("error")).toHaveLength(0);
});

test("scaffoldDecision numbers past a deleted record instead of reusing a gap below the highest", () => {
  scaffoldDecision(root, "First", "first things");
  scaffoldDecision(root, "Second", "second things");
  rmSync(join(root, "context", "decisions", "0001-first.md"));
  expect(scaffoldDecision(root, "Third", "third things").fileRel).toBe("context/decisions/0003-third.md");
});

test("scaffold refuses the reserved names", () => {
  expect(() => scaffoldTopic(root, "glossary", "words")).toThrow(/soel-context term/);
  expect(() => scaffoldTopic(root, "decisions", "why")).toThrow(/soel-context decision/);
});

test("a duplicate term, a missing definition and a long definition are reported", () => {
  writeFileSync(join(root, "context", "index.md"), "# Index\n\n- `context/glossary.md` - Use when: naming orders\n");
  writeFileSync(join(root, "context", "glossary.md"), `# Glossary

**Order**:
A request to buy. It has lines. It ships later. It can be cancelled.

**order**:
Duplicate.

**Empty**:
`);
  const errs = findings("error").map((f) => f.msg);
  expect(errs.some((m) => m.includes('"order" is already defined at line 3'))).toBe(true);
  expect(errs.some((m) => m.includes('"Empty" has no definition'))).toBe(true);
  expect(findings("warn").some((f) => f.msg.includes("runs 4 sentences"))).toBe(true);
});

test("a misnamed or renumbered decision record is an error", () => {
  mkdirSync(join(root, "context", "decisions"));
  writeFileSync(join(root, "context", "index.md"), "# Index\n\n- `context/decisions/index.md` - Use when: changing architecture\n");
  writeFileSync(join(root, "context", "decisions", "index.md"), `# Decisions

- \`context/decisions/0001-a.md\` - Use when: a
- \`context/decisions/0001-b.md\` - Use when: b
- \`context/decisions/use-c.md\` - Use when: c
`);
  for (const n of ["0001-a", "0001-b", "use-c"]) {
    writeFileSync(join(root, "context", "decisions", `${n}.md`), `# ${n}\n\nWe chose ${n} because it is cheap.\n`);
  }
  const errs = findings("error");
  expect(errs.some((f) => f.file === "context/decisions/0001-b.md" && f.msg.includes("also used by"))).toBe(true);
  expect(errs.some((f) => f.file === "context/decisions/use-c.md" && f.msg.includes("NNNN-kebab-slug"))).toBe(true);
});

test("an avoided synonym in prose is flagged; in code, in the glossary, or outside an area glossary's scope it is not", () => {
  addTerm(root, "Customer", "A person or organization that places an order.", { avoid: ["client"] });
  scaffoldTopic(root, "checkout", "touching checkout or payment capture");
  writeFileSync(join(root, "context", "checkout.md"), "# Checkout\n\nThe clients pay here.\n\nCall `getClient()` first.\n");
  const warn = findings("warn").filter((f) => f.msg.includes("_Avoid_"));
  expect(warn).toHaveLength(1);
  expect(warn[0]).toMatchObject({ file: "context/checkout.md", line: 3 });
  expect(warn[0].msg).toContain("say Customer");
});

test("an area glossary's avoided words apply only inside that area", () => {
  mkdirSync(join(root, "context", "billing"));
  writeFileSync(join(root, "context", "billing", "index.md"), "# Billing\n");
  writeFileSync(join(root, "context", "index.md"), "# Index\n\n- `context/billing/index.md` - Use when: invoices, payments\n");
  addTerm(root, "Invoice", "A request for payment.", { area: "billing", avoid: ["bill"] });
  scaffoldTopic(root, "refunds", "issuing refunds or reversing a bill", { area: "billing" });
  writeFileSync(join(root, "CLAUDE.md"), "# repo\n\nSplit the bill evenly.\n\n@context/index.md\n");
  const flagged = findings("warn").filter((f) => f.msg.includes("_Avoid_")).map((f) => f.file);
  expect(flagged).toContain("context/billing/refunds.md");
  expect(flagged).not.toContain("CLAUDE.md");
});

test("--trigger and --index-trigger set the new entry's trigger, and are refused once the file exists", () => {
  addTerm(root, "Order", "A request to buy items.", { trigger: "naming orders or carts" });
  expect(read("context/index.md")).toContain("- `context/glossary.md` - Use when: naming orders or carts");
  expect(read("context/glossary.md")).toContain("Use when: naming orders or carts");
  expect(() => addTerm(root, "Cart", "Items not yet ordered.", { trigger: "x" })).toThrow(/already exists/);
  scaffoldDecision(root, "Manual SQL", "writing queries", { indexTrigger: "choosing a database or query layer" });
  expect(read("context/index.md")).toContain("- `context/decisions/index.md` - Use when: choosing a database or query layer");
  expect(() => scaffoldDecision(root, "Other", "other", { indexTrigger: "x" })).toThrow(/already exists/);
});

test("decision slugs stop at a word boundary, and --slug overrides them", () => {
  const long = scaffoldDecision(root, "Skills target the cross-agent Agent Skills spec, not Claude Code only", "adding frontmatter");
  expect(long.fileRel).toBe("context/decisions/0001-skills-target-the-cross-agent-agent-skills-spec.md");
  expect(scaffoldDecision(root, "Anything at all", "x things", { slug: "Cross Agent" }).fileRel).toBe("context/decisions/0002-cross-agent.md");
});

test("indexes keep a final newline after an entry is added", () => {
  scaffoldDecision(root, "First", "first things");
  addTerm(root, "Order", "A request to buy items.");
  for (const rel of ["context/index.md", "context/decisions/index.md"]) expect(read(rel).endsWith("\n")).toBe(true);
});

test("two unfilled decision records raise no duplicate-sentence warning", () => {
  scaffoldDecision(root, "First", "first things");
  scaffoldDecision(root, "Second", "second things");
  expect(findings("warn").filter((f) => f.msg.includes("same sentence as"))).toHaveLength(0);
});

test("a root glossary's avoided word is flagged inside an area glossary, but a glossary never flags itself", () => {
  addTerm(root, "Customer", "A person or organization that places an order.", { avoid: ["client"] });
  mkdirSync(join(root, "context", "billing"));
  writeFileSync(join(root, "context", "billing", "index.md"), "# Billing\n");
  writeFileSync(join(root, "context", "index.md"), `${read("context/index.md")}- \`context/billing/index.md\` - Use when: invoices, payments\n`);
  addTerm(root, "Invoice", "A request for payment sent to a client.", { area: "billing" });
  const flagged = findings("warn").filter((f) => f.msg.includes("_Avoid_")).map((f) => f.file);
  expect(flagged).toEqual(["context/billing/glossary.md"]);
});

test("a doc whose own Use when line differs from its index entry is flagged", () => {
  scaffoldTopic(root, "sandbox", "testing against the payment sandbox");
  expect(findings("warn").some((f) => f.msg.includes("differs from its entry"))).toBe(false);
  writeFileSync(join(root, "context", "sandbox.md"), "# Sandbox\n\nUse when: something else entirely\n\nBody about the payment sandbox.\n");
  expect(findings("warn").some((f) => f.file === "context/sandbox.md" && f.msg.includes("differs from its entry"))).toBe(true);
});

test("a root glossary's avoided words are flagged in published skills by default, and in source files with terms", () => {
  addTerm(root, "Customer", "A person or organization that places an order.", { avoid: ["client"] });
  mkdirSync(join(root, "skills", "s", "references"), { recursive: true });
  writeFileSync(join(root, "skills", "s", "SKILL.md"), "---\nname: s\ndescription: d\n---\n\nAsk the client first.\n");
  writeFileSync(join(root, "skills", "s", "references", "r.md"), "# R\n\nEvery client pays.\n");
  mkdirSync(join(root, "src"));
  writeFileSync(join(root, "src", "a.ts"), "// bill the client\nexport const x = 1;\n");
  execFileSync("git", ["init", "-q"], { cwd: root });
  execFileSync("git", ["add", "-A"], { cwd: root });
  const avoid = (opts = {}) => checkContext(root, opts).findings.filter((f) => f.msg.includes("_Avoid_")).map((f) => f.file).sort();
  expect(avoid()).toEqual(["skills/s/SKILL.md", "skills/s/references/r.md"]);
  expect(avoid({ terms: true })).toEqual(["skills/s/SKILL.md", "skills/s/references/r.md", "src/a.ts"]);
});
