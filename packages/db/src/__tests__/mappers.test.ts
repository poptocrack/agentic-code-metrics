import { describe, it, expect } from "vitest";
import { sessionToRow, rowToSession } from "../mappers.js";
import type { SessionMetrics } from "@ccm/core";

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
    topTools: { Read: 4, Edit: 3, Bash: 1 },
  },
  friction: {
    toolErrors: 1,
    toolCallsPerPrompt: 1.6,
    outcome: "success",
    frictionCounts: { "permission-denied": 1 },
    frictionTotal: 1,
  },
  leadTime: { promptToPrMinutes: 12 },
  cost: { estimatedCostUsd: 0.15 },
};

describe("mappers", () => {
  it("round-trips a session through row form unchanged", () => {
    const row = sessionToRow(fakeSession);
    expect(rowToSession(row)).toEqual(fakeSession);
  });

  it("serializes nested objects as JSON strings in the row", () => {
    const row = sessionToRow(fakeSession);
    expect(typeof row.top_tools).toBe("string");
    expect(typeof row.friction_counts).toBe("string");
    expect(JSON.parse(row.top_tools)).toEqual({ Read: 4, Edit: 3, Bash: 1 });
    expect(JSON.parse(row.friction_counts)).toEqual({ "permission-denied": 1 });
  });

  it("uses snake_case column names in the row", () => {
    const row = sessionToRow(fakeSession);
    expect(row.session_id).toBe("sess-001");
    expect(row.start_time).toBe("2025-06-20T09:00:00Z");
    expect(row.estimated_cost_usd).toBe(0.15);
  });

  it("preserves a null prompt_to_pr_minutes round-trip", () => {
    const noLead = { ...fakeSession, leadTime: { promptToPrMinutes: null } };
    const row = sessionToRow(noLead);
    expect(row.prompt_to_pr_minutes).toBeNull();
    expect(rowToSession(row).leadTime.promptToPrMinutes).toBeNull();
  });
});
