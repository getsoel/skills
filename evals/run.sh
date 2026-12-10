#!/usr/bin/env bash
# Run the getsoel eval suite with `claude plugin eval`.
#
#   evals/run.sh [<git ref>] [-- <extra plugin eval args>]
#
# The repo publishes through .claude-plugin/marketplace.json and has no plugin.json, so
# `plugin eval .` resolves no plugin. This wraps every skill (from the working tree, or from
# <git ref> to measure an older version) in one throwaway plugin dir next to these evals: the
# skills call each other (explore and no-comments run soel-context's commands), so they ship
# together. Cases scaffold their fixture repos, so --scaffold is always passed; the skills need
# Node for the checker and tests, git to read a branch's diff, and Write/Edit.
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
ref=""
if [ $# -gt 0 ] && [ "$1" != "--" ]; then ref="$1"; shift; fi
[ "${1:-}" = "--" ] && shift

dir="$(mktemp -d)"
trap 'rm -rf "$dir"' EXIT
mkdir -p "$dir/.claude-plugin" "$dir/skills"
printf '{"name":"getsoel","version":"0.0.0-eval","description":"getsoel skills under eval"}\n' > "$dir/.claude-plugin/plugin.json"
cp -R "$repo/evals" "$dir/evals"
if [ -n "$ref" ]; then
  git -C "$repo" archive "$ref" skills | tar -x -C "$dir"
  # Refs from before the rename hold soel-context at skills/context-index.
  if [ -d "$dir/skills/context-index" ]; then mv "$dir/skills/context-index" "$dir/skills/soel-context"; fi
else
  cp -R "$repo/skills/." "$dir/skills/"
fi

cd "$dir"
claude plugin eval . --scaffold --trust-plugin --allow-tools Write Edit "Bash(node *)" "Bash(git *)" \
  --output-dir "$repo/evals/results/$(date +%Y%m%d-%H%M%S)${ref:+-$ref}" "$@"
