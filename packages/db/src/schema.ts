export const SCHEMA = `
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

/**
 * Colonnes de `sessions` écrites/lues par les mappers, dans l'ordre.
 * `ingested_at` est géré par défaut côté SQLite et n'est pas mappé.
 */
export const SESSION_COLUMNS = [
  "session_id",
  "source",
  "project",
  "date",
  "start_time",
  "first_prompt",
  "session_type",
  "primary_model",
  "user_prompts",
  "input_tokens",
  "output_tokens",
  "cache_write_tokens",
  "cache_read_tokens",
  "context_size_peak",
  "duration_minutes",
  "tool_calls",
  "top_tools",
  "tool_errors",
  "tool_calls_per_prompt",
  "outcome",
  "friction_counts",
  "friction_total",
  "prompt_to_pr_minutes",
  "estimated_cost_usd",
] as const;
