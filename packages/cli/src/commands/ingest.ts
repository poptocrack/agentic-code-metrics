import { readFileSync, writeFileSync, existsSync } from "fs";
import initSqlJs, { type Database } from "sql.js";
import type { SessionMetrics } from "@ccm/core";

export interface IngestInput {
  session_id: string;
  transcript_path: string;
  cwd: string;
}

export interface IngestOptions {
  dbPath: string;
  input: IngestInput;
  parseTranscript: (transcriptPath: string, cwd: string) => SessionMetrics | null;
}

export async function ingest(options: IngestOptions): Promise<void> {
  const { dbPath, input, parseTranscript } = options;

  const session = parseTranscript(input.transcript_path, input.cwd);
  if (!session) return;

  const db = await openDatabase(dbPath);

  db.run(
    `INSERT OR REPLACE INTO sessions (
      session_id, source, project, date, start_time, first_prompt, session_type, primary_model,
      user_prompts, input_tokens, output_tokens, cache_write_tokens, cache_read_tokens,
      context_size_peak, duration_minutes, tool_calls, top_tools,
      tool_errors, tool_calls_per_prompt, outcome, friction_counts, friction_total,
      prompt_to_pr_minutes, estimated_cost_usd
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      session.identity.sessionId,
      session.identity.source,
      session.identity.project,
      session.identity.date,
      session.identity.startTime,
      session.identity.firstPrompt,
      session.identity.sessionType,
      session.identity.primaryModel,
      session.efficiency.userPrompts,
      session.efficiency.inputTokens,
      session.efficiency.outputTokens,
      session.efficiency.cacheWriteTokens,
      session.efficiency.cacheReadTokens,
      session.efficiency.contextSizePeak,
      session.efficiency.durationMinutes,
      session.efficiency.toolCalls,
      JSON.stringify(session.efficiency.topTools),
      session.friction.toolErrors,
      session.friction.toolCallsPerPrompt,
      session.friction.outcome,
      JSON.stringify(session.friction.frictionCounts),
      session.friction.frictionTotal,
      session.leadTime.promptToPrMinutes,
      session.cost.estimatedCostUsd,
    ]
  );

  const data = db.export();
  writeFileSync(dbPath, Buffer.from(data));
  db.close();
}

async function openDatabase(dbPath: string): Promise<Database> {
  const SQL = await initSqlJs();
  if (existsSync(dbPath)) {
    const buffer = readFileSync(dbPath);
    return new SQL.Database(buffer);
  }
  return new SQL.Database();
}
