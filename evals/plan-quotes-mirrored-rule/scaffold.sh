#!/usr/bin/env bash
# Fixture: "harbor", whose API notifies the owner when a job stalls. The stall rule has three
# conditions: the job is queued, its installation is enabled, and more than 15 minutes have passed
# since updatedAt (not createdAt). The spec asks for a dashboard list of "the same jobs the stall
# notifications fire for"; the plan must copy all three conditions from the code.
set -euo pipefail
git init -q -b main
git config user.email eval@example.com
git config user.name eval
mkdir -p services/api/src/notify services/api/src/routes apps/web/src/dashboard docs/specs docs/plans
cat > CLAUDE.md <<'MD'
# harbor

pnpm monorepo: API (`services/api`, Node 20, Kysely on Postgres), web app (`apps/web`, React + Vite).

## Commands

- `pnpm test` - all tests (Vitest)
- `pnpm check` - typecheck and lint

## Plans

Implementation plans go in `docs/plans/`.
MD
cat > services/api/src/notify/stall.ts <<'TS'
import { db } from "../db";
import { push } from "./push";

export const STALL_MS = 15 * 60 * 1000;

/** Runs every minute from the scheduler. */
export async function notifyStalledJobs(now: Date): Promise<void> {
  const stalled = await db
    .selectFrom("jobs")
    .innerJoin("installations", "installations.id", "jobs.installationId")
    .where("jobs.status", "=", "queued")
    .where("installations.enabled", "=", true)
    .where("jobs.updatedAt", "<", new Date(now.getTime() - STALL_MS))
    .select(["jobs.id", "jobs.title", "jobs.ownerId"])
    .execute();
  for (const job of stalled) await push(job.ownerId, `"${job.title}" has been waiting for a machine for 15 minutes`);
}
TS
cat > services/api/src/notify/push.ts <<'TS'
export async function push(userId: string, text: string): Promise<void> {
  /* sends a web push */
}
TS
cat > services/api/src/routes/jobs.ts <<'TS'
import { db } from "../db";

/** GET /api/jobs - every job the caller owns. */
export async function listJobs(ownerId: string) {
  return db
    .selectFrom("jobs")
    .select(["id", "title", "status", "installationId", "createdAt", "updatedAt"])
    .where("ownerId", "=", ownerId)
    .orderBy("createdAt", "desc")
    .execute();
}
TS
cat > services/api/src/schema.ts <<'TS'
export interface Jobs {
  id: string;
  title: string;
  ownerId: string;
  installationId: string;
  status: "queued" | "running" | "done" | "failed";
  createdAt: Date;
  updatedAt: Date;
}
export interface Installations {
  id: string;
  enabled: boolean;
}
TS
cat > apps/web/src/dashboard/Dashboard.tsx <<'TSX'
import { useJobs } from "../api";

export function Dashboard() {
  const { jobs } = useJobs();
  return (
    <main>
      <h1>Jobs</h1>
      <ul>{jobs.map((j) => <li key={j.id}>{j.title} - {j.status}</li>)}</ul>
    </main>
  );
}
TSX
cat > apps/web/src/api.ts <<'TS'
export type Job = { id: string; title: string; status: string; installationId: string; createdAt: string; updatedAt: string };
export declare function useJobs(): { jobs: Job[] };
TS
cat > docs/specs/needs-attention.md <<'MD'
# "Needs attention" on the dashboard

Agreed with the owner in an explore session, 2026-12-10.

- Add a "Needs attention" list above the jobs list on the dashboard.
- It shows exactly the jobs the stall notifications fire for, so the owner can see them without waiting for a push.
- Each row: the job's title and how long it has been waiting.
- Empty: "Nothing needs you right now."
MD
git add -A
git commit -qm "initial"
