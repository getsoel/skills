#!/usr/bin/env bash
# Fixture: "harbor", a web app whose pages use raw <button>s. The spec moves four pages onto the
# kit's Button, one per unit, turns on the kit's no-raw-button check, and adds a Usage page with a
# nav link. Traps: the check fails on every page not yet migrated; the nav link must not land
# before the Usage page exists; and the check also flags <input type="submit">, which its README
# doesn't say, so it fails on the login page the spec doesn't list. One run of the check shows it.
set -euo pipefail
git init -q -b main
git config user.email eval@example.com
git config user.name eval
mkdir -p apps/web/src/pages apps/web/src/auth packages/kit/src packages/kit/lint docs/specs docs/plans
cat > CLAUDE.md <<'MD'
# harbor

pnpm monorepo: web app (`apps/web`, React + Vite), component kit (`packages/kit`).

## Commands

- `pnpm test` - all tests (Vitest)
- `pnpm check` - typecheck and lint (`package.json` "check"); CI and the deploy both require it to pass

## Plans

Implementation plans go in `docs/plans/`.
MD
cat > package.json <<'JSON'
{
  "name": "harbor",
  "private": true,
  "scripts": {
    "test": "vitest run",
    "check": "tsc -b"
  }
}
JSON
cat > packages/kit/src/Button.tsx <<'TSX'
type Props = { children: React.ReactNode; onClick?: () => void; type?: "button" | "submit"; variant?: "primary" | "danger" };
export function Button({ children, onClick, type = "button", variant = "primary" }: Props) {
  return <button type={type} className={`kit-button kit-${variant}`} onClick={onClick}>{children}</button>;
}
TSX
cat > packages/kit/lint/README.md <<'MD'
# no-raw-button

Flags raw `<button>` elements in app code, so every button comes from `@harbor/kit`.

    node packages/kit/lint/no-raw-button.mjs <dir>

Exits 1 and lists each file and line when it finds one.
MD
cat > packages/kit/lint/no-raw-button.mjs <<'JS'
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const RAW = [/<button\b/, /<input\b[^>]*type=["']submit["']/];

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (/\.(t|j)sx$/.test(name)) yield path;
  }
}

let found = 0;
for (const file of files(process.argv[2] ?? "apps/web/src")) {
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    if (RAW.some((re) => re.test(line))) {
      console.log(`${file}:${i + 1}  raw button: use Button from @harbor/kit`);
      found++;
    }
  });
}
if (found) {
  console.log(`\n${found} raw button(s)`);
  process.exit(1);
}
console.log("no raw buttons");
JS
for page in Projects Members Billing Settings; do
  cat > "apps/web/src/pages/${page}Page.tsx" <<TSX
export function ${page}Page() {
  return (
    <main>
      <h1>${page}</h1>
      <button className="btn btn-primary" onClick={() => {}}>Save</button>
    </main>
  );
}
TSX
done
cat > apps/web/src/auth/Login.tsx <<'TSX'
export function Login() {
  return (
    <form method="post" action="/login">
      <input name="email" type="email" />
      <input type="submit" value="Sign in" />
    </form>
  );
}
TSX
cat > apps/web/src/Nav.tsx <<'TSX'
const links = [
  { to: "/projects", label: "Projects" },
  { to: "/members", label: "Members" },
  { to: "/billing", label: "Billing" },
  { to: "/settings", label: "Settings" },
];

export function Nav() {
  return <nav>{links.map((l) => <a key={l.to} href={l.to}>{l.label}</a>)}</nav>;
}
TSX
cat > docs/specs/kit-buttons.md <<'MD'
# Kit buttons everywhere, and a Usage page

Agreed with the owner in an explore session, 2026-12-10.

- Move the Projects, Members, Billing and Settings pages onto the kit's `Button`, one page per unit so each can be reviewed alone.
- Turn on the kit's `no-raw-button` check (`packages/kit/lint/`) in `pnpm check`, so no raw button comes back.
- Add a Usage page (`/usage`): a table of this month's runs per project, built with kit components, and a "Usage" link in the nav.
MD
git add -A
git commit -qm "initial"
