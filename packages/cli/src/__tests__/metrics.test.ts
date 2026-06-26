import { describe, it, expect, vi } from "vitest";
import { metrics } from "../commands/metrics.js";
import type { SessionMetrics, CollectOutput } from "@ccm/core";

const fakeSession: SessionMetrics = {
  identity: {
    sessionId: "test-001",
    source: "claude",
    project: "my-project",
    date: "2025-01-15",
    startTime: "2025-01-15T09:00:00Z",
    firstPrompt: "Fix the bug",
    sessionType: "bugfix",
    primaryModel: "claude-sonnet-4-20250514",
  },
  efficiency: {
    userPrompts: 5,
    inputTokens: 1000,
    outputTokens: 500,
    cacheWriteTokens: 100,
    cacheReadTokens: 200,
    contextSizePeak: 1300,
    durationMinutes: 10,
    toolCalls: 3,
    topTools: { Read: 2, Edit: 1 },
  },
  friction: {
    toolErrors: 0,
    toolCallsPerPrompt: 0.6,
    outcome: "success",
    frictionCounts: {},
    frictionTotal: 0,
  },
  leadTime: { promptToPrMinutes: null },
  cost: { estimatedCostUsd: 0.05 },
};

describe("metrics command", () => {
  it("collects then renders (full pipeline)", async () => {
    const renderHtml = vi.fn().mockReturnValue("<html>dashboard</html>");
    const writeOutput = vi.fn();

    await metrics({
      loadSessions: () => [fakeSession],
      loadExperiments: () => [],
      renderHtml,
      writeOutput,
    });

    expect(renderHtml).toHaveBeenCalledTimes(1);
    const arg = renderHtml.mock.calls[0][0] as CollectOutput;
    expect(arg.sessions).toEqual([fakeSession]);
    expect(arg.experiments).toEqual([]);
    expect(arg.collectedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    expect(writeOutput).toHaveBeenCalledWith("<html>dashboard</html>", undefined);
  });

  it("passes project filter through to collect", async () => {
    const loadSessions = vi.fn().mockReturnValue([]);
    const renderHtml = vi.fn().mockReturnValue("");
    const writeOutput = vi.fn();

    await metrics({
      project: "my-project",
      loadSessions,
      loadExperiments: () => [],
      renderHtml,
      writeOutput,
    });

    expect(loadSessions).toHaveBeenCalledWith({ project: "my-project" });
  });

  it("passes outputDir to writeOutput", async () => {
    const renderHtml = vi.fn().mockReturnValue("<html></html>");
    const writeOutput = vi.fn();

    await metrics({
      outputDir: "/tmp/out",
      loadSessions: () => [],
      loadExperiments: () => [],
      renderHtml,
      writeOutput,
    });

    expect(writeOutput).toHaveBeenCalledWith("<html></html>", "/tmp/out");
  });
});
