# Glossary and decisions

The glossary says what the project's words mean. Decision records say why the code is built the way it is. Both live under `context/`, routed by the index like any other doc. The formats and the three-test rule are adapted from the `domain-modeling` skill in [mattpocock/skills](https://github.com/mattpocock/skills) (see `NOTICE.md`).

## Where knowledge goes

- What the code does -> the code itself: names, types, tests. Never a doc.
- What a domain word means -> `context/glossary.md`.
- Why the code is built this way -> `context/decisions/NNNN-<slug>.md`.
- A rule for one directory -> `<dir>/CLAUDE.md`. A rule for every task -> root `CLAUDE.md`.
- A gotcha that could be fixed or checked -> the fix or the check (`references/reflect-heuristics.md`).
- What the code can't hold: environments, vendors, other repos, ops runbooks, conventions that span directories with no shared folder -> `context/<topic>.md`.

## Layout

    context/
    ├── index.md            lists glossary.md and decisions/index.md like any entry
    ├── glossary.md
    ├── decisions/
    │   ├── index.md        one entry per record
    │   └── 0001-<slug>.md
    └── <area>/             an area with its own words or decisions gets its own
        ├── index.md
        ├── glossary.md
        └── decisions/

- Create both lazily: `soel-context term` creates the glossary with its first term, and `soel-context decision` creates `decisions/` with its first record. Both wire the index entry, so never add one by hand.
- The first call writes a generic trigger for the new glossary or decisions index. Pass a specific one (`term --trigger`, `decision --index-trigger`), or edit the entry afterwards: editing an existing trigger by hand is fine. A doc's own "Use when:" line must match its entry; `check` warns when they differ.
- Pass `--in <area>` for an area's own glossary or decisions. A root glossary's words apply everywhere; an area glossary's apply inside that area.

## The glossary

    **Order**:
    A request to buy one or more items, placed by a **Customer**.
    _Avoid_: Purchase, transaction

- Add terms with `soel-context term "<Term>" "<definition>" [--avoid "<a>,<b>"]`. It refuses a term already defined, or one the glossary lists as a word to avoid.
- One or two sentences on what the term IS, not what it does or how it is built. No code or implementation detail; name a location only when the term means one.
- Be opinionated: when several words name one concept, pick one and list the rest under `_Avoid_:`. `soel-context check` flags an avoided word in any doc the glossary covers.
- Bold another term when a definition mentions it.
- Only words specific to this project. General programming terms (timeout, retry, cache) never go in, however often the code uses them.
- Group terms under `##` headings once natural clusters appear.

## Decision records

Record a decision once the code that carries it exists: before that, the plan holds it, and a record written ahead of the build goes stale when the plan changes. Record it only when all three hold:

1. **Hard to reverse** - changing your mind later costs real work.
2. **Surprising without context** - a reader of the code would ask "why on earth this way?"
3. **A real trade-off** - there were genuine alternatives, and this one won for specific reasons.

If any one fails, skip the record: an easy reversal just gets reversed, an obvious choice needs no defence, and a choice with no alternative has nothing to record. A decision that fails a test can still be a Convention line in `CLAUDE.md` when it constrains future work.

What qualifies:

- Architectural shape ("the write model is event-sourced").
- How areas talk to each other ("ordering and billing communicate by events, never direct calls").
- Technology with lock-in: database, queue, auth provider, deployment target.
- Boundaries and refusals ("other areas reference a customer by ID only").
- Deliberate deviations from the obvious path ("manual SQL, not an ORM, because X") - these stop the next person "fixing" something deliberate.
- Constraints the code can't show ("no AWS: compliance").

Shape:

- Create with `soel-context decision "<title>" "<Use when trigger>"`. It takes the next number and wires the entry; pass `--slug` for a short file name when the title is long.
- When a rule in `CLAUDE.md` carried this reason inline, replace the reason with a pointer to the record, so the why has one home.
- The body is 1-3 sentences: the context, what was decided, and why. Add `## Considered options` only when a rejected alternative is worth remembering, and `## Consequences` only for effects a reader would not expect.
- Anchor any drift-prone fact in it (`references/anchored-claims.md`).

When a decision changes, the code is the truth about *what*; the record only adds *why*. Write a new record for the new decision, name the old approach under its `## Considered options` ("we did X, and dropped it because..."), and delete the old record. Git keeps the history; there are no "superseded" chains.

## Reading them

- They load through the index like any doc: never tell an agent to read the glossary or the decisions "first" or "always".
- When writing code, tests, issues or plans, use the glossary's term, not a synonym it avoids. A concept the glossary lacks is either invented language (reconsider it) or a gap (add the term).
- When a change contradicts a decision record, say so explicitly and why it is worth reopening. Never override one silently.
