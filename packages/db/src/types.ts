/**
 * Types de PERSISTANCE — forme des lignes SQLite.
 *
 * Volontairement découplés des types métier (`@ccm/core`). Le reste du code ne
 * manipule jamais ces types : seuls les mappers (`mappers.ts`) font le pont
 * entre `SessionRow` et `SessionMetrics`. On peut donc faire évoluer le schéma
 * de stockage sans toucher aux types exposés, et inversement.
 */

export interface SessionRow {
  session_id: string;
  source: string;
  project: string;
  date: string;
  start_time: string;
  first_prompt: string;
  session_type: string;
  primary_model: string;
  user_prompts: number;
  input_tokens: number;
  output_tokens: number;
  cache_write_tokens: number;
  cache_read_tokens: number;
  context_size_peak: number;
  duration_minutes: number;
  tool_calls: number;
  /** JSON: Record<string, number> */
  top_tools: string;
  tool_errors: number;
  tool_calls_per_prompt: number;
  outcome: string;
  /** JSON: Record<string, number> */
  friction_counts: string;
  friction_total: number;
  prompt_to_pr_minutes: number | null;
  estimated_cost_usd: number;
}

export interface EventRow {
  id?: number;
  session_id: string;
  type: string;
  timestamp?: string;
  metadata: string | null;
}

export interface SessionEvent {
  sessionId: string;
  type: string;
  metadata?: string | null;
}
