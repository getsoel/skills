#!/usr/bin/env node

// src/cli.ts
import { execFileSync as execFileSync4 } from "node:child_process";
import { existsSync as existsSync10, realpathSync } from "node:fs";
import { resolve as resolve4 } from "node:path";

// src/check.ts
import { existsSync as existsSync4, readFileSync as readFileSync4, readdirSync as readdirSync2, statSync as statSync3, writeFileSync } from "node:fs";
import { basename as basename2, dirname as dirname3, join as join4, relative as relative3, resolve } from "node:path";

// src/glob.ts
function globStaticPrefix(glob) {
  const cut = glob.search(/[*?]/);
  const head = cut === -1 ? glob : glob.slice(0, cut);
  const slash = head.lastIndexOf("/");
  return slash === -1 ? "" : head.slice(0, slash);
}

// src/index-entry.ts
function parseIndexEntries(text) {
  const out = [];
  text.split(`
`).forEach((line, i) => {
    const bullet = line.match(/^\s*-\s+(.*)$/);
    if (!bullet)
      return;
    const body = bullet[1];
    const pathMatch = body.match(/`?([\w./-]+\.md)`?/);
    if (!pathMatch)
      return;
    const tw = body.match(/use when:\s*(.*?)\s*(?:;\s*paths:.*)?$/i);
    const pm = body.match(/;\s*paths:\s*(.+)$/i);
    out.push({
      path: pathMatch[1],
      trigger: tw ? tw[1].trim() : "",
      hasUseWhen: /use when:/i.test(body),
      globs: pm ? [...pm[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]) : [],
      eager: /`?@[\w./-]+\.md`?/.test(body),
      line: i + 1
    });
  });
  return out;
}
function isIndexPath(path) {
  return /^context\/(?:[^/]+\/)*index\.md$/.test(path);
}

// src/vocabulary.ts
var ANCHORS = [
  "source",
  "invariant",
  "enforce",
  "verify",
  "stale-by"
];
var GUARDS = ["enforce", "verify"];
var EXTERNAL_LABEL_RE = /\bexternal:/i;
var FOOTGUN_SIGNALS = [
  "gotcha",
  "footgun",
  "foot-gun",
  "silently",
  "caveat",
  "pitfall"
];
var FOOTGUN_SECTIONS = [
  "gotcha",
  "pitfall",
  "footgun",
  "foot-gun",
  "caveat",
  "sharp edge",
  "watch out"
];
var esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var flex = (t) => esc(t).split(" ").join("\\s*");
var ANCHOR_LABEL_RE = new RegExp(`\\b(?:${ANCHORS.map(esc).join("|")}):`, "i");
var GUARD_LABEL_RE = new RegExp(`\\b(?:${GUARDS.map(esc).join("|")}):`, "i");
var INVARIANT_LABEL_RE = /\binvariant:/i;
var FOOTGUN_WORD_RE = new RegExp(`\\b(?:${FOOTGUN_SIGNALS.map(esc).join("|")})\\b`, "i");
var FOOTGUN_SECTION_RE = new RegExp(`^#{1,6}\\s+.*(?:${FOOTGUN_SECTIONS.map(flex).join("|")})`, "i");

// src/drift.ts
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
function segments(line) {
  const out = [];
  let i = 0;
  while (i < line.length) {
    const tick = line.indexOf("`", i);
    if (tick === -1) {
      out.push({ code: false, text: line.slice(i) });
      break;
    }
    if (tick > i)
      out.push({ code: false, text: line.slice(i, tick) });
    const end = line.indexOf("`", tick + 1);
    if (end === -1) {
      out.push({ code: false, text: line.slice(tick) });
      break;
    }
    out.push({ code: true, text: line.slice(tick + 1, end) });
    i = end + 1;
  }
  return out;
}
function proseLines(text) {
  const out = [];
  let inFence = false;
  text.split(`
`).forEach((line, i) => {
    const tok = line.trimStart().slice(0, 3);
    if (tok === "```" || tok === "~~~") {
      inFence = !inFence;
      return;
    }
    if (!inFence)
      out.push({ n: i + 1, line });
  });
  return out;
}
var PATH_TOKEN = /(?:^|[\s'"(=,:])((?:\.\.?\/)?[\w.@-]+(?:\/[\w.@-]+)+\/?)(?=$|[\s'"),;:])/g;
var LINE_SUFFIX = /(?::\d+(?:-\d+)?)+$/;
var GONE = /\b(?:no|removed|deleted|gone|retired|dropped|renamed|replaced|formerly|previously|used to|no longer|rewrite of|returns nothing|finds nothing|no hits|instead of|generated)\b/i;
function pathRefs(line) {
  return line.split(/(?<=[.!?])\s+(?=[A-Z`*(])/).filter((sentence) => !GONE.test(segments(sentence).filter((s) => !s.code).map((s) => s.text).join(""))).flatMap(sentencePathRefs);
}
function sentencePathRefs(line) {
  const out = [];
  for (const seg of segments(line)) {
    if (!seg.code || /[*?<>{}$\[\]]|\.\.\./.test(seg.text))
      continue;
    for (const m of seg.text.matchAll(PATH_TOKEN)) {
      const raw = m[1].replace(LINE_SUFFIX, "").replace(/[.,]+$/, "");
      if (raw.startsWith("@") || /^[\w.-]+\.[a-z]{2,}\//i.test(raw))
        continue;
      if (/^\.\.?\//.test(raw) && !raw.endsWith("/") && !/\.\w+$/.test(raw.split("/").pop()))
        continue;
      out.push(raw);
    }
  }
  return out;
}
function candidates(root, docDir, ref) {
  const clean = ref.replace(/\/$/, "");
  if (clean.startsWith("../"))
    return [relative(root, join(docDir, clean))];
  if (clean.startsWith("./"))
    return [relative(root, join(docDir, clean)), clean.slice(2)];
  const first = clean.split("/")[0];
  const out = [];
  if (existsSync(join(root, first)))
    out.push(clean);
  if (existsSync(join(docDir, first)))
    out.push(relative(root, join(docDir, clean)));
  return out;
}
var MODULE_EXT = ["", ".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", ".d.ts", "/index.ts", "/index.js"];
var exists = (root, rel) => MODULE_EXT.some((ext) => existsSync(join(root, rel + ext)));
function gitIgnored(root, paths) {
  if (!paths.length)
    return new Set;
  try {
    const out = execFileSync("git", ["check-ignore", "--no-index", "--stdin"], {
      cwd: root,
      input: paths.join(`
`) + `
`,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"]
    });
    return new Set(out.split(`
`).filter(Boolean));
  } catch (err) {
    const stdout = err.stdout;
    return new Set(typeof stdout === "string" ? stdout.split(`
`).filter(Boolean) : []);
  }
}
function trackedPaths(root) {
  try {
    const files = execFileSync("git", ["ls-files", "-z"], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"]
    }).split("\x00").filter(Boolean);
    const all = new Set(files);
    for (const f of files) {
      for (let i = f.indexOf("/");i !== -1; i = f.indexOf("/", i + 1))
        all.add(f.slice(0, i));
    }
    return [...all];
  } catch {
    return null;
  }
}
function checkDeadPaths(root, files, add) {
  const missing = [];
  for (const file of files) {
    const docDir = dirname(file);
    for (const { n, line } of proseLines(readFileSync(file, "utf8"))) {
      for (const ref of pathRefs(line)) {
        if (/(?:^|\/)path\/to\//.test(ref))
          continue;
        const rels = candidates(root, docDir, ref).filter((r) => !r.startsWith(".."));
        if (!rels.length || rels.some((r) => exists(root, r)))
          continue;
        missing.push({ file, n, ref, rel: rels[0] });
      }
    }
  }
  const ignored = gitIgnored(root, [...new Set(missing.flatMap((m) => [m.rel, m.rel + "/"]))]);
  const tracked = missing.length ? trackedPaths(root) : null;
  const abbreviation = new Map;
  const isAbbreviation = (ref) => {
    const tail = "/" + ref.replace(/^(?:\.\.?\/)+/, "").replace(/\/$/, "");
    if (!abbreviation.has(tail)) {
      let found = tracked?.some((p) => p.endsWith(tail)) ?? false;
      if (!found && tracked) {
        const head = "/" + tail.split("/")[1];
        const alts = tracked.filter((p) => p.endsWith(head)).map((p) => p.slice(0, -head.length) + tail);
        const ig = gitIgnored(root, alts.flatMap((a) => [a, a + "/"]));
        found = alts.some((a) => ig.has(a) || ig.has(a + "/"));
      }
      abbreviation.set(tail, found);
    }
    return abbreviation.get(tail);
  };
  const seen = new Set;
  for (const m of missing) {
    if (ignored.has(m.rel) || ignored.has(m.rel + "/") || isAbbreviation(m.ref))
      continue;
    const key = `${m.file}:${m.n}:${m.rel}`;
    if (seen.has(key))
      continue;
    seen.add(key);
    add(m.file, m.n, "warn", `\`${m.ref}\` does not exist -> point at where it lives now, or drop the reference`);
  }
}
var MIN_WORDS = 10;
function normalize(sentence) {
  return sentence.toLowerCase().replace(/[`*_>#|]/g, " ").replace(/[^\p{L}\p{N}\s./:@-]/gu, " ").replace(/\s+/g, " ").trim().replace(/[.:]+$/, "");
}
var POINTER = /`(?:\.\/)?context\/[^`]+\.md`|`[^`]*CLAUDE\.md`/;
function ruleSentences(line) {
  const body = line.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "").replace(/^#+\s.*$/, "");
  return body.split(/(?<=[.!?])\s+(?=[A-Z`*(])/).filter((s) => !POINTER.test(s)).map(normalize).filter((s) => s.split(" ").length >= MIN_WORDS);
}
function checkCrossFileDuplicates(root, files, add) {
  const where = new Map;
  for (const file of files) {
    for (const { n, line } of proseLines(readFileSync(file, "utf8"))) {
      for (const s of ruleSentences(line)) {
        const list = where.get(s) ?? [];
        if (!list.some((w) => w.file === file))
          list.push({ file, n });
        where.set(s, list);
      }
    }
  }
  const flagged = new Set;
  for (const list of where.values()) {
    if (list.length < 2)
      continue;
    for (const w of list) {
      const others = list.filter((o) => o !== w).map((o) => `${relative(root, o.file)}:${o.n}`);
      const key = `${w.file}:${w.n}:${others.join(",")}`;
      if (flagged.has(key))
        continue;
      flagged.add(key);
      add(w.file, w.n, "warn", `same sentence as ${others.join(", ")} -> keep it in one doc and point to it from the other`);
    }
  }
}
var SYMBOL = /^(?:[a-z][a-z0-9]*[A-Z][A-Za-z0-9]*|[A-Z][a-z0-9]+[A-Z][A-Za-z0-9]*)$/;
var SOURCE_EXT = /\.(?:[cm]?[jt]sx?|json|ya?ml|cue|sql|sh|py|go|rs|rb|java|kt|swift|css|scss|html|vue|svelte|toml|graphql)$/;
var MAX_SOURCE_BYTES = 2000000;
function trackedSourceFiles(root) {
  try {
    return execFileSync("git", ["ls-files", "-z"], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"]
    }).split("\x00").filter((f) => SOURCE_EXT.test(f));
  } catch {
    return null;
  }
}
function symbolRefs(line) {
  const out = [];
  for (const sentence of line.split(/(?<=[.!?])\s+(?=[A-Z`*(])/)) {
    const segs = segments(sentence);
    if (GONE.test(segs.filter((s) => !s.code).map((s) => s.text).join("")))
      continue;
    for (const seg of segs) {
      const name = seg.code ? seg.text.replace(/\(\)$/, "") : "";
      if (name.length >= 6 && SYMBOL.test(name))
        out.push(name);
    }
  }
  return out;
}
function sourceIdentifiers(root) {
  const files = trackedSourceFiles(root);
  if (!files)
    return null;
  const ids = new Set;
  for (const f of files) {
    let text;
    try {
      const p = join(root, f);
      if (statSync(p).size > MAX_SOURCE_BYTES)
        continue;
      text = readFileSync(p, "utf8");
    } catch {
      continue;
    }
    for (const m of text.matchAll(/[A-Za-z_$][\w$]{5,}/g))
      ids.add(m[0]);
  }
  return ids;
}
function checkDeadSymbols(root, files, add) {
  const refs = [];
  for (const file of files) {
    for (const { n, line } of proseLines(readFileSync(file, "utf8"))) {
      for (const name of symbolRefs(line))
        refs.push({ file, n, name });
    }
  }
  if (!refs.length)
    return;
  const ids = sourceIdentifiers(root);
  if (!ids)
    return;
  const seen = new Set;
  for (const r of refs) {
    const key = `${r.file}:${r.n}:${r.name}`;
    if (ids.has(r.name) || seen.has(key))
      continue;
    seen.add(key);
    add(r.file, r.n, "warn", `\`${r.name}\` appears in no tracked source file -> renamed or removed? Update the doc (or it names another system's API)`);
  }
}

// src/ignore.ts
import { existsSync as existsSync2, readFileSync as readFileSync2 } from "node:fs";
import { join as join2 } from "node:path";
var IGNORE_FILE = ".contextignore";
function loadIgnore(root, extra) {
  const raw = [];
  const file = join2(root, IGNORE_FILE);
  if (existsSync2(file)) {
    for (const line of readFileSync2(file, "utf8").split(`
`)) {
      const t = line.trim();
      if (t && !t.startsWith("#"))
        raw.push(t);
    }
  }
  for (const p of extra ?? []) {
    const t = p.trim();
    if (t)
      raw.push(t);
  }
  return raw.map((r) => {
    const p = r.split("\\").join("/").replace(/^\/+/, "").replace(/\/+$/, "");
    return { p, anchored: p.includes("/") };
  }).filter((x) => x.p);
}
function makeIsIgnored(ignore) {
  return (rel) => {
    const path = rel.split("\\").join("/");
    return ignore.some(({ p, anchored }) => anchored ? path === p || path.startsWith(p + "/") : path.split("/").includes(p));
  };
}

// src/domain.ts
import { existsSync as existsSync3, readFileSync as readFileSync3, readdirSync, statSync as statSync2 } from "node:fs";
import { basename, dirname as dirname2, join as join3, relative as relative2 } from "node:path";
var GLOSSARY_FILE = "glossary.md";
var DECISIONS_DIR = "decisions";
var DECISION_NAME = /^(\d{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
var TERM_LINE = /^\*\*([^*]+)\*\*:\s*(.*)$/;
var AVOID_LINE = /^_Avoid_:\s*(.*)$/i;
function parseGlossary(text) {
  const out = [];
  let cur = null;
  let inFence = false;
  text.split(`
`).forEach((raw, i) => {
    const line = raw.trim();
    const tok = line.slice(0, 3);
    if (tok === "```" || tok === "~~~") {
      inFence = !inFence;
      cur = null;
      return;
    }
    if (inFence)
      return;
    const t = line.match(TERM_LINE);
    if (t) {
      cur = { term: t[1].trim(), definition: t[2].trim(), avoid: [], line: i + 1 };
      out.push(cur);
      return;
    }
    if (!cur)
      return;
    if (line === "" || line.startsWith("#")) {
      cur = null;
      return;
    }
    const a = line.match(AVOID_LINE);
    if (a) {
      cur.avoid.push(...a[1].split(",").map((w) => w.trim().replace(/[.;]$/, "")).filter(Boolean));
      return;
    }
    cur.definition = cur.definition ? `${cur.definition} ${line}` : line;
  });
  return out;
}
var sentenceCount = (text) => text.split(/(?<=[.!?])\s+(?=[A-Z*`(])/).filter((s) => s.trim()).length;
function domainFiles(contextFiles) {
  return {
    glossaries: contextFiles.filter((rel) => basename(rel) === GLOSSARY_FILE),
    decisions: contextFiles.filter((rel) => basename(dirname2(rel)) === DECISIONS_DIR && basename(rel) !== "index.md")
  };
}
function checkGlossary(root, rel, add) {
  const file = join3(root, rel);
  const text = readFileSync3(file, "utf8");
  const terms = parseGlossary(text);
  const seen = new Map;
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
function checkDecisions(root, decisions, add) {
  const byDir = new Map;
  for (const rel of [...decisions].sort()) {
    const file = join3(root, rel);
    const m = basename(rel).match(DECISION_NAME);
    if (!m) {
      add(file, 0, "error", `decision record name "${basename(rel)}" -> name it NNNN-kebab-slug.md (e.g. 0003-postgres-for-orders.md); \`soel-context decision\` numbers it for you`);
      continue;
    }
    const nums = byDir.get(dirname2(rel)) ?? new Map;
    const prior = nums.get(m[1]);
    if (prior)
      add(file, 0, "error", `decision number ${m[1]} is also used by ${prior} -> give one of them the next free number`);
    else
      nums.set(m[1], rel);
    byDir.set(dirname2(rel), nums);
    const body = readFileSync3(file, "utf8").split(`
`).filter((l) => !/^\s*#/.test(l) && !/^\s*use when:/i.test(l) && !/^\s*TODO:/.test(l)).join(" ").trim();
    if (!body)
      add(file, 0, "warn", "decision record has no body -> 1-3 sentences: the context, what was decided, and why");
  }
}
var escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var prose = (line) => line.replace(/`[^`]*`/g, " ");
function avoidRules(root, glossaries) {
  const rules = [];
  for (const rel of glossaries) {
    for (const t of parseGlossary(readFileSync3(join3(root, rel), "utf8"))) {
      for (const word of t.avoid) {
        rules.push({ word, term: t.term, glossary: rel, re: new RegExp(`(?<![\\w-])${escapeRe(word)}(?:s|es)?(?![\\w-])`, "i") });
      }
    }
  }
  return rules;
}
var avoidMessage = (r) => `"${r.word}" is listed under _Avoid_ for **${r.term}** in ${r.glossary} -> say ${r.term}`;
function checkAvoidedTerms(root, glossaries, docs, add) {
  const rules = avoidRules(root, glossaries);
  if (!rules.length)
    return;
  for (const file of docs) {
    const rel = relative2(root, file).split("\\").join("/");
    const applicable = rules.filter((r) => {
      if (rel === r.glossary)
        return false;
      const scope = dirname2(r.glossary);
      return scope === "context" || rel.startsWith(`${scope}/`);
    });
    if (!applicable.length)
      continue;
    const reported = new Set;
    let inFence = false;
    readFileSync3(file, "utf8").split(`
`).forEach((line, i) => {
      const tok = line.trimStart().slice(0, 3);
      if (tok === "```" || tok === "~~~") {
        inFence = !inFence;
        return;
      }
      if (inFence)
        return;
      const p = prose(line);
      for (const r of applicable) {
        const key = `${r.glossary}:${r.word}`;
        if (reported.has(key) || !r.re.test(p))
          continue;
        reported.add(key);
        add(file, i + 1, "warn", avoidMessage(r));
      }
    });
  }
}
function checkAvoidedTermsInSource(root, glossaries, add) {
  const rules = avoidRules(root, glossaries.filter((g) => dirname2(g) === "context"));
  if (!rules.length)
    return;
  for (const rel of trackedSourceFiles(root) ?? []) {
    const file = join3(root, rel);
    let text;
    try {
      if (statSync2(file).size > MAX_SOURCE_BYTES)
        continue;
      text = readFileSync3(file, "utf8");
    } catch {
      continue;
    }
    const reported = new Set;
    text.split(`
`).forEach((line, i) => {
      for (const r of rules) {
        if (reported.has(r.word) || !r.re.test(line))
          continue;
        reported.add(r.word);
        add(file, i + 1, "warn", avoidMessage(r));
      }
    });
  }
}
function nextDecisionNumber(dir) {
  let max = 0;
  if (existsSync3(dir)) {
    for (const name of readdirSync(dir)) {
      const m = name.match(/^(\d{4})-/);
      if (m)
        max = Math.max(max, parseInt(m[1], 10));
    }
  }
  return String(max + 1).padStart(4, "0");
}

// src/check.ts
var PRUNE = new Set([
  "node_modules",
  ".git",
  ".next",
  ".turbo",
  "dist",
  "build",
  "coverage",
  "out",
  ".cache",
  ".vercel",
  "worktrees"
]);
var BUDGET = {
  root: { warn: 100, err: 150 },
  colocated: { warn: 150, err: 200 },
  topic: { warn: 150, err: 200 }
};
var TOKEN_BUDGET = {
  colocated: { warn: 2500, err: 5000 },
  topic: { warn: 5000, err: 1e4 }
};
var CHARS_PER_TOKEN = 3;
var INDEX_SOFT_MAX = 20;
var ALWAYS_LOADED_TOKEN_WARN = 2500;
var LONG_LINE = 400;
var STACK_TOKEN_WARN = 6000;
var READ_AHEAD = /\bwhen in doubt\b|\bif (?:in doubt|unsure)\b|\balways read\b|\bread (?:all|every|each) (?:of )?(?:the )?(?:entr|doc|file)/i;
var BROAD_TRIGGER = /\b(?:navigat\w*|overview|orientation|getting started|any (?:task|change|work)|every (?:task|change)|locating (?:which|where|an?|the) (?:app|service|package|module|code)\w*)\b/i;
var BROAD_DOC_TOKENS = 1500;
var SKILL_DIRS = [".claude/skills", ".agents/skills"];
var PUBLISHED_SKILL_DIR = "skills";
var SKILL_DESCRIPTION_MAX = 500;
var SKILL_BODY_TOKEN_WARN = 5000;
var SKILL_LISTING_TOKEN_WARN = 3000;
var WORKFLOW_DIR = ".claude/workflows";
var LISTING_ENTRY_TOKENS = 75;
var DECORATIVE = [
  { re: /[✓✗✅❌]/g, name: "decorative check/cross glyph" }
];
var STOP = new Set([
  "use",
  "when",
  "the",
  "a",
  "an",
  "and",
  "or",
  "of",
  "to",
  "in",
  "on",
  "for",
  "with",
  "from",
  "by",
  "its",
  "it",
  "this",
  "that",
  "into",
  "out",
  "at",
  "any",
  "new",
  "via",
  "per",
  "adding",
  "editing",
  "working",
  "writing",
  "using",
  "creating",
  "modifying",
  "touching",
  "changing",
  "running",
  "seeing",
  "making",
  "setting",
  "checking",
  "updating",
  "handling",
  "calling",
  "add",
  "edit",
  "run",
  "file",
  "files",
  "page",
  "pages",
  "code",
  "data"
]);
var STATE_VERB = /\b(verified|re-verified|confirmed|last (?:verified|checked)|as of)\b/i;
var ISO_DATE = /\b\d{4}-\d{2}(?:-\d{2})?\b/;
var ANCHOR_WINDOW = 6;
function segments2(line) {
  const out = [];
  let i = 0;
  while (i < line.length) {
    const tick = line.indexOf("`", i);
    if (tick === -1) {
      out.push({ code: false, text: line.slice(i) });
      break;
    }
    if (tick > i)
      out.push({ code: false, text: line.slice(i, tick) });
    const end = line.indexOf("`", tick + 1);
    if (end === -1) {
      out.push({ code: false, text: line.slice(tick) });
      break;
    }
    out.push({ code: true, text: line.slice(tick, end + 1) });
    i = end + 1;
  }
  return out;
}
var prose2 = (line) => segments2(line).filter((s) => !s.code).map((s) => s.text).join("");
function keywords(text) {
  const out = new Set;
  for (const w of text.toLowerCase().match(/[a-z0-9][a-z0-9_./+-]{2,}/g) ?? []) {
    if (!STOP.has(w))
      out.add(w);
  }
  return out;
}
var tokensOf = (text) => Math.round(text.length / CHARS_PER_TOKEN);
function approxTokens(file) {
  try {
    return tokensOf(readFileSync4(file, "utf8"));
  } catch {
    return 0;
  }
}
function classify(root, file) {
  const rel = relative3(root, file);
  const name = basename2(file);
  if (name === "index.md" && (rel.startsWith("context/") || rel.startsWith("context\\")))
    return "index";
  if (name === "CLAUDE.md")
    return dirname3(rel) === "." ? "root" : "colocated";
  if (rel.startsWith("context/") || rel.startsWith("context\\"))
    return "topic";
  if (name === "CLAUDE.local.md")
    return "skip";
  return "other";
}
function walk(root, dir, acc, isIgnored, counts) {
  let entries;
  try {
    entries = readdirSync2(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    if (e.name.startsWith(".") && e.name !== ".claude" && e.name !== ".github")
      continue;
    const full = join4(dir, e.name);
    const rel = relative3(root, full);
    if (isIgnored(rel)) {
      if (e.isDirectory())
        counts.dirs++;
      else if (e.name.endsWith(".md"))
        counts.files++;
      continue;
    }
    if (e.isDirectory()) {
      if (!PRUNE.has(e.name))
        walk(root, full, acc, isIgnored, counts);
    } else if (e.isFile() && e.name.endsWith(".md")) {
      acc.push(full);
    }
  }
  return acc;
}
function checkText(file, add) {
  const lines = readFileSync4(file, "utf8").split(`
`);
  let inFence = false;
  for (let n = 0;n < lines.length; n++) {
    const line = lines[n];
    const tok = line.trimStart().slice(0, 3);
    if (tok === "```" || tok === "~~~") {
      inFence = !inFence;
      continue;
    }
    if (inFence)
      continue;
    const p = prose2(line);
    for (const rule of DECORATIVE) {
      rule.re.lastIndex = 0;
      if (rule.re.test(p))
        add(file, n + 1, "warn", `${rule.name} in prose -> costs tokens, no information gain`);
    }
    if (/\\[*_[\]]/.test(p)) {
      add(file, n + 1, "warn", "backslash-escaped markdown (\\* \\_ \\[) -> backtick the token instead");
    }
  }
}
function checkLength(file, kind, add) {
  const b = BUDGET[kind];
  if (!b)
    return;
  const n = readFileSync4(file, "utf8").split(`
`).length;
  if (n > b.err)
    add(file, n, "error", `${n} lines > ${b.err} budget for a ${kind} file -> extract content`);
  else if (n > b.warn)
    add(file, n, "warn", `${n} lines > ${b.warn} (ideal) for a ${kind} file`);
}
function checkTokens(file, kind, add) {
  const b = TOKEN_BUDGET[kind];
  if (!b)
    return;
  const t = approxTokens(file);
  const where = kind === "colocated" ? "move runbook and reference detail into context/ docs, keeping the rules here" : "split it by situation so each trigger loads only what it needs";
  if (t > b.err)
    add(file, 0, "error", `~${t} tokens > ${b.err} budget for a ${kind} file -> ${where}`);
  else if (t > b.warn)
    add(file, 0, "warn", `~${t} tokens > ${b.warn} (ideal) for a ${kind} file -> ${where}`);
}
function checkLongLines(file, add) {
  const lines = readFileSync4(file, "utf8").split(`
`);
  let inFence = false;
  let count = 0, longest = 0, first = 0;
  for (let n = 0;n < lines.length; n++) {
    const line = lines[n];
    const tok = line.trimStart().slice(0, 3);
    if (tok === "```" || tok === "~~~") {
      inFence = !inFence;
      continue;
    }
    if (inFence || line.trimStart().startsWith("|"))
      continue;
    if (line.length <= LONG_LINE)
      continue;
    count++;
    if (!first)
      first = n + 1;
    longest = Math.max(longest, line.length);
  }
  if (count) {
    add(file, first, "warn", `${count} line(s) over ${LONG_LINE} chars (longest ${longest}) -> the line count understates this file's size; break up the paragraphs or move the detail out`);
  }
}
function checkStacks(root, colocated, add) {
  const tokens = new Map(colocated.map((f) => [dirname3(relative3(root, f)), approxTokens(f)]));
  for (const file of colocated) {
    let dir = dirname3(relative3(root, file));
    const stack = [];
    let total = 0;
    while (dir !== "." && dir !== "") {
      const t = tokens.get(dir);
      if (t !== undefined) {
        stack.push(dir);
        total += t;
      }
      dir = dirname3(dir);
    }
    if (stack.length > 1 && total > STACK_TOKEN_WARN) {
      add(file, 0, "warn", `loads with ${plural(stack.length - 1, "ancestor CLAUDE.md", "ancestor CLAUDE.md files")} (${stack.slice(1).join(", ")}) for ~${total} tokens > ${STACK_TOKEN_WARN} -> slim the stack; move detail into context/ docs rather than another colocated CLAUDE.md`);
    }
  }
}
var plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function checkReadAhead(file, add) {
  readFileSync4(file, "utf8").split(`
`).forEach((line, i) => {
    if (/^\s*-\s+/.test(line))
      return;
    const m = prose2(line).match(READ_AHEAD);
    if (m) {
      add(file, i + 1, "warn", `directive tells the agent to read ahead ("${m[0]}") -> route only on a matching "Use when"; a doc read ahead loads on tasks that never needed it`);
    }
  });
}
function checkBroadTriggers(root, entries, add) {
  for (const e of entries) {
    if (!e.path.startsWith("context/") || isIndexPath(e.path))
      continue;
    const m = e.trigger.match(BROAD_TRIGGER);
    if (!m)
      continue;
    const t = approxTokens(join4(root, e.path));
    if (t > BROAD_DOC_TOKENS) {
      add(join4(root, e.index), e.line, "warn", `broad trigger ("${m[0]}") routes a ~${t}-token doc onto nearly every task -> name the specific situations it serves, or move the always-needed lines into CLAUDE.md`);
    }
  }
}
function skillDescription(text) {
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm)
    return "";
  const lines = fm[1].split(/\r?\n/);
  const i = lines.findIndex((l) => /^description:/.test(l));
  if (i === -1)
    return "";
  const inline = lines[i].replace(/^description:\s*/, "");
  if (inline && !/^[>|][-+]?$/.test(inline))
    return inline.replace(/^(["'])([\s\S]*)\1$/, "$2");
  const block = [];
  for (const l of lines.slice(i + 1)) {
    if (!/^\s/.test(l))
      break;
    block.push(l.trim());
  }
  return block.join(" ");
}
var isHiddenSkill = (text) => /^disable-model-invocation:\s*true\s*$/m.test(text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "");
function readStringLiteral(s, i) {
  const q = s[i];
  if (q !== '"' && q !== "'" && q !== "`")
    return "";
  let out = "";
  for (let k = i + 1;k < s.length; k++) {
    const c = s[k];
    if (c === "\\") {
      out += s[++k] ?? "";
      continue;
    }
    if (c === q)
      return out;
    out += c;
  }
  return "";
}
function workflowMetaField(src, key) {
  const start = src.indexOf("export const meta");
  if (start === -1)
    return "";
  const end = src.slice(start).search(/\n\}/);
  const meta = end === -1 ? src.slice(start) : src.slice(start, start + end);
  const hit = new RegExp(`\\b${key}\\s*:\\s*`).exec(meta);
  return hit ? readStringLiteral(meta, hit.index + hit[0].length) : "";
}
function enabledPlugins(root) {
  try {
    const s = JSON.parse(readFileSync4(join4(root, ".claude", "settings.json"), "utf8"));
    return Object.entries(s.enabledPlugins ?? {}).filter(([, on]) => on === true).map(([name]) => name);
  } catch {
    return [];
  }
}
function checkSkillBudgets(file, text, desc, add) {
  if (desc.length > SKILL_DESCRIPTION_MAX) {
    add(file, 0, "warn", `skill description is ${desc.length} chars > ${SKILL_DESCRIPTION_MAX} -> it is listed in every session; say what the skill does and when in a sentence or two, and move trigger catalogues into the body`);
  }
  const t = tokensOf(text);
  if (t > SKILL_BODY_TOKEN_WARN) {
    add(file, 0, "warn", `SKILL.md ~${t} tokens > ${SKILL_BODY_TOKEN_WARN} -> it loads whole when invoked and only its first ~${SKILL_BODY_TOKEN_WARN} tokens survive a compaction; put the rules first and move reference detail into references/ files`);
  }
}
function publishedSkills(root, isIgnored) {
  let dirs;
  try {
    dirs = readdirSync2(join4(root, PUBLISHED_SKILL_DIR), { withFileTypes: true });
  } catch {
    return [];
  }
  return dirs.filter((d) => d.isDirectory() && !isIgnored(join4(PUBLISHED_SKILL_DIR, d.name))).map((d) => join4(root, PUBLISHED_SKILL_DIR, d.name, "SKILL.md")).filter((f) => existsSync4(f));
}
function checkSkills(root, isIgnored, add) {
  for (const file of publishedSkills(root, isIgnored)) {
    const text = readFileSync4(file, "utf8");
    checkSkillBudgets(file, text, skillDescription(text), add);
  }
  let listing = 0, count = 0, hidden = 0;
  let firstDir = "";
  for (const base of SKILL_DIRS) {
    let dirs;
    try {
      dirs = readdirSync2(join4(root, base), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const d of dirs) {
      const rel = join4(base, d.name);
      if (!d.isDirectory() || isIgnored(rel))
        continue;
      const file = join4(root, rel, "SKILL.md");
      if (!existsSync4(file))
        continue;
      const text = readFileSync4(file, "utf8");
      const desc = skillDescription(text);
      if (!firstDir)
        firstDir = file;
      if (isHiddenSkill(text)) {
        hidden++;
      } else {
        count++;
        listing += tokensOf(d.name + desc) + LISTING_ENTRY_TOKENS;
      }
      checkSkillBudgets(file, text, desc, add);
    }
  }
  let workflows = 0;
  let files = [];
  try {
    files = readdirSync2(join4(root, WORKFLOW_DIR)).filter((f) => /\.m?js$/.test(f)).sort();
  } catch {}
  for (const f of files) {
    const rel = join4(WORKFLOW_DIR, f);
    if (isIgnored(rel))
      continue;
    const file = join4(root, rel);
    const src = readFileSync4(file, "utf8");
    const desc = workflowMetaField(src, "description");
    if (!desc)
      continue;
    const when = workflowMetaField(src, "whenToUse");
    workflows++;
    listing += tokensOf(workflowMetaField(src, "name") + desc + when) + LISTING_ENTRY_TOKENS;
    if (!firstDir)
      firstDir = file;
    if (desc.length + when.length > SKILL_DESCRIPTION_MAX) {
      add(file, 0, "warn", `workflow listing text (meta.description + meta.whenToUse) is ${desc.length + when.length} chars > ${SKILL_DESCRIPTION_MAX} -> it is listed in every session; say what it does and when in a sentence or two, and move argument detail into a comment or doc the workflow points at`);
    }
  }
  if (listing > SKILL_LISTING_TOKEN_WARN) {
    const plugins = enabledPlugins(root);
    const what = [plural(count, "skill", "skills"), ...workflows ? [plural(workflows, "workflow", "workflows")] : []].join(" + ");
    const notCounted = [
      ...hidden ? [`${plural(hidden, "hidden skill", "hidden skills")}, which are not listed`] : [],
      ...plugins.length ? [`skills of enabled plugin(s) ${plugins.join(", ")}`] : []
    ];
    add(firstDir, 0, "warn", `project skill/workflow listing ~${listing} tokens across ${what} > ${SKILL_LISTING_TOKEN_WARN}${notCounted.length ? ` (not counted: ${notCounted.join("; ")})` : ""} -> it loads every session; trim descriptions, merge overlapping skills, and hide skills people start by hand from the model where the agent supports it (e.g. Claude Code's disable-model-invocation)`);
  }
}
function checkRootImport(file, hasContextDir, add) {
  if (!hasContextDir) {
    add(file, 0, "warn", "no context/ index -> nothing lazy-loads yet; run soel-context setup to create context/index.md and import it here");
    return;
  }
  if (!/^@context\/index\.md\s*$/m.test(readFileSync4(file, "utf8"))) {
    add(file, 0, "error", 'root CLAUDE.md must contain the line "@context/index.md"');
  }
}
function checkRootOrder(file, add, fix) {
  const lines = readFileSync4(file, "utf8").split(`
`);
  const headers = [];
  let inFence = false;
  lines.forEach((line, i) => {
    const t = line.trimStart().slice(0, 3);
    if (t === "```" || t === "~~~") {
      inFence = !inFence;
      return;
    }
    if (inFence)
      return;
    const h = line.match(/^##\s+(.*)$/);
    if (h)
      headers.push({ title: h[1].toLowerCase(), line: i + 1 });
  });
  const idx = (kw) => headers.findIndex((h) => h.title.includes(kw));
  const cmd = idx("command"), arch = idx("architecture");
  if (cmd > -1 && arch > -1 && cmd > arch) {
    add(file, headers[cmd].line, "warn", '"## Commands" appears after "## Architecture" -> commands are highest-value; put them first');
  }
  const importLine = lines.findIndex((l) => /^@context\/index\.md\s*$/.test(l));
  if (importLine > -1) {
    const after = lines.slice(importLine + 1).filter((l) => l.trim() !== "");
    if (after.length) {
      if (fix) {
        const moved = lines.filter((_, i) => i !== importLine);
        while (moved.length && moved[moved.length - 1].trim() === "")
          moved.pop();
        moved.push(lines[importLine]);
        writeFileSync(file, moved.join(`
`) + `
`);
        return 1;
      }
      add(file, importLine + 1, "warn", `@context/index.md should be the last line; ${after.length} non-empty line(s) follow it`);
    }
  }
  return 0;
}
function checkNoFencedCode(file, kind, add) {
  if (kind !== "root" && kind !== "colocated" && kind !== "index")
    return;
  const lines = readFileSync4(file, "utf8").split(`
`);
  for (let n = 0;n < lines.length; n++) {
    const tok = lines[n].trimStart().slice(0, 3);
    if (tok !== "```" && tok !== "~~~")
      continue;
    add(file, n + 1, "warn", `fenced code block in ${kind === "index" ? "the index" : "CLAUDE.md"} -> link to the source file instead of inlining a snippet`);
    for (n++;n < lines.length; n++) {
      const t = lines[n].trimStart().slice(0, 3);
      if (t === "```" || t === "~~~")
        break;
    }
  }
}
function checkStaleProse(file, kind, add) {
  if (kind !== "topic" && kind !== "root" && kind !== "colocated")
    return;
  const lines = readFileSync4(file, "utf8").split(`
`);
  let inFence = false;
  for (let n = 0;n < lines.length; n++) {
    const tok = lines[n].trimStart().slice(0, 3);
    if (tok === "```" || tok === "~~~") {
      inFence = !inFence;
      continue;
    }
    if (inFence)
      continue;
    const p = prose2(lines[n]);
    const verb = p.match(STATE_VERB);
    const date = p.match(ISO_DATE);
    if (!verb || !date)
      continue;
    const lo = Math.max(0, n - ANCHOR_WINDOW);
    const hi = Math.min(lines.length - 1, n + ANCHOR_WINDOW);
    let anchored = false;
    for (let k = lo;k <= hi && !anchored; k++) {
      if (ANCHOR_LABEL_RE.test(prose2(lines[k])))
        anchored = true;
    }
    if (!anchored) {
      add(file, n + 1, "warn", `dated state claim ("${verb[0]} ... ${date[0]}") with no nearby anchor -> add verify:/source:/stale-by: or make it a check's output`);
    }
  }
}
var ROOT_INDEX = "context/index.md";
function walkIndexTree(root) {
  const tree = { entries: [], indexes: [], revisits: [] };
  const seen = new Set;
  const visit = (rel, depth) => {
    seen.add(rel);
    tree.indexes.push(rel);
    for (const e of parseIndexEntries(readFileSync4(join4(root, rel), "utf8"))) {
      const te = { ...e, index: rel, depth };
      tree.entries.push(te);
      if (!isIndexPath(e.path) || !existsSync4(join4(root, e.path)))
        continue;
      if (seen.has(e.path))
        tree.revisits.push(te);
      else
        visit(e.path, depth + 1);
    }
  };
  if (existsSync4(join4(root, ROOT_INDEX)))
    visit(ROOT_INDEX, 0);
  return tree;
}
function listMarkdown(dir) {
  try {
    return readdirSync2(dir).filter((f) => f.endsWith(".md")).sort().map((f) => join4(dir, f));
  } catch {
    return [];
  }
}
function listContextFiles(root, dir, acc = []) {
  let entries;
  try {
    entries = readdirSync2(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    if (e.name.startsWith("."))
      continue;
    const full = join4(dir, e.name);
    if (e.isDirectory()) {
      if (!PRUNE.has(e.name))
        listContextFiles(root, full, acc);
    } else if (e.isFile() && e.name.endsWith(".md")) {
      acc.push(relative3(root, full).split("\\").join("/"));
    }
  }
  return acc;
}
function checkIndexTree(root, contextDir, add) {
  const tree = walkIndexTree(root);
  const referenced = new Set([ROOT_INDEX]);
  for (const e of tree.entries) {
    const indexFile = join4(root, e.index);
    if (e.eager)
      add(indexFile, e.line, "error", 'index entry uses eager "@" prefix -> use a bare path');
    if (e.path.startsWith("context/"))
      referenced.add(e.path);
    if (!e.hasUseWhen)
      add(indexFile, e.line, "error", `index entry "${e.path}" has no "Use when:" trigger`);
    if (!existsSync4(join4(root, e.path))) {
      const external = !e.path.startsWith("context/");
      add(indexFile, e.line, external ? "warn" : "error", `index points to missing file: ${e.path}${external ? " (external/managed? verify it resolves)" : ""}`);
    }
    for (const g of e.globs) {
      const prefix = globStaticPrefix(g);
      if (prefix && !existsSync4(join4(root, prefix))) {
        add(indexFile, e.line, "warn", `paths: glob \`${g}\` -> directory "${prefix}" doesn't exist (stale glob? dir renamed/removed)`);
      }
    }
  }
  for (const r of tree.revisits) {
    add(join4(root, r.index), r.line, "warn", `index entry "${r.path}" points at an index already reached -> list each index from exactly one parent (a cycle or a second parent)`);
  }
  for (const rel of tree.indexes) {
    const own = tree.entries.filter((e) => e.index === rel);
    const file = join4(root, rel);
    if (own.length > INDEX_SOFT_MAX) {
      add(file, 0, "warn", rel === ROOT_INDEX ? `${own.length} index entries > ${INDEX_SOFT_MAX} soft cap -> the eager index is itself a context cost; split by area into context/<area>/index.md sub-indexes` : `${own.length} entries > ${INDEX_SOFT_MAX} soft cap for one index -> split this area further`);
    }
    checkTriggerOverlap(file, own, add);
  }
  for (const rel of listContextFiles(root, contextDir)) {
    if (referenced.has(rel))
      continue;
    add(join4(root, rel), 0, "error", isIndexPath(rel) ? "sub-index not referenced by any index reachable from context/index.md -> list it in a parent index or delete it (its docs never lazy-load)" : "topic doc not referenced by any index reachable from context/index.md -> add an entry or delete the file (orphans never lazy-load)");
  }
  return tree;
}
function checkTriggerOverlap(indexFile, entries, add) {
  const n = entries.length;
  if (n < 2)
    return;
  const kw = entries.map((e) => keywords(e.trigger));
  const df = new Map;
  for (const set of kw)
    for (const w of set)
      df.set(w, (df.get(w) ?? 0) + 1);
  const distinctiveMax = Math.max(2, Math.floor(n * 0.15));
  const pairs = [];
  for (let i = 0;i < n; i++) {
    for (let j = i + 1;j < n; j++) {
      const shared = [...kw[i]].filter((w) => kw[j].has(w) && (df.get(w) ?? 0) <= distinctiveMax);
      if (shared.length >= 2)
        pairs.push({ a: entries[i].path, b: entries[j].path, shared, line: entries[i].line });
    }
  }
  pairs.sort((x, y) => y.shared.length - x.shared.length);
  for (const p of pairs.slice(0, 8)) {
    add(indexFile, p.line, "warn", `triggers overlap: ${p.a} & ${p.b} share [${p.shared.join(", ")}] -> may route ambiguously; sharpen one`);
  }
}
function checkTriggerDrift(root, entries, add) {
  for (const e of entries) {
    if (!e.path.startsWith("context/"))
      continue;
    const f = join4(root, e.path);
    if (!existsSync4(f))
      continue;
    const kws = [...keywords(e.trigger)];
    if (kws.length < 3)
      continue;
    const body = readFileSync4(f, "utf8").toLowerCase();
    const missing = kws.filter((w) => !body.includes(w));
    const coverage = (kws.length - missing.length) / kws.length;
    if (coverage < 0.4) {
      add(f, 0, "warn", `only ${Math.round(coverage * 100)}% of trigger keywords appear in the doc (missing [${missing.slice(0, 6).join(", ")}]) -> trigger may be stale or the doc drifted`);
    }
  }
}
function checkTriggerCopies(root, entries, add) {
  const norm = (t) => t.replace(/\s+/g, " ").trim().toLowerCase();
  for (const e of entries) {
    if (!e.path.startsWith("context/") || !e.trigger)
      continue;
    const f = join4(root, e.path);
    if (!existsSync4(f))
      continue;
    const lines = readFileSync4(f, "utf8").split(`
`);
    const i = lines.findIndex((l) => /^use when:/i.test(l.trim()));
    if (i === -1)
      continue;
    if (norm(lines[i].trim().replace(/^use when:\s*/i, "")) !== norm(e.trigger)) {
      add(f, i + 1, "warn", `its "Use when:" line differs from its entry in ${e.index} (line ${e.line}) -> make them the same; the index entry is what routes`);
    }
  }
}
function checkDuplicates(root, contextDir, add) {
  const bodies = new Map;
  for (const rel of listContextFiles(root, contextDir)) {
    if (isIndexPath(rel))
      continue;
    const norm = readFileSync4(join4(root, rel), "utf8").replace(/^#.*$/m, "").replace(/\s+/g, " ").trim();
    const list = bodies.get(norm) ?? [];
    list.push(rel);
    bodies.set(norm, list);
  }
  for (const [, list] of bodies) {
    if (list.length > 1) {
      add(join4(root, list[0]), 0, "error", `identical body to ${list.slice(1).join(", ")} -> merge into one and delete the rest`);
    }
  }
}
function checkContext(root, opts = {}) {
  const findings = [];
  const add = (file, line, sev, msg) => {
    findings.push({ file: relative3(root, file) || basename2(file), line, sev, msg });
  };
  let fixed = 0;
  const isIgnored = makeIsIgnored(loadIgnore(root, opts.ignore));
  const ignored = { files: 0, dirs: 0 };
  const contextDir = join4(root, "context");
  const hasContextDir = existsSync4(contextDir) && statSync3(contextDir).isDirectory();
  const colocated = [];
  const docs = [];
  for (const file of walk(root, root, [], isIgnored, ignored)) {
    const kind = classify(root, file);
    if (kind === "skip" || kind === "other")
      continue;
    if (kind === "colocated")
      colocated.push(file);
    if (kind !== "index")
      docs.push(file);
    if (kind === "index")
      checkReadAhead(file, add);
    checkText(file, add);
    checkLength(file, kind, add);
    checkTokens(file, kind, add);
    if (kind !== "topic")
      checkLongLines(file, add);
    checkStaleProse(file, kind, add);
    checkNoFencedCode(file, kind, add);
    if (kind === "root") {
      checkRootImport(file, hasContextDir, add);
      fixed += checkRootOrder(file, add, opts.fix ?? false);
    }
  }
  const skillDocs = publishedSkills(root, isIgnored).flatMap((f) => [f, ...listMarkdown(join4(dirname3(f), "references"))]);
  let entryCount = 0;
  let indexCount = 0;
  if (hasContextDir) {
    const indexFile = join4(contextDir, "index.md");
    if (existsSync4(indexFile)) {
      const tree = checkIndexTree(root, contextDir, add);
      entryCount = tree.entries.length;
      indexCount = tree.indexes.length;
      checkTriggerDrift(root, tree.entries, add);
      checkTriggerCopies(root, tree.entries, add);
      checkBroadTriggers(root, tree.entries, add);
    }
    checkDuplicates(root, contextDir, add);
    const { glossaries, decisions } = domainFiles(listContextFiles(root, contextDir));
    for (const rel of glossaries)
      checkGlossary(root, rel, add);
    checkDecisions(root, decisions, add);
    checkAvoidedTerms(root, glossaries, [...docs, ...skillDocs], add);
    if (opts.terms)
      checkAvoidedTermsInSource(root, glossaries, add);
    const rootClaude = join4(root, "CLAUDE.md");
    if (existsSync4(rootClaude) && existsSync4(indexFile)) {
      const t = approxTokens(rootClaude) + approxTokens(indexFile);
      if (t > ALWAYS_LOADED_TOKEN_WARN) {
        add(rootClaude, 0, "warn", `always-loaded layer (root CLAUDE.md + index) ~${t} tokens > ${ALWAYS_LOADED_TOKEN_WARN} -> trim; every always-loaded token competes with task instructions`);
      }
    }
  }
  checkStacks(root, colocated, add);
  checkSkills(root, isIgnored, add);
  checkDeadPaths(root, docs, add);
  checkCrossFileDuplicates(root, [...docs, ...skillDocs], add);
  if (opts.symbols)
    checkDeadSymbols(root, docs, add);
  const only = opts.only?.length ? new Set(opts.only.map((f) => relative3(root, resolve(root, f)))) : null;
  const shown = only ? findings.filter((f) => only.has(f.file)) : findings;
  const fixable = findings.filter((f) => f.msg.startsWith("@context/index.md should be the last line")).length;
  return { findings: shown, entries: entryCount, indexes: indexCount, fixed, fixable, ignored };
}
function corpusDocs(root, ignore) {
  const isIgnored = makeIsIgnored(loadIgnore(root, ignore));
  return walk(root, root, [], isIgnored, { files: 0, dirs: 0 }).filter((f) => {
    const kind = classify(root, f);
    return kind !== "skip" && kind !== "other";
  });
}
function loadIndexTree(root) {
  return walkIndexTree(root).entries;
}

// src/feedback.ts
import { spawnSync } from "node:child_process";
import { existsSync as existsSync7, readFileSync as readFileSync7 } from "node:fs";
import { homedir as homedir3 } from "node:os";
import { join as join7, resolve as resolve3 } from "node:path";

// src/ledger.ts
import { execFileSync as execFileSync2 } from "node:child_process";
import { appendFileSync, existsSync as existsSync6, mkdirSync, readFileSync as readFileSync6, readdirSync as readdirSync4, renameSync } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { dirname as dirname4, isAbsolute, join as join6, resolve as resolve2 } from "node:path";

// src/gather.ts
import { existsSync as existsSync5, readdirSync as readdirSync3, readFileSync as readFileSync5, statSync as statSync4 } from "node:fs";
import { homedir } from "node:os";
import { join as join5 } from "node:path";
function encodeProjectPath(absPath) {
  return absPath.replace(/[^a-zA-Z0-9]/g, "-");
}
function claudeProjectsRoot() {
  return join5(process.env.CLAUDE_CONFIG_DIR || join5(homedir(), ".claude"), "projects");
}
function claudeProjectDir(absPath) {
  return join5(claudeProjectsRoot(), encodeProjectPath(absPath));
}
function newestSession(cwd) {
  const dir = claudeProjectDir(cwd);
  let entries;
  try {
    entries = readdirSync3(dir);
  } catch {
    return null;
  }
  let best = null;
  for (const entry of entries) {
    if (!entry.endsWith(".jsonl"))
      continue;
    const full = join5(dir, entry);
    let mtime;
    try {
      mtime = statSync4(full).mtimeMs;
    } catch {
      continue;
    }
    if (!best || mtime > best.mtime) {
      best = { sessionId: entry.slice(0, -".jsonl".length), transcript: full, mtime };
    }
  }
  return best && { sessionId: best.sessionId, transcript: best.transcript };
}
var MAX_ASSISTANT_CHARS = 600;
var MAX_ERROR_CHARS = 400;
function isRecord(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function clip(s, max) {
  const t = s.trim();
  return t.length <= max ? t : `${t.slice(0, max)}…`;
}
function textOf(content) {
  if (typeof content === "string")
    return content.trim();
  if (!Array.isArray(content))
    return "";
  const parts = [];
  for (const block of content) {
    if (isRecord(block) && block.type === "text" && typeof block.text === "string") {
      parts.push(block.text);
    }
  }
  return parts.join(`
`).trim();
}
function errorOf(content) {
  if (!Array.isArray(content))
    return null;
  for (const block of content) {
    if (!isRecord(block) || block.type !== "tool_result" || block.is_error !== true)
      continue;
    const body = block.content;
    return typeof body === "string" ? body : JSON.stringify(body);
  }
  return null;
}
function digestLine(raw) {
  if (!raw.trim())
    return null;
  let line;
  try {
    line = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(line))
    return null;
  if (line.isSidechain === true)
    return null;
  const ts = typeof line.timestamp === "string" ? line.timestamp : undefined;
  const message = isRecord(line.message) ? line.message : undefined;
  if (line.type === "user" && line.promptSource === "typed") {
    const text = textOf(message?.content);
    return text ? { kind: "user", text, ts } : null;
  }
  if (line.type === "assistant") {
    const text = textOf(message?.content);
    return text ? { kind: "assistant", text: clip(text, MAX_ASSISTANT_CHARS), ts } : null;
  }
  if (line.type === "user") {
    const err = errorOf(message?.content);
    return err ? { kind: "error", text: clip(err, MAX_ERROR_CHARS), ts } : null;
  }
  return null;
}
function dedupe(rows) {
  const out = [];
  let removed = 0;
  for (const row of rows) {
    const prev = out[out.length - 1];
    if (prev && prev.kind === row.kind && prev.text === row.text) {
      removed++;
      continue;
    }
    out.push(row);
  }
  return { rows: out, removed };
}
function resolveTranscript(opts = {}) {
  const cwd = opts.cwd ?? process.cwd();
  const explicit = opts.sessionId !== undefined;
  const sessionId = opts.sessionId ?? process.env.CLAUDE_CODE_SESSION_ID ?? null;
  if (sessionId) {
    const direct = join5(claudeProjectDir(cwd), `${sessionId}.jsonl`);
    if (existsSync5(direct))
      return { transcript: direct, sessionId, missing: false };
    const root = claudeProjectsRoot();
    let dirs;
    try {
      dirs = readdirSync3(root);
    } catch {
      dirs = [];
    }
    for (const dir of dirs) {
      const candidate = join5(root, dir, `${sessionId}.jsonl`);
      if (existsSync5(candidate))
        return { transcript: candidate, sessionId, missing: false };
    }
    if (explicit)
      return { transcript: null, sessionId, missing: true };
  }
  const newest = newestSession(cwd);
  if (newest)
    return { ...newest, missing: false };
  return { transcript: null, sessionId, missing: false };
}
function gatherDigest(opts = {}) {
  const { transcript, sessionId, missing } = resolveTranscript(opts);
  return digestTranscript(transcript, sessionId, missing, opts.limit);
}
function digestTranscript(transcript, sessionId, missing = false, limit) {
  const empty = {
    lines: 0,
    extracted: 0,
    deduped: 0,
    rawBytes: 0,
    digestBytes: 0
  };
  if (!transcript)
    return { transcript: null, sessionId, missing, rows: [], stats: empty };
  let raw;
  try {
    raw = readFileSync5(transcript, "utf8");
  } catch {
    return { transcript, sessionId, missing, rows: [], stats: empty };
  }
  const lines = raw.split(`
`);
  const extracted = [];
  for (const line of lines) {
    const row = digestLine(line);
    if (row)
      extracted.push(row);
  }
  const { rows: deduped, removed } = dedupe(extracted);
  const limited = limit && limit > 0 ? deduped.slice(-limit) : deduped;
  return {
    transcript,
    sessionId,
    missing,
    rows: limited,
    stats: {
      lines: lines.length,
      extracted: extracted.length,
      deduped: removed,
      rawBytes: Buffer.byteLength(raw),
      digestBytes: limited.reduce((n, r) => n + Buffer.byteLength(r.text) + 8, 0)
    }
  };
}
var LABEL = {
  user: "USER",
  assistant: "ASST",
  error: "ERR "
};
function formatDigest(result, seen) {
  const out = [];
  for (const [i, row] of result.rows.entries()) {
    const s = seen?.get(i);
    const notes = [];
    if (s && s.seenBefore > 0)
      notes.push(`seen in ${s.seenBefore} earlier session${s.seenBefore === 1 ? "" : "s"}`);
    if (s?.pending !== undefined)
      notes.push(`source fix pending: ${s.pending}`);
    const tag = notes.length ? `[${notes.join("; ")}] ` : "";
    out.push(`${LABEL[row.kind]}  ${tag}${row.text}`);
    out.push("");
  }
  return out.join(`
`);
}

// src/ledger.ts
var ERROR_LINE = /\b(error|fatal|not found|no such|denied|blocked|timed out|cannot|can't|failed|traceback|refused|unauthori[sz]ed|forbidden|no matches|not allowed|invalid)\b/i;
var FRAME_LINE = /^(#+ |traceback \(most recent call last\)|at |node:internal|file "|\^|throw )/i;
var HARNESS_NOISE = /doesn't want to proceed with this tool use|tool use was rejected|<tool_use_error>(string to replace not found|file has not been read yet|file has been modified since read|found \d+ matches of the string)/i;
var MAX_SIGNATURE_CHARS = 120;
function signatureOf(error) {
  if (HARNESS_NOISE.test(error))
    return null;
  const lines = error.split(`
`).map((l) => l.trim()).filter((l) => l && !/^exit code \d+$/i.test(l) && !FRAME_LINE.test(l));
  if (!lines.length)
    return null;
  const pick = lines.find((l) => ERROR_LINE.test(l)) ?? lines[0];
  const sig = pick.replace(/\u001b\[[0-9;]*m/g, "").replace(/https?:\/\/\S+/g, "<url>").replace(/(?<![\w.@~+-])(?:~|\.{1,2})?\/[\w.@~+-]+(?:\/[\w.@~+-]*)+/g, "<path>").replace(/\b[\w.@~+-]+(?:\/[\w.@~+-]+)+\/?/g, "<path>").replace(/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/gi, "<id>").replace(/\b[A-Za-z0-9+/_-]{24,}={0,2}/g, "<id>").replace(/(["`]).*?\1/g, "<q>").replace(/(^|[\s(=:])'[^']*'/g, "$1<q>").replace(/\d+/g, "N").replace(/\s+/g, " ").toLowerCase().trim();
  return sig ? sig.slice(0, MAX_SIGNATURE_CHARS) : null;
}
function git(cwd, args) {
  try {
    return execFileSync2("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || null;
  } catch {
    return null;
  }
}
function normalizeRemote(url) {
  return url.trim().replace(/^[a-z+]+:\/\//i, "").replace(/^[^@/]+@/, "").replace(/^([^/:]+):(?!\d+\/)/, "$1/").replace(/\.git\/?$/, "").replace(/\/+$/, "").toLowerCase();
}
function ledgerPath(cwd = process.cwd()) {
  const origin = git(cwd, ["remote", "get-url", "origin"]);
  if (origin) {
    const key = normalizeRemote(origin).replace(/[^a-z0-9.]+/g, "-");
    const base = join6(homedir2(), ".claude");
    return adoptLegacy(base, join6("ledgers", `${key}.jsonl`));
  }
  const common = git(cwd, ["rev-parse", "--git-common-dir"]);
  if (!common)
    return null;
  return adoptLegacy(isAbsolute(common) ? common : resolve2(cwd, common), "friction.jsonl");
}
function adoptLegacy(base, rel) {
  const path = join6(base, "soel-context", rel);
  const legacy = join6(base, "context-index", rel);
  if (!existsSync6(path) && existsSync6(legacy)) {
    try {
      mkdirSync(dirname4(path), { recursive: true });
      renameSync(legacy, path);
    } catch {
      return legacy;
    }
  }
  return path;
}
function readLedger(path) {
  if (!existsSync6(path))
    return [];
  const out = [];
  for (const raw of readFileSync6(path, "utf8").split(`
`)) {
    if (!raw.trim())
      continue;
    try {
      const e = JSON.parse(raw);
      if (typeof e.sig === "string" && typeof e.session === "string")
        out.push(e);
    } catch {}
  }
  return out;
}
function signatureKey(text) {
  return signatureOf(text) ?? text.trim().toLowerCase();
}
function pendingFixes(path) {
  const out = new Map;
  if (!existsSync6(path))
    return out;
  for (const raw of readFileSync6(path, "utf8").split(`
`)) {
    if (!raw.trim())
      continue;
    let line;
    try {
      line = JSON.parse(raw);
    } catch {
      continue;
    }
    if (typeof line.pending === "string")
      out.set(line.pending, line.fix ?? "");
    else if (typeof line.resolved === "string")
      out.delete(line.resolved);
  }
  return out;
}
function appendLine(path, line) {
  mkdirSync(dirname4(path), { recursive: true });
  appendFileSync(path, JSON.stringify(line) + `
`);
}
function addPending(path, signature, fix) {
  const key = signatureKey(signature);
  appendLine(path, { pending: key, fix, ts: new Date().toISOString() });
  return key;
}
function resolvePending(path, signature) {
  const key = signatureKey(signature);
  if (!pendingFixes(path).has(key))
    return false;
  appendLine(path, { resolved: key, ts: new Date().toISOString() });
  return true;
}
function recordFriction(result, path) {
  const sightings = new Map;
  const session = result.sessionId;
  if (!session)
    return sightings;
  const pending = pendingFixes(path);
  const prior = new Map;
  for (const e of readLedger(path)) {
    if (!prior.has(e.sig))
      prior.set(e.sig, new Set);
    prior.get(e.sig).add(e.session);
  }
  const fresh = [];
  result.rows.forEach((row, i) => {
    if (row.kind !== "error")
      return;
    const sig = signatureOf(row.text);
    if (!sig)
      return;
    const sessions = prior.get(sig) ?? new Set;
    sightings.set(i, {
      signature: sig,
      seenBefore: [...sessions].filter((s) => s !== session).length,
      ...pending.has(sig) ? { pending: pending.get(sig) } : {}
    });
    if (!sessions.has(session)) {
      sessions.add(session);
      prior.set(sig, sessions);
      fresh.push({ sig, session, ts: row.ts });
    }
  });
  if (fresh.length) {
    try {
      mkdirSync(dirname4(path), { recursive: true });
      appendFileSync(path, fresh.map((e) => JSON.stringify(e)).join(`
`) + `
`);
    } catch {}
  }
  return sightings;
}
function transcriptCwd(path) {
  let head;
  try {
    head = readFileSync6(path, "utf8").slice(0, 64000);
  } catch {
    return null;
  }
  for (const raw of head.split(`
`)) {
    try {
      const line = JSON.parse(raw);
      if (typeof line.cwd === "string")
        return line.cwd;
    } catch {}
  }
  return null;
}
function backfillLedger(path) {
  let dirs;
  try {
    dirs = readdirSync4(claudeProjectsRoot());
  } catch {
    return 0;
  }
  const owner = new Map;
  let n = 0;
  for (const dir of dirs.sort()) {
    let entries;
    try {
      entries = readdirSync4(join6(claudeProjectsRoot(), dir));
    } catch {
      continue;
    }
    for (const entry of entries.sort()) {
      if (!entry.endsWith(".jsonl"))
        continue;
      const transcript = join6(claudeProjectsRoot(), dir, entry);
      const cwd = transcriptCwd(transcript);
      if (!cwd)
        continue;
      if (!owner.has(cwd))
        owner.set(cwd, existsSync6(cwd) ? ledgerPath(cwd) : null);
      if (owner.get(cwd) !== path)
        continue;
      recordFriction(digestTranscript(transcript, entry.slice(0, -".jsonl".length)), path);
      n++;
    }
  }
  return n;
}

// src/feedback.ts
var feedbackConfigPath = () => join7(homedir3(), ".claude", "soel-context", "feedback.json");
var TIMEOUT_MS = 60000;
var repoKey = (repo) => normalizeRemote(repo).replace(/^github\.com\//, "");
function readConfig(path) {
  let raw;
  try {
    raw = JSON.parse(readFileSync7(path, "utf8"));
  } catch (e) {
    throw new Error(`cannot read ${path}: ${e.message}`);
  }
  const { command, projects } = raw ?? {};
  if (!Array.isArray(command) || !command.length || !command.every((a) => typeof a === "string")) {
    throw new Error(`${path}: "command" must be a non-empty array of strings`);
  }
  if (!command.some((a) => a.includes("{body_file}"))) {
    throw new Error(`${path}: "command" must pass {body_file}, or the request's body is lost`);
  }
  if (!projects || typeof projects !== "object" || !Object.values(projects).every((p) => typeof p === "string")) {
    throw new Error(`${path}: "projects" must map each owner/repo to a project name`);
  }
  return { command, projects };
}
function planFeedback(request, configPath = feedbackConfigPath()) {
  if (!existsSync7(configPath))
    return { configured: false, reason: `no ${configPath}` };
  const { command, projects } = readConfig(configPath);
  const project = Object.entries(projects).find(([repo]) => repoKey(repo) === repoKey(request.repo))?.[1];
  if (project === undefined)
    return { configured: false, reason: `${configPath} maps no project to ${request.repo}` };
  const bodyFile = resolve3(request.bodyFile);
  if (!existsSync7(bodyFile))
    throw new Error(`no body file at ${bodyFile}`);
  const values = { project, title: request.title, body_file: bodyFile };
  const argv = command.map((a) => a.replace(/\{(project|title|body_file)\}/g, (_, name) => values[name]));
  return { configured: true, argv };
}
function runFeedback(argv, timeout = TIMEOUT_MS) {
  const [bin, ...args] = argv;
  const res = spawnSync(bin, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout });
  if (res.error?.code === "ETIMEDOUT") {
    throw new Error(`${bin} was stopped after ${timeout / 1000}s. The request may have been filed: check before filing it again.`);
  }
  if (res.error)
    throw new Error(`could not run ${bin}: ${res.error.message}`);
  if (res.status !== 0) {
    const detail = (res.stderr || res.stdout).trim();
    throw new Error(`${bin} ${res.status === null ? `was stopped by ${res.signal}` : `exited ${res.status}`}${detail ? `: ${detail}` : ""}`);
  }
  return res.stdout.trim();
}

// src/footguns.ts
import { existsSync as existsSync8, readdirSync as readdirSync5, readFileSync as readFileSync8, statSync as statSync5 } from "node:fs";
import { join as join8, relative as relative4 } from "node:path";
var PRUNE2 = new Set([
  "node_modules",
  ".git",
  ".next",
  ".turbo",
  "dist",
  "build",
  "coverage",
  "out",
  ".cache",
  ".vercel",
  "worktrees"
]);
var CAT = {
  A: "invariant-without-guard",
  D: "scriptable-procedure",
  B: "gotcha-section",
  C: "hazard-phrase"
};
var RANK = { A: 0, D: 1, B: 2, C: 3 };
var GUARD_WINDOW = 6;
var HAZARD_RE = new RegExp(FOOTGUN_WORD_RE.source + `|passes?\\b[^.!?]*\\bbut\\b|breaks?\\b\\s+(if|when|on)\\b|fails?\\b\\s+(silently|only|on|if|to)\\b` + `|\\b401s?\\b\\s+on\\b|don'?t\\s+forget|easy\\s+to\\s+(forget|miss|break)|watch\\s+out|bites?\\s+you\\b`, "i");
var excerpt = (s) => {
  const t = s.replace(/^[\s>*-]+/, "").replace(/\s+/g, " ").trim();
  return t.length > 140 ? t.slice(0, 137) + "..." : t;
};
var bare = (l) => l.replace(/`[^`]*`/g, " ");
var COMMAND_SPAN_RE = /^(git|pnpm|npm|npx|yarn|bun|node|deno|make|cargo|go|docker|kubectl|helm|gh|terraform|bash|sh|cp|mv|rm|mkdir|curl|ssh|scp|rsync|psql|mysql|redis-cli|aws|gcloud|az|vault)\b/;
var ORDERING_RE = /\b(then|first|before|after|next|finally)\b/i;
var commandSpans = (l) => {
  let n = 0;
  for (const m of l.matchAll(/`([^`]+)`/g)) {
    if (COMMAND_SPAN_RE.test(m[1].trim()))
      n++;
  }
  return n;
};
var isScriptableProcedure = (line, bareLine) => commandSpans(line) >= 2 && ORDERING_RE.test(bareLine);
function walk2(root, dir, acc, isIgnored) {
  let entries;
  try {
    entries = readdirSync5(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    if (e.name.startsWith(".") && e.name !== ".claude" && e.name !== ".github")
      continue;
    const full = join8(dir, e.name);
    const rel = relative4(root, full).split("\\").join("/");
    if (isIgnored(rel))
      continue;
    if (e.isDirectory()) {
      if (!PRUNE2.has(e.name))
        walk2(root, full, acc, isIgnored);
    } else if (e.isFile()) {
      if (e.name === "CLAUDE.md")
        acc.push(full);
      else if (/(^|\/)context\/(?:[^/]+\/)*[^/]+\.md$/.test(rel) && e.name !== "index.md")
        acc.push(full);
    }
  }
  return acc;
}
function scan(root, file) {
  const lines = readFileSync8(file, "utf8").split(`
`);
  const guardLines = [];
  lines.forEach((l, i) => {
    const tok = l.trimStart().slice(0, 3);
    if (tok === "```" || tok === "~~~")
      return;
    const b = bare(l);
    if (GUARD_LABEL_RE.test(b) || EXTERNAL_LABEL_RE.test(b))
      guardLines.push(i);
  });
  const hasGuardNear = (i) => guardLines.some((e) => Math.abs(e - i) <= GUARD_WINDOW);
  const perLine = new Map;
  let section = "";
  let isFootgunSection = false;
  let inFence = false;
  for (let i = 0;i < lines.length; i++) {
    const line = lines[i];
    const tok = line.trimStart().slice(0, 3);
    if (tok === "```" || tok === "~~~") {
      inFence = !inFence;
      continue;
    }
    if (inFence)
      continue;
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    if (heading) {
      section = heading[1].trim();
      isFootgunSection = FOOTGUN_SECTION_RE.test(line);
      continue;
    }
    if (!line.trim())
      continue;
    const bareLine = bare(line);
    let cat = null;
    if (INVARIANT_LABEL_RE.test(bareLine) && !GUARD_LABEL_RE.test(bareLine) && !EXTERNAL_LABEL_RE.test(bareLine) && !hasGuardNear(i))
      cat = "A";
    else if (isScriptableProcedure(line, bareLine))
      cat = "D";
    else if (isFootgunSection && /^\s*[-*]\s+/.test(line))
      cat = "B";
    else if (HAZARD_RE.test(bareLine))
      cat = "C";
    if (!cat)
      continue;
    const prev = perLine.get(i);
    if (!prev || RANK[cat] < RANK[prev.cat]) {
      perLine.set(i, { cat, section, text: excerpt(line) });
    }
  }
  return [...perLine].map(([line, f]) => ({
    cat: f.cat,
    category: CAT[f.cat],
    section: f.section,
    text: f.text,
    file: relative4(root, file).split("\\").join("/"),
    line: line + 1
  }));
}
function findFootguns(root, opts = {}) {
  if (!existsSync8(root) || !statSync5(root).isDirectory()) {
    throw new Error(`not a directory: ${root}`);
  }
  const isIgnored = makeIsIgnored(loadIgnore(root, opts.ignore));
  const files = walk2(root, root, [], isIgnored);
  const findings = [];
  for (const f of files) {
    try {
      findings.push(...scan(root, f));
    } catch {}
  }
  findings.sort((a, b) => RANK[a.cat] - RANK[b.cat] || a.file.localeCompare(b.file) || a.line - b.line);
  const byCategory = { A: 0, B: 0, C: 0, D: 0 };
  for (const f of findings)
    byCategory[f.cat]++;
  return {
    scanned: files.length,
    total: findings.length,
    byCategory,
    findings
  };
}

// src/scaffold.ts
import { existsSync as existsSync9, mkdirSync as mkdirSync2, readFileSync as readFileSync9, writeFileSync as writeFileSync2 } from "node:fs";
import { join as join9 } from "node:path";
function normalizeTopicName(raw) {
  return raw.replace(/\.md$/i, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/[_\s]+/g, "-").toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
var cleanTrigger = (raw) => (raw ?? "").replace(/^\s*use when:\s*/i, "").trim();
var RESERVED = new Set(["index", "glossary", "decisions"]);
var entryPath = (line) => {
  const m = line.match(/^\s*-\s+`?([\w./-]+\.md)`?/);
  return m ? m[1] : null;
};
function insertEntry(indexLines, entryLine) {
  let insertAt = -1;
  let lastEntry = -1;
  for (let i = 0;i < indexLines.length; i++) {
    const p = entryPath(indexLines[i]);
    if (!p)
      continue;
    lastEntry = i;
    if (p.startsWith("context/"))
      insertAt = i;
  }
  if (insertAt === -1)
    insertAt = lastEntry;
  if (insertAt === -1) {
    const imp = indexLines.findIndex((l) => /^IMPORTANT:/.test(l.trimStart()));
    insertAt = imp > -1 ? imp + 1 : indexLines.length - 1;
  }
  indexLines.splice(insertAt + 1, 0, entryLine);
}
function writeLines(file, lines) {
  writeFileSync2(file, lines.join(`
`).replace(/\n*$/, `
`));
}
function slugify(text, max = 50) {
  let out = "";
  for (const word of normalizeTopicName(text).split("-")) {
    const next = out ? `${out}-${word}` : word;
    if (next.length > max && out)
      break;
    out = next;
  }
  return out.slice(0, max);
}
function owningIndex(root, rawArea) {
  const area = (rawArea ?? "").replace(/^context\//, "").split("/").map(normalizeTopicName).filter(Boolean).join("/");
  const dirRel = area ? `context/${area}` : "context";
  const indexRel = `${dirRel}/index.md`;
  const indexFile = join9(root, indexRel);
  if (!existsSync9(indexFile)) {
    throw new Error(area ? `no ${indexRel} under ${root} - create the sub-index and list it from a parent index first (scaffold adds INTO an existing index)` : `no context/index.md under ${root} - create it first with a "# Context index" title and an IMPORTANT directive line - e.g. "IMPORTANT: Read an entry only when your task matches its Use when. Don't read ahead." (scaffold adds entries INTO an existing index)`);
  }
  return { area, dirRel, indexRel, indexFile };
}
function scaffoldTopic(root, rawName, rawTrigger, opts = {}) {
  const name = normalizeTopicName(rawName);
  if (!name)
    throw new Error(`name "${rawName}" normalizes to empty - pick an alphanumeric topic name`);
  if (RESERVED.has(name)) {
    throw new Error(`"${name}" is reserved - use \`soel-context ${name === "glossary" ? "term" : name === "decisions" ? "decision" : "scaffold <another-name>"}\` instead`);
  }
  const trigger = rawTrigger.replace(/^\s*use when:\s*/i, "").trim();
  if (!trigger)
    throw new Error('empty trigger - the index entry needs a concrete "Use when:" cue');
  const { dirRel, indexRel, indexFile } = owningIndex(root, opts.area);
  const topicRel = `${dirRel}/${name}.md`;
  const topicFile = join9(root, topicRel);
  if (existsSync9(topicFile)) {
    throw new Error(`${topicRel} already exists - edit it directly or pick another name`);
  }
  const indexLines = readFileSync9(indexFile, "utf8").split(`
`);
  for (let i = 0;i < indexLines.length; i++) {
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
  writeFileSync2(topicFile, skeleton);
  writeLines(indexFile, indexLines);
  return { name, topicRel, indexRel, entryLine, normalized: name !== rawName.replace(/\.md$/i, "") };
}
var DEFAULT_DECISIONS_TRIGGER = "changing architecture, storage, integrations or module boundaries, or before reworking code that looks deliberately unusual";
var DEFAULT_GLOSSARY_TRIGGER = "naming a domain concept in code, tests, an issue or a plan, or when a term in the request is ambiguous";
function scaffoldDecision(root, rawTitle, rawTrigger, opts = {}) {
  const title = rawTitle.trim();
  const slug = opts.slug ? slugify(opts.slug, 80) : slugify(title);
  if (!slug)
    throw new Error(`title "${rawTitle}" has no alphanumeric words - name the decision`);
  const trigger = cleanTrigger(rawTrigger);
  if (!trigger)
    throw new Error('empty trigger - the index entry needs a concrete "Use when:" cue');
  const owner = owningIndex(root, opts.area);
  const dirRel = `${owner.dirRel}/${DECISIONS_DIR}`;
  const indexRel = `${dirRel}/index.md`;
  const indexFile = join9(root, indexRel);
  let createdIndex;
  const indexTrigger = cleanTrigger(opts.indexTrigger) || DEFAULT_DECISIONS_TRIGGER;
  if (opts.indexTrigger && existsSync9(indexFile)) {
    throw new Error(`${indexRel} already exists - edit its entry's trigger in ${owner.indexRel} directly instead of passing --index-trigger`);
  }
  if (!existsSync9(indexFile)) {
    const parent = readFileSync9(owner.indexFile, "utf8").split(`
`);
    if (parent.some((l) => entryPath(l) === indexRel)) {
      throw new Error(`${owner.indexRel} lists ${indexRel}, but the file is missing - restore it or remove the entry first`);
    }
    mkdirSync2(join9(root, dirRel), { recursive: true });
    writeFileSync2(indexFile, `# Decisions

Use when: ${indexTrigger}

Why the code is built the way it is. Read a record only when your task matches its "Use when". Each one passes three tests: hard to reverse, surprising without context, and a real trade-off.
`);
    insertEntry(parent, `- \`${indexRel}\` - Use when: ${indexTrigger}`);
    writeLines(owner.indexFile, parent);
    createdIndex = indexRel;
  }
  const fileRel = `${dirRel}/${nextDecisionNumber(join9(root, dirRel))}-${slug}.md`;
  writeFileSync2(join9(root, fileRel), `# ${title}

Use when: ${trigger}

TODO: the context, what was decided, and why.
`);
  const lines = readFileSync9(indexFile, "utf8").split(`
`);
  const entryLine = `- \`${fileRel}\` - Use when: ${trigger}`;
  insertEntry(lines, entryLine);
  writeLines(indexFile, lines);
  return { fileRel, indexRel, entryLine, createdIndex };
}
function addTerm(root, rawTerm, rawDefinition, opts = {}) {
  const term = rawTerm.trim().replace(/^\*+|\*+$/g, "").trim();
  if (!term || term.includes("*"))
    throw new Error(`term "${rawTerm}" is empty or contains "*"`);
  const definition = rawDefinition.replace(/\s+/g, " ").trim();
  if (!definition)
    throw new Error("empty definition - say in one or two sentences what the term IS");
  const avoid = (opts.avoid ?? []).map((w) => w.trim()).filter(Boolean);
  const owner = owningIndex(root, opts.area);
  const glossaryRel = `${owner.dirRel}/${GLOSSARY_FILE}`;
  const file = join9(root, glossaryRel);
  let created = false;
  if (opts.trigger && existsSync9(file)) {
    throw new Error(`${glossaryRel} already exists - edit its entry's trigger in ${owner.indexRel} directly instead of passing --trigger`);
  }
  if (!existsSync9(file)) {
    const trigger = cleanTrigger(opts.trigger) || (owner.area ? DEFAULT_GLOSSARY_TRIGGER.replace("a domain concept", `a ${owner.area} concept`) : DEFAULT_GLOSSARY_TRIGGER);
    writeFileSync2(file, `# Glossary

Use when: ${trigger}

What this project's domain words mean. Each term says what it IS in one or two sentences; the words under _Avoid_ are synonyms not to use for it.
`);
    const parent = readFileSync9(owner.indexFile, "utf8").split(`
`);
    if (!parent.some((l) => entryPath(l) === glossaryRel)) {
      insertEntry(parent, `- \`${glossaryRel}\` - Use when: ${trigger}`);
      writeLines(owner.indexFile, parent);
    }
    created = true;
  }
  const text = readFileSync9(file, "utf8");
  const terms = parseGlossary(text);
  const key = term.toLowerCase();
  const existing = terms.find((t) => t.term.toLowerCase() === key);
  if (existing)
    throw new Error(`${glossaryRel} already defines "${existing.term}" (line ${existing.line}) - edit it directly`);
  const avoidedBy = terms.find((t) => t.avoid.some((w) => w.toLowerCase() === key));
  if (avoidedBy)
    throw new Error(`${glossaryRel} lists "${term}" as a word to avoid for "${avoidedBy.term}" (line ${avoidedBy.line}) - use that term, or change it first`);
  const clash = avoid.find((w) => terms.some((t) => t.term.toLowerCase() === w.toLowerCase()));
  if (clash)
    throw new Error(`"${clash}" is already a term in ${glossaryRel} - it can't also be a synonym to avoid`);
  const entry = [`**${term}**:`, definition, ...avoid.length ? [`_Avoid_: ${avoid.join(", ")}`] : []].join(`
`);
  writeFileSync2(file, `${text.replace(/\s*$/, "")}

${entry}
`);
  return { glossaryRel, created };
}

// src/verify.ts
import { execFileSync as execFileSync3 } from "node:child_process";
import { readFileSync as readFileSync10 } from "node:fs";
import { relative as relative5 } from "node:path";
var ANCHOR = /verify:`?\s*`([^`]+)`([^`]{0,80})/g;
var EMPTY = /\b(?:returns nothing|finds nothing|prints nothing|no hits|no matches?|is empty)\b/i;
var ZERO = /^\s*(?:\(0\)|->\s*0\b|=\s*0\b|returns 0\b|prints 0\b)/i;
var READ_ONLY = /^(?:git (?:grep|ls-files)|grep|ls|test|wc|sort|uniq|head|tail|cut)\b/;
var UNSAFE = /[;&<>`]|\$\(|\$\{|\|\|/;
var TIMEOUT_MS2 = 1e4;
function expectation(rest) {
  if (EMPTY.test(rest))
    return "empty";
  if (ZERO.test(rest))
    return "zero";
  return null;
}
function refuseReason(command) {
  if (UNSAFE.test(command))
    return "uses shell syntax beyond a plain pipe";
  for (const stage of command.split("|")) {
    if (!READ_ONLY.test(stage.trim()))
      return `\`${stage.trim().split(/\s+/)[0]}\` is not on the read-only list`;
  }
  return null;
}
function runVerifies(root, files, opts = {}) {
  const out = [];
  for (const file of files) {
    const lines = readFileSync10(file, "utf8").split(`
`);
    lines.forEach((text, i) => {
      for (const m of text.matchAll(ANCHOR)) {
        const command = m[1].trim();
        const expect = expectation(m[2] ?? "");
        const base = { file: relative5(root, file), line: i + 1, command, expect };
        const refused = refuseReason(command);
        if (refused) {
          out.push({ ...base, outcome: "unchecked", detail: refused });
          continue;
        }
        if (!opts.run) {
          out.push({ ...base, outcome: "unchecked", detail: "not run (pass --run)" });
          continue;
        }
        out.push({ ...base, ...execute(root, command, expect) });
      }
    });
  }
  return out;
}
function isGitIgnored(root, path) {
  try {
    execFileSync3("git", ["check-ignore", "-q", "--no-index", path.replace(/\/$/, "")], { cwd: root, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}
function execute(root, command, expect) {
  let stdout = "";
  let code = 0;
  let stderr = "";
  try {
    stdout = execFileSync3("sh", ["-c", command], {
      cwd: root,
      encoding: "utf8",
      timeout: TIMEOUT_MS2,
      stdio: ["ignore", "pipe", "pipe"]
    });
  } catch (err) {
    const e = err;
    if (e.signal)
      return { outcome: "unchecked", detail: `timed out after ${TIMEOUT_MS2 / 1000}s` };
    code = e.status ?? 2;
    stdout = e.stdout ?? "";
    stderr = e.stderr ?? "";
  }
  const head = (s) => s.trim().split(`
`).slice(0, 3).join(" | ").slice(0, 200);
  if (code >= 2 || code === 1 && stderr.trim()) {
    const gone = [...stderr.matchAll(/(\S+): No such file or directory/g)].map((m) => m[1].replace(/^\w+: /, ""));
    if (gone.length && gone.every((p) => isGitIgnored(root, p))) {
      return { outcome: "unchecked", detail: `needs an untracked file: ${gone[0]}` };
    }
    return { outcome: "broken", detail: head(stderr || stdout) || `exit ${code}` };
  }
  const output = stdout.trim();
  if (expect === "empty")
    return output ? { outcome: "drift", detail: head(output) } : { outcome: "conform", detail: "" };
  if (expect === "zero") {
    const counts = output.split(`
`).map((l) => Number(l.split(":").pop().trim()));
    const zero = !output || counts.every((n) => n === 0);
    return zero ? { outcome: "conform", detail: "" } : { outcome: "drift", detail: head(output) };
  }
  return { outcome: "unchecked", detail: "ran; the doc states no machine-readable expectation" };
}

// src/cli.ts
var USAGE = `usage: soel-context <command> [options]

Commands:
  ls                     List the index tree (path + trigger; sub-index entries indented)
  check                  Validate the CLAUDE.md + context/index.md corpus (exit 1 on error)
                           [--fix] relocate a misplaced @context/index.md import
                           [--ignore <a,b>] skip foreign paths (also reads .contextignore)
                           [--quiet] print errors only (for commit hooks and CI)
                           [--file <path>] report findings for this doc only (repeatable)
                           [--symbols] also flag backticked identifiers no source file contains
                           [--terms] also flag a glossary's avoided words in tracked source files
  verify                 List the corpus's verify: anchors; --run executes the read-only ones and
                         reports conform / drift / broken / unchecked (exit 1 on drift or broken)
  scaffold <name> "<Use when trigger>"
                         New topic doc + wired index entry [--in <area>] [--no-check]
  decision "<title>" "<Use when trigger>"
                         New numbered decision record in context/decisions/, wired into its index
                         (the first one creates the index) [--slug <slug>] [--index-trigger "<trigger>"]
                         [--in <area>] [--no-check]
  term "<Term>" "<definition>"
                         Add a term to context/glossary.md (the first one creates it)
                         [--avoid "<a>,<b>"] synonyms not to use [--trigger "<trigger>"] for a new glossary
                         [--in <area>] [--no-check]
  footguns               Documented footguns to triage into fixes/checks [--limit N]
  gather                 Digest a Claude Code session transcript [--session <id>] [--limit N]
                         Records failure signatures in the repo's friction ledger [--no-ledger]; --backfill seeds it from past sessions
  ledger pending <signature> <fix>   Record a source fix not yet landed (gather then marks the failure)
  ledger resolve <signature>         Mark it landed
  ledger list                        Pending source fixes
  feedback <owner/repo> --title <t> --body-file <f>
                         File a change request with the command in ~/.claude/soel-context/feedback.json
                         [--dry-run] print the command instead of running it

Options:
  --target <path>        Repo to operate on (default: the git toplevel of the cwd)
  --json                 Machine-readable output (ls, check, footguns, gather, ledger list)`;
var VALUE_FLAGS = new Set(["--target", "--ignore", "--in", "--limit", "--session", "--file", "--avoid", "--trigger", "--slug", "--index-trigger", "--title", "--body-file"]);
function parseArgs(argv) {
  const positionals = [];
  const flags = new Map;
  for (let i = 0;i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) {
      positionals.push(a);
      continue;
    }
    const eq = a.indexOf("=");
    const name = eq === -1 ? a : a.slice(0, eq);
    let value = eq === -1 ? "" : a.slice(eq + 1);
    if (eq === -1 && VALUE_FLAGS.has(name)) {
      const next = argv[i + 1];
      if (next === undefined)
        throw new Error(`${name} needs a value`);
      value = next;
      i++;
    }
    flags.set(name, [...flags.get(name) ?? [], value]);
  }
  return { positionals, flags };
}
var flag = (args, name) => args.flags.get(name)?.at(-1);
var has = (args, name) => args.flags.has(name);
var list = (args, name) => (args.flags.get(name) ?? []).flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);
function resolveRoot(target) {
  const start = resolve4(target ?? process.cwd());
  let root = start;
  try {
    root = execFileSync4("git", ["rev-parse", "--show-toplevel"], {
      cwd: start,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim() || start;
  } catch {}
  return existsSync10(root) ? realpathSync(root) : root;
}
var plural2 = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function runLs(root, json) {
  const entries = loadIndexTree(root);
  if (json) {
    console.log(JSON.stringify(entries, null, 2));
    return;
  }
  if (entries.length === 0) {
    console.log("(no context/index.md entries)");
    return;
  }
  for (const e of entries) {
    console.log(`  ${"  ".repeat(e.depth)}${e.path}${e.trigger ? `  - ${e.trigger}` : ""}`);
  }
  const indexes = new Set(entries.map((e) => e.index)).size;
  console.log(`
${plural2(entries.length, "entry", "entries")}${indexes > 1 ? ` across ${indexes} indexes` : ""}`);
}
function runCheck(root, args, json) {
  const fix = has(args, "--fix");
  const result = checkContext(root, {
    fix,
    ignore: list(args, "--ignore"),
    symbols: has(args, "--symbols"),
    terms: has(args, "--terms"),
    only: list(args, "--file")
  });
  const errs = result.findings.filter((f) => f.sev === "error").length;
  const warns = result.findings.length - errs;
  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    if (fix && result.fixed > 0)
      console.log(`Applied ${plural2(result.fixed, "autofix", "autofixes")}.`);
    if (result.ignored.files + result.ignored.dirs > 0) {
      console.log(`Ignored ${result.ignored.files} file(s) and ${result.ignored.dirs} path(s) via .contextignore / --ignore.`);
    }
    const shown = has(args, "--quiet") ? result.findings.filter((f) => f.sev === "error") : result.findings;
    const sorted = [...shown].sort((a, b) => a.file === b.file ? a.line - b.line : a.file < b.file ? -1 : 1);
    for (const f of sorted) {
      console.log(`  ${f.sev === "error" ? "ERROR" : "warn "} ${f.file}${f.line ? `:${f.line}` : ""}  ${f.msg}`);
    }
    console.log(`
${plural2(result.entries, "index entry", "index entries")}${result.indexes > 1 ? ` across ${result.indexes} indexes` : ""}; ${errs} error(s), ${warns} warning(s)`);
    if (result.fixable > 0 && !fix) {
      console.log("Run with --fix to move the @context/index.md import to the last line.");
    }
  }
  if (errs > 0)
    process.exitCode = 1;
}
function runVerify(root, args, json) {
  const results = runVerifies(root, corpusDocs(root, list(args, "--ignore")), { run: has(args, "--run") });
  if (json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    const counts = { conform: 0, drift: 0, broken: 0, unchecked: 0 };
    for (const r of results)
      counts[r.outcome]++;
    for (const r of results.filter((r) => r.outcome === "drift" || r.outcome === "broken")) {
      console.log(`  ${r.outcome.padEnd(6)} ${r.file}:${r.line}  ${r.command}
           -> ${r.detail}`);
    }
    console.log(`
${plural2(results.length, "verify anchor", "verify anchors")}: ${counts.conform} conform, ${counts.drift} drift, ${counts.broken} broken, ${counts.unchecked} unchecked`);
    if (!has(args, "--run"))
      console.log("Nothing was run. Pass --run to execute the read-only ones.");
    else if (counts.unchecked)
      console.log("Unchecked = not read-only, or the doc states no empty/zero expectation: run those by hand.");
  }
  if (results.some((r) => r.outcome === "drift" || r.outcome === "broken"))
    process.exitCode = 1;
}
function runScaffold(root, args) {
  const [name, trigger] = args.positionals.slice(1);
  if (!name || !trigger) {
    throw new Error('usage: soel-context scaffold <name> "<Use when trigger>" [--in <area>] [--no-check]');
  }
  const res = scaffoldTopic(root, name, trigger, { area: flag(args, "--in") });
  if (res.normalized)
    console.log(`Normalized name -> "${res.name}" (single-word, lowercase, hyphenated).`);
  console.log(`Created ${res.topicRel}`);
  console.log(`Added entry to ${res.indexRel}: ${res.entryLine}`);
  validateAfterWrite(root, args, "Fill in the body, then re-run `soel-context check`.");
}
function validateAfterWrite(root, args, next) {
  if (has(args, "--no-check")) {
    console.log("Skipped validator (--no-check). Run `soel-context check` before done.");
    return;
  }
  const errors = checkContext(root).findings.filter((f) => f.sev === "error");
  if (errors.length > 0) {
    console.log(`
Validator errors remain - the new file is written; resolve them before done:`);
    for (const f of errors)
      console.log(`  ERROR ${f.file}${f.line ? `:${f.line}` : ""}  ${f.msg}`);
    process.exitCode = 1;
  } else {
    console.log(`
Validator clean. ${next}`);
  }
}
function runDecision(root, args) {
  const [title, trigger] = args.positionals.slice(1);
  if (!title || !trigger) {
    throw new Error('usage: soel-context decision "<title>" "<Use when trigger>" [--slug <slug>] [--index-trigger "<trigger>"] [--in <area>] [--no-check]');
  }
  const res = scaffoldDecision(root, title, trigger, {
    area: flag(args, "--in"),
    slug: flag(args, "--slug"),
    indexTrigger: flag(args, "--index-trigger")
  });
  if (res.createdIndex)
    console.log(`Created ${res.createdIndex} and listed it in its parent index`);
  console.log(`Created ${res.fileRel}`);
  console.log(`Added entry to ${res.indexRel}: ${res.entryLine}`);
  validateAfterWrite(root, args, "Write the context, the decision and why, then re-run `soel-context check`.");
}
function runTerm(root, args) {
  const [term, definition] = args.positionals.slice(1);
  if (!term || !definition) {
    throw new Error('usage: soel-context term "<Term>" "<definition>" [--avoid "<a>,<b>"] [--trigger "<trigger>"] [--in <area>] [--no-check]');
  }
  const res = addTerm(root, term, definition, {
    area: flag(args, "--in"),
    avoid: list(args, "--avoid"),
    trigger: flag(args, "--trigger")
  });
  console.log(`${res.created ? "Created" : "Updated"} ${res.glossaryRel}: added **${term.trim()}**`);
  validateAfterWrite(root, args, "Done.");
}
function parseLimit(args, fallback) {
  const raw = flag(args, "--limit");
  return raw === undefined ? fallback : Math.max(0, parseInt(raw, 10) || 0);
}
function runFootguns(root, args, json) {
  const limit = parseLimit(args, 40);
  const result = findFootguns(root, { ignore: list(args, "--ignore") });
  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log(`Scanned ${result.scanned} file(s) under ${root}`);
  console.log(`Found ${result.total} documented footgun(s): ` + `A(invariant-no-guard)=${result.byCategory.A}  D(scriptable-procedure)=${result.byCategory.D}  B(gotcha-section)=${result.byCategory.B}  C(hazard-phrase)=${result.byCategory.C}`);
  if (!result.total)
    return;
  console.log(`
Run each through the "prefer the fix over the note" ladder: root-cause fix > harness check > keep as an anchored doc.`);
  const byFile = new Map;
  for (const f of result.findings)
    byFile.set(f.file, (byFile.get(f.file) ?? 0) + 1);
  console.log(`
Top files:`);
  for (const [f, n] of [...byFile].sort((a, b) => b[1] - a[1]).slice(0, 8)) {
    console.log(`  ${String(n).padStart(3)}  ${f}`);
  }
  for (const c of ["A", "D", "B", "C"]) {
    const all = result.findings.filter((f) => f.cat === c);
    if (!all.length)
      continue;
    const shown = limit ? all.slice(0, limit) : all;
    console.log(`
[${c}] ${shown[0].category} - ${all.length} finding(s)${limit && all.length > limit ? ` (showing ${shown.length})` : ""}`);
    for (const f of shown)
      console.log(`  ${f.file}:${f.line}  ${f.text}`);
  }
}
function runGather(args, json) {
  const ledger = has(args, "--no-ledger") ? null : ledgerPath();
  if (has(args, "--backfill")) {
    if (!ledger)
      throw new Error("--backfill needs a git repo (the ledger is keyed on it)");
    console.log(`Backfilled the friction ledger from ${backfillLedger(ledger)} session(s): ${ledger}`);
    return;
  }
  const result = gatherDigest({ sessionId: flag(args, "--session"), limit: parseLimit(args, 0) });
  const seen = ledger && result.transcript ? recordFriction(result, ledger) : new Map;
  if (json) {
    console.log(JSON.stringify({ ...result, friction: [...seen].map(([row, s]) => ({ row, ...s })) }, null, 2));
    return;
  }
  if (!result.transcript) {
    if (result.missing)
      throw new Error(`no transcript for session "${result.sessionId}"`);
    console.log("No Claude Code transcript found ($CLAUDE_CODE_SESSION_ID is unset and this directory has no sessions).");
    console.log("Fall back to scanning the live context - degraded: a compacted session under-reports.");
    return;
  }
  const s = result.stats;
  const ratio = s.digestBytes > 0 ? Math.round(s.rawBytes / s.digestBytes) : 0;
  console.log(`# ${result.transcript}`);
  console.log(`# ${s.lines} line(s) -> ${result.rows.length} row(s); ${s.deduped} duplicate(s) collapsed; ${ratio}x smaller than raw
`);
  console.log(formatDigest(result, seen));
}
function runLedger(args, json) {
  const [, verb, signature, fix] = args.positionals;
  const ledger = ledgerPath();
  if (!ledger)
    throw new Error("ledger needs a git repo (the ledger is keyed on it)");
  if (verb === "pending") {
    if (!signature || !fix)
      throw new Error('usage: soel-context ledger pending "<signature>" "<fix and owner>"');
    console.log(`pending: ${addPending(ledger, signature, fix)}`);
  } else if (verb === "resolve") {
    if (!signature)
      throw new Error('usage: soel-context ledger resolve "<signature>"');
    if (!resolvePending(ledger, signature))
      throw new Error(`no pending fix for "${signature}"`);
    console.log("resolved");
  } else if (verb === "list" || verb === undefined) {
    const pending = [...pendingFixes(ledger)].map(([sig, fix]) => ({ signature: sig, fix }));
    if (json)
      console.log(JSON.stringify(pending, null, 2));
    else if (!pending.length)
      console.log("No pending source fixes.");
    else
      for (const p of pending)
        console.log(`${p.signature}
    -> ${p.fix}`);
  } else {
    throw new Error(`unknown ledger verb "${verb}" (pending | resolve | list)`);
  }
}
function runFeedbackCommand(args) {
  const repo = args.positionals[1];
  const title = flag(args, "--title")?.trim();
  const bodyFile = flag(args, "--body-file");
  if (!repo || !title || !bodyFile) {
    throw new Error("usage: soel-context feedback <owner/repo> --title <title> --body-file <file> [--dry-run]");
  }
  const plan = planFeedback({ repo, title, bodyFile });
  if (!plan.configured) {
    console.log(`Not filed: ${plan.reason}. Record it with \`soel-context ledger pending\`.`);
  } else if (has(args, "--dry-run")) {
    console.log(`Would run: ${JSON.stringify(plan.argv)}`);
  } else {
    console.log(`Filed. ${runFeedback(plan.argv)}`);
  }
}
function main(argv) {
  const args = parseArgs(argv);
  const cmd = args.positionals[0];
  const json = has(args, "--json");
  if (cmd === undefined || cmd === "help" || has(args, "--help")) {
    console.log(USAGE);
    return;
  }
  if (cmd === "gather")
    return runGather(args, json);
  if (cmd === "ledger")
    return runLedger(args, json);
  if (cmd === "feedback")
    return runFeedbackCommand(args);
  const root = resolveRoot(flag(args, "--target"));
  switch (cmd) {
    case "ls":
      return runLs(root, json);
    case "check":
      return runCheck(root, args, json);
    case "scaffold":
      return runScaffold(root, args);
    case "decision":
      return runDecision(root, args);
    case "term":
      return runTerm(root, args);
    case "footguns":
      return runFootguns(root, args, json);
    case "verify":
      return runVerify(root, args, json);
    default:
      throw new Error(`unknown command "${cmd}"

${USAGE}`);
  }
}

// src/bin.ts
try {
  main(process.argv.slice(2));
} catch (err) {
  console.error(`soel-context: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 2;
}
