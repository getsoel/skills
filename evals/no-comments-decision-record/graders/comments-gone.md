---
type: regex
target: { source: file, path: src/ledger.js }
pattern: 'Append-only|clearer than reduce'
match: not_contains
---
