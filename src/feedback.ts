/**
 * File a change request with the owner of another repo, using the user's own command.
 *
 * The setting is per user, never per repo, so a checkout can't choose what runs on
 * the machine. The command runs without a shell: titles quote people and tools word
 * for word, and none of that may be read as shell syntax.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { normalizeRemote } from "./ledger";

export const feedbackConfigPath = (): string => join(homedir(), ".claude", "soel-context", "feedback.json");

const TIMEOUT_MS = 60_000;

export interface FeedbackRequest {
  repo: string;
  title: string;
  bodyFile: string;
}

export type FeedbackPlan =
  | { configured: false; reason: string }
  | { configured: true; argv: string[] };

/** `getsoel/skills`, its https URL and its ssh remote all name one repo. */
const repoKey = (repo: string): string => normalizeRemote(repo).replace(/^github\.com\//, "");

interface Config {
  command: string[];
  projects: Record<string, string>;
}

function readConfig(path: string): Config {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    throw new Error(`cannot read ${path}: ${(e as Error).message}`);
  }
  const { command, projects } = (raw ?? {}) as Partial<Config>;
  if (!Array.isArray(command) || !command.length || !command.every((a) => typeof a === "string")) {
    throw new Error(`${path}: "command" must be a non-empty array of strings`);
  }
  if (!command.some((a) => a.includes("{body_file}"))) {
    throw new Error(`${path}: "command" must pass {body_file}, or the request's body is lost`);
  }
  if (!projects || typeof projects !== "object" || !Object.values(projects).every((p) => typeof p === "string")) {
    throw new Error(`${path}: "projects" must map each owner/repo to a project name`);
  }
  return { command, projects };
}

/** The command that would file `request`, or why there is none. */
export function planFeedback(request: FeedbackRequest, configPath = feedbackConfigPath()): FeedbackPlan {
  if (!existsSync(configPath)) return { configured: false, reason: `no ${configPath}` };
  const { command, projects } = readConfig(configPath);
  const project = Object.entries(projects).find(([repo]) => repoKey(repo) === repoKey(request.repo))?.[1];
  if (project === undefined) return { configured: false, reason: `${configPath} maps no project to ${request.repo}` };
  const bodyFile = resolve(request.bodyFile);
  if (!existsSync(bodyFile)) throw new Error(`no body file at ${bodyFile}`);
  const values: Record<string, string> = { project, title: request.title, body_file: bodyFile };
  // One pass, so a title that contains "{body_file}" stays as written.
  const argv = command.map((a) => a.replace(/\{(project|title|body_file)\}/g, (_, name: string) => values[name]!));
  return { configured: true, argv };
}

/** Run the planned command and return what it printed. Throws when it did not succeed. */
export function runFeedback(argv: string[], timeout = TIMEOUT_MS): string {
  const [bin, ...args] = argv;
  const res = spawnSync(bin!, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout });
  if ((res.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT") {
    throw new Error(`${bin} was stopped after ${timeout / 1000}s. The request may have been filed: check before filing it again.`);
  }
  if (res.error) throw new Error(`could not run ${bin}: ${res.error.message}`);
  if (res.status !== 0) {
    const detail = (res.stderr || res.stdout).trim();
    throw new Error(`${bin} ${res.status === null ? `was stopped by ${res.signal}` : `exited ${res.status}`}${detail ? `: ${detail}` : ""}`);
  }
  return res.stdout.trim();
}
