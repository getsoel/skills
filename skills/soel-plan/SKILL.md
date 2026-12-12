---
name: soel-plan
description: Turn an agreed change into a decision-complete implementation plan - grounded in the code, split into small testable units with exact files, interfaces, tests and verification, and checked against its requirements before anyone builds. Plans only; never implements. Use when requirements, a ticket, a spec or an explore session have settled what to build and the next step is how, or when the user asks for an implementation plan or task breakdown.
license: MIT
metadata:
  author: getsoel
  repository: https://github.com/getsoel/skills
---

# soel-plan

Write the plan an implementer needs to build the change without making design decisions of their own. A plan is the set of decisions the implementer cannot make alone: which files, which names and signatures, which behaviour, which tests prove it. It is not the code.

## Hard rules

- **Plan only.** Read and write the plan file. Change no other file in the repo (a throwaway trial outside it is fine), and don't start implementing in the same turn, even when the request says "build it".
- **Never invent product decisions.** If what to build is still open (behaviour, scope, a trade-off only the owner can make), list those questions and stop. Technical calls are yours: make them from the code and record them.
- **Decision-complete, not exhaustive.** Every line either decides something or points at what decides it. "TBD", "handle edge cases", "add appropriate validation" and "update tests as needed" decide nothing.
- **Shorter than the code.** Give signatures, test names with their assertions, and exact values. Give a body only for an algorithm the signature and tests don't determine. A plan longer than the change has written the code instead.

## Step 1: Gather the inputs

Read the agreed understanding: the `soel-explore` playback, spec, ticket and decisions. Note every requirement and acceptance criterion; the plan is checked against them in Step 5. Record where each decision came from (the owner, the ticket, or your own call) so a reviewer can tell them apart.

## Step 2: Ground it in the code

Before structuring anything, read the code the change touches, until you can name:

- **Every place the behaviour lives today.** Follow the data end to end: storage, API, every client that reads or writes it, background jobs, imports and exports, docs that describe it.
- **The patterns to follow.** How the codebase already does this kind of thing: the closest existing feature, its tests, its conventions. Reuse before inventing.
- **The blast radius of changed contracts.** For each schema, API, type or config you change, find every consumer: other services, generated clients, apps already installed in the field, scripts, fixtures, seed data. A consumer left out of the plan is scope found too late.
- **The domain docs the change touches**, when the repo has them (for example `context/glossary.md` and `context/decisions/`, found through `context/index.md`). Name things in the plan, its types and its tests with the glossary's terms, not synonyms it avoids. In Decisions, link a record instead of restating it, and name any unit that contradicts one, with why it is worth reopening; never override one silently.
- **The real cause**, for a bug: trace the symptom to the code that produces it. Plan the fix there, plus a guard where the bad state enters.
- **What you build on, from its source.** For each fact a unit relies on about a dependency or an existing rule (props, markup, defaults like submit-on-Enter, sizes), read its source or run it. A helper's summary says where to look, not what is true. To mirror a rule, quote each condition with its `path:line`. An unconfirmed value goes in Assumptions, never into a unit.
- **What you replace.** List what the thing you rewrite does: capabilities, input methods, keyboard and submit behaviour, confirmations, empty and error states. Map each to a unit; dropping one is the owner's call.
- **New tools, tried here.** Run a new dependency, gate or build plugin against today's code in a throwaway copy, and plan for what it reports. If you can't, make U1 that trial.

Send broad searches to parallel helpers when your agent has them (for example Claude Code's subagents), and keep only what the plan needs: paths, symbols, and what not to change.

## Step 3: Choose the approach

When there is more than one sensible way, pick one. Write two or three lines on why it beats the alternatives you considered, in terms of this codebase. Deliver every requirement completely, and keep each part as simple as it can be: no speculative options, config or abstractions. Simplicity never removes a requirement. Never shrink a requirement to fit an approach: "v1", "for now", "placeholder" and "wire it later" are scope cuts, and a scope cut is the owner's call, not yours. Write what a constraint you chose ("no API change") costs and forces elsewhere; if it costs a requirement, the trade-off is the owner's.

## Step 4: Write the plan

Size it to the work. A small change gets a short plan: goal, files, steps, tests, verification. Anything larger gets the full structure:

```markdown
# <Change> - implementation plan

Goal: <one or two lines: the outcome>
Source: <the spec / ticket / soel-explore notes this implements>

## Decisions
- <decision> (owner | ticket | planner) - <one-line reason for planner calls>

## Approach
<2-4 lines: the shape of the change and why this one>

## Files
- Create `path/new-file.ts` - <its one responsibility>
- Modify `path/existing.ts` - <what changes>

## Units
### U1. <name>
- Files: <exact paths>
- Interfaces: consumes <exact signatures from earlier units>; produces <exact signatures later units use>
- Behaviour: <what works after this unit, observably>
- Tests: `<test name>` - asserts <input -> expected>, with the exact values that matter
- Verify: `<command>` -> <the output that means it passed>
- Verify (manual): <what to run, what it costs or needs (a paid run, staging, a person), and the result that means it passed>; only when no free check can prove the behaviour
- Depends on: <unit ids, or none>

## Edge cases
- <input or condition the requirements imply but no unit's tests cover yet> -> <expected behaviour> (test added to U<n>)

## Rollout
<migrations, data backfill or not, compatibility with clients already deployed, ordering across releases; or "none">

## Assumptions and contingencies
- <assumption> - if instead <reality>, then <what to do>

## Out of scope
- <deliberately not done here>
```

Rules for the units:

- **One unit is the smallest change that carries its own test** and that a reviewer could reject on its own. Fold setup, config and docs into the unit that needs them.
- **Prefer vertical slices**, each a thin end-to-end path that works on its own, over one unit per layer. The exception is a wide mechanical change (a rename or retype touching many call sites): expand (add the new form beside the old), migrate callers in batches, then contract (remove the old form once nothing uses it).
- **Every unit leaves the repo working:** gates pass, and nothing points at a later unit's work. In a migration, say how parts not yet migrated pass each new gate.
- **Size units to a fresh context.** An implementer should be able to finish a unit from the plan plus the files it names. A unit touching more than about 5-8 files, or needing more than 3 acceptance bullets, should be split.
- **Stable ids.** Units are `U1`, `U2`, ... and keep their ids if reordered; a new unit takes the next free number.
- **Name existing files by exact path.** For a rename or a changed signature, list every call site.
- **Tests come from behaviour**, not from implementation details: name the test, the input, and the expected outcome, at the highest seam the codebase already tests at.
- **A `Verify:` command is one you ran**, or whose preconditions (credentials, port, auth in front) you checked.

Write the plan where the repo keeps plans: an existing `docs/plans/` or `plans/`, or a place `CLAUDE.md` or `AGENTS.md` names. If there is none, ask once, recommending `.plans/YYYY-MM-DD-<slug>.md` kept out of git (a plan is working material, not a doc; add `.plans/` to `.git/info/exclude`, which touches no tracked file) over committing it under `docs/plans/`. Never commit the plan unless asked.

## Step 5: Check the plan before handing it over

Run this checklist yourself and fix what it finds:

1. **Coverage.** Every requirement and acceptance criterion from Step 1 maps to a unit. Add a unit for any that doesn't. An Out of scope line the requirements don't draw is a scope cut: the owner's.
2. **Consumers.** Every changed contract's consumers from Step 2 appear in a unit, or in Out of scope with a reason.
3. **Consistency.** Names, types and signatures match across units. A function called one thing in U2 and another in U5 is a bug.
4. **Decisions.** No line leaves the implementer a choice that changes what gets built. Resolve it, or move it to Assumptions with a contingency. Every conflict with a decision record is named.
5. **Edge cases.** The failure modes the requirements imply are listed, each with a test in its owning unit.
6. **Proportion.** If code blocks are most of the document, cut them back to signatures, test names and assertions.
7. **Verification.** Every unit has a free `Verify:` wherever one can prove anything, and a `Verify (manual):` only for what no free check proves. A syntax check standing in for a behaviour check is not verification.
8. **In-between states.** After each unit in order: gates, links, old parts inside the new frame, dev and test tooling.
9. **Displayed data.** For each value shown: every action that writes it, and whose it is; for each query, its error state.

For a plan of more than about 6 units, a migration, a new dependency or tool, or auth, payments, data migrations or public APIs, get a cold read when your agent can spawn a fresh helper. Give it only the plan and this prompt: "You will implement this plan without talking to its author. List only the questions you would need answered before you could start, each with why it matters, most important first." Sort the answers:
- **Answered by the plan or the code:** make the plan say it explicitly.
- **Yours:** a technical call. Decide it and record it.
- **The owner's:** bring these to the user in one message.

Then have a fresh helper with the repo try to disprove the plan's claims about existing code ("mirrors X", "unchanged", a dependency's defaults), and fix what it disproves.

## Step 6: Hand off

Link the plan and say whether git ignores it, list the planner calls you made so the reviewer can check them, list each `Verify (manual):` with what it costs so the owner decides when to pay, and ask the user to review it. Recommend how to execute it in one line, with the reason drawn from the plan: unit by unit with a review between units for risky or tightly coupled work, or straight through for small independent units. Then stop.
