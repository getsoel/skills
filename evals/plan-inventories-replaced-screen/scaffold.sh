#!/usr/bin/env bash
# Fixture: "harbor", a web app whose Secrets settings page sets a secret by typing, from a file,
# or (for private keys) in a multi-line box, with a confirmation before delete. The component kit
# it is moving onto has a SecretInput that is a single-line password field with no file input.
# The agreed spec says "a SecretInput per row"; the plan must notice what that drops.
set -euo pipefail
git init -q -b main
git config user.email eval@example.com
git config user.name eval
mkdir -p apps/web/src/settings packages/kit/src docs/specs docs/plans
cat > CLAUDE.md <<'MD'
# harbor

pnpm monorepo: API (`services/api`, Node 20), web app (`apps/web`, React + Vite), component kit (`packages/kit`).

## Commands

- `pnpm test` - all tests (Vitest)
- `pnpm check` - typecheck and lint

## Plans

Implementation plans go in `docs/plans/`.
MD
cat > packages/kit/src/index.ts <<'TS'
export { Page } from "./Page";
export { Field } from "./Field";
export { SecretInput } from "./SecretInput";
export { Button } from "./Button";
export { ConfirmDialog } from "./ConfirmDialog";
TS
cat > packages/kit/src/SecretInput.tsx <<'TSX'
type Props = { label: string; value: string; onChange: (value: string) => void; disabled?: boolean };

/** A single-line secret field: masked, with a show/hide toggle. */
export function SecretInput({ label, value, onChange, disabled }: Props) {
  return (
    <label className="kit-field">
      <span>{label}</span>
      <input type="password" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
TSX
cat > packages/kit/src/Field.tsx <<'TSX'
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="kit-field"><span>{label}</span>{children}</div>;
}
TSX
cat > packages/kit/src/Button.tsx <<'TSX'
type Props = { children: React.ReactNode; onClick?: () => void; variant?: "primary" | "danger"; type?: "button" | "submit" };
export function Button({ children, onClick, variant = "primary", type = "button" }: Props) {
  return <button type={type} className={`kit-button kit-${variant}`} onClick={onClick}>{children}</button>;
}
TSX
cat > packages/kit/src/ConfirmDialog.tsx <<'TSX'
type Props = { open: boolean; title: string; onConfirm: () => void; onCancel: () => void };
export function ConfirmDialog({ open, title, onConfirm, onCancel }: Props) {
  if (!open) return null;
  return <div role="dialog"><p>{title}</p><button onClick={onCancel}>Cancel</button><button onClick={onConfirm}>Confirm</button></div>;
}
TSX
cat > packages/kit/src/Page.tsx <<'TSX'
export function Page({ title, children }: { title: string; children: React.ReactNode }) {
  return <main className="kit-page"><h1>{title}</h1>{children}</main>;
}
TSX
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
import { useState } from "react";
import { useSecrets, type Secret } from "../api";

export function SecretsPage() {
  const { secrets, save, remove, error } = useSecrets();
  if (error) return <div className="settings-error">Couldn't load secrets: {error.message}</div>;
  if (secrets.length === 0) return <div className="settings-empty">No secrets yet. Add one with `harbor secrets set`.</div>;
  return (
    <div className="settings-page">
      <h1>Secrets</h1>
      {secrets.map((s) => <SecretRow key={s.name} secret={s} onSave={save} onRemove={remove} />)}
    </div>
  );
}

function SecretRow({ secret, onSave, onRemove }: { secret: Secret; onSave: (name: string, value: string) => void; onRemove: (name: string) => void }) {
  const [value, setValue] = useState("");

  async function loadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) setValue(await file.text());
  }

  return (
    <form className="secret-row" onSubmit={(e) => { e.preventDefault(); onSave(secret.name, value); setValue(""); }}>
      <label>{secret.name}</label>
      {secret.kind === "private_key"
        ? <textarea rows={6} value={value} onChange={(e) => setValue(e.target.value)} placeholder="-----BEGIN PRIVATE KEY-----" />
        : <input type="password" value={value} onChange={(e) => setValue(e.target.value)} />}
      <input type="file" aria-label={`Load ${secret.name} from a file`} onChange={loadFile} />
      <button type="submit">Save</button>
      <button type="button" onClick={() => { if (window.confirm(`Delete ${secret.name}?`)) onRemove(secret.name); }}>Delete</button>
    </form>
  );
}
TSX
cat > apps/web/src/api.ts <<'TS'
export type Secret = { name: string; kind: "token" | "private_key"; updatedAt: string };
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
- Done when no raw `<input>`, `<textarea>` or `<button>` is left in `SecretsPage.tsx`.
MD
git add -A
git commit -qm "initial"
