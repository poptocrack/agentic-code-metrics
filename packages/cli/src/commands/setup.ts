import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { dirname } from "path";
import initSqlJs, { type Database } from "sql.js";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS sessions (
  session_id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  project TEXT NOT NULL,
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  first_prompt TEXT NOT NULL,
  session_type TEXT NOT NULL,
  primary_model TEXT NOT NULL,
  user_prompts INTEGER NOT NULL,
  input_tokens INTEGER NOT NULL,
  output_tokens INTEGER NOT NULL,
  cache_write_tokens INTEGER NOT NULL,
  cache_read_tokens INTEGER NOT NULL,
  context_size_peak INTEGER NOT NULL,
  duration_minutes REAL NOT NULL,
  tool_calls INTEGER NOT NULL,
  top_tools TEXT NOT NULL,
  tool_errors INTEGER NOT NULL,
  tool_calls_per_prompt REAL NOT NULL,
  outcome TEXT NOT NULL,
  friction_counts TEXT NOT NULL,
  friction_total INTEGER NOT NULL,
  prompt_to_pr_minutes REAL,
  estimated_cost_usd REAL NOT NULL,
  ingested_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  type TEXT NOT NULL,
  timestamp TEXT NOT NULL DEFAULT (datetime('now')),
  metadata TEXT
);
`;

const INGEST_COMMAND = "npx agentic-code-metrics ingest";
const EVENT_PR_COMMAND = "npx agentic-code-metrics event pr-created";

export async function initDatabase(dbPath: string): Promise<Database> {
  mkdirSync(dirname(dbPath), { recursive: true });

  const SQL = await initSqlJs();

  let db: Database;
  if (existsSync(dbPath)) {
    const buffer = readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run(SCHEMA);

  const data = db.export();
  writeFileSync(dbPath, Buffer.from(data));

  return db;
}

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

  await initDatabase(dbPath);
  registerHook(settingsPath);
}
