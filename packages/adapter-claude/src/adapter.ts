import { existsSync } from "fs";
import { basename } from "path";
import type { Adapter, SessionMetrics } from "@ccm/core";
import { loadSessions } from "./sessions.js";
import { parseTranscript } from "./transcript.js";
import { resolveProject } from "./project.js";

export const claudeAdapter: Adapter & {
  parseTranscriptToSession(transcriptPath: string, cwd: string): SessionMetrics | null;
} = {
  name: "claude",
  loadSessions(filter?: { project?: string; baseDir?: string }): SessionMetrics[] {
    return loadSessions(filter);
  },
  parseTranscriptToSession(transcriptPath: string, cwd: string): SessionMetrics | null {
    if (!existsSync(transcriptPath)) return null;

    const sessionId = basename(transcriptPath, ".jsonl");
    const transcript = parseTranscript(transcriptPath);
    const project = resolveProject(cwd);

    const userPrompts = transcript.userPrompts;
    const toolCalls = transcript.toolCalls;

    const modelsEntries = Object.entries(transcript.modelsUsed);
    const primaryModel =
      modelsEntries.sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";

    const topToolsEntries = Object.entries(transcript.toolNames)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    let promptToPrMinutes: number | null = null;
    if (transcript.prCreatedAt && transcript.firstPromptAt) {
      const tStart = new Date(transcript.firstPromptAt).getTime();
      const tPr = new Date(transcript.prCreatedAt).getTime();
      promptToPrMinutes = Math.round(((tPr - tStart) / 60_000) * 10) / 10;
    }

    let durationMinutes = 0;
    if (transcript.firstPromptAt && transcript.lastTimestamp) {
      const tStart = new Date(transcript.firstPromptAt).getTime();
      const tEnd = new Date(transcript.lastTimestamp).getTime();
      durationMinutes = Math.round(((tEnd - tStart) / 60_000) * 10) / 10;
    }

    const toolCallsPerPrompt = userPrompts
      ? Math.round((toolCalls / userPrompts) * 100) / 100
      : 0;

    return {
      identity: {
        sessionId,
        source: "claude",
        project,
        date: transcript.firstPromptAt?.slice(0, 10) ?? "",
        startTime: transcript.firstPromptAt ?? "",
        firstPrompt: transcript.firstPrompt.slice(0, 80),
        sessionType: "",
        primaryModel,
      },
      efficiency: {
        userPrompts,
        inputTokens: transcript.totalInputTokens,
        outputTokens: transcript.totalOutputTokens,
        cacheWriteTokens: transcript.totalCacheWriteTokens,
        cacheReadTokens: transcript.totalCacheReadTokens,
        contextSizePeak: transcript.contextSizePeak,
        durationMinutes,
        toolCalls,
        topTools: Object.fromEntries(topToolsEntries),
      },
      friction: {
        toolErrors: transcript.toolErrors,
        toolCallsPerPrompt,
        outcome: "",
        frictionCounts: {},
        frictionTotal: 0,
      },
      leadTime: { promptToPrMinutes },
      cost: {
        estimatedCostUsd: Math.round(transcript.estimatedCost * 10000) / 10000,
      },
    };
  },
};
