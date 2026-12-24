---
type: regex
target: { source: file, path: CLAUDE.md }
pattern: 'release|changelog'
flags: i
match: not_contains
---
