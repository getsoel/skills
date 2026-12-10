---
name: soel-handoff
description: Write a dated handoff document so a fresh agent (in another harness, directory or repo, a colleague's session, or a forked side task) can pick up the current work cold - goal, state, decisions and why, dead ends, next steps - with every claim about state marked verified or assumed, and specs, issues and diffs linked, not copied. Use only when the user asks to hand off, write a handoff, or pass or fork the work to another agent or person.
license: MIT
disable-model-invocation: true
metadata:
  author: getsoel
  repository: https://github.com/getsoel/skills
  based-on: https://github.com/mattpocock/skills (handoff)
---

# soel-handoff

A handoff is a document in transit: one file that lets an agent with none of this conversation carry the work on. It exists for work that has to travel: to another harness, another directory or repo, a colleague, or a second agent forked off a side task while this session keeps going. Write it for that reader, who knows nothing you have not written down.

## Hard rules

- **Only when asked.** The user asking is the approval. Don't start a handoff on your own at the end of a task.
- **Verified or assumed, never blurred.** Every claim about the state of the work (built, passing, merged, deployed, broken) says how you know: checked now with what, seen earlier in the session, or assumed. A belief written as a fact becomes the next agent's false premise.
- **Dated and stale by default.** The document opens with when it was written and tells the reader to re-check branches, PRs, issues and running processes before acting.
- **Point, don't copy.** Specs, plans, decision records, issues, commits and diffs are referenced by path, URL or SHA. Copy only the line that matters, and only when the source is too long to point at usefully.
- **No secrets.** No keys, tokens, passwords, connection strings or personal data. Say where the next agent gets them instead.
- **Outside the workspace, and nothing else changes.** Write the one file to the OS temp directory. No commits, pushes, ticket updates or edits to the work.

## Step 1: Fix the purpose

The next session's purpose decides what the document keeps. Take it from the user's words when they gave one ("for the prototype", "for Sam to review", "the flaky-test side quest"). Otherwise take it from the conversation's latest open thread. If it could go two ways that would change the document (continue the main task, or fork off a side task), ask once, with your recommendation.

Cut whatever doesn't serve that purpose, however much effort it took. A forked side task needs its question, the constraints that bear on it, and where the answer should come back, not the history of the main thread.

## Step 2: Check the state

Read the current state instead of reporting it from memory. Cheap checks, as they apply:

- repo root as an absolute path, branch, HEAD SHA, uncommitted changes, unpushed commits;
- the branch's open PR and its CI status (e.g. `gh pr view --json number,title,state,statusCheckRollup`);
- the last run of the tests or build the work depends on: rerun it if it's quick, otherwise give the result and time of the last run in this session;
- servers, watchers or background jobs this session started, and whether they're still running.

Record each result with the check that produced it. Anything you can't check is marked assumed.

## Step 3: Write it

Use this outline. Leave out a section that would be empty.

```markdown
# Handoff: <purpose in a few words>

Written <YYYY-MM-DD HH:MM with timezone> in <absolute repo path>, branch <branch> at <short SHA>.
Every claim below was true when written and may have moved on. Re-check branches, PRs, issues and running processes before acting on them.

## Goal
What the work is for and what done looks like, in two or three sentences.

## Where it stands
- Done: ... (verified: <check and result>)
- In flight: ... (file:line where it stopped, what was half-changed)
- Not started: ...

## Decisions and why
Each choice made, the reason, and the alternative rejected. Include the user's stated preferences and constraints, in their words where the wording matters.

## Dead ends
What was tried, how it failed, and why, so it isn't tried again.

## Next steps
Ordered. The first one concrete enough to start without asking anything.

## Open questions
Only the ones the user must answer, with your recommended answer.

## References
Paths, URLs, SHAs and exact commands. PRs and tickets with their titles.

## Suggested skills
The skills the next agent should load, and for which step.
```

Write for the cold reader: absolute paths, full commands with their working directory, a ticket or PR with its title as well as its number, and a project's own terms defined the first time they appear or linked to its glossary.

Keep it short. It should be a small fraction of the conversation, and most of it the last three sections plus the "why". A fact that will still be true next month (a footgun, a command, a convention) belongs in the repo's own docs, not in a document that dies when the work lands: list it under Next steps as something to record, e.g. with `soel-context reflect`.

## Step 4: Redact and reread

- Search the draft for anything secret-shaped (`sk-`, `ghp_`, `AKIA`, `Bearer `, `password`, `://user:pass@`, `.env` values, email addresses and names that aren't needed) and replace each with `<redacted: what it is; where to get it>`.
- Reread it as the next agent. Could you take the first next step without asking anything? Does every state claim say how it's known? Is anything copied that a link would cover?

## Step 5: Save and hand over

Save to `<temp dir>/handoff-<repo>-<purpose-slug>-<YYYYMMDD-HHMM>.md`, where the temp directory is `$TMPDIR`, else `/tmp` (`%TEMP%` on Windows).

Then tell the user, briefly:

- the file's absolute path, in one piece;
- how to start the next session: open it in the target directory and tell the agent `Read <path> and continue from it.` Pointing at the file is safer than pasting the document into a shell command, where backticks and `$(...)` get expanded and the brief arrives silently cut short;
- that temp directories can be cleared by a reboot or by the harness between sessions, and an offer to copy the file somewhere durable if the next session won't start soon or runs elsewhere;
- any claim you could only mark assumed that the user could settle now.

## Red flags

| Thought | Instead |
| --- | --- |
| "The tests passed earlier, so they pass" | Say when and where they passed, or rerun them. |
| "I'll paste the plan in so it's all in one place" | Link the plan. Two copies drift apart. |
| "The next agent will figure out why we chose this" | It won't. Write the reason and the rejected alternative. |
| "I'll include the whole history to be safe" | Keep what serves the next session's purpose. History goes in Dead ends only when it stops a repeat. |
| "It's a temp file, the token doesn't matter" | Files in transit get pasted and shared. Redact it. |
| "This convention is worth noting here" | If it's true next month, it belongs in the repo's docs. List it as a step to record it. |
| "I'll save it in the repo so it's easy to find" | Save to temp and give the path. Offer a durable copy. |
