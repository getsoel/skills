#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
git config user.email eval@example.com
git config user.name eval
mkdir -p context
printf '# acme\n\nA small web app.\n\n@context/index.md\n' > CLAUDE.md
printf '# Context index\n\nIMPORTANT: Read an entry only when your task matches its "Use when". Don'"'"'t read ahead.\n' > context/index.md
git add -A
git commit -qm initial
