import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { dirname } from "path";
import { initDb } from "@ccm/db";

const INGEST_COMMAND = "npx agentic-code-metrics ingest";
const EVENT_PR_COMMAND = "npx agentic-code-metrics event pr-created";

export function registerHook(settingsPath: string): void {
  mkdirSync(dirname(settingsPath), { recursive: true });

  let settings: Record<string, any> = {};
  if (existsSync(settingsPath)) {
    settings = JSON.parse(readFileSync(settingsPath, "utf-8"));
  }

  if (!settings.hooks) {
    settings.hooks = {};
  }
  if (!settings.hooks.SessionEnd) {
    settings.hooks.SessionEnd = [];
  }

  const alreadyRegistered = settings.hooks.SessionEnd.some((entry: any) =>
    entry.hooks?.some((h: any) => h.command?.includes("agentic-code-metrics ingest"))
  );

  if (!alreadyRegistered) {
    settings.hooks.SessionEnd.push({
      matcher: "other",
      hooks: [{ type: "command", command: INGEST_COMMAND }],
    });
  }

  if (!settings.hooks.PostToolUse) {
    settings.hooks.PostToolUse = [];
  }

  const prHookRegistered = settings.hooks.PostToolUse.some((entry: any) =>
    entry.hooks?.some((h: any) => h.command?.includes("agentic-code-metrics event pr-created"))
  );

  if (!prHookRegistered) {
    settings.hooks.PostToolUse.push({
      matcher: "Bash",
      hooks: [
        {
          type: "command",
          if: "Bash(gh pr create*)",
          command: EVENT_PR_COMMAND,
        },
      ],
    });
  }

  writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
}

export interface SetupOptions {
  dbPath?: string;
  settingsPath?: string;
}

export async function setup(options: SetupOptions = {}): Promise<void> {
  const home = process.env.HOME ?? process.env.USERPROFILE ?? "";
  const dbPath = options.dbPath ?? `${home}/.agentic-code-metrics/metrics.db`;
  const settingsPath =
    options.settingsPath ?? `${home}/.claude/settings.json`;

  await initDb(dbPath);
  registerHook(settingsPath);
}
