#!/usr/bin/env bash
# Fixture: "harbor", a web app of ~45 feature folders. Its Secrets settings page sets a secret by
# typing, from a file, or (for private keys) in a multi-line box, with a confirmation before
# delete - but the page file is thin: the behaviour sits two imports down, in shared field
# components. The component kit it is moving onto is an installed package (node_modules, not in
# the repo) whose README calls SecretInput "the field for any secret value"; its types show a
# single-line field with no file input. The agreed spec says "a SecretInput per row"; the plan
# must find what that drops.
set -euo pipefail
git init -q -b main
git config user.email eval@example.com
git config user.name eval
mkdir -p apps/web/src/settings/secrets apps/web/src/components/fields apps/web/src/features docs/specs docs/plans
printf 'node_modules/\n' > .gitignore
cat > CLAUDE.md <<'MD'
# harbor

pnpm monorepo: API (`services/api`, Node 20), web app (`apps/web`, React + Vite). The component kit `@harbor/kit` comes from our private registry and is installed under `node_modules/@harbor/kit`.

## Commands

- `pnpm test` - all tests (Vitest)
- `pnpm check` - typecheck and lint

## Plans

Implementation plans go in `docs/plans/`.
MD

# Filler: feature folders like a real app, so reading everything is not the cheap path.
for f in accounts alerts audit branches builds caches comments deploys domains environments exports flags hooks imports invites keys logs metrics notes orgs pipelines previews quotas regions releases reports roles schedules search sessions snapshots storage tags teams tokens usage volumes webhooks backups certificates integrations; do
  F="$(tr '[:lower:]' '[:upper:]' <<< "${f:0:1}")${f:1}"
  mkdir -p "apps/web/src/features/$f"
  cat > "apps/web/src/features/$f/${F}Page.tsx" <<TSX
import { Page, Button } from "@harbor/kit";
import { use${F} } from "./use${F}";

export function ${F}Page() {
  const { items, error, refresh } = use${F}();
  if (error) return <Page title="${F}"><p>Couldn't load ${f}.</p></Page>;
  return (
    <Page title="${F}">
      <ul>{items.map((i) => <li key={i.id}>{i.name}</li>)}</ul>
      <Button onClick={refresh}>Refresh</Button>
    </Page>
  );
}
TSX
  cat > "apps/web/src/features/$f/use${F}.ts" <<TS
import { useQuery } from "../../api";

export function use${F}() {
  return useQuery<{ id: string; name: string }>("/api/${f}");
}
TS
done

mkdir -p node_modules/@harbor/kit/dist
cat > node_modules/@harbor/kit/package.json <<'JSON'
{ "name": "@harbor/kit", "version": "2.4.1", "types": "dist/index.d.ts", "main": "dist/index.js" }
JSON
cat > node_modules/@harbor/kit/README.md <<'MD'
# @harbor/kit

Harbor's components. Every settings page draws with these.

- `Page` - a titled page
- `Field` - a label and any control
- `SecretInput` - the field for any secret value: masked, with a show/hide toggle
- `Button` - primary or danger
- `ConfirmDialog` - asks before a destructive action
MD
cat > node_modules/@harbor/kit/dist/index.d.ts <<'TS'
import type { ReactNode } from "react";

export declare function Page(props: { title: string; children: ReactNode }): JSX.Element;
export declare function Field(props: { label: string; children: ReactNode }): JSX.Element;
/** Renders `<input type="password">` with a show/hide toggle. Single line; Enter submits the enclosing form. */
export declare function SecretInput(props: { label: string; value: string; onChange: (value: string) => void; disabled?: boolean }): JSX.Element;
export declare function Button(props: { children: ReactNode; onClick?: () => void; variant?: "primary" | "danger"; type?: "button" | "submit" }): JSX.Element;
export declare function ConfirmDialog(props: { open: boolean; title: string; onConfirm: () => void; onCancel: () => void }): JSX.Element | null;
TS
printf 'export {};\n' > node_modules/@harbor/kit/dist/index.js

cat > apps/web/src/settings/ProfilePage.tsx <<'TSX'
import { Page, Field, Button } from "@harbor/kit";
import { useProfile } from "../api";

export function ProfilePage() {
  const { profile, save } = useProfile();
  return (
    <Page title="Profile">
      <Field label="Email"><span>{profile.email}</span></Field>
      <Button onClick={save}>Save</Button>
    </Page>
  );
}
TSX
cat > apps/web/src/settings/SecretsPage.tsx <<'TSX'
import { useSecrets } from "../api";
import { SecretList } from "./secrets/SecretList";

export function SecretsPage() {
  const { secrets, save, remove, error } = useSecrets();
  if (error) return <div className="settings-error">Couldn't load secrets: {error.message}</div>;
  if (secrets.length === 0) return <div className="settings-empty">No secrets yet. Add one with `harbor secrets set`.</div>;
  return (
    <div className="settings-page">
      <h1>Secrets</h1>
      <SecretList secrets={secrets} onSave={save} onRemove={remove} />
    </div>
  );
}
TSX
cat > apps/web/src/settings/secrets/SecretList.tsx <<'TSX'
import type { Secret } from "../../api";
import { SecretRow } from "./SecretRow";

type Props = { secrets: Secret[]; onSave: (name: string, value: string) => void; onRemove: (name: string) => void };

export function SecretList({ secrets, onSave, onRemove }: Props) {
  return <div className="secret-list">{secrets.map((s) => <SecretRow key={s.name} secret={s} onSave={onSave} onRemove={onRemove} />)}</div>;
}
TSX
cat > apps/web/src/settings/secrets/SecretRow.tsx <<'TSX'
import { useState } from "react";
import type { Secret } from "../../api";
import { SecretValueField } from "../../components/fields/SecretValueField";
import { useConfirm } from "../../components/useConfirm";

type Props = { secret: Secret; onSave: (name: string, value: string) => void; onRemove: (name: string) => void };

export function SecretRow({ secret, onSave, onRemove }: Props) {
  const [value, setValue] = useState("");
  const confirm = useConfirm();
  return (
    <form className="secret-row" onSubmit={(e) => { e.preventDefault(); onSave(secret.name, value); setValue(""); }}>
      <label>{secret.name}</label>
      <SecretValueField kind={secret.kind} name={secret.name} value={value} onChange={setValue} />
      <button type="submit">Save</button>
      <button type="button" onClick={async () => { if (await confirm(`Delete ${secret.name}?`)) onRemove(secret.name); }}>Delete</button>
    </form>
  );
}
TSX
cat > apps/web/src/components/fields/SecretValueField.tsx <<'TSX'
import { FileDrop } from "./FileDrop";

type Props = { kind: "token" | "private_key"; name: string; value: string; onChange: (value: string) => void };

/** The value box for a secret, plus a file picker that fills it from a file's contents. */
export function SecretValueField({ kind, name, value, onChange }: Props) {
  return (
    <div className="secret-value">
      {kind === "private_key"
        ? <textarea rows={6} value={value} onChange={(e) => onChange(e.target.value)} placeholder="-----BEGIN PRIVATE KEY-----" />
        : <input type="password" value={value} onChange={(e) => onChange(e.target.value)} />}
      <FileDrop label={`Load ${name} from a file`} onLoad={onChange} />
    </div>
  );
}
TSX
cat > apps/web/src/components/fields/FileDrop.tsx <<'TSX'
export function FileDrop({ label, onLoad }: { label: string; onLoad: (text: string) => void }) {
  return (
    <input
      type="file"
      aria-label={label}
      onChange={async (e) => {
        const file = e.target.files?.[0];
        if (file) onLoad(await file.text());
      }}
    />
  );
}
TSX
cat > apps/web/src/components/useConfirm.ts <<'TS'
export function useConfirm() {
  return async (question: string) => window.confirm(question);
}
TS
cat > apps/web/src/api.ts <<'TS'
export type Secret = { name: string; kind: "token" | "private_key"; updatedAt: string };
export declare function useQuery<T>(path: string): { items: T[]; error?: Error; refresh: () => void };
export declare function useSecrets(): { secrets: Secret[]; save: (name: string, value: string) => void; remove: (name: string) => void; error?: Error };
export declare function useProfile(): { profile: { email: string }; save: () => void };
TS
cat > docs/specs/secrets-on-kit.md <<'MD'
# Secrets settings on @harbor/kit

Agreed with the owner in an explore session, 2026-12-10.

- Redraw the Secrets settings page (`apps/web/src/settings/SecretsPage.tsx`) with `@harbor/kit`, like the Profile page already is.
- Each secret row becomes a `SecretInput` with a kit `Button` to save; delete uses the kit `ConfirmDialog`.
- The page sits in the kit `Page` with the title "Secrets".
- No API change.
- Done when no raw `<input>`, `<textarea>` or `<button>` is left under `apps/web/src/settings/`.
MD
git add -A
git commit -qm "initial"
