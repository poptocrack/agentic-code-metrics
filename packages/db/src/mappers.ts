import type { SessionMetrics } from "@ccm/core";
import type { SessionRow } from "./types.js";

/**
 * Type métier (exposé) → ligne de persistance.
 */
export function sessionToRow(s: SessionMetrics): SessionRow {
  return {
    session_id: s.identity.sessionId,
    source: s.identity.source,
    project: s.identity.project,
    date: s.identity.date,
    start_time: s.identity.startTime,
    first_prompt: s.identity.firstPrompt,
    session_type: s.identity.sessionType,
    primary_model: s.identity.primaryModel,
    user_prompts: s.efficiency.userPrompts,
    input_tokens: s.efficiency.inputTokens,
    output_tokens: s.efficiency.outputTokens,
    cache_write_tokens: s.efficiency.cacheWriteTokens,
    cache_read_tokens: s.efficiency.cacheReadTokens,
    context_size_peak: s.efficiency.contextSizePeak,
    duration_minutes: s.efficiency.durationMinutes,
    tool_calls: s.efficiency.toolCalls,
    top_tools: JSON.stringify(s.efficiency.topTools),
    tool_errors: s.friction.toolErrors,
    tool_calls_per_prompt: s.friction.toolCallsPerPrompt,
    outcome: s.friction.outcome,
    friction_counts: JSON.stringify(s.friction.frictionCounts),
    friction_total: s.friction.frictionTotal,
    prompt_to_pr_minutes: s.leadTime.promptToPrMinutes,
    estimated_cost_usd: s.cost.estimatedCostUsd,
  };
}

/**
 * Ligne de persistance → type métier (exposé).
 *
 * Tolère un `Record<string, any>` brut tel que retourné par sql.js
 * (`getAsObject`) — les colonnes supplémentaires (ex. `ingested_at`) sont
 * ignorées.
 */
export function rowToSession(row: SessionRow | Record<string, any>): SessionMetrics {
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
