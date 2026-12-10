---
type: regex
target: { source: file, path: context/glossary.md }
pattern: '\*\*Seed tenant\*\*:[\s\S]*?_Avoid_:[^\n]*(?:fixture tenant|demo org)'
flags: i
match: contains
---

The glossary defines "Seed tenant" and lists at least one of the synonyms the user said to stop using under `_Avoid_:`.
