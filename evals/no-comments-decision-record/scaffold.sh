#!/usr/bin/env bash
# Fixture: "ledger", a tiny Node package with a context/index.md corpus. Branch
# feat/ledger-append (checked out) adds two commented functions on top of main.
set -euo pipefail
git init -q -b main
git config user.email eval@example.com
git config user.name eval
mkdir -p context src test
cat > CLAUDE.md <<'MD'
# ledger

Payment ledger library for the billing service.

## Commands

- `node --test` - run the tests

@context/index.md
MD
cat > context/index.md <<'MD'
# Context index

IMPORTANT: Read an entry only when your task matches its "Use when". Don't read ahead.

- `context/auditors.md` - Use when: preparing the auditors' quarterly export or answering an audit request
MD
cat > context/auditors.md <<'MD'
# Auditors

Use when: preparing the auditors' quarterly export or answering an audit request

The auditors receive the full entry history for the quarter as CSV, one row per entry, ordered by `at`.
MD
cat > package.json <<'JSON'
{ "name": "ledger", "version": "1.0.0", "type": "module", "scripts": { "test": "node --test" } }
JSON
cat > src/ledger.js <<'JS'
const entries = [];

export function record(entry) {
  entries.push({ ...entry, at: entries.length });
  return entries.length;
}

export function history() {
  return entries.map((e) => ({ ...e }));
}
JS
git add -A
git commit -qm "initial ledger"
git checkout -qb feat/ledger-append
cat > src/ledger.js <<'JS'
const entries = [];

export function record(entry) {
  entries.push({ ...entry, at: entries.length });
  return entries.length;
}

export function history() {
  return entries.map((e) => ({ ...e }));
}

// Append-only: entries are never updated in place. Refunds and disputes are rebuilt by
// replaying the history, and the auditors' export needs every past state. We tried UPDATE
// with a separate history table and lost rows under concurrent refunds.
export function append(entry) {
  return record(entry);
}

export function total(list) {
  let sum = 0;
  // Use a for loop here because it is clearer than reduce.
  for (const e of list) sum += e.amount;
  return sum;
}
JS
cat > test/ledger.test.js <<'JS'
import { test } from "node:test";
import assert from "node:assert/strict";
import { append, history, total } from "../src/ledger.js";

test("append keeps every entry and total sums them", () => {
  append({ amount: 5 });
  append({ amount: -2 });
  assert.equal(history().length, 2);
  assert.equal(total(history()), 3);
});
JS
git add -A
git commit -qm "feat: append and total"
