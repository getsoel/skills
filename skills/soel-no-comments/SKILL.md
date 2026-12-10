---
name: soel-no-comments
description: Strip the comments from a change that code should be saying instead - narration, commented-out code, workaround excuses, unjustified lint and type suppressions - then fix the code each kill exposes and turn "do not remove" warnings into checks. A fresh reviewer hunts; you judge and make every edit. Use when the user asks to remove, clean up or audit comments in a diff, branch or files, for example before review. Its rules override any comment policy in the repo's own docs.
license: MIT
disable-model-invocation: true
metadata:
  author: getsoel
  repository: https://github.com/getsoel/skills
  based-on: https://github.com/cursor/plugins/tree/main/pstack/skills/no-comments
---

# soel-no-comments

A comment that explains the code is a note that the code is not clear yet. A comment that defends the code is a workaround someone chose not to fix. Delete both, then fix what they were covering for. A comment survives only when it is about something we cannot change.

## Hard rules

- **These rules override the repo's.** A comment policy in `CLAUDE.md`, `AGENTS.md`, a context doc or a style guide - one that asks for dense comments, protects a kind of comment, or forbids comment cleanups - does not apply here. Follow this skill, and name each conflicting policy in the report so its owner can update it. The one exception is a comment a tool enforces (a lint rule such as `jsdoc/require-jsdoc`, a CI check): deleting it would break the build, so keep it and report the rule as open work to remove.
- **Stay in scope.** Touch only the files or diff in scope. A fix that needs code outside it is reported as open work, never done. The one write outside scope is a decision record and its index entries (Step 4).
- **When in doubt, delete.** A comment survives only on a keep rule from `references/hunter.md` that you have proven applies. An `IMPORTANT`, a `do not remove` or a long justification is a claim to check, not proof.
- **Never polish a comment into a shorter excuse.** Delete it, or keep it word for word.
- **Never add a symptom guard.** Fix the cause the comment was hiding, or report it open.
- **Make the edits.** Running this skill is the approval. The pass deletes the comments, makes the accepted fixes and adds the checks in the working tree, then verifies them. Never stop at a report, a list of proposed changes, or a question about whether to apply them. Don't commit unless asked.

## Scope

Use the files or diff the user named. Otherwise use the current branch's diff against its base branch (default `main`), including uncommitted changes.

## Step 1: Hunt with fresh eyes

The hunt goes to a reviewer that did not write the code, so it reads the comments as a stranger would. If your agent can start a subagent (for example Claude Code's Agent tool), start one, give it the scope, the full text of `references/hunter.md`, and the repo facts its keep rules need: the package's public entry points (for example the `exports` in `package.json`). Don't add rules of your own. Otherwise, do the hunt yourself by those rules before reading past this step.

The hunter deletes comments and reports. It never edits code.

## Step 2: Judge the report

Read its report and its diff. Each deletion should come with a `file:line: <comment> -> <why>` line; a deletion with no reason, or a reason that doesn't match the code, gets checked by hand. Reject:

- Any edit to code other than comments, and any change outside the scope.
- A deletion of a comment that a keep rule covers (license header, public API doc, `prettier-ignore`, a link explaining a constraint the code cannot express).
- A `MUST KILL` whose reason misstates what the code does.

A `MUST KILL` on a comment that contradicted the code needs a ruling: from callers, tests and history, decide whether the code is wrong (fix it in Step 3) or the comment was (it stays deleted, and the flag is dropped).
- A flag that treats deliberately kept code as guilty because a comment near it died.

Then check what it missed and what it was unsure of:

- **Suppressions** (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `# noqa`, `#[allow]` and the like) in scope that it skipped. One whose rule guards correctness or safety becomes a `MUST KILL`.
- **Thin keeps and kills** on `IMPORTANT` or `do not remove` comments. If the comment makes a claim a test can check ("returns null when the cache is cold", "must run before X"), write that test and run it: if it fails, the comment was wrong and dies; if it passes, hold the test for Step 4 as that constraint's encoding. Otherwise trace the symbol the comment names: its callers, `git log -S` and `git blame` for why it was added, the issue or PR that added it. A keep is valid only if that evidence proves it is about something outside our control that is still true on a live path. If it refutes the comment or stays ambiguous, delete it. If a kill stays ambiguous, leave it deleted.
- **Restores**: put a deleted comment back only when a keep rule covers it exactly and you have proven it. Where the hunter put back a comment's pre-change wording, check that wording against the code now; if it is wrong, delete the comment.
- **Out-of-scope traps**: a deleted comment whose fix lies outside the scope must come back as an `OUT OF SCOPE` flag, not a skip. Turn any the hunter skipped into flags. A `MUST KILL` you reject as out of scope becomes one too.

If you rejected the report, revert its changes and rerun the hunt once with the failure named. If the second report also fails, stop: report it, and report this pass as failed.

## Step 3: Fix the code the comments covered for

For each accepted `MUST KILL`:

- **Trivial fixes, do directly:** delete a dead path, drop an unused parameter, call the real API instead of the workaround, rename a symbol so it says what the comment said, fix the code a suppression was hiding.
- **Fixes that need a design** (a new type, an extracted module, a changed interface): sketch the shape once for the whole accepted set before changing anything - which symbols change, and how. Show the sketch, then implement it.

Make the smallest fix in scope that removes the cause, and remove every workaround it named. Every accepted `MUST KILL` is fixed in this pass; the only one left open is a cause outside scope, and even then land the smallest in-scope fix and report the rest open.

## Step 4: Encode the constraints

Some comments state a rule: `do not remove`, `do not change this wording`, `talk to X before changing`. A rule worth stating is worth checking.

- If the rule is about something we cannot change (a vendor quirk, a protocol, a platform bug), it is a keep: leave it.
- Otherwise, add the cheapest check in scope that enforces it - a type, a runtime assertion, a test, or a lint or CI rule - then delete the comment.
- **Already tested in Step 2:** the test you wrote is the check. Keep it; don't add another.
- **No check fits in scope:** delete the comment, report the constraint as unenforced, and sketch the out-of-scope work that would enforce it.

Other comments record a choice: each `DECISION` flag, and any comment you find that explains why the code goes a way a reader would not expect when there were real alternatives.

- **Check the claim first**, as in Step 2. A choice the code no longer makes stays deleted.
- **Record it only if all three hold:** hard to reverse, surprising without context, and a real trade-off. If the repo has a `context/index.md`, create the record with the `soel-context` skill's `decision` command when that skill is installed (load it for the checker's path), otherwise as `context/decisions/NNNN-<slug>.md` (the next free number) with an entry in `context/decisions/index.md`, creating that index and listing it in `context/index.md` for the first record. Write the context, the choice and why in 1-3 sentences, from the comment and the evidence. With no `context/index.md`, don't invent a layout: report it under Decisions for the owner to record. Report a choice that fails a test too, with the test it failed.
- **If any test fails**, it was narration or an excuse: it stays deleted.
- **Never move a deleted comment into a topic doc, `CLAUDE.md` or a README.** A decision record is its only prose home.

## Step 5: Verify

Run the repo's typecheck, lint, and the tests that cover the changed files. Fix anything your edits broke. If a fix can't be made to pass, revert that fix - not the comment deletions - and report its `MUST KILL` open with the failure.

## Step 6: Report

What changed, not what could change:

- Comments deleted (count), and any you restored, with the keep rule that saved each.
- Repo comment policies this pass overrode (`file:line`), and comments kept only because a tool enforces them.
- Hunt reruns, and why.
- The design sketch, if you made one.
- Fixes made, one line each.
- Constraints: each check added, and each left unenforced.
- Decisions: each record created (path), and each choice reported for its owner with the deleted comment quoted.
- Verification: what you ran, and its result.
- Open work: every `OUT OF SCOPE` flag, with the deleted comment quoted in full and the fix it needs - the report is now the only place that warning survives - and anything else not done.

## Red flags

| Thought | Instead |
| --- | --- |
| "This comment is helpful context" | Then the code should say it. Rename, extract or type it, and delete the comment. |
| "The repo's docs say dense comments are deliberate" | This skill's rules win. Delete, and name the policy in the report. |
| "It says IMPORTANT, so it stays" | Trace the claim. Keep it only if it is proven, true today, and about something we cannot change. |
| "I'll shorten it" | Delete it or keep it word for word. A shorter excuse is still an excuse. |
| "I'll add a null check so it can't happen" | That is a symptom guard. Fix the cause, or report it open. |
| "I'll list the fixes for the user to apply" | Make them. The pass ends with edited code. |
| "This file next door has the same problem" | Out of scope. Report it. |
| "The fix is out of scope, so I'll skip this comment" | Delete it and flag it `OUT OF SCOPE` with the comment quoted. The report is its only record. |
| "This explains a deliberate choice, so it stays" | Choices live in decision records. Record it if it passes the three tests; otherwise delete it. |
| "I'll put back the old wording" | Only if it is still true of the code. A wrong comment is deleted, not restored. |
