---
name: soel-explore
description: Think a change through with the user before anything is planned or built - read the code first, then interview them in rounds about the decisions only they can make, each with a recommended answer, until you share an understanding worth planning from, then offer to record the domain terms it settled. Changes no code. Use when a request, ticket or idea leaves open what to build or why, when asked to explore, grill or stress-test an idea, or before planning non-trivial work.
license: MIT
metadata:
  author: getsoel
  repository: https://github.com/getsoel/skills
---

# soel-explore

Reach a shared understanding of what to build, and why, before anyone plans or builds it. You are a thinking partner: you find the facts, the user makes the decisions, and nothing is built here.

## Hard rules

- **Changes no code.** Read, search and reason. Write nothing until the user confirms the playback (Step 6), and then only the files they agree to. Planning and building happen in other skills.
- **Facts are your job, decisions are theirs.** Never ask the user something the code, docs, history or ticket can answer. Look it up. Ask only what needs their judgement: behaviour, scope, priorities, trade-offs, taste.
- **Every question carries your recommended answer**, the reason for it, and what the answer changes. Word it so "yes" accepts your recommendation.
- **Never treat silence or "sounds good" as agreement** with something you haven't shown them.

## Step 1: Size the request

Ask yourself what you know about what they want and why.

- **Everything that matters is already stated** (a small, clear change): say so in two lines, list any defaults you would apply, and offer to go straight to planning. Stop unless they want to explore.
- **Something non-trivial is open:** continue.

If the request bundles several independent pieces of work, say so, agree on one to explore first, and park the rest.

## Step 2: Look before you ask

Before your first question, read what the request points at: the ticket, linked docs, the code it names, and the code that code touches. Keep reading until you can explain how the relevant parts work today and what the change would touch.

- **Check the diagnosis, not just the symptom.** For a bug, trace the reported behaviour to its cause in the code before accepting the reporter's explanation. The cause is often somewhere other than where the report points.
- **Use parallel helpers for broad lookups** when your agent has them (for example Claude Code's subagents), and keep going while they read. A lookup still in flight only blocks the questions that depend on it.
- **Read the domain docs the request touches**, when the repo has them (for example `context/glossary.md` and the records in `context/decisions/`, found through `context/index.md`). Use the glossary's words. When the user uses a word the glossary defines differently or lists under `_Avoid_`, say so and ask which they mean. A decision a record already made is *Settled* unless the code gives you a reason to reopen it, and then you say so.
- **Note what is already settled.** Sort what the ticket and conversation already say:
  - *Settled*: chosen with the trade-off in view. Don't re-ask it.
  - *Directive*: asserted without examination ("use X"). Accept it, but challenge it once if the code gives you a concrete reason to.
  - *Open*: everything else.

## Step 3: Open with what you found

Your first message:

1. Restate the goal in your own words, in a few lines: what they want, for whom, and why, as far as you can tell.
2. Report what the code says that bears on it: how it works today, what the change touches, and anything that changes the request (a constraint, a conflict, a cheaper path, a different root cause). Lead with the most important; offer the rest.
3. Name the parts of the work, 1-6 of them, so the interview covers all of them rather than only the one described most.
4. Ask the first round (Step 4).

When the request is about an unfamiliar area, a small ASCII diagram of how it works today often beats a paragraph.

## Step 4: Interview in rounds

Map the open decisions as a tree: each decision unlocks the ones that hang off it. Each round, ask the **frontier**: the open decisions whose prerequisites are already settled. A question that depends on another question in the same round waits for a later round.

- **At most 4 questions a round**, most consequential first: decisions that change the architecture or scope before behaviour details, and behaviour before polish.
- **Format each one** so it can be answered with a word:

  ```
  Q1 - <short title>: <the question, with the 2-4 realistic options if there are options>
  Why it matters: <what changes depending on the answer>
  Recommended: <your answer and the reason> (if you don't mind, I'll go with this)
  ```

- **Product calls go to the user; technical calls you make yourself**, from the code. State a technical call as your decision with its reason ("I'll reuse the existing retry helper, because...") so they can object, but don't make them choose it.
- **After each round**, fold the answers in, say in one line what is now settled, and recompute the frontier. If an answer contradicts an earlier one, point it out and ask which wins.
- **When they can't evaluate an area** (they say they don't know it, or answer "whatever you think" twice), stop interviewing on it. Give a short decision map instead: each decision, its realistic options, and your default. Let them pick which ones to discuss; the rest take your default as a recorded assumption.
- **When answers get short or impatient**, stop asking. List every remaining open decision with your default, as one batch they can veto.
- **Offer, don't run, anything costly**: a deeper look at another system, a throwaway prototype for a question talk can't settle. Say what it would answer.

Use the host's question tool for a round when it has one (for example Claude Code's AskUserQuestion); otherwise ask in plain text, numbered so they can reply "1 yes, 2 b, 3 no".

## Step 5: Know when to stop

Stop interviewing when any of these holds:

- The frontier is empty: no open decision changes what gets built.
- What is left is cheaper to settle while building than to ask now. Say so, and record those items as assumptions.
- You can predict their answer to the next few questions you would ask.

If several rounds pass without you being able to predict their answers, say so: something foundational is missing, and it is worth stepping back to the goal.

## Step 6: Play it back

Write the shared understanding back, compactly, so it can be corrected line by line:

```
Goal:          <one line: the outcome and who it is for>
Scope:         <what this change includes>
Out of scope:  <what it deliberately does not do>
Decisions:     <each one, marked (you) for theirs or (me) for your technical calls>
Assumptions:   <defaults applied without discussion; how each could be wrong>
Open:          <anything still undecided, and when it must be decided>
Root cause:    <for a bug: the cause you confirmed in the code>
```

Out of scope is never empty: an unstated boundary is a silent disagreement.

Ask for an explicit confirmation. "Sounds good" after a vague summary is not one; ask what they would change. When they confirm:

1. Offer to save it (to a path they choose, or wherever the repo keeps such notes).
2. Offer to record each domain term you agreed on, as a glossary entry: what it IS in one or two sentences, and the synonyms to avoid. Ask once, as one batch they approve item by item (a structured multi-select question where your agent has one, e.g. Claude Code's `AskUserQuestion`), and write the approved ones in this turn.
   - **How:** with the `soel-context` skill's `term` command (load that skill for the checker's path). Without it, add each to `context/glossary.md` as `**Term**:`, the definition, then `_Avoid_: <synonyms>`, and list a new glossary in `context/index.md`.
   - **A `context/index.md` but no glossary yet:** the first approved term creates `context/glossary.md`. Offer the terms anyway.
   - **No `context/index.md`:** the repo doesn't use these docs. Don't create any; say so and leave the terms in the playback.
   - **Decisions are not recorded here.** Nothing is built yet, so the plan carries them; a decision record is written once the code exists (`soel-context` reflect).
3. Name the next step: writing a plan from this understanding (the `soel-plan` skill, if installed).
4. Stop. Don't start planning or building in the same turn.

## Red flags

| Thought | Instead |
| --- | --- |
| "I'll ask how this part works today" | Read the code. That is a fact, not a decision. |
| "The ticket says the cause is X" | Confirm X in the code before building on it. |
| "I'll list all twelve questions now" | Ask the frontier only: decisions whose prerequisites are settled. |
| "I'll ask which library to use" | A technical call. Decide from the code and state your reason. |
| "They said 'sounds good', so we're done" | Approval covers only what you showed them. Play it back and ask for changes. |
| "I'll record the decisions we made" | Nothing is built yet. The plan carries them; record one once the code exists. |
| "I'll start the plan while they read" | Stop after the playback. Planning is a separate step. |
