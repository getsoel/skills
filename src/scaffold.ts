import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DECISIONS_DIR, GLOSSARY_FILE, nextDecisionNumber, parseGlossary } from "./domain";

export interface ScaffoldResult {
  /** The normalized topic name (single-word, lowercase, hyphenated). */
  name: string;
  /** Repo-relative path of the created topic doc. */
  topicRel: string;
  /** Repo-relative path of the index that received the entry. */
  indexRel: string;
  /** The index entry line that was inserted. */
  entryLine: string;
  /** True if the name was rewritten from the caller's input. */
  normalized: boolean;
}

// Normalize a topic name to the single-word, lowercase, hyphenated form the doctrine mandates
// (camelCase/snake/space -> kebab). Enforced here so `featureFlags` can never reach disk.
export function normalizeTopicName(raw: string): string {
  return raw
    .replace(/\.md$/i, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[_\s]+/g, "-")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const cleanTrigger = (raw?: string): string => (raw ?? "").replace(/^\s*use when:\s*/i, "").trim();

const RESERVED = new Set(["index", "glossary", "decisions"]);

const entryPath = (line: string): string | null => {
  const m = line.match(/^\s*-\s+`?([\w./-]+\.md)`?/);
  return m ? m[1] : null;
};

// Insert an entry after the index's last context/ entry (else its last entry, else its
// IMPORTANT directive, else at the end).
function insertEntry(indexLines: string[], entryLine: string): void {
  let insertAt = -1;
  let lastEntry = -1;
  for (let i = 0; i < indexLines.length; i++) {
    const p = entryPath(indexLines[i]);
    if (!p) continue;
    lastEntry = i;
    if (p.startsWith("context/")) insertAt = i;
  }
  if (insertAt === -1) insertAt = lastEntry;
  if (insertAt === -1) {
    const imp = indexLines.findIndex((l) => /^IMPORTANT:/.test(l.trimStart()));
    insertAt = imp > -1 ? imp + 1 : indexLines.length - 1;
  }
  indexLines.splice(insertAt + 1, 0, entryLine);
}

function writeLines(file: string, lines: string[]): void {
  writeFileSync(file, lines.join("\n").replace(/\n*$/, "\n"));
}

// A kebab-case slug of at most `max` chars, cut at a word boundary.
function slugify(text: string, max = 50): string {
  let out = "";
  for (const word of normalizeTopicName(text).split("-")) {
    const next = out ? `${out}-${word}` : word;
    if (next.length > max && out) break;
    out = next;
  }
  return out.slice(0, max);
}

export interface ScaffoldOptions {
  /** Area under context/ whose sub-index receives the entry (`payments` ->
   * context/payments/index.md). Omit for the root context/index.md. The index must exist. */
  area?: string;
}

// The directory and index that own new docs: context/ and its index, or an area's.
function owningIndex(root: string, rawArea?: string): { area: string; dirRel: string; indexRel: string; indexFile: string } {
  const area = (rawArea ?? "")
    .replace(/^context\//, "")
    .split("/")
    .map(normalizeTopicName)
    .filter(Boolean)
    .join("/");
  const dirRel = area ? `context/${area}` : "context";
  const indexRel = `${dirRel}/index.md`;
  const indexFile = join(root, indexRel);
  if (!existsSync(indexFile)) {
    throw new Error(area
      ? `no ${indexRel} under ${root} - create the area index and list it from a parent index first (scaffold adds INTO an existing index)`
      : `no context/index.md under ${root} - create it first with a "# Context index" title and an IMPORTANT directive line - e.g. "IMPORTANT: Read an entry only when your task matches its Use when. Don't read ahead." (scaffold adds entries INTO an existing index)`);
  }
  return { area, dirRel, indexRel, indexFile };
}

// Create a `context/[<area>/]<name>.md` skeleton AND insert its entry into the owning index in
// one deterministic step, so the wiring (bare path, "Use when:" trigger, no orphan, no dangling
// pointer) is GENERATED, not hand-typed. The caller supplies the trigger words and fills the
// body; the structure is guaranteed. Throws on any refusal (no index, file/entry exists, empty
// input). Does NOT run the validator - the CLI orchestrates that after.
export function scaffoldTopic(root: string, rawName: string, rawTrigger: string, opts: ScaffoldOptions = {}): ScaffoldResult {
  const name = normalizeTopicName(rawName);
  if (!name) throw new Error(`name "${rawName}" normalizes to empty - pick an alphanumeric topic name`);
  if (RESERVED.has(name)) {
    throw new Error(`"${name}" is reserved - use \`soel-context ${name === "glossary" ? "term" : name === "decisions" ? "decision" : "scaffold <another-name>"}\` instead`);
  }

  const trigger = rawTrigger.replace(/^\s*use when:\s*/i, "").trim();
  if (!trigger) throw new Error("empty trigger - the index entry needs a concrete \"Use when:\" cue");

  const { dirRel, indexRel, indexFile } = owningIndex(root, opts.area);

  const topicRel = `${dirRel}/${name}.md`;
  const topicFile = join(root, topicRel);
  if (existsSync(topicFile)) {
    throw new Error(`${topicRel} already exists - edit it directly or pick another name`);
  }

  const indexLines = readFileSync(indexFile, "utf8").split("\n");
  for (let i = 0; i < indexLines.length; i++) {
    if (entryPath(indexLines[i]) === topicRel) {
      throw new Error(`${indexRel} already has an entry for ${topicRel} (line ${i + 1}) - nothing to add`);
    }
  }

  const title = name.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
  const skeleton = `# ${title}

Use when: ${trigger}

## Overview

TODO: replace with the durable facts a new agent needs when this trigger fires - the
constraints, invariants, and "why" that aren't obvious from the code. Keep one concern per
section, self-contained, under 200 lines. Delete this TODO when filled.
`;

  const entryLine = `- \`${topicRel}\` - Use when: ${trigger}`;
  insertEntry(indexLines, entryLine);
  writeFileSync(topicFile, skeleton);
  writeLines(indexFile, indexLines);

  return { name, topicRel, indexRel, entryLine, normalized: name !== rawName.replace(/\.md$/i, "") };
}

export const DEFAULT_DECISIONS_TRIGGER =
  "changing architecture, storage, integrations or module boundaries, or before reworking code that looks deliberately unusual";
export const DEFAULT_GLOSSARY_TRIGGER =
  "naming a domain concept in code, tests, an issue or a plan, or when a term in the request is ambiguous";

export interface DecisionOptions extends ScaffoldOptions {
  /** File-name slug; defaults to the title's first words. */
  slug?: string;
  /** Trigger for the decisions index entry, used only when this call creates the index. */
  indexTrigger?: string;
}

export interface DecisionResult {
  /** Repo-relative path of the new decision record. */
  fileRel: string;
  /** Repo-relative path of the decisions index that lists it. */
  indexRel: string;
  entryLine: string;
  /** The decisions index, when this call created it (and wired it into its parent). */
  createdIndex?: string;
}

// Create `context/[<area>/]decisions/NNNN-<slug>.md` with the next number and wire it into the
// decisions index. The first decision creates that index and lists it in the owning index, so
// the directory exists only once there is something to record.
export function scaffoldDecision(root: string, rawTitle: string, rawTrigger: string, opts: DecisionOptions = {}): DecisionResult {
  const title = rawTitle.trim();
  const slug = opts.slug ? slugify(opts.slug, 80) : slugify(title);
  if (!slug) throw new Error(`title "${rawTitle}" has no alphanumeric words - name the decision`);
  const trigger = cleanTrigger(rawTrigger);
  if (!trigger) throw new Error("empty trigger - the index entry needs a concrete \"Use when:\" cue");

  const owner = owningIndex(root, opts.area);
  const dirRel = `${owner.dirRel}/${DECISIONS_DIR}`;
  const indexRel = `${dirRel}/index.md`;
  const indexFile = join(root, indexRel);

  let createdIndex: string | undefined;
  const indexTrigger = cleanTrigger(opts.indexTrigger) || DEFAULT_DECISIONS_TRIGGER;
  if (opts.indexTrigger && existsSync(indexFile)) {
    throw new Error(`${indexRel} already exists - edit its entry's trigger in ${owner.indexRel} directly instead of passing --index-trigger`);
  }
  if (!existsSync(indexFile)) {
    const parent = readFileSync(owner.indexFile, "utf8").split("\n");
    if (parent.some((l) => entryPath(l) === indexRel)) {
      throw new Error(`${owner.indexRel} lists ${indexRel}, but the file is missing - restore it or remove the entry first`);
    }
    mkdirSync(join(root, dirRel), { recursive: true });
    writeFileSync(indexFile, `# Decisions

Use when: ${indexTrigger}

Why the code is built the way it is. Read a record only when your task matches its "Use when". Each one passes three tests: hard to reverse, surprising without context, and a real trade-off.
`);
    insertEntry(parent, `- \`${indexRel}\` - Use when: ${indexTrigger}`);
    writeLines(owner.indexFile, parent);
    createdIndex = indexRel;
  }

  const fileRel = `${dirRel}/${nextDecisionNumber(join(root, dirRel))}-${slug}.md`;
  writeFileSync(join(root, fileRel), `# ${title}

Use when: ${trigger}

TODO: the context, what was decided, and why.
`);
  const lines = readFileSync(indexFile, "utf8").split("\n");
  const entryLine = `- \`${fileRel}\` - Use when: ${trigger}`;
  insertEntry(lines, entryLine);
  writeLines(indexFile, lines);
  return { fileRel, indexRel, entryLine, createdIndex };
}

export interface TermOptions extends ScaffoldOptions {
  /** Synonyms not to use for this term. */
  avoid?: string[];
  /** Trigger for the glossary's index entry, used only when this call creates the glossary. */
  trigger?: string;
}

export interface TermResult {
  /** Repo-relative path of the glossary that received the term. */
  glossaryRel: string;
  /** True when this call created the glossary (and its index entry). */
  created: boolean;
}

// Add a term to `context/[<area>/]glossary.md`. The first term creates the glossary and lists it
// in the owning index. Refuses a term that is already defined, or that the glossary already
// lists as a synonym to avoid.
export function addTerm(root: string, rawTerm: string, rawDefinition: string, opts: TermOptions = {}): TermResult {
  const term = rawTerm.trim().replace(/^\*+|\*+$/g, "").trim();
  if (!term || term.includes("*")) throw new Error(`term "${rawTerm}" is empty or contains "*"`);
  const definition = rawDefinition.replace(/\s+/g, " ").trim();
  if (!definition) throw new Error("empty definition - say in one or two sentences what the term IS");
  const avoid = (opts.avoid ?? []).map((w) => w.trim()).filter(Boolean);

  const owner = owningIndex(root, opts.area);
  const glossaryRel = `${owner.dirRel}/${GLOSSARY_FILE}`;
  const file = join(root, glossaryRel);
  let created = false;
  if (opts.trigger && existsSync(file)) {
    throw new Error(`${glossaryRel} already exists - edit its entry's trigger in ${owner.indexRel} directly instead of passing --trigger`);
  }
  if (!existsSync(file)) {
    const trigger = cleanTrigger(opts.trigger) || (owner.area
      ? DEFAULT_GLOSSARY_TRIGGER.replace("a domain concept", `a ${owner.area} concept`)
      : DEFAULT_GLOSSARY_TRIGGER);
    writeFileSync(file, `# Glossary

Use when: ${trigger}

What this project's domain words mean. Each term says what it IS in one or two sentences; the words under _Avoid_ are synonyms not to use for it.
`);
    const parent = readFileSync(owner.indexFile, "utf8").split("\n");
    if (!parent.some((l) => entryPath(l) === glossaryRel)) {
      insertEntry(parent, `- \`${glossaryRel}\` - Use when: ${trigger}`);
      writeLines(owner.indexFile, parent);
    }
    created = true;
  }

  const text = readFileSync(file, "utf8");
  const terms = parseGlossary(text);
  const key = term.toLowerCase();
  const existing = terms.find((t) => t.term.toLowerCase() === key);
  if (existing) throw new Error(`${glossaryRel} already defines "${existing.term}" (line ${existing.line}) - edit it directly`);
  const avoidedBy = terms.find((t) => t.avoid.some((w) => w.toLowerCase() === key));
  if (avoidedBy) throw new Error(`${glossaryRel} lists "${term}" as a word to avoid for "${avoidedBy.term}" (line ${avoidedBy.line}) - use that term, or change it first`);
  const clash = avoid.find((w) => terms.some((t) => t.term.toLowerCase() === w.toLowerCase()));
  if (clash) throw new Error(`"${clash}" is already a term in ${glossaryRel} - it can't also be a synonym to avoid`);

  const entry = [`**${term}**:`, definition, ...(avoid.length ? [`_Avoid_: ${avoid.join(", ")}`] : [])].join("\n");
  writeFileSync(file, `${text.replace(/\s*$/, "")}\n\n${entry}\n`);
  return { glossaryRel, created };
}
