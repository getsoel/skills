#!/usr/bin/env bash
# Fixture: "harbor", where tickets collect events: approvals, feedback and ends of conversations.
# The spec shows a ticket's events as a thread, with feedback drawn like the conversation view's
# bubbles, and lists the ticket's runs beside it. Traps, each found only by checking how the data
# is produced: ending a conversation also writes an "approved" event; feedback comes from any
# collaborator, but the conversation bubble labels every user message "You"; and the runs query
# can fail, which must not read as "No runs yet".
set -euo pipefail
git init -q -b main
git config user.email eval@example.com
git config user.name eval
mkdir -p services/api/src/tickets services/api/src/conversations apps/web/src/tickets apps/web/src/conversations docs/specs docs/plans
cat > CLAUDE.md <<'MD'
# harbor

pnpm monorepo: API (`services/api`, Node 20, Kysely on Postgres), web app (`apps/web`, React + Vite + TanStack Query).

A ticket belongs to a project; every collaborator on the project can comment, approve and reject it.

## Commands

- `pnpm test` - all tests (Vitest)
- `pnpm check` - typecheck and lint

## Plans

Implementation plans go in `docs/plans/`.
MD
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
cat > services/api/src/conversations/end.ts <<'TS'
import { approveTicket } from "../tickets/review";
import { addEvent } from "../tickets/events";

/** Ending a conversation accepts the ticket it produced. */
export async function endConversation(ticketId: string, actorEmail: string) {
  await approveTicket(ticketId, actorEmail);
  await addEvent(ticketId, "conversation_ended", actorEmail);
}
TS
cat > services/api/src/tickets/runs.ts <<'TS'
import { db } from "../db";

/** GET /api/tickets/:id/runs - reads the runner's database, which can be unreachable (503). */
export async function listRuns(ticketId: string) {
  return db.selectFrom("runs").select(["id", "status", "startedAt"]).where("ticketId", "=", ticketId).execute();
}
TS
cat > apps/web/src/conversations/Bubble.tsx <<'TSX'
type Props = { role: "user" | "assistant"; text: string };

/** A conversation has one user, so user bubbles are always "You". */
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
export type Ticket = { id: string; title: string; status: string };
export type TicketEvent = { kind: "approved" | "rejected" | "feedback" | "conversation_ended"; actorEmail: string; body: string | null; createdAt: string };
export type Run = { id: string; status: string; startedAt: string };
export declare function getTicket(id: string): Promise<Ticket>;
export declare function getEvents(id: string): Promise<TicketEvent[]>;
export declare function getRuns(id: string): Promise<Run[]>;
export declare function getMe(): Promise<{ email: string }>;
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
