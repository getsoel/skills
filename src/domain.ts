// The domain model half of the corpus: glossaries (what the project's words mean) and decision
// records (why the code is built the way it is). Both live under context/ so the index tree,
// the orphan check and the load budgets cover them like any other doc.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { MAX_SOURCE_BYTES, trackedSourceFiles } from "./drift";
import { basename, dirname, join, relative } from "node:path";

type AddFn = (file: string, line: number, sev: "error" | "warn", msg: string) => void;

export const GLOSSARY_FILE = "glossary.md";
export const DECISIONS_DIR = "decisions";

// A decision record: `context/[<area>/]decisions/0001-some-slug.md`.
const DECISION_NAME = /^(\d{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;

export interface GlossaryTerm {
  term: string;
  definition: string;
  avoid: string[];
  line: number;
}

const TERM_LINE = /^\*\*([^*]+)\*\*:\s*(.*)$/;
const AVOID_LINE = /^_Avoid_:\s*(.*)$/i;

// Parse `**Term**:` entries. The definition is every line after the term up to the next blank
// line or term, minus its `_Avoid_:` line. Terms inside fenced code are not terms.
export function parseGlossary(text: string): GlossaryTerm[] {
  const out: GlossaryTerm[] = [];
  let cur: GlossaryTerm | null = null;
  let inFence = false;
  text.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    const tok = line.slice(0, 3);
    if (tok === "```" || tok === "~~~") { inFence = !inFence; cur = null; return; }
    if (inFence) return;
    const t = line.match(TERM_LINE);
    if (t) {
      cur = { term: t[1].trim(), definition: t[2].trim(), avoid: [], line: i + 1 };
      out.push(cur);
      return;
    }
    if (!cur) return;
    if (line === "" || line.startsWith("#")) { cur = null; return; }
    const a = line.match(AVOID_LINE);
    if (a) {
      cur.avoid.push(...a[1].split(",").map((w) => w.trim().replace(/[.;]$/, "")).filter(Boolean));
      return;
    }
    cur.definition = cur.definition ? `${cur.definition} ${line}` : line;
  });
  return out;
}

const sentenceCount = (text: string): number =>
  text.split(/(?<=[.!?])\s+(?=[A-Z*`(])/).filter((s) => s.trim()).length;

// Every glossary and decision record under context/, as repo-relative posix paths.
export function domainFiles(contextFiles: string[]): { glossaries: string[]; decisions: string[] } {
  return {
    glossaries: contextFiles.filter((rel) => basename(rel) === GLOSSARY_FILE),
    decisions: contextFiles.filter((rel) => basename(dirname(rel)) === DECISIONS_DIR && basename(rel) !== "index.md"),
  };
}

export function checkGlossary(root: string, rel: string, add: AddFn): void {
  const file = join(root, rel);
  const text = readFileSync(file, "utf8");
  const terms = parseGlossary(text);
  const seen = new Map<string, number>();
  for (const t of terms) {
    const key = t.term.toLowerCase();
    const first = seen.get(key);
    if (first !== undefined) {
      add(file, t.line, "error", `term "${t.term}" is already defined at line ${first} -> keep one definition`);
      continue;
    }
    seen.set(key, t.line);
    if (!t.definition) {
      add(file, t.line, "error", `term "${t.term}" has no definition -> one or two sentences on what it IS`);
    } else if (sentenceCount(t.definition) > 2) {
      add(file, t.line, "warn", `definition of "${t.term}" runs ${sentenceCount(t.definition)} sentences -> one or two on what it IS; behaviour and rules belong in code, a decision or a topic doc`);
    }
  }
  const canonical = new Map(terms.map((t) => [t.term.toLowerCase(), t]));
  for (const t of terms) {
    for (const w of t.avoid) {
      const clash = canonical.get(w.toLowerCase());
      if (clash && clash !== t) {
        add(file, t.line, "error", `"${w}" is avoided for "${t.term}" but is itself a term (line ${clash.line}) -> pick one meaning`);
      }
    }
  }
  if (/^\s*(```|~~~)/m.test(text)) {
    add(file, 0, "warn", "fenced code in a glossary -> a glossary holds what words mean, not implementation; link to the source instead");
  }
}

// Decision records: the file name carries a unique 4-digit number, and the body says something.
export function checkDecisions(root: string, decisions: string[], add: AddFn): void {
  const byDir = new Map<string, Map<string, string>>();
  for (const rel of [...decisions].sort()) {
    const file = join(root, rel);
    const m = basename(rel).match(DECISION_NAME);
    if (!m) {
      add(file, 0, "error", `decision record name "${basename(rel)}" -> name it NNNN-kebab-slug.md (e.g. 0003-postgres-for-orders.md); \`soel-context decision\` numbers it for you`);
      continue;
    }
    const nums = byDir.get(dirname(rel)) ?? new Map<string, string>();
    const prior = nums.get(m[1]);
    if (prior) add(file, 0, "error", `decision number ${m[1]} is also used by ${prior} -> give one of them the next free number`);
    else nums.set(m[1], rel);
    byDir.set(dirname(rel), nums);
    const body = readFileSync(file, "utf8")
      .split("\n")
      .filter((l) => !/^\s*#/.test(l) && !/^\s*use when:/i.test(l) && !/^\s*TODO:/.test(l))
      .join(" ")
      .trim();
    if (!body) add(file, 0, "warn", "decision record has no body -> 1-3 sentences: the context, what was decided, and why");
  }
}

interface AvoidRule {
  word: string;
  term: string;
  re: RegExp;
  glossary: string;
}

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Prose of a line: inline code spans dropped.
const prose = (line: string): string => line.replace(/`[^`]*`/g, " ");

// A glossary's avoided words apply to the docs in its own directory and below: the root
// glossary to the whole corpus, an area glossary to that area. A glossary never flags itself.
function avoidRules(root: string, glossaries: string[]): AvoidRule[] {
  const rules: AvoidRule[] = [];
  for (const rel of glossaries) {
    for (const t of parseGlossary(readFileSync(join(root, rel), "utf8"))) {
      for (const word of t.avoid) {
        rules.push({ word, term: t.term, glossary: rel, re: new RegExp(`(?<![\\w-])${escapeRe(word)}(?:s|es)?(?![\\w-])`, "i") });
      }
    }
  }
  return rules;
}

const avoidMessage = (r: AvoidRule): string => `"${r.word}" is listed under _Avoid_ for **${r.term}** in ${r.glossary} -> say ${r.term}`;

export function checkAvoidedTerms(root: string, glossaries: string[], docs: string[], add: AddFn): void {
  const rules = avoidRules(root, glossaries);
  if (!rules.length) return;
  for (const file of docs) {
    const rel = relative(root, file).split("\\").join("/");
    const applicable = rules.filter((r) => {
      if (rel === r.glossary) return false;
      const scope = dirname(r.glossary);
      return scope === "context" || rel.startsWith(`${scope}/`);
    });
    if (!applicable.length) continue;
    const reported = new Set<string>();
    let inFence = false;
    readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      const tok = line.trimStart().slice(0, 3);
      if (tok === "```" || tok === "~~~") { inFence = !inFence; return; }
      if (inFence) return;
      const p = prose(line);
      for (const r of applicable) {
        const key = `${r.glossary}:${r.word}`;
        if (reported.has(key) || !r.re.test(p)) continue;
        reported.add(key);
        add(file, i + 1, "warn", avoidMessage(r));
      }
    });
  }
}

// The root glossary's avoided words in tracked source files: comments, strings and multi-word
// identifiers. Opt-in, because single words collide with ordinary identifiers.
export function checkAvoidedTermsInSource(root: string, glossaries: string[], add: AddFn): void {
  const rules = avoidRules(root, glossaries.filter((g) => dirname(g) === "context"));
  if (!rules.length) return;
  for (const rel of trackedSourceFiles(root) ?? []) {
    const file = join(root, rel);
    let text: string;
    try {
      if (statSync(file).size > MAX_SOURCE_BYTES) continue;
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    const reported = new Set<string>();
    text.split("\n").forEach((line, i) => {
      for (const r of rules) {
        if (reported.has(r.word) || !r.re.test(line)) continue;
        reported.add(r.word);
        add(file, i + 1, "warn", avoidMessage(r));
      }
    });
  }
}

// The next decision number in a decisions directory: one past the highest on disk.
export function nextDecisionNumber(dir: string): string {
  let max = 0;
  if (existsSync(dir)) {
    for (const name of readdirSync(dir)) {
      const m = name.match(/^(\d{4})-/);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    }
  }
  return String(max + 1).padStart(4, "0");
}
