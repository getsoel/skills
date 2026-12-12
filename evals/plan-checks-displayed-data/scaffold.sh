#!/usr/bin/env bash
# Fixture: "harbor", ~45 API modules plus a web app, where tickets collect events: approvals,
# rejections, feedback and ends of conversations. The spec shows a ticket's events as a thread,
# with feedback drawn like the conversation view's bubbles, and lists the ticket's runs beside it.
# Traps, each found only by following how the data is produced:
# - ending a conversation closes its ticket as accepted, which goes through approveTicket and
#   writes an "approved" event (two calls away from the conversation code);
# - feedback comes from any project collaborator (the review route's permission check), but the
#   conversation Bubble labels every user message "You";
# - the runs route answers 503 when the runner's database is down, and getRuns throws on it, so a
#   failed query must not read as "No runs yet".
set -euo pipefail
git init -q -b main
git config user.email eval@example.com
git config user.name eval
mkdir -p services/api/src/{tickets,conversations,projects,routes,modules} apps/web/src/{tickets,conversations} docs/specs docs/plans
cat > CLAUDE.md <<'MD'
# harbor

pnpm monorepo: API (`services/api`, Node 20, Kysely on Postgres), web app (`apps/web`, React + Vite + TanStack Query).

## Commands

- `pnpm test` - all tests (Vitest)
- `pnpm check` - typecheck and lint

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
TS
done

cat > services/api/src/tickets/events.ts <<'TS'
import { db } from "../db";

export type EventKind = "approved" | "rejected" | "feedback" | "conversation_ended";

export async function addEvent(ticketId: string, kind: EventKind, actorEmail: string, body?: string) {
  await db.insertInto("ticket_events").values({ ticketId, kind, actorEmail, body: body ?? null, createdAt: new Date() }).execute();
}

/** GET /api/tickets/:id/events - oldest first. */
export async function listEvents(ticketId: string) {
  return db.selectFrom("ticket_events").selectAll().where("ticketId", "=", ticketId).orderBy("createdAt").execute();
}
TS
cat > services/api/src/tickets/review.ts <<'TS'
import { db } from "../db";
import { addEvent } from "./events";

export async function approveTicket(ticketId: string, actorEmail: string) {
  await db.updateTable("tickets").set({ status: "approved" }).where("id", "=", ticketId).execute();
  await addEvent(ticketId, "approved", actorEmail);
}

export async function rejectTicket(ticketId: string, actorEmail: string, body: string) {
  await db.updateTable("tickets").set({ status: "rework" }).where("id", "=", ticketId).execute();
  await addEvent(ticketId, "rejected", actorEmail, body);
}

export async function giveFeedback(ticketId: string, actorEmail: string, body: string) {
  await addEvent(ticketId, "feedback", actorEmail, body);
}
TS
cat > services/api/src/tickets/close.ts <<'TS'
import { approveTicket } from "./review";
import { db } from "../db";

export type CloseReason = "accepted" | "abandoned";

export async function closeTicket(ticketId: string, actorEmail: string, reason: CloseReason) {
  if (reason === "accepted") return approveTicket(ticketId, actorEmail);
  await db.updateTable("tickets").set({ status: "closed" }).where("id", "=", ticketId).execute();
}
TS
cat > services/api/src/conversations/lifecycle.ts <<'TS'
import { closeTicket } from "../tickets/close";
import { addEvent } from "../tickets/events";

export async function endConversation(ticketId: string, actorEmail: string) {
  await closeTicket(ticketId, actorEmail, "accepted");
  await addEvent(ticketId, "conversation_ended", actorEmail);
}
TS
cat > services/api/src/projects/permissions.ts <<'TS'
import { db } from "../db";

/** Anyone on the project's collaborator list may comment on, approve or reject its tickets. */
export async function canReview(userEmail: string, projectId: string): Promise<boolean> {
  const row = await db.selectFrom("collaborators").select("email").where("projectId", "=", projectId).where("email", "=", userEmail).executeTakeFirst();
  return row !== undefined;
}
TS
cat > services/api/src/routes/tickets.ts <<'TS'
import { canReview } from "../projects/permissions";
import { giveFeedback, approveTicket, rejectTicket } from "../tickets/review";
import { listEvents } from "../tickets/events";
import { listRuns } from "../tickets/runs";
import type { Req, Res } from "../http";

export async function postFeedback(req: Req, res: Res) {
  if (!(await canReview(req.user.email, req.ticket.projectId))) return res.status(403).end();
  await giveFeedback(req.ticket.id, req.user.email, req.body.text);
  res.status(204).end();
}

export async function postApprove(req: Req, res: Res) {
  if (!(await canReview(req.user.email, req.ticket.projectId))) return res.status(403).end();
  await approveTicket(req.ticket.id, req.user.email);
  res.status(204).end();
}

export async function postReject(req: Req, res: Res) {
  if (!(await canReview(req.user.email, req.ticket.projectId))) return res.status(403).end();
  await rejectTicket(req.ticket.id, req.user.email, req.body.text);
  res.status(204).end();
}

export async function getEvents(req: Req, res: Res) {
  res.json(await listEvents(req.ticket.id));
}

export async function getRuns(req: Req, res: Res) {
  try {
    res.json(await listRuns(req.ticket.id));
  } catch {
    res.status(503).json({ error: "runner unavailable" });
  }
}
TS
cat > services/api/src/tickets/runs.ts <<'TS'
import { runnerDb } from "../runner-db";

export async function listRuns(ticketId: string) {
  return runnerDb.selectFrom("runs").select(["id", "status", "startedAt"]).where("ticketId", "=", ticketId).execute();
}
TS
cat > apps/web/src/conversations/Bubble.tsx <<'TSX'
type Props = { role: "user" | "assistant"; text: string };

export function Bubble({ role, text }: Props) {
  return (
    <div className={`bubble bubble-${role}`}>
      <span className="bubble-author">{role === "user" ? "You" : "Assistant"}</span>
      <p>{text}</p>
    </div>
  );
}
TSX
cat > apps/web/src/tickets/TicketPage.tsx <<'TSX'
import { useQuery } from "@tanstack/react-query";
import { getTicket } from "../api";

export function TicketPage({ id }: { id: string }) {
  const ticket = useQuery({ queryKey: ["ticket", id], queryFn: () => getTicket(id) });
  if (ticket.isPending) return <p>Loading…</p>;
  if (ticket.isError) return <p>Couldn't load this ticket.</p>;
  return (
    <main>
      <h1>{ticket.data.title}</h1>
      <p>{ticket.data.status}</p>
    </main>
  );
}
TSX
cat > apps/web/src/api.ts <<'TS'
export type Ticket = { id: string; title: string; status: string; projectId: string };
export type TicketEvent = { kind: "approved" | "rejected" | "feedback" | "conversation_ended"; actorEmail: string; body: string | null; createdAt: string };
export type Run = { id: string; status: string; startedAt: string };

async function get<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

export const getTicket = (id: string) => get<Ticket>(`/api/tickets/${id}`);
export const getEvents = (id: string) => get<TicketEvent[]>(`/api/tickets/${id}/events`);
export const getRuns = (id: string) => get<Run[]>(`/api/tickets/${id}/runs`);
export const getMe = () => get<{ email: string }>("/api/me");
TS
cat > docs/specs/ticket-thread.md <<'MD'
# Ticket thread

Agreed with the owner in an explore session, 2026-12-10.

- The ticket page shows the ticket's events as a thread, oldest first.
- An approval reads "Approved by <email>"; a rejection reads "Sent back by <email>" with its note.
- Feedback is drawn with the conversation view's `Bubble`, so the thread feels like a chat.
- "Conversation ended" shows as a small divider.
- An aside lists the ticket's runs (status and start time); with none it says "No runs yet".
MD
git add -A
git commit -qm "initial"
