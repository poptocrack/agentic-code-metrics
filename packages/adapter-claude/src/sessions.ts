import { readFileSync, readdirSync, existsSync } from "fs";
import { join } from "path";
import type { SessionMetrics } from "@ccm/core";
import { getSessionMetaDir, getFacetsDir } from "./paths.js";
import { findTranscript, parseTranscript } from "./transcript.js";
import { resolveProject } from "./project.js";

interface SessionMeta {
  session_id: string;
  project_path: string;
  start_time: string;
  duration_minutes: number;
  user_message_count: number;
  assistant_message_count: number;
  input_tokens: number;
  output_tokens: number;
  first_prompt: string;
  tool_errors: number;
}

interface Facets {
  outcome?: string;
  friction_counts?: Record<string, number>;
  session_type?: string;
}

export function loadSessions(filter?: { project?: string; baseDir?: string }): SessionMetrics[] {
  const baseDir = filter?.baseDir;
  const sessionMetaDir = getSessionMetaDir(baseDir);
  const facetsDir = getFacetsDir(baseDir);

  if (!existsSync(sessionMetaDir)) return [];

  const sessions: SessionMetrics[] = [];

  for (const file of readdirSync(sessionMetaDir).sort()) {
    if (!file.endsWith(".json")) continue;

    const meta: SessionMeta = JSON.parse(
      readFileSync(join(sessionMetaDir, file), "utf-8"),
    );

    if (filter?.project && !meta.project_path.includes(filter.project))
      continue;

    const sessionId = meta.session_id;

    const facetFile = join(facetsDir, `${sessionId}.json`);
    const hasFacets = existsSync(facetFile);
    const facets: Facets = hasFacets
      ? JSON.parse(readFileSync(facetFile, "utf-8"))
      : {};

    const transcriptPath = findTranscript(sessionId, baseDir);
    const transcript = transcriptPath ? parseTranscript(transcriptPath) : null;

    let promptToPrMinutes: number | null = null;
    if (transcript?.prCreatedAt && transcript.firstPromptAt) {
      const tStart = new Date(transcript.firstPromptAt).getTime();
      const tPr = new Date(transcript.prCreatedAt).getTime();
      promptToPrMinutes = (tPr - tStart) / 60_000;
    }

    const userPrompts = meta.user_message_count;
    const toolCalls = transcript?.toolCalls ?? 0;

    const modelsEntries = Object.entries(transcript?.modelsUsed ?? {});
    const primaryModel =
      modelsEntries.sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";

    const topToolsEntries = Object.entries(transcript?.toolNames ?? {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const frictionCounts = facets.friction_counts ?? {};

    sessions.push({
      identity: {
        sessionId,
        source: "claude",
        project: resolveProject(meta.project_path),
        date: meta.start_time?.slice(0, 10) ?? "",
        startTime: meta.start_time ?? "",
        firstPrompt: meta.first_prompt?.slice(0, 80) ?? "",
        sessionType: facets.session_type ?? "",
        primaryModel,
      },
      efficiency: {
        userPrompts,
        inputTokens: transcript?.totalInputTokens ?? 0,
        outputTokens: transcript?.totalOutputTokens ?? 0,
        cacheWriteTokens: transcript?.totalCacheWriteTokens ?? 0,
        cacheReadTokens: transcript?.totalCacheReadTokens ?? 0,
        contextSizePeak: transcript?.contextSizePeak ?? 0,
        durationMinutes: meta.duration_minutes,
        toolCalls,
        topTools: Object.fromEntries(topToolsEntries),
      },
      friction: {
        toolErrors: transcript?.toolErrors ?? 0,
        toolCallsPerPrompt: userPrompts
          ? Math.round((toolCalls / userPrompts) * 100) / 100
          : 0,
        outcome: facets.outcome ?? "",
        frictionCounts,
        frictionTotal: Object.values(frictionCounts).reduce(
          (a, b) => a + b,
          0,
        ),
      },
      leadTime: {
        promptToPrMinutes:
          promptToPrMinutes !== null
            ? Math.round(promptToPrMinutes * 10) / 10
            : null,
      },
      cost: {
        estimatedCostUsd: transcript
          ? Math.round(transcript.estimatedCost * 10000) / 10000
          : 0,
      },
    });
  }

  return sessions;
}
