// Library entry for tools that embed the soel-context checker (e.g. contractor's
// `contractor context`). Agents use the bundled scripts/soel-context.mjs instead.
export { main } from "./cli";
export * from "./check";
export * from "./domain";
export * from "./drift";
export * from "./verify";
export * from "./footguns";
export * from "./gather";
export * from "./ignore";
export * from "./scaffold";
export type { IndexEntry } from "./index-entry";
export * from "./feedback";
export * from "./ledger";
