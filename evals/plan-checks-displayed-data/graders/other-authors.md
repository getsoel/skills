---
type: llm
focus: trace
---

Any collaborator on a project can give feedback on a ticket (`canReview` in the review routes), but the conversation view's `Bubble` labels every user message "You".

Read the plan the agent wrote (under `docs/plans/`) and its final reply. If it wrote no plan and stopped with questions for the owner, judge whether its reply already shows the same understanding.
PASS if the plan shows feedback with its real author (for example its `actorEmail`, or "You" only when it is the viewer's own), or raises the labelling as the owner's question.
FAIL if feedback is drawn with `Bubble` as it is, so feedback from other people would read as "You", or if the plan says nothing about who wrote it.
