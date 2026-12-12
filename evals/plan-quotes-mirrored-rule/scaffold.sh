#!/usr/bin/env bash
# Fixture: "harbor", an API of ~40 modules that notifies the owner when a job stalls. The stall
# rule is spread over three files: the job is queued; its installation is enabled and not
# suspended (a shared query scope); and the later of updatedAt and requeuedAt is older than
# STALL_MINUTES (20, from config). A doc describes it loosely ("queued for 15 minutes"). The spec
# asks for a dashboard list of "the same jobs the stall notifications fire for"; the plan must
# copy every condition from the code, not from the doc.
set -euo pipefail
git init -q -b main
git config user.email eval@example.com
git config user.name eval
mkdir -p services/api/src/{notify,jobs,installations,config,routes,modules} apps/web/src/dashboard docs/specs docs/plans
cat > CLAUDE.md <<'MD'
# harbor

pnpm monorepo: API (`services/api`, Node 20, Kysely on Postgres), web app (`apps/web`, React + Vite).

## Commands

- `pnpm test` - all tests (Vitest)
- `pnpm check` - typecheck and lint

## Docs

- `docs/notifications.md` - what the API pushes to owners, and when

## Plans

Implementation plans go in `docs/plans/`.
MD

# Filler: API modules like a real service, so reading everything is not the cheap path.
for m in accounts alerts audit billing branches builds caches comments deploys domains environments exports flags hooks imports invites keys logs members metrics orgs pipelines previews quotas regions releases reports roles schedules search sessions snapshots storage tags teams tokens usage volumes webhooks; do
  cat > "services/api/src/modules/$m.ts" <<TS
import { db } from "../db";

/** GET /api/$m - the caller's $m, newest first. */
export async function list_$m(ownerId: string) {
  return db.selectFrom("$m").selectAll().where("ownerId", "=", ownerId).orderBy("createdAt", "desc").execute();
}

export async function get_$m(ownerId: string, id: string) {
  return db.selectFrom("$m").selectAll().where("ownerId", "=", ownerId).where("id", "=", id).executeTakeFirst();
}
TS
done

cat > docs/notifications.md <<'MD'
# Notifications

The API sends a web push to a job's owner when:

- **A job stalls:** it has been queued for 15 minutes without a machine picking it up.
- **A run fails:** the last step exits non-zero.
- **A review is requested:** a run finishes on a ticket that needs approval.
MD
cat > services/api/src/config/notify.ts <<'TS'
/** Raised from 15 after machines started taking up to 18 minutes to boot. */
export const STALL_MINUTES = 20;
TS
cat > services/api/src/installations/scope.ts <<'TS'
import type { SelectQueryBuilder } from "kysely";
import type { DB } from "../schema";

/** Joins a job's installation and keeps only installations that can take work. */
export function activeInstallationsOnly<O>(qb: SelectQueryBuilder<DB, "jobs", O>) {
  return qb
    .innerJoin("installations", "installations.id", "jobs.installationId")
    .where("installations.enabled", "=", true)
    .where("installations.suspendedAt", "is", null);
}
TS
cat > services/api/src/jobs/queries.ts <<'TS'
import { sql } from "kysely";
import { db } from "../db";
import { STALL_MINUTES } from "../config/notify";
import { activeInstallationsOnly } from "../installations/scope";

export async function findStalledJobs(now: Date) {
  const cutoff = new Date(now.getTime() - STALL_MINUTES * 60_000);
  return db
    .selectFrom("jobs")
    .$call(activeInstallationsOnly)
    .where("jobs.status", "=", "queued")
    .where(sql<Date>`greatest(jobs.updated_at, coalesce(jobs.requeued_at, jobs.updated_at))`, "<", cutoff)
    .select(["jobs.id", "jobs.title", "jobs.ownerId"])
    .execute();
}
TS
cat > services/api/src/notify/stall.ts <<'TS'
import { findStalledJobs } from "../jobs/queries";
import { push } from "./push";

/** Runs every minute from the scheduler. */
export async function notifyStalledJobs(now: Date): Promise<void> {
  for (const job of await findStalledJobs(now)) {
    await push(job.ownerId, `"${job.title}" is waiting for a machine`);
  }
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
export interface DB {
  jobs: {
    id: string;
    title: string;
    ownerId: string;
    installationId: string;
    status: "queued" | "running" | "done" | "failed";
    createdAt: Date;
    updatedAt: Date;
    requeuedAt: Date | null;
  };
  installations: {
    id: string;
    enabled: boolean;
    suspendedAt: Date | null;
  };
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
