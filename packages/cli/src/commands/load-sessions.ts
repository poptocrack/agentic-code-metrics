import { readFileSync, existsSync } from "fs";
import initSqlJs from "sql.js";
import type { SessionMetrics } from "@ccm/core";

export interface LoadSessionsFilter {
  project?: string;
}

export async function loadSessionsFromDb(
  dbPath: string,
  filter?: LoadSessionsFilter
): Promise<SessionMetrics[]> {
  if (!existsSync(dbPath)) {
    return [];
  }

  const SQL = await initSqlJs();
  const buffer = readFileSync(dbPath);
  const db = new SQL.Database(buffer);

  let query = "SELECT * FROM sessions";
  const params: any[] = [];

  if (filter?.project) {
    query += " WHERE project = ?";
    params.push(filter.project);
  }

  query += " ORDER BY start_time DESC";

  const stmt = db.prepare(query);
  if (params.length) stmt.bind(params);

  const sessions: SessionMetrics[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    sessions.push(rowToSessionMetrics(row));
  }

  stmt.free();
  db.close();

  return sessions;
}

function rowToSessionMetrics(row: Record<string, any>): SessionMetrics {
  return {
    identity: {
      sessionId: row.session_id,
      source: row.source,
      project: row.project,
      date: row.date,
      startTime: row.start_time,
      firstPrompt: row.first_prompt,
      sessionType: row.session_type,
      primaryModel: row.primary_model,
    },
    efficiency: {
      userPrompts: row.user_prompts,
      inputTokens: row.input_tokens,
      outputTokens: row.output_tokens,
      cacheWriteTokens: row.cache_write_tokens,
      cacheReadTokens: row.cache_read_tokens,
      contextSizePeak: row.context_size_peak,
      durationMinutes: row.duration_minutes,
      toolCalls: row.tool_calls,
      topTools: JSON.parse(row.top_tools),
    },
    friction: {
      toolErrors: row.tool_errors,
      toolCallsPerPrompt: row.tool_calls_per_prompt,
      outcome: row.outcome,
      frictionCounts: JSON.parse(row.friction_counts),
      frictionTotal: row.friction_total,
    },
    leadTime: {
      promptToPrMinutes: row.prompt_to_pr_minutes ?? null,
    },
    cost: {
      estimatedCostUsd: row.estimated_cost_usd,
    },
  };
}
