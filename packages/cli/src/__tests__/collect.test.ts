import { describe, it, expect, vi } from "vitest";
import { collect } from "../commands/collect.js";
import type { SessionMetrics, Experiment } from "@ccm/core";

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

const fakeExperiments: Experiment[] = [
  { name: "test-exp", date: "2025-01-15" },
];

describe("collect command", () => {
  it("returns CollectOutput with sessions and experiments", async () => {
    const result = await collect({
      loadSessions: () => [fakeSession],
      loadExperiments: () => fakeExperiments,
    });

    expect(result.sessions).toEqual([fakeSession]);
    expect(result.experiments).toEqual(fakeExperiments);
    expect(result.collectedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("passes project filter to loadSessions", async () => {
    const loadSessions = vi.fn().mockReturnValue([]);
    await collect({
      project: "my-project",
      loadSessions,
      loadExperiments: () => [],
    });

    expect(loadSessions).toHaveBeenCalledWith({ project: "my-project" });
  });

  it("passes no filter when project is undefined", async () => {
    const loadSessions = vi.fn().mockReturnValue([]);
    await collect({
      loadSessions,
      loadExperiments: () => [],
    });

    expect(loadSessions).toHaveBeenCalledWith(undefined);
  });

  it("passes experiments path to loadExperiments", async () => {
    const loadExperiments = vi.fn().mockReturnValue([]);
    await collect({
      experiments: "/path/to/experiments.yaml",
      loadSessions: () => [],
      loadExperiments,
    });

    expect(loadExperiments).toHaveBeenCalledWith("/path/to/experiments.yaml");
  });

  it("returns empty sessions when adapter finds none", async () => {
    const result = await collect({
      loadSessions: () => [],
      loadExperiments: () => [],
    });

    expect(result.sessions).toEqual([]);
  });
});
