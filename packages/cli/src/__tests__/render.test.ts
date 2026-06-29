import { describe, it, expect, vi } from "vitest";
import { render } from "../commands/render.js";
import type { CollectOutput, SessionMetrics, Experiment } from "@ccm/core";

const fakeSession: SessionMetrics = {
  identity: {
    sessionId: "sess-001",
    source: "claude",
    project: "my-project",
    date: "2025-06-20",
    startTime: "2025-06-20T09:00:00Z",
    firstPrompt: "Fix the login bug",
    sessionType: "bugfix",
    primaryModel: "claude-sonnet-4-20250514",
  },
  efficiency: {
    userPrompts: 5,
    inputTokens: 10000,
    outputTokens: 5000,
    cacheWriteTokens: 100,
    cacheReadTokens: 200,
    contextSizePeak: 15000,
    durationMinutes: 12,
    toolCalls: 8,
    topTools: { Read: 4 },
  },
  friction: {
    toolErrors: 1,
    toolCallsPerPrompt: 1.6,
    outcome: "success",
    frictionCounts: {},
    frictionTotal: 0,
  },
  leadTime: { promptToPrMinutes: 12 },
  cost: { estimatedCostUsd: 0.15 },
};

const fakeExperiments: Experiment[] = [{ name: "exp-1", date: "2025-06-15" }];

describe("render command", () => {
  it("loads sessions from the database and renders them", async () => {
    const loadSessions = vi.fn().mockResolvedValue([fakeSession]);
    const loadExperiments = vi.fn().mockReturnValue(fakeExperiments);
    const renderHtml = vi.fn().mockReturnValue("<html>dashboard</html>");
    const writeOutput = vi.fn();

    await render({
      dbPath: "/data/metrics.db",
      loadSessions,
      loadExperiments,
      renderHtml,
      writeOutput,
    });

    expect(loadSessions).toHaveBeenCalledWith("/data/metrics.db", undefined);
    const data = renderHtml.mock.calls[0][0] as CollectOutput;
    expect(data.sessions).toEqual([fakeSession]);
    expect(data.experiments).toEqual(fakeExperiments);
    expect(data.collectedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(writeOutput).toHaveBeenCalledWith("<html>dashboard</html>", undefined);
  });

  it("passes the project filter to loadSessions", async () => {
    const loadSessions = vi.fn().mockResolvedValue([]);

    await render({
      dbPath: "/data/metrics.db",
      project: "my-project",
      loadSessions,
      loadExperiments: () => [],
      renderHtml: () => "",
      writeOutput: vi.fn(),
    });

    expect(loadSessions).toHaveBeenCalledWith("/data/metrics.db", {
      project: "my-project",
    });
  });

  it("passes the experiments path to loadExperiments", async () => {
    const loadExperiments = vi.fn().mockReturnValue([]);

    await render({
      dbPath: "/data/metrics.db",
      experiments: "/path/experiments.yaml",
      loadSessions: vi.fn().mockResolvedValue([]),
      loadExperiments,
      renderHtml: () => "",
      writeOutput: vi.fn(),
    });

    expect(loadExperiments).toHaveBeenCalledWith("/path/experiments.yaml");
  });

  it("forwards the output directory to writeOutput", async () => {
    const writeOutput = vi.fn();

    await render({
      dbPath: "/data/metrics.db",
      outputDir: "/custom/out",
      loadSessions: vi.fn().mockResolvedValue([]),
      loadExperiments: () => [],
      renderHtml: () => "<html></html>",
      writeOutput,
    });

    expect(writeOutput).toHaveBeenCalledWith("<html></html>", "/custom/out");
  });
});
