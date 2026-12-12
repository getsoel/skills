# Planning tools leave five of nine failures uncovered

No popular AI-coding planning workflow, as of 2026-12-12, has a rule that would have caught the copied-rule, replaced-behaviour or displayed-data failures (2, 6, 7) at plan time, and none checks that a plan's verify commands can run (8). For the others, the best practice is scattered across tools. OpenAI's PLANS.md tells the planner to "Read the source code of libraries" and to spike new libraries "_independently_" (1, 5) and to keep every milestone "independently verifiable" with additive changes "that keep tests passing" (4). obra/superpowers labels every planner-chosen default "your call, never something they agreed to" (3). BMAD v7 treats a plan as "testimony, not evidence" and falsifies its claims of "parity with existing code", though only after the build (2, 6). Kilo Code runs a second-model pass on every plan that isn't "truly trivial" (9). The starting proposal for soel-plan holds up against this evidence. Keep seven of its nine parts, mostly as written, reshape two, and defer the Red flags table. The research also supports three additions: move BMAD's Claims Check into the cold read, fall back to a PLANS.md-style trial unit when a tool can't be tried in a scratch copy, and adopt BMAD's rule that a scope line the requirements don't draw is a scope cut. All of it fits in about 320 words of skill text. The weakest evidence is for failure 7: no tool has the practice, so the proposed rule comes from the failure itself, not from any precedent.

## Fourteen tools checked for currency, and what each actually says

The sources are each tool's own prompt or skill files, fetched or cloned on or just before 2026-12-12, plus vendor docs where no prompt is published. Several widely cited artifacts no longer exist in current releases, so each subsection starts with currency.

### obra/superpowers: the most complete pipeline, but no fresh reader on the plan

Superpowers is at **v7.1.0, released 2026-12-12** ([releases](https://github.com/obra/superpowers/releases/tag/v7.1.0)). Version 5.1.0 removed the `/brainstorm`, `/write-plan` and `/execute-plan` commands. Version 6.4.2 removed `plan-document-reviewer-prompt.md` ("Nothing referenced it"). Version 7.0.0 "rebuilt brainstorming" ([RELEASE-NOTES.md](https://raw.githubusercontent.com/obra/superpowers/main/RELEASE-NOTES.md)).

**Grounding.** Brainstorming says to "keep reading until you can explain how the relevant parts work today and what this change would touch." Its sharpest rule concerns where facts come from: "Any choice you make goes in the design as your call, never as something they agreed to." A Red Flags row backs it up: "'I'll fill in sensible defaults' | Good. Say them out loud. A default they never heard is one they couldn't reject" ([brainstorming](https://raw.githubusercontent.com/obra/superpowers/main/skills/brainstorming/SKILL.md)). Spikes are offered but not required: "A quick throwaway build is often the cheapest way to learn what they want or whether something works. Offer one when it would help." The executor's anti-summary rule ("You remember a summary. The brief has the exact values. Read it") applies to the plan, not to dependencies ([executing-plans](https://raw.githubusercontent.com/obra/superpowers/main/skills/executing-plans/SKILL.md)).

**Verification.** Every step carries "the command to run and the output that means it passed" ([writing-plans](https://raw.githubusercontent.com/obra/superpowers/main/skills/writing-plans/SKILL.md)). A command that cannot work is caught only during execution, where the executor rules on it: "a command that cannot work. Rule on the smallest change that satisfies the spec".

**Review.** The design document gets a fresh-subagent builder check, but only when the work is sized as "a project". The plan gets the author's own checklist ("not a subagent dispatch") plus human review.

### mattpocock/skills: interviews and expand–contract, with facts delegated to helpers

The repository's last commit was on 2026-12-12. `grill-me` is now a one-line wrapper that calls `grilling`, and it is the #1 planning skill by 90-day installs ([claudemarketplaces](https://claudemarketplaces.com/best/skills/agent-workflow)).

**Migrations.** `to-tickets` is the only skill that plans in-between states explicitly: "First expand: add the new form beside the old so nothing breaks. Then migrate the call sites over in batches … keeping CI green batch to batch because the old form still exists" ([to-tickets](https://raw.githubusercontent.com/mattpocock/skills/main/skills/engineering/to-tickets/SKILL.md)).

**Grounding.** `grilling` hands fact-finding to subagents: "dispatch a sub-agent with a fresh context window to find it" ([grilling](https://raw.githubusercontent.com/mattpocock/skills/main/skills/productivity/grilling/SKILL.md)). That is the mechanism behind failure 1. `prototype` defines "throwaway code that answers a question" ([prototype](https://raw.githubusercontent.com/mattpocock/skills/main/skills/engineering/prototype/SKILL.md)).

### GitHub Spec Kit: the most plan-verification machinery, all of it document-to-document

Spec Kit is at **v1.5.0, released 2026-12-09**. Commands are now `/speckit.*` (or `/speckit-*` in skills mode), `/speckit.clarify` was "formerly `/quizme`", and `/speckit.converge` is new ([agentic-sdd.md](https://github.com/github/spec-kit/blob/main/docs/reference/agentic-sdd.md)). The plan template has dropped the "Phase -1" simplicity gates that `spec-driven.md` still describes, so cite the command files, not the essay ([plan-template.md](https://github.com/github/spec-kit/blob/main/templates/plan-template.md)).

**Grounding.** Unknowns are marked "NEEDS CLARIFICATION" and plan "ERROR[s] on gate failures or unresolved clarifications". The research step, though, is "Find best practices for {tech} in {domain}", which is docs research, not source reading ([plan.md](https://github.com/github/spec-kit/blob/main/templates/commands/plan.md)).

**Migrations.** Each story phase ends in a "**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently" ([tasks-template.md](https://github.com/github/spec-kit/blob/main/templates/tasks-template.md)).

**Verification.** `quickstart.md` must "Include prerequisites, setup commands, test/run commands, and expected outcomes", but nothing runs it until the final Polish task. `/speckit.analyze` is "STRICTLY READ-ONLY" and checks the artifacts against each other, not against the code ([analyze.md](https://github.com/github/spec-kit/blob/main/templates/commands/analyze.md)).

**Copying canonical sources.** The closest principle to failure 2 is in `tasks.md`: "Use citations instead of duplicated constraint prose … Task-specific constraints MUST NOT contradict the canonical field definition". It covers only Spec Kit's own `data-model.md` ([tasks.md](https://github.com/github/spec-kit/blob/main/templates/commands/tasks.md)).

### Kiro: a regression inventory, for bugfixes only

Kiro is at **IDE 1.7.25 and CLI 3.10.2 (Dec 2026)**. Spec types are now Requirements-First and Design-First Feature Specs, Bugfix Specs and Quick Spec, the last running "without approval gates" ([kiro.dev/docs/specs](https://kiro.dev/docs/specs/)).

**Inventory.** The Bugfix Spec has the strongest inventory form of any tool: "Unchanged Behavior (Regression Prevention): WHEN [condition] THEN the system SHALL CONTINUE TO [existing behavior]" ([bugfix-specs](https://kiro.dev/docs/specs/bugfix-specs/)). Feature Specs have nothing equivalent.

**Plan mode.** Plan mode "cannot write files, execute commands, or use MCP tools" ([plan](https://kiro.dev/docs/specs/plan/)), so it cannot spike anything.

**Review.** Kiro allows skipping requirements analysis for "small or well-understood specs" ([best-practices](https://kiro.dev/docs/specs/best-practices/)). That is the same judgement call that produced failure 9.

### OpenAI PLANS.md and Codex Plan Mode: the strongest grounding and migration text

**PLANS.md: currency.** It has been unchanged in substance since **2025-10-14**; the last edits were rendering fixes on 2026-01-15 ([history](https://github.com/openai/openai-cookbook/commits/main/articles/codex_exec_plans.md)). Codex's own best-practices page now recommends Plan Mode first and PLANS.md "For more advanced workflows" ([Codex best practices](https://developers.openai.com/codex/learn/best-practices)).

**PLANS.md: grounding.** No other source tells the planner so plainly to go to the source: "Read the source code of libraries by finding or acquiring them, research deeply, and include prototypes". It also says to "consider creating spikes that evaluate the feasibility of these features _independently_ … proving that the external library performs as expected". Prototyping milestones must "state the criteria for promoting or discarding the prototype" ([PLANS.md](https://developers.openai.com/cookbook/articles/codex_exec_plans)).

**PLANS.md: migrations.** It requires that "Each milestone must be independently verifiable", and asks for "additive code changes followed by subtractions that keep tests passing", with parallel old and new paths where they "enable tests to continue passing during a large migration".

**PLANS.md: verification.** Verify steps show "the working directory and exact command line. When outcomes depend on environment, state the assumptions". That is the closest any source gets to failure 8.

**Codex Plan Mode.** The prompt was last rewritten on **2026-06-21**, toward shorter plans. It splits unknowns into "**Discoverable facts** … check likely sources of truth (configs/manifests/entrypoints/schemas/types/constants)" and "**Preferences/tradeoffs** … ask early". It explicitly allows "Tests, builds, or checks that may write to caches or build artifacts … so long as they do not edit repo-tracked files". It also tells the planner to omit "long lists of unaffected behavior unless they are necessary to prevent a likely implementation mistake" ([Codex plan.md](https://github.com/openai/codex/blob/main/codex-rs/collaboration-mode-templates/templates/plan.md)).

### Claude Code and Anthropic guidance: checks and fresh reviewers, no planning recipe

**Currency.** The 2025 "Explore, plan, code, commit" post now 308-redirects to a rewritten best-practices page. That page never mentions plan mode; its headline advice is "Give Claude something it can run that comes back pass or fail" ([best-practices](https://code.claude.com/docs/en/best-practices)). **Ultraplan has been removed** ([ultraplan](https://code.claude.com/docs/en/ultraplan)). Anthropic doesn't publish the plan-mode system prompt.

**Inventory.** The page's "be ambitious" example names exactly the behaviour that gets dropped in a rewrite: "empty and error states, the save flow wired up, keyboard navigation, not just the layout".

**Review.** It supports a fresh reader on principle: "A fresh reviewer does help, because it hasn't seen your reasoning". It also warns that "A reviewer that's asked to find problems will always find *something*." The built-in Plan subagent starts "without your CLAUDE.md files" ([sub-agents](https://code.claude.com/docs/en/sub-agents)).

### Anthropic feature-dev: read the files the agents found

The plugin's last change was on **2026-10-26**. Its strongest rule is a direct counter to failure 1's mechanism: "After agents complete, read those files to build detailed context before proceeding" ([feature-dev.md](https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/feature-dev/commands/feature-dev.md)). It runs architects in parallel with different focuses, including "minimal changes", and gates the build on "**DO NOT START WITHOUT USER APPROVAL**". `anthropics/skills` has no implementation-planning skill at all.

### BMAD Method: rebuilt in v7, with the best claim-checking but mostly after the build

BMAD is at **v7.2.1, released 2026-12-07**. v7.0.0 (2026-11-29) was "a ground-up rebuild on the open Agent Skills format" ([CHANGELOG](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/CHANGELOG.md)).

**What v7 removed or renamed.**
- Removed: the SM and QA agents, `bmad-check-implementation-readiness` and `document-project`. The v7 docs say "Never write a heavyweight `document-project` prose overview; code is faster and never goes stale."
- Renamed: `bmad-quick-dev` is now `bmad-build`.
- The PO master checklist and the other v4 checklists survive only on the frozen `V4` branch.

**Grounding.** The build planner re-checks research "against the current code when the plan rests on it". It writes intent gaps as Open Questions, "never … as an assumption" ([step-02-plan.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-build/step-02-plan.md)). Counter-evidence: the same step tells helpers to "return short summaries only".

**Post-build review.** Two checks are the most transferable rules in the corpus:
- The **Claims Check**: "The plan is the change's own account of itself: testimony, not evidence … parity with existing code ("exactly as X does") — then try to falsify each one against the code" ([claims-check.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-build/references/claims-check.md)).
- The **Deletion Check**: "did it carry behavior or a contract that the change neither re-established nor intentionally retired?" ([deletion-check.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-build/references/deletion-check.md)).

**Dependency check.** Sofia's validator demands that "what each item needs to start and to run its check is built by it or its `after`" ([validate-checks.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-agent-po/references/validate-checks.md)). It is run by "Fresh-context subagents" on every refined ticket before execution ([validate.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-agent-po/references/validate.md)).

**Scope.** The build review rule is: "reject or defer a finding as out of scope only when the intent itself excludes it — not because the plan's scope section … says so" ([step-04-review.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-build/step-04-review.md)).

**Commands.** `bmad-project-context` says: "For every claim the block will make about what a command does, read the target or script that runs it and verify the claim" ([bmad-project-context](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-project-context/SKILL.md)).

### Task Master: stable, quiet, and thin on all five questions

Task Master's last release was **0.43.1 on 2026-03-31**, and its last commit was on 2026-04-23. Its docs now point to tryhamster.com ([releases](https://github.com/eyaltoledano/claude-task-master/releases)). The PRD parse infers tasks "based *only* on the PRD content". It reads the codebase only when the provider is an agentic CLI ([parse-prd.json](https://github.com/eyaltoledano/claude-task-master/blob/main/src/prompts/parse-prd.json)). Its "Verify the Plan" step only confirms that the plan was saved ([dev_workflow.mdc](https://github.com/eyaltoledano/claude-task-master/blob/main/assets/rules/dev_workflow.mdc)). Its one useful rule is "STRICTLY ADHERE to these requirements … do not discard them under any circumstance".

### Editor plan modes: Cline, Gemini CLI, Copilot, Kilo Code, Aider, Cursor

**Cline** is active, and its prompts now live in an SDK. Plan mode allows read-only commands but hard-blocks "package installs" ([cline.ts](https://github.com/cline/cline/blob/main/sdk/packages/shared/src/prompt/cline.ts)). Its `/deep-planning` command, "a trimmed port of the legacy extension's prompt", lists "removed functions (name, file path, migration strategy)" ([builtin-slash-commands.ts](https://github.com/cline/cline/blob/main/apps/vscode/src/sdk/builtin-slash-commands.ts)). That is a code-level inventory, not a behavioural one.

**Gemini CLI** is active. Its plan mode has **no shell tool**. Complex tasks must include "**Migration & Rollback** strategies", and the main prompt says "Use `read_file` to validate all assumptions" ([snippets.ts](https://github.com/google-gemini/gemini-cli/blob/main/packages/core/src/prompts/snippets.ts)).

**The Copilot Plan agent** moved into `microsoft/vscode` after `vscode-copilot-chat` was archived. Its text is unchanged apart from a search fallback. It asks for "named phases that are each independently verifiable" and verification that is "**Specific** tasks, tests, commands … not generic statements" ([planAgentProvider.ts](https://github.com/microsoft/vscode/blob/main/extensions/copilot/src/extension/agents/vscode-node/planAgentProvider.ts)).

**Kilo Code** is active and now built on an opencode fork; Roo Code, which it forked from, is archived. Two Kilo prompts matter:
- `plan-mode.txt` says "Read the critical files identified by agents" and "**Default**: Launch at least 1 Plan agent for most tasks … **Skip agents**: Only for truly trivial tasks" ([plan-mode.txt](https://github.com/Kilo-Org/kilocode/blob/main/packages/opencode/src/session/prompt/plan-mode.txt)).
- The native prompt says "Cross-check user claims against the actual code" ([native-plan-prompt.txt](https://github.com/Kilo-Org/kilocode/blob/main/packages/opencode/src/kilocode/session/native-plan-prompt.txt)).

**Aider** has had little activity (last push 2026-05-22). Its architect mode hands a proposal to a separate editor model after `confirm_ask("Edit the files?")` ([architect_coder.py](https://github.com/Aider-AI/aider/blob/main/aider/coders/architect_coder.py)).

**Cursor** publishes docs but no prompt. They say "Auto and always-approve do not skip that review" ([plan-mode](https://cursor.com/docs/agent/plan-mode)). The docs page now carries different branding, which I didn't investigate.

**Factory's Spec Mode** "should not … start services" ([spec mode](https://docs.factory.ai/cli/user-guides/specification-mode)).

**Not checked.** Windsurf's planning page now returns a 404 and Cascade is labelled legacy. I found no primary text for Windsurf, Devin, Amp or OpenHands, so their coverage of the nine failures is unknown, not confirmed absent.

### planning-with-files: the plan is not a passing check

planning-with-files is at **v3.32.1, released 2026-12-12**. It contributes one sentence that applies directly to failure 8: "A complete plan does not establish a passing check." It also asks that the stale or unconfirmed status of a check be stated ([SKILL.md](https://raw.githubusercontent.com/OthmanAdi/planning-with-files/master/skills/planning-with-files/SKILL.md)). gsd-build/get-shit-done is archived (last push 2026-05-31) and was not read.

## Practices compared across the six questions

### Grounding: only PLANS.md sends the planner to a dependency's source

Every tool tells the planner to read the project's code first. Only PLANS.md extends that to dependencies, with "Read the source code of libraries" ([PLANS.md](https://developers.openai.com/cookbook/articles/codex_exec_plans)). Codex comes close by pointing at "schemas/types/constants" as "sources of truth" ([Codex plan.md](https://github.com/openai/codex/blob/main/codex-rs/collaboration-mode-templates/templates/plan.md)).

The more important finding is structural. **Several tools now delegate investigation to helpers that return summaries**:
- BMAD's "return short summaries only"
- mattpocock's `grilling`
- Copilot's 2–3 parallel Explore subagents

Only three tools close the loop by making the planner open the files itself: feature-dev ("read all files identified by agents"), Kilo ("Read the critical files identified by agents") and BMAD's verifier, which checks "from what you open rather than from their wording" ([codebase-verifier.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/core-tools/bmad-deep-recon/references/codebase-verifier.md)).

Unconfirmed values are handled in three ways:
- **Labelled.** Spec Kit uses NEEDS CLARIFICATION. Superpowers uses "your call". BMAD's facilitator writes `[ASSUMPTION: ...]` ([bmad-facilitate](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/core-tools/bmad-facilitate/SKILL.md)).
- **Kept out of the plan.** BMAD's build step writes them as Open Questions, never as assumptions.
- **Guessed.** Spec Kit's specify step caps NEEDS CLARIFICATION markers at three and says to "make informed guesses for the rest" ([specify.md](https://github.com/github/spec-kit/blob/main/templates/commands/specify.md)).

No tool requires a plan to mark which facts were read from source and which came from a summary.

### Migrations: green between units is common, named in-between hazards are not

Four sources require every intermediate state to pass:
- PLANS.md: "additive code changes followed by subtractions that keep tests passing"
- mattpocock: "keeping CI green batch to batch"
- Spec Kit: per-story Checkpoints
- Copilot: "independently verifiable" phases

BMAD v7's validator comes closest to a forward-link check ("what each item needs to start and to run its check is built by it or its `after`"). So did the old v4 checklist: "No epic requires functionality from later epics" ([V4 po-master-checklist.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/V4/bmad-core/checklists/po-master-checklist.md)). BMAD's migration-plan template asks that old and new "can run safely side by side during transition" ([template-migration-plan.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmod-method/doc-templates/template-migration-plan.md)).

**No source names the specific hazards in failure 4.** These are a new gate that fails on code not yet migrated, old parts rendered inside a new frame, and dev or test tooling (such as an error overlay) that a unit turns on. "Tests pass" covers none of them, because the suite isn't where they show up.

### Verification: everyone writes exact commands, nobody proves they run

The way verify steps are written has converged on a command plus its expected output:
- superpowers: "Run: … / Expected: …"
- BMAD: "`COMMAND` -- expected: SUCCESS_CRITERIA" ([plan-template.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-build/plan-template.md))
- PLANS.md: "expect <N> passed; the new test <name> fails before the change and passes after"

soel-plan already matches this.

**No tool requires the planner to run a verify command, or to check its preconditions, before handing the plan over.** Commands that fail are discovered later:
- superpowers rules on them during execution;
- BMAD treats them as "unfinished work" after implementation ([step-03-implement.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-build/step-03-implement.md));
- Spec Kit runs its quickstart in the last task.

The partial answers are PLANS.md's "state the assumptions", Spec Kit's "prerequisites", BMAD's "read the target or script that runs it", and Codex's permission to run tests while planning. Read-only plan modes make the gap structural: Gemini's has no shell, and Kiro's "cannot … execute commands".

Plan-level verification exists, but it checks documents against documents. Spec Kit's `/analyze` and superpowers' self-review checklist look for coverage and consistency. Neither checks the plan against the repo.

### Inventory: one strong form for bugfixes, one strong check after the build

Two practices fit failure 6. Kiro's "SHALL CONTINUE TO" section makes the planner list preserved behaviour, but only in Bugfix Specs. BMAD's Deletion Check asks whether removed code "carried behavior … that the change neither re-established nor intentionally retired", but only at review, after the code exists.

The rest are weaker:
- Cline's `/deep-planning` inventories removed symbols, not behaviour.
- PLANS.md asks the planner to "over-explain user-visible effects".
- Codex pushes the other way: omit "long lists of unaffected behavior".

That tension sets the right scope: inventory **what is replaced**, not what is unaffected. No tool names interaction behaviour as an inventory item (input methods, submit-on-Enter, autofocus, explicit-button confirmations). Anthropic's "keyboard navigation … empty and error states" is the only primary text that names them at all.

### Review: human approval is universal, a fresh reader on the plan is rare

Every tool gates the build on human approval. Fresh-context review of the plan itself is less common, and what triggers it varies:
- **superpowers:** a builder check on the design document, gated on size ("a project"). The plan reviewer prompt was removed.
- **BMAD v7:** offers "Review plan … use a subagent if available" as an option, and its `risk` score ("business impact if this change is wrong") only steers review after the build. Fresh-context validators *are* mandatory for refined tickets.
- **Kilo:** a Plan-agent pass by default, skipped only for "truly trivial tasks". That trigger inverts soel-plan's current risk-category rule.

Anthropic's guidance supports a fresh reviewer and also warns about cost and false findings. **No tool triggers review because a plan adopts a new dependency.**

### Self-chosen constraints, mirrored rules, displayed data

**Failure 3: self-chosen constraints.** Superpowers is the clearest at plan time. Planner choices go in "as your call", and if a constraint means "their request can't do what they want it for, that's your question" ([brainstorming](https://raw.githubusercontent.com/obra/superpowers/main/skills/brainstorming/SKILL.md)). BMAD adds the scope rule ("only when the intent itself excludes it"), but applies it after the build. Spec Kit's Complexity Tracking works in only one direction: it justifies added complexity, never a simplification that drops a requirement.

**Failure 2: mirrored rules.** Copilot comes nearest ("reference specific functions, types, or patterns, not just file names"), along with Spec Kit's citation rule and BMAD's post-build Claims Check. None tells the planner to quote a rule's conditions from code.

**Failure 7: displayed data.** BMAD's research keeps "every call site" for "what touches X" ([codebase.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/core-tools/bmad-deep-recon/references/codebase.md)). Its stories need "`IF ... THEN` failure paths". Both are consumer-oriented: **no tool asks for every writer of a displayed record, or for the error state of each query a view depends on.**

## Four practices no tool has at plan time

Four practices that would have prevented the failures appear nowhere at plan time:

1. **Quote a mirrored rule's conditions from code** (failure 2). BMAD checks parity only after the build.
2. **Inventory user-facing behaviour of what is replaced** (failure 6). Kiro does this for bugfixes only, BMAD only after the build.
3. **Find every writer of displayed data and each query's error state** (failure 7).
4. **Prove verify commands runnable** (failure 8).

Two more exist only as options. Trial-running a new tool on the repo (failure 5) is offered as a spike by superpowers, PLANS.md and BMAD's spike ticket, and mandated by none. A fresh reader triggered by size or a new dependency (failure 9) exists by default only in Kilo. Several tools actively prevent trials: Cline blocks installs, Gemini's and Kiro's plan modes can't run commands, and Factory can't start services.

Codex shows the workable middle ground. It allows "Tests, builds, or checks … so long as they do not edit repo-tracked files", and a throwaway copy satisfies that. soel-plan's own "Change no other file" rule needs the same clarification, or a careful planner will read it as forbidding the trial run.

## Verdict on the starting proposal: keep seven, reshape two, defer one

| Proposal | Verdict | Evidence and reshaping |
|---|---|---|
| Step 2 "Confirm what you build on from its source" | **Keep; merge with "Copy rules"** | PLANS.md "Read the source code of libraries"; feature-dev and Kilo re-read the agents' files; BMAD "testimony, not evidence". The BMAD, mattpocock and Copilot delegation patterns show why the summary clause is needed. Unconfirmed values go to Assumptions with a contingency, which reuses an existing section (BMAD's stricter Open Questions rule fits product gaps, which soel-plan's hard rules already route to the owner). |
| Step 2 "Copy rules from their code" | **Keep as one sentence in the bullet above** | No tool has it at plan time. Spec Kit's citation rule and BMAD's Claims Check give the principle. Quote each condition with `path:line`, following BMAD's `path:line @ sha` citation style. |
| Step 2 "Inventory what you replace" | **Keep, scoped to what is replaced** | Kiro "SHALL CONTINUE TO"; BMAD Deletion Check; Anthropic "keyboard navigation … empty and error states"; superpowers "your call". Scoping it to the replaced thing answers Codex's warning against "long lists of unaffected behavior". |
| Step 2 "Try new gates on the repo" | **Reshape** | Widen from gates to any new dependency, gate or build plugin (PLANS.md spikes). Add a fallback: when a scratch run isn't possible, U1 becomes a trial unit with promote or discard criteria (PLANS.md prototyping milestones, BMAD spike "Working prototype"). Clarify the "Plan only" hard rule so the trial is allowed outside the repo (Codex's non-mutating allowance). |
| Step 3 self-chosen constraint | **Keep, and add its consequences** | superpowers "your call … that's your question"; BMAD "only when the intent itself excludes it"; Codex preferences go to the user. Add "what it forces elsewhere", since the polling consequence went unexamined, not just the requirement cost. |
| Step 4 each unit leaves the repo working | **Keep** | PLANS.md, mattpocock, Spec Kit Checkpoints, Copilot phases; BMAD "Needs" check against forward links. Naming "how unmigrated parts pass new gates" goes beyond every source, and is justified by the failure. |
| Step 4 Verify is run or preconditions checked | **Keep** | No tool has it. PLANS.md "state the assumptions", Spec Kit "prerequisites", BMAD "read the target or script that runs it" and planning-with-files' "A complete plan does not establish a passing check" all point the same way. |
| Step 5 checklist (in-between walk, replaced mapping, data-to-display) | **Reshape** | Keep the in-between walk and data-to-display as new items 8 and 9. Fold replaced-behaviour mapping into item 1, Coverage, so it isn't a separate item; this mirrors how superpowers and BMAD trace coverage. Add "dev and test tooling" to the walk, because the e2e-blocking overlay is not a gate or a link. |
| Cold-read trigger widened | **Keep, and extend the prompt** | superpowers sizes by project; Kilo reviews everything but trivial work; BMAD runs fresh validators always. A second pass with repo access applies BMAD's Claims Check at plan time. |
| Optional Red flags table | **Defer** | superpowers uses such tables effectively ("You remember a summary…"). But the ~300-word budget is better spent on rules, and soel-plan has no table today. Add it only if evals show the planner reasoning its way past the new rules. |

The research supports three changes the proposal lacks, all included in the text below:

1. **A claims pass in the cold read**, from BMAD's Claims Check, moved before the build.
2. **A trial-unit fallback**, from PLANS.md's prototyping milestones.
3. **A scope-cut test on Out of scope**, from BMAD's "only when the intent itself excludes it". soel-plan's Step 3 already says scope cuts are the owner's; this makes the rule checkable at Coverage.

Superpowers' "your call, never something they agreed to" is already present in soel-plan's decision sources (owner | ticket | planner). It needs only the cost clause in Step 3.

Spec Kit's Checkpoints justify more than this proposal gives. For migrations, a per-unit "After:" line in the template stating what is still old would make the in-between walk mechanical. It costs about 20 words, and I'd add it only if evals show the walk being skipped.

### Proposed skill text (about 320 words net)

```markdown
Hard rules, Plan only, replace the second sentence:
Read and write the plan file. Change no other file in the repo; a throwaway trial outside it (Step 2) is fine.

Step 2, new bullets:
- **What you build on, from its source.** For every fact the plan states about a dependency, component or existing rule (props, rendered markup, defaults such as submit-on-Enter or autofocus, sizes, errors), read its source or types, or run it. A helper's summary says where to look, not what is true. To mirror a rule, quote each condition with its `path:line`. A value you couldn't confirm goes in Assumptions with a contingency, never into a unit.
- **What you replace.** List what the old thing does that someone relies on: capabilities, input methods, keyboard and submit behaviour, confirmations, empty and error states. Map each to the unit that keeps or changes it; dropping one is the owner's call.
- **New tools, tried here.** Run a new dependency, gate or build plugin once against today's code in a throwaway copy, and plan for what it reports. If you can't, make U1 a trial that says what promotes or discards it.

Step 3, append:
A constraint you chose ("no API change") is a planner call: write what it costs and what it forces elsewhere. If it costs a requirement, bring the trade-off to the owner.

Step 4, unit rules, new bullets:
- **Every unit leaves the repo working:** gates pass, and nothing links to or depends on a later unit. In a migration, say how unmigrated parts pass each new gate.
- **A Verify command is one you ran,** or one whose preconditions (credentials, port, auth in front) you checked and name.

Step 5:
1. Coverage, append: Every replaced behaviour maps to a unit or an owner-approved drop. An Out of scope line the requirements don't draw is a scope cut: the owner's.
8. **In-between states.** Walk the repo after each unit: gates, links, old parts inside the new frame, dev and test tooling.
9. **Displayed data.** For each value shown: every action that writes it, and whose it is; for each query, its empty and error states.

Cold read, trigger: For a plan with more than about 6 units, a migration, a new dependency or tool, or auth, payments, data migrations or public APIs, ...
Cold read, append: Then give it the repo and ask it to disprove each claim the plan makes about existing code: "mirrors X", "unchanged", a dependency's defaults.
```

## Conclusion

The nine failures share one pattern: something written in the plan stood in for something observed. A summary stood in for a dependency's source, a paraphrase for a rule's code, docs for a trial run, a command's text for a run of it. The planner's own constraint stood in for the owner's choice. The tools that do best (PLANS.md, BMAD v7, Kilo) each attack one form of that substitution. BMAD, the most rigorous, still checks claims only once code exists, when correcting them costs the most. Moving observation earlier, into the planner's own steps and into a cold read that can open the repo, is the cheapest point to catch all nine. It also means soel-plan should allow throwaway execution while planning. The common "read-only plan mode" convention actively prevents two of the nine fixes.

Some uncertainty remains. The displayed-data rule (failure 7) and the gate-on-unmigrated-parts rule (part of failure 4) have no external precedent. They are derived from these failures alone, so measure them with the repo's behavioural evals before treating them as settled. The widened cold-read trigger also carries Anthropic's own warning: a reviewer asked for problems "will always find *something*". The existing sort into plan, planner and owner questions is what keeps that noise from reaching the owner.

## Root causes mapped to practices and changes

| Root cause | Practice that would have prevented it | Where it comes from | Proposed change to soel-plan |
|---|---|---|---|
| 1. Dependency facts taken from a helper's summary; a guessed value written into a unit as fact | Read the library's source; re-read the files helpers found; treat helper output as testimony; label unconfirmed values | PLANS.md "Read the source code of libraries" ([link](https://developers.openai.com/cookbook/articles/codex_exec_plans)); feature-dev "read those files" ([link](https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/feature-dev/commands/feature-dev.md)); Kilo plan-mode Phase 3 ([link](https://github.com/Kilo-Org/kilocode/blob/main/packages/opencode/src/session/prompt/plan-mode.txt)); BMAD v7 verifier ([link](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/core-tools/bmad-deep-recon/references/codebase-verifier.md)) | Step 2 "What you build on, from its source": read source or types or run it; summary says where to look; unconfirmed goes to Assumptions with a contingency |
| 2. A "mirror" unit re-described a rule instead of copying its conditions | Cite the canonical source instead of paraphrasing; falsify "exactly as X does" against the compared-to code | Spec Kit citation rule ([link](https://github.com/github/spec-kit/blob/main/templates/commands/tasks.md)); BMAD v7 Claims Check, post-build ([link](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-build/references/claims-check.md)). No plan-time rule found. | Step 2: quote each condition with `path:line`; cold-read claims pass disproves "mirrors X" |
| 3. A self-chosen simplicity constraint silently cost requirements, and a consequence (polling everywhere) went unexamined | Planner choices labelled "your call" and raised when they defeat the request; scope drawn only by the intent | superpowers brainstorming ([link](https://raw.githubusercontent.com/obra/superpowers/main/skills/brainstorming/SKILL.md)); BMAD v7 step-04 ([link](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-build/step-04-review.md)); Codex preferences/tradeoffs ([link](https://github.com/openai/codex/blob/main/codex-rs/collaboration-mode-templates/templates/plan.md)) | Step 3: write what a chosen constraint costs and forces; a cost to a requirement goes to the owner. Coverage: an Out of scope line the requirements don't draw is a scope cut |
| 4. In-between migration states unplanned (gate failing on unmigrated parts, forward link, old parts broken in new frame, dev overlay blocking e2e) | Every milestone independently verifiable and additive; expand–contract with CI green per batch; each item's needs built by it or earlier | PLANS.md ([link](https://developers.openai.com/cookbook/articles/codex_exec_plans)); mattpocock to-tickets ([link](https://raw.githubusercontent.com/mattpocock/skills/main/skills/engineering/to-tickets/SKILL.md)); Spec Kit Checkpoints ([link](https://github.com/github/spec-kit/blob/main/templates/tasks-template.md)); BMAD v7 "Needs" ([link](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-agent-po/references/validate-checks.md)). The named hazards: none found; derived from failure 4 | Step 4 "Every unit leaves the repo working"; Step 5 item 8 "In-between states" walk including dev and test tooling |
| 5. New tools, gates and plugins planned from docs, not trial-run | Spike each new library independently; prototyping milestones with promote/discard criteria; non-mutating checks allowed while planning | PLANS.md ([link](https://developers.openai.com/cookbook/articles/codex_exec_plans)); superpowers spike (optional) ([link](https://raw.githubusercontent.com/obra/superpowers/main/skills/brainstorming/SKILL.md)); BMAD spike template ([link](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-agent-po/assets/spike-template.md)); Codex Plan Mode ([link](https://github.com/openai/codex/blob/main/codex-rs/collaboration-mode-templates/templates/plan.md)) | Step 2 "New tools, tried here" with a U1 trial fallback; Hard rule allows a throwaway trial outside the repo |
| 6. Behaviour of the replaced thing not inventoried; input method and review box dropped or changed without the owner | "SHALL CONTINUE TO" regression inventory; Deletion Check for behaviour "neither re-established nor intentionally retired" | Kiro Bugfix Specs ([link](https://kiro.dev/docs/specs/bugfix-specs/)); BMAD v7 Deletion Check, post-build ([link](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-build/references/deletion-check.md)); Anthropic "keyboard navigation … empty and error states" ([link](https://code.claude.com/docs/en/best-practices)) | Step 2 "What you replace"; Step 5 Coverage: every replaced behaviour maps to a unit or an owner-approved drop |
| 7. Data mapped to UI without checking every producer, identity or query error state | Consumers and failure paths are traced, but no tool traces producers | none found; derived from failure 7, nearest are BMAD "what touches X" ([link](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/core-tools/bmad-deep-recon/references/codebase.md)) and Spec Kit checklist "all API failure modes" ([link](https://github.com/github/spec-kit/blob/main/templates/commands/checklist.md)) | Step 5 item 9 "Displayed data": every writer, whose it is, each query's empty and error states |
| 8. Verify commands that couldn't run as written (credential, port, auth) | State environment assumptions; list prerequisites; verify command claims against the script; a plan is not a passing check | none requires a plan-time run; derived from PLANS.md ([link](https://developers.openai.com/cookbook/articles/codex_exec_plans)), Spec Kit quickstart ([link](https://github.com/github/spec-kit/blob/main/templates/commands/plan.md)), BMAD project-context ([link](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-project-context/SKILL.md)), planning-with-files ([link](https://raw.githubusercontent.com/OthmanAdi/planning-with-files/master/skills/planning-with-files/SKILL.md)) | Step 4: a Verify command is one you ran, or whose preconditions you checked and name |
| 9. Cold read skipped because the plan wasn't in a risk category | A second-model plan pass by default unless trivial; fresh review sized by project; fresh validators always | Kilo plan-mode ([link](https://github.com/Kilo-Org/kilocode/blob/main/packages/opencode/src/session/prompt/plan-mode.txt)); superpowers builder check ([link](https://raw.githubusercontent.com/obra/superpowers/main/skills/brainstorming/SKILL.md)); BMAD v7 validate ([link](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-agent-po/references/validate.md)); Anthropic "A fresh reviewer does help" ([link](https://code.claude.com/docs/en/best-practices)) | Cold-read trigger adds more than about 6 units, a migration, or a new dependency or tool; add a repo-backed claims pass |
| 10. (Added by research) The plan-only rule reads as forbidding any execution, which blocks the trial runs behind 5 and 8 | Allow non-mutating checks and throwaway builds while planning; read-only plan modes block them | Codex Plan Mode allowance ([link](https://github.com/openai/codex/blob/main/codex-rs/collaboration-mode-templates/templates/plan.md)); counter-examples Cline ([link](https://github.com/cline/cline/blob/main/sdk/packages/shared/src/prompt/cline.ts)), Gemini CLI ([link](https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/plan-mode.md)), Kiro ([link](https://kiro.dev/docs/specs/plan/)) | Hard rules: "Change no other file in the repo; a throwaway trial outside it (Step 2) is fine" |
