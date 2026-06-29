import { readFileSync, readdirSync, existsSync, statSync } from "fs";
import { join } from "path";
import { estimateCost } from "@ccm/core";
import { getProjectsDir } from "./paths.js";

interface TranscriptData {
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCacheWriteTokens: number;
  totalCacheReadTokens: number;
  contextSizePeak: number;
  toolCalls: number;
  toolErrors: number;
  toolNames: Record<string, number>;
  modelsUsed: Record<string, number>;
  estimatedCost: number;
  prCreatedAt: string | null;
  firstPromptAt: string | null;
  firstPrompt: string;
  lastTimestamp: string | null;
  userPrompts: number;
}

function extractText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .filter((b: any) => b?.type === "text" && typeof b.text === "string")
      .map((b: any) => b.text)
      .join(" ");
  }
  return "";
}

export function findTranscript(sessionId: string, baseDir?: string): string | null {
  const projectsDir = getProjectsDir(baseDir);
  if (!existsSync(projectsDir)) return null;

  for (const entry of readdirSync(projectsDir)) {
    const dir = join(projectsDir, entry);
    if (!statSync(dir).isDirectory() || entry === "memory") continue;
    const candidate = join(dir, `${sessionId}.jsonl`);
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

export function parseTranscript(path: string): TranscriptData {
  const results: TranscriptData = {
    totalInputTokens: 0,
    totalOutputTokens: 0,
    totalCacheWriteTokens: 0,
    totalCacheReadTokens: 0,
    contextSizePeak: 0,
    toolCalls: 0,
    toolErrors: 0,
    toolNames: {},
    modelsUsed: {},
    estimatedCost: 0,
    prCreatedAt: null,
    firstPromptAt: null,
    firstPrompt: "",
    lastTimestamp: null,
    userPrompts: 0,
  };

  const lines = readFileSync(path, "utf-8").split("\n");

  for (const line of lines) {
    if (!line.trim()) continue;

    let obj: any;
    try {
      obj = JSON.parse(line);
    } catch {
      continue;
    }

    const msgType = obj.type;
    const timestamp = obj.timestamp;

    if (timestamp) {
      results.lastTimestamp = timestamp;
    }

    if (msgType === "user" && !obj.isMeta) {
      const content = obj.message?.content;
      const isToolResultOnly =
        Array.isArray(content) &&
        content.every((b: any) => b?.type === "tool_result");

      if (!isToolResultOnly) {
        results.userPrompts++;
        if (!results.firstPromptAt) {
          results.firstPromptAt = timestamp;
          results.firstPrompt = extractText(content);
        }
      }

      if (Array.isArray(content)) {
        for (const block of content) {
          if (block?.type === "tool_result" && block.is_error) {
            results.toolErrors++;
          }
        }
      }
    } else if (msgType === "assistant") {
      const msg = obj.message ?? {};
      const usage = msg.usage ?? {};
      const model: string = msg.model ?? "";

      const inputT = usage.input_tokens ?? 0;
      const outputT = usage.output_tokens ?? 0;
      const cacheW = usage.cache_creation_input_tokens ?? 0;
      const cacheR = usage.cache_read_input_tokens ?? 0;

      results.totalInputTokens += inputT;
      results.totalOutputTokens += outputT;
      results.totalCacheWriteTokens += cacheW;
      results.totalCacheReadTokens += cacheR;

      const contextThisTurn = inputT + cacheR + cacheW;
      if (contextThisTurn > results.contextSizePeak) {
        results.contextSizePeak = contextThisTurn;
      }

      if (model) {
        results.modelsUsed[model] = (results.modelsUsed[model] ?? 0) + 1;
      }

      results.estimatedCost += estimateCost(
        {
          inputTokens: inputT,
          outputTokens: outputT,
          cacheWriteTokens: cacheW,
          cacheReadTokens: cacheR,
        },
        model,
      );

      const content = msg.content;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block?.type === "tool_use") {
            results.toolCalls++;
            const toolName = block.name ?? "unknown";
            results.toolNames[toolName] =
              (results.toolNames[toolName] ?? 0) + 1;

            if (toolName === "Bash") {
              const cmd = block.input?.command ?? "";
              if (cmd.includes("gh pr create")) {
                results.prCreatedAt = timestamp;
              }
            }
          }
        }
      }
    }
  }

  return results;
}
