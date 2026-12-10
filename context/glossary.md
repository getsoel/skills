# Glossary

Use when: naming a soel-context concept (topic doc, trigger, sub-index, colocated CLAUDE.md, decision record, friction ledger) in code, tests, evals or docs, or when such a term in the request is ambiguous

What this project's domain words mean. Each term says what it IS in one or two sentences; the words under _Avoid_ are synonyms not to use for it.

**Topic doc**:
An on-demand doc in the context tree for what the code can't hold - environments, vendors, other repos, ops, conventions spanning directories. An agent reads it only when its **Trigger** matches the task.
_Avoid_: topic file

**Trigger**:
The "Use when:" text of an index entry, naming the situations that call for the doc. It is the only text an agent matches a task against before reading the doc.

**Sub-index**:
An index for one area's docs, listed by a single entry in the root index, so the always-loaded index stays small and routing takes two hops.
_Avoid_: nested index, area index

**Colocated CLAUDE.md**:
A CLAUDE.md in a subdirectory, holding rules for files under it. It loads, with every colocated CLAUDE.md above it, when the agent works in that subtree, and needs no index entry.
_Avoid_: nested CLAUDE.md

**Decision record**:
A numbered note of why the code is built a certain way, kept only for a choice that is hard to reverse, surprising without context, and a real trade-off.
_Avoid_: ADR

**Friction ledger**:
A per-repo record, shared by its worktrees and never committed, of normalized tool-failure signatures seen across sessions. The repetition gate reads it to tell a first sighting from a pattern.
