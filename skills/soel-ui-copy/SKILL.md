---
name: soel-ui-copy
description: Rewrite the text an interface shows - labels, buttons, errors, empty and loading states, toasts, dialogs, helper text, docs and marketing copy - so users know what happened, what matters and what to do next, without AI-sounding filler. Grounds every claim in the product, keeps one term per concept across screens, and never breaks the build, a test or a load-bearing string. Use when the user asks to improve, clarify, review, humanize or de-AI UI copy, microcopy, UX writing or docs prose in a set of files, a feature or a diff.
license: MIT
metadata:
  author: getsoel
  repository: https://github.com/getsoel/skills
  based-on: https://github.com/pbakaus/impeccable (clarify)
---

# soel-ui-copy

Interface text has one job: tell the reader what happened, what matters, and what they can do next. Rewrite toward that, in the product's own words, and keep the code around the text working exactly as before.

## Hard rules

- **Truth before style.** Never add a claim the product cannot back, and never drop a fact, a limit or a consequence the original stated. A sentence you cannot verify stays as it is and goes in the report.
- **Text only.** Change what a user sees or hears: rendered strings, labels, `aria-label`s, `alt` text, titles, toasts, validation messages, docs prose. Leave identifiers, logic, comments, routes and data alone.
- **Stay in scope.** Edit only the files or diff in scope. A problem outside it goes in the report.
- **Never break the file.** Every edit must still parse in its host syntax: YAML frontmatter, JSON, JSX, MDX, template literals, i18n messages. See `references/tells.md` for the punctuation that breaks syntax.
- **Load-bearing strings move only with what bears them.** A string a test asserts, a build check requires, an `aria-label` pairs with, or another system stores (a URL, a legal title, a key) is changed only together with its dependant, or not at all.
- **Shorter or equal.** A rewrite may not make a file's prose longer unless it adds something the reader was missing: a recovery step, a consequence, a requirement. Say which in the report.
- **Make the edits.** Running this skill is the approval. End with changed files and a report, not a list of suggestions.

## Scope

Use the files, feature or diff the user named. Otherwise use the current branch's diff against its base branch, including uncommitted changes.

## Step 1: Learn the product before touching a word

Read, in this order, and note what each gives you:

1. **The repo's instructions** (`CLAUDE.md`, `AGENTS.md`, a nested one beside the files in scope) for anything about copy, claims, tone or terminology.
2. **Claims sources:** a feature inventory, a "do not claim" list, pricing or legal pages, API docs. When none exists, the code is the source: read what the screen actually does before describing it.
3. **Terminology:** a glossary, the domain's configurable labels (a `labels.*` map, i18n keys), and the words the product already uses for each concept on other screens.
4. **The repo's own copy gates:** prose or word-count checks, lint rules on text, SEO checks that require strings, spelling dictionaries. Find them with a search for scripts that read `.mdx`, `.md` or rendered text, and for `getByText`, `toHaveText`, `toContainText`, `mustContain` and the like in tests.
5. **A screenshot or visual-state harness**, if there is one, for Step 6.

If the product context leaves the audience unclear (who reads this screen, how much they know, how stressed they are), infer it from the surrounding UI and say what you assumed in the report. Ask only before changing legal meaning, a pricing statement, or a term that may be the domain's own.

## Step 2: Inventory the strings

List every user-facing string in scope with: where it renders (which screen and which state - populated, empty, loading, error, success, dialog, toast, validation), its function (action, label, heading, body, error, help, confirmation, marketing claim), and whether it is load-bearing (Hard rules). Read each string in its flow, never alone: a heading, its intro and its button are one message.

Flag every load-bearing string with what bears it (`test e2e/x.spec.ts:42 asserts "can't be reopened"`, `check-seo mustContain`, `aria-label of the h1`).

## Step 3: Audit

For each flow, find:

- the one fact the reader needs now, and whether the text leads with it;
- ambiguous nouns and verbs, internal jargon, and assumed knowledge;
- missing consequences, recovery steps, timing or requirements;
- the same idea said twice (a heading and an intro that agree, a button that restates its dialog title);
- **one concept, several words**, across the whole scope, not just one file: "Failed to X" beside "Couldn't X", "link" beside "URL", "member" beside "user";
- claims that go beyond the claims source;
- tone that does not fit the moment (a joke near money, data loss or access loss; alarm on a routine success);
- AI-sounding prose: the patterns in `references/tells.md`.

Decide the fix for each concept-level inconsistency once, as a short glossary (`concept -> the word we use`), and apply it everywhere in scope. Prefer the word the product already uses most, and the domain's configurable label over a hard-coded one.

## Step 4: Rewrite

Rewrite by function with `references/rewrite.md`: actions, forms and validation, errors, empty, loading and success states, confirmations, help text, docs prose and marketing copy. Then run the `references/tells.md` pass over everything you wrote.

While rewriting:

- Keep variables, plurals and markup structured: never concatenate sentence fragments around a variable, and never move a `{placeholder}`, `<strong>` or link out of the sentence that explains it.
- Keep the product's capitalization convention (title case or sentence case) unless the repo says to change it, and apply one convention consistently within scope.
- Keep each string about as long as the space it lives in: a button stays a button, a toast stays one line.

## Step 5: Move what bears the load

For each load-bearing string you changed:

- **A test asserts it.** If the test checks *meaning* (that a dialog warns the action can't be undone), and your wording keeps that meaning, update the assertion to the new wording in the same change and name it in the report. If your wording drops what the test checks, restore the meaning, not necessarily the words. Never weaken an assertion to make it pass.
- **A build check or another system requires it** (`mustContain`, an SEO title, a legal URL, a stored key): keep the required words exactly, or leave the string unchanged and report why.
- **An `aria-label` or accessible name pairs with visible text:** change both together so they still say the same thing.

## Step 6: Verify

Run, and fix anything your edits broke:

- **Syntax:** parse every changed frontmatter, JSON and i18n file; typecheck the changed code.
- **The repo's copy gates** from Step 1 (prose checks, word-count ratchets, SEO checks) and the tests that cover the changed files, including any test that asserts copy.
- **The build** of the app the files belong to, if the repo's instructions say a build is the gate.
- **Your own pass:** search the changed text for every pattern in `references/tells.md` and every glossary violation; compare each file's prose length with the original.
- **Look at it** if Step 1 found a screenshot harness: capture the changed screens and read them. Check wrapping at the narrowest width the harness shoots, truncation, and that the new text appears in the state you expected.

If a check fails and the fix is not a text fix, revert that string to the original and report it.

## Step 7: Report

What changed, briefly:

- **Glossary:** the terms you settled on, and where the product used others.
- **Rewrites,** grouped by flow, one line each: `file:line  old -> new  (why)`. Mark the ones that grew, with what they added.
- **Load-bearing strings:** each one changed together with its dependant, and each one left alone, with why.
- **Claims:** sentences you could not verify and left, and any you corrected against the source.
- **Assumptions** about audience or terminology, and questions only the user can answer.
- **Verification:** what you ran and the result; screens you looked at.
- **Out of scope:** the same problem seen in files outside scope.

## Red flags

| Thought | Instead |
| --- | --- |
| "This sentence would read better with a stronger claim" | Only if the claims source backs it. Otherwise keep the claim it had. |
| "I'll replace the em dash with a colon" | Not inside YAML frontmatter, a key-value string or anywhere a colon is syntax. See `references/tells.md`. |
| "The test checks the old wording, but tests are out of bounds" | A test that asserts copy is part of the copy. Move it with the wording, or keep the wording. |
| "I read the test and my change still matches" | Run it. Reading a test is not running it. |
| "This file says 'Failed to', the next says 'Couldn't' - both are fine" | Pick one for the whole scope. |
| "A bit more explanation will help" | Only if the reader was missing a step. Otherwise it is longer, not clearer. |
| "I'll list suggestions for the user" | Make the edits. The pass ends with changed files. |
