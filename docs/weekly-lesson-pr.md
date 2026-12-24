# Weekly lesson PR

Status: proposed design (2026-12-24). Not built. The runner lives in the coordinator, not in this repo.

Lessons from review reach later runs only through pull requests the owner approves.

## Start small

A weekly coordinator run for this repo:

1. Reads the week's input: the feedback tickets filed here (`soel-context feedback`), review feedback, and reject reasons.
2. Picks the lessons likely to recur. Each becomes the first of these that fits: a check, an eval case, a narrow rule in a skill.
3. Opens one draft PR, listing what it kept and what it dropped, and why. A person merges it or closes it.

Rules for the run:

- This repo is public. Nothing private from a source app or ticket goes into the diff, an eval case or the PR text.
- A change to a skill's behaviour carries an eval case where one can be written, and the evals run before merge.
- It edits single entries and never rewrites a whole file.
- The owner decides the weekly budget.

## Later, if the weekly PR misses things

- One-tap review reasons on reject and feedback.
- Candidate lessons collected when a ticket closes. Test first on real tickets that they aren't too generic.

The other order (those two first, then the weekly PR) gives better input but delays the first PR.
